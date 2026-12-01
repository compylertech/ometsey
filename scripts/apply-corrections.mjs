// OME-05 corrections: bring the OMETSEY tenant in line with the client's product sheet.
//
//   ADMIN_EMAIL=... ADMIN_PASSWORD=... node --no-warnings scripts/apply-corrections.mjs [--apply] [--only <text>] [--skip-images]
//
// Source: scripts/data/ometsey-products.json (exported from "Ometsey products - sizes, prices & categories.xlsx", with the
// SiSo / capsule / Modern Retro collections added to each product's categories) and scripts/data/sample-descriptions.json
// (sample copy for the client to replace). Without --apply it only prints the plan. Safe to re-run: it compares before it writes.
//
// For each product on the sheet:
//   - sizes: one variant per UK size the old site offers, all switched on. Sizes in stock are left untracked (made to
//     order, never limited); sizes out of stock are tracked at zero units, which the storefront shows as "unavailable".
//     (A switched-off variant would vanish from the storefront instead.) Existing variants are reused in place and any
//     left over are deleted, so a product has only the sizes on the sheet.
//   - stock: a product with a "stock" map on the sheet data (Zayda: "Only 5 left") has those sizes tracked at that count.
//   - categories: the sheet's.
//   - description: the sample copy, but only where the product still has the placeholder or none, so client edits survive a re-run.
//   - products missing from the tenant are created (live), with their photos. Existing products keep their name, slug and photos.
// Prices are compared but never changed here (sales are applied by scripts/apply-sales.mjs). Sale badges are reported.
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
const CATEGORY_NAMES = { "amal-set": "Amal Set", "verses-of-versatile": "Verses of Versatile", tops: "Tops", tunic: "Tunic", kaftan: "Kaftan", "three-piece-set": "Three Piece Set", "wide-leg-pant": "Wide Leg Pant", trousers: "Trousers" };

const squash = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const slugOf = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// Collections that already exist under a shorter slug than their name would give.
const SPECIAL_SLUGS = { "2024 Capsule Collection": "capsule-collection", "SiSo – 2023 Holiday Edit": "siso", "2023 Capsule Collection": "2023-capsule-collection", "Modern Retro II": "modern-retro-2" };
const catSlug = (name) => SPECIAL_SLUGS[name] ?? slugOf(name);
const tidy = (name) => name.replace(/\bset\b/g, "Set");
const PLACEHOLDER = "Made to order in Accra. Full details, fabric and care notes to come.";
const sizeSort = (a, b) => Number(a) - Number(b);
const DESCRIPTIONS = JSON.parse(readFileSync(new URL("./data/sample-descriptions.json", import.meta.url), "utf8"));

