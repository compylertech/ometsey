// OME-05 corrections: bring the OMETSEY tenant in line with the client-approved product sheet.
//
//   ADMIN_EMAIL=... ADMIN_PASSWORD=... node --no-warnings scripts/apply-corrections.mjs [--apply] [--only <text>] [--skip-images]
//
// Source: scripts/data/ometsey-products.json (exported from "Ometsey products - sizes, prices & categories.xlsx").
// Without --apply it only prints the plan. Safe to re-run: it compares before it writes.
//
// For each product on the sheet:
//   - sizes: one variant per UK size the old site offers, all switched on. Sizes in stock are left untracked (made to
//     order, never limited); sizes out of stock are tracked at zero units, which the storefront shows as "unavailable".
//     (A switched-off variant would vanish from the storefront instead.) An existing product's variants are reused in
//     place (SKU, name and size are editable), because the catalog's delete only soft-deletes and leaves the row visible.
//   - categories: the sheet's, plus the SiSo / capsule / Modern Retro collections it already has (the sheet does not list those).
//   - products missing from the tenant are created (live), with all their photos uploaded.
// Prices are compared but never changed here. Sale badges and stock counts have nowhere to live yet and are reported.
// Env: API_BASE_URL (default http://localhost:8083), TENANT_ID (default ometsey), IMG_DIR (download folder, default os tmpdir).

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, extname, join } from "node:path";

const API = process.env.API_BASE_URL ?? "http://localhost:8083";
const TENANT = process.env.TENANT_ID ?? "ometsey";
const IMG_DIR = process.env.IMG_DIR ?? join(tmpdir(), "ometsey-photos");
const apply = process.argv.includes("--apply");
const skipImages = process.argv.includes("--skip-images");
const onlyAt = process.argv.indexOf("--only");
const only = onlyAt > -1 ? process.argv[onlyAt + 1].toLowerCase() : null;

const sheet = JSON.parse(readFileSync(new URL("./data/ometsey-products.json", import.meta.url), "utf8"));
// Collections the old site's export does not list. A product that has one keeps it.
const KEEP = new Set(["capsule-collection", "siso", "2023-capsule-collection", "modern-retro-2"]);
const CATEGORY_NAMES = { "amal-set": "Amal Set", "verses-of-versatile": "Verses of Versatile", tops: "Tops", tunic: "Tunic", kaftan: "Kaftan", "three-piece-set": "Three Piece Set", "wide-leg-pant": "Wide Leg Pant", trousers: "Trousers" };

const squash = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const slugOf = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const sizeSort = (a, b) => Number(a) - Number(b);
const tidy = (name) => name.replace(/\bset\b/g, "Set");
const PLACEHOLDER = "Made to order in Accra. Full details, fabric and care notes to come.";

let token = "";
/** The admin token expires mid-run, and the backend reports that as a 401 or a 500 "Error processing token": sign in again and retry. */
async function call(method, path, body, form, retried = false) {
    try {
        return await send(method, path, body, form);
    } catch (e) {
        if (!retried && token && /Error processing token|-> 401/.test(e.message)) {
            await login();
            return call(method, path, body, form, true);
        }
        throw e;
    }
}