let token = "";
/** The admin token expires mid-run, and the backend reports that as a 401 or a 500 "Error processing token": sign in again and retry. */
async function call(method, path, body, form, retried = false, attempt = 1) {
    try {
        return await send(method, path, body, form);
    } catch (e) {
        if (!retried && token && /Error processing token|-> 401/.test(e.message)) {
            await login();
            return call(method, path, body, form, true, attempt);
        }
        // A dropped connection (the backend restarting, a proxy hiccup) is worth a few more tries; an HTTP error is an answer.
        if (!/-> \d{3}/.test(e.message) && attempt < 4) {
            await new Promise((r) => setTimeout(r, 5000 * attempt));
            return call(method, path, body, form, retried, attempt + 1);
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
    const wanted = [...new Set(todo.flatMap((p) => p.categories.map(catSlug)))];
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
    const report = { variants: 0, tracked: 0, created: 0, content: 0, priceDiffers: [], notes: [], sales: [] };

    for (const p of todo) {
        const targets = targetsOf(p);
        const existing = byName.get(squash(p.name));
        console.log(`${existing ? "·" : "+"} ${p.name}  [${targets.map((t) => t.size + (t.active ? "" : "x")).join(" ")}]  ${p.categories.join(", ")}${existing ? "" : "  (new)"}`);
        if (/badge|left/i.test(p.notes)) report.notes.push(`${p.name}: ${p.notes}`);
        const regular = p.notes.match(/regular price GHS\s*([\d,]+)/i);
        if (regular) report.sales.push({ name: p.name, regular: Number(regular[1].replace(/,/g, "")), price: p.price });

        let id = existing?.id;
        const code = existing?.code ?? slugOf(p.slug).toUpperCase().slice(0, 50);
        const title = existing?.name ?? tidy(p.name);
        const text = DESCRIPTIONS[p.name];

        if (!existing) {
            if (codes.has(code)) { console.log(`    SKIP: code ${code} already used`); continue; }
            if (apply) {
                const made = await call("POST", "/api/v1/admin/storefront/products", {
                    code, name: title, slug: p.slug, brand: "Ometsey", shortDescription: text.short, description: text.description,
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
            const nameOf = (t) => `${title}, UK ${t.size}`;
            const wantBySize = new Map(targets.map((t) => [t.size, t]));
            const keep = variants.filter((v) => wantBySize.has(sizeOf(v)));
            const taken = new Set(keep.map(sizeOf));
            const spare = variants.filter((v) => !wantBySize.has(sizeOf(v)));
            const open = targets.filter((t) => !taken.has(t.size));
            const reskin = open.slice(0, spare.length);
            const create = open.slice(spare.length);
            const remove = spare.slice(reskin.length);
            const fixes = keep.filter((v) => v.active === false);
            const ops = reskin.length + create.length + remove.length + fixes.length;
            if (ops) console.log(`    variants: ${reskin.length} reused, ${create.length} added, ${remove.length} deleted, ${fixes.length} fixed`);
            report.variants += ops;

            if (apply) {
                for (const [k, t] of reskin.entries()) {
                    await call("PUT", `/api/v1/catalog/variants/${spare[k].id}`, { sku: `${code}-${t.size}`, name: nameOf(t), optionValues: { size: t.size }, active: true });
                }
                if (create.length) {
                    await call("POST", `/api/v1/admin/storefront/products/${id}/variants`, {
                        variants: create.map((t) => ({ sku: `${code}-${t.size}`, name: nameOf(t), optionValues: { size: t.size }, price: p.price })),
                    });
                }
                for (const v of remove) await call("DELETE", `/api/v1/catalog/variants/${v.id}`);
                for (const v of fixes) await call("PUT", `/api/v1/catalog/variants/${v.id}`, { active: true });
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

        // ---- stock counts the sheet notes (e.g. "Only 5 left") ----
        if (id && p.stock && Object.keys(p.stock).length) {
            const view = await call("GET", `/api/v1/admin/storefront/inventory?search=${encodeURIComponent(code)}&size=200`).catch(() => null);
            const onHand = new Map((view?.rows ?? view?.content ?? view?.items ?? []).map((r) => [r.sku, r.onHand]));
            for (const [size, count] of Object.entries(p.stock)) {
                const sku = `${code}-${size}`;
                const delta = count - (onHand.get(sku) ?? 0);
                if (!delta) continue;
                console.log(`    stock: ${sku} ${onHand.get(sku) ?? "untracked"} -> ${count}`);
                report.tracked++;
                if (apply) await call("POST", `/api/v1/admin/storefront/inventory/${encodeURIComponent(sku)}/adjust`, { change: delta, reason: delta > 0 ? "RESTOCK" : "MANUAL_ADJUSTMENT", note: "Count from the old site" });
            }
        }

        // ---- copy, categories and (for a product without any) photos: one update, only what differs ----
        if (id) {
            const detail = existing ? await call("GET", `/api/v1/catalog/products/${id}`) : {};
            const patch = {};
            const changed = [];
            const set = (field, value, label = field) => { patch[field] = value; changed.push(label); };
            const blank = (t) => !t || t === PLACEHOLDER;
            if (blank(detail.description) && text.description !== detail.description) set("description", text.description);
            if (blank(detail.shortDescription) && text.short !== detail.shortDescription) set("shortDescription", text.short, "summary");

            const have = (detail.categoryIds ?? []).map((c) => slugById.get(c)).filter(Boolean);
            const want = [...new Set(p.categories.map(catSlug))];
            if (!(have.length === want.length && want.every((s) => have.includes(s)))) {
                set("categoryIds", want.map((s) => catId.get(s)), "categories");
                console.log(`    categories: ${have.join(", ") || "none"}  ->  ${want.join(", ")}`);
            }

            const needsPhotos = !existing || !existing.imageUrl;
            if (needsPhotos && !skipImages) {
                if (apply) {
                    const ids = [];
                    for (const url of p.photos) { try { const img = await uploadPhoto(url); if (img) ids.push(img); } catch (e) { console.log(`    photo failed: ${e.message}`); } }
                    if (ids.length) { patch.primaryImageId = ids[0]; patch.imageIds = ids; changed.push(`photos ${ids.length}/${p.photos.length}`); }
                } else changed.push(`photos ${p.photos.length}`);
            }

            if (changed.length) { console.log(`    updates: ${changed.join(", ")}`); report.content++; }
            if (apply && Object.keys(patch).length) await call("PUT", `/api/v1/catalog/products/${id}`, patch);

            // ---- going live (a product that is not yet) ----
            if (apply && !existing?.visible) {
                try { await call("PATCH", `/api/v1/admin/storefront/products/${id}/visibility`, { visible: true }); console.log("    live"); }
                catch (e) { console.log(`    left as a draft: ${e.message}`); }
            }
        }
    }

    console.log(`\n${apply ? "Done" : "Plan"}: ${report.created} products ${apply ? "created" : "to create"}, ${report.variants} variant changes, ${report.tracked} sizes tracked at zero, ${report.content} products with name, copy, category or photo updates.`);
    if (report.priceDiffers.length) console.log("Prices differ (not changed):\n  " + report.priceDiffers.join("\n  "));
    if (report.notes.length) console.log("Old-site notes still needing a decision:\n  " + report.notes.join("\n  "));
    if (report.sales.length) console.log("Sale prices on the sheet (not applied here):\n  " + report.sales.map((x) => `${x.name}: regular ${x.regular}, now ${x.price}`).join("\n  "));
}

main().catch((e) => { console.error("ERROR:", e.message); process.exit(1); });