async function send(method, path, body, form) {
    const res = await fetch(`${API}${path}`, {
        method,
        headers: { Accept: "application/json", "X-Tenant-Id": TENANT, ...(form || !body ? {} : { "Content-Type": "application/json" }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: form ?? (body ? JSON.stringify(body) : undefined),
    });
    const text = await res.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { /* non-JSON error page */ }
    if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${json?.error?.code ?? ""} ${json?.error?.message ?? text.slice(0, 120)}`);
    return json?.data ?? json;
}
const list = (r) => (Array.isArray(r) ? r : r?.content ?? []);

async function login() {
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD");
    token = (await call("POST", "/api/v1/auth/login", { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })).accessToken;
}

// ---------- images ----------

const typeOf = (f) => ({ ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif" }[extname(f).toLowerCase()] ?? "image/jpeg");
const uploaded = new Map();

async function uploadPhoto(url) {
    if (uploaded.has(url)) return uploaded.get(url);
    mkdirSync(IMG_DIR, { recursive: true });
    const file = join(IMG_DIR, `${Buffer.from(url).toString("base64url").slice(-40)}-${basename(new URL(url).pathname)}`);
    if (!existsSync(file) || statSync(file).size === 0) execFileSync("curl", ["-sSfL", "--max-time", "120", "-o", file, url]);
    if (statSync(file).size > 10 * 1024 * 1024) { console.log(`    skipped (over 10 MB): ${url}`); uploaded.set(url, null); return null; }
    const send = (f) => {
        const form = new FormData();
        form.append("file", new Blob([readFileSync(f)], { type: typeOf(f) }), basename(f));
        return call("POST", "/api/v1/admin/storefront/products/images", null, form);
    };
    let id;
    try {
        id = (await send(file)).imageId;
    } catch (e) {
        // The deployed proxy refuses some large files (413). Shrink to a 1600px JPEG, which is plenty for the shop, and retry.
        if (!/-> 413/.test(e.message)) throw e;
        const small = file.replace(/\.[a-z]+$/i, "") + "-1600.jpg";
        execFileSync("sips", ["-Z", "1600", "-s", "format", "jpeg", "-s", "formatOptions", "82", file, "--out", small], { stdio: "ignore" });
        id = (await send(small)).imageId;
    }
    uploaded.set(url, id);
    return id;
}

// ---------- plan and apply ----------

/** Sizes with nothing in stock are tracked at zero: the backend only starts tracking on a non-zero change, so +1 then -1. */
async function trackAtZero(sku) {
    await call("POST", `/api/v1/admin/storefront/inventory/${encodeURIComponent(sku)}/adjust`, { change: 1, reason: "RESTOCK", note: "Start tracking: out of stock on the old site" });
    await call("POST", `/api/v1/admin/storefront/inventory/${encodeURIComponent(sku)}/adjust`, { change: -1, reason: "MANUAL_ADJUSTMENT", note: "Out of stock on the old site" });
}

const targetsOf = (p) => {
    const sizes = [...new Set([...p.inStock, ...p.outOfStock])].sort(sizeSort);
    return sizes.map((size) => ({ size, active: p.inStock.includes(size) }));
};

async function main() {
    await login();
    const todo = sheet.filter((p) => !only || p.name.toLowerCase().includes(only) || p.slug.includes(only));
    console.log(`${apply ? "APPLY" : "DRY RUN"} -> ${API} as "${TENANT}": ${todo.length} of ${sheet.length} sheet products\n`);

    // categories
    const cats = list(await call("GET", "/api/v1/catalog/categories?size=200"));
    const catId = new Map(cats.map((c) => [c.slug, c.id]));
    const slugById = new Map(cats.map((c) => [c.id, c.slug]));
    const wanted = [...new Set(todo.flatMap((p) => p.categories.map(slugOf)))];
    let order = cats.length;
    for (const slug of wanted.filter((s) => !catId.has(s))) {
        const name = CATEGORY_NAMES[slug] ?? slug;
        console.log(`collection to create: ${name}`);
        if (apply) {
            const made = await call("POST", "/api/v1/catalog/categories", { code: slug.toUpperCase().replace(/[^A-Z0-9]+/g, "_"), name, slug, sortOrder: ++order, active: true });
            catId.set(slug, made.id); slugById.set(made.id, slug);
        } else catId.set(slug, `(new:${slug})`);
    }

    const products = await call("GET", "/api/v1/admin/storefront/products?includeHidden=true");
    const byName = new Map(products.map((p) => [squash(p.name), p]));
    const codes = new Set(products.map((p) => p.code));
    const report = { variants: 0, tracked: 0, created: 0, categories: 0, priceDiffers: [], notes: [] };

    for (const p of todo) {
        const targets = targetsOf(p);
        const existing = byName.get(squash(p.name));
        console.log(`${existing ? "·" : "+"} ${p.name}  [${targets.map((t) => t.size + (t.active ? "" : "x")).join(" ")}]  ${p.categories.join(", ")}${existing ? "" : "  (new)"}`);
        if (/badge|left|sale/i.test(p.notes)) report.notes.push(`${p.name}: ${p.notes}`);

        // A product an interrupted or partly failed run left without a photo is finished now.
        const fresh = !existing || !existing.imageUrl;
        let id = existing?.id;
        let code = existing?.code ?? slugOf(p.slug).toUpperCase().slice(0, 50);
        const title = existing?.name ?? tidy(p.name);

        if (!existing) {
            if (codes.has(code)) { console.log(`    SKIP: code ${code} already used`); continue; }
            if (apply) {
                const made = await call("POST", "/api/v1/admin/storefront/products", {
                    code, name: title, slug: p.slug, brand: "Ometsey", shortDescription: PLACEHOLDER, description: PLACEHOLDER,
                    currency: "GHS", price: p.price, visible: false,
                    variants: targets.map((t) => ({ sku: `${code}-${t.size}`, name: `${title}, UK ${t.size}`, optionValues: { size: t.size }, price: p.price })),
                });
                id = made.id;
            }
            report.created++;
        } else if (existing.minPrice != null && Math.abs(existing.minPrice - p.price) > 0.005) {
            report.priceDiffers.push(`${p.name}: site ${existing.minPrice}, sheet ${p.price}`);
        }

        // ---- variants ----
        if (id) {
            const variants = list(await call("GET", `/api/v1/catalog/variants/by-product/${id}`));
            const sizeOf = (v) => v.optionValues?.size;
            const wantBySize = new Map(targets.map((t) => [t.size, t]));
            const keep = variants.filter((v) => wantBySize.has(sizeOf(v)));
            const taken = new Set(keep.map(sizeOf));
            const spare = variants.filter((v) => !wantBySize.has(sizeOf(v)));
            const open = targets.filter((t) => !taken.has(t.size));
            const reskin = open.slice(0, spare.length);
            const create = open.slice(spare.length);
            const retire = spare.slice(reskin.length);
            const flips = keep.filter((v) => v.active === false);
            const ops = reskin.length + create.length + retire.length + flips.length;
            if (ops) console.log(`    variants: ${reskin.length} reused, ${create.length} added, ${retire.length} retired, ${flips.length} on/off`);
            report.variants += ops;

            if (apply) {
                for (const [i, t] of reskin.entries()) {
                    await call("PUT", `/api/v1/catalog/variants/${spare[i].id}`, { sku: `${code}-${t.size}`, name: `${title}, UK ${t.size}`, optionValues: { size: t.size }, active: true });
                }
                if (create.length) {
                    await call("POST", `/api/v1/admin/storefront/products/${id}/variants`, {
                        variants: create.map((t) => ({ sku: `${code}-${t.size}`, name: `${title}, UK ${t.size}`, optionValues: { size: t.size }, price: p.price })),
                    });
                }
                for (const [i, v] of retire.entries()) {
                    await call("PUT", `/api/v1/catalog/variants/${v.id}`, { sku: `${code}-RETIRED-${i + 1}`, name: `${title} (unused)`, optionValues: {}, active: false });
                }
                for (const v of flips) await call("PUT", `/api/v1/catalog/variants/${v.id}`, { active: true });
            }

            // ---- out-of-stock sizes: tracked at zero ----
            const empty = targets.filter((t) => !t.active).map((t) => `${code}-${t.size}`);
            if (empty.length) {
                const view = apply || existing ? await call("GET", `/api/v1/admin/storefront/inventory?search=${encodeURIComponent(code)}&size=200`).catch(() => null) : null;
                const status = new Map((view?.rows ?? view?.content ?? view?.items ?? []).map((r) => [r.sku, r.status]));
                const need = empty.filter((sku) => (status.get(sku) ?? "UNTRACKED") === "UNTRACKED");
                if (need.length) console.log(`    out of stock: ${need.length} size${need.length > 1 ? "s" : ""} to track at zero`);
                report.tracked += need.length;
                if (apply) for (const sku of need) await trackAtZero(sku);
            }
        }

        // ---- categories ----
        if (id) {
            const have = existing ? ((await call("GET", `/api/v1/catalog/products/${id}`)).categoryIds ?? []).map((c) => slugById.get(c)).filter(Boolean) : [];
            const want = [...new Set([...p.categories.map(slugOf), ...have.filter((s) => KEEP.has(s))])];
            const same = have.length === want.length && want.every((s) => have.includes(s));
            if (!same) {
                console.log(`    categories: ${have.join(", ") || "none"}  ->  ${want.join(", ")}`);
                report.categories++;
                if (apply) await call("PUT", `/api/v1/catalog/products/${id}`, { categoryIds: want.map((s) => catId.get(s)) });
            }
        }

        // ---- photos and going live (new products only) ----
        if (fresh && apply && id) {
            if (!skipImages) {
                const ids = [];
                for (const url of p.photos) { try { const img = await uploadPhoto(url); if (img) ids.push(img); } catch (e) { console.log(`    photo failed: ${e.message}`); } }
                if (ids.length) await call("PUT", `/api/v1/catalog/products/${id}`, { primaryImageId: ids[0], imageIds: ids });
                console.log(`    photos: ${ids.length} of ${p.photos.length}`);
            }
            if (existing?.visible) console.log("    already live");
            else {
                try { await call("PATCH", `/api/v1/admin/storefront/products/${id}/visibility`, { visible: true }); console.log("    live"); }
                catch (e) { console.log(`    left as a draft: ${e.message}`); }
            }
        } else if (fresh) console.log(`    would add ${p.photos.length} photos and switch it live`);
    }

    console.log(`\n${apply ? "Done" : "Plan"}: ${report.created} products ${apply ? "created" : "to create"}, ${report.variants} variant changes, ${report.tracked} sizes tracked at zero, ${report.categories} category changes.`);
    if (report.priceDiffers.length) console.log("Prices differ (not changed):\n  " + report.priceDiffers.join("\n  "));
    if (report.notes.length) console.log("Old-site notes with nowhere to live yet:\n  " + report.notes.join("\n  "));
}

main().catch((e) => { console.error("ERROR:", e.message); process.exit(1); });
