// Runs after `vite build`. Gives every page its own saved copy of the site with the right title, description, picture
// and structured data already in it, so search engines and link previews (WhatsApp, Instagram, Facebook) see them
// without running any JavaScript. Also writes sitemap.xml and robots.txt.
//
// It asks the live shop for its collections and products. If the shop can't be reached the fixed pages are still
// written, and the build carries on: this step never stops a deploy.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
    BLOCKED_PATHS, DEFAULT_SITE_URL, HIDDEN_COLLECTIONS, PAGES, absoluteUrl, breadcrumbLd, buildMeta, collectionPage, organizationLd,
    productMeta, renderHead, websiteLd,
} from "../src/lib/seo-core.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const SITE = (process.env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, "");
const API = process.env.VITE_API_BASE_URL || "https://projectx-api-prod.compyler.io";
const TENANT = process.env.VITE_TENANT_ID || "ometsey";
const CURRENCY = "GHS";

const START = "<!-- seo:start";
const END = "<!-- seo:end -->";

async function api(pathAndQuery) {
    const res = await fetch(`${API}/api/v1/storefront${pathAndQuery}`, {
        headers: { Accept: "application/json", "X-Tenant-Id": TENANT, "User-Agent": "ometsey-build" },
        signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`${res.status}`);
    const body = await res.json();
    return body && "data" in body ? body.data : body;
}

/** Runs `work` over `items`, a few at a time. */
async function inBatches(items, size, work) {
    const out = [];
    for (let i = 0; i < items.length; i += size) out.push(...(await Promise.all(items.slice(i, i + size).map(work))));
    return out;
}

async function liveShop() {
    const shop = { collections: [], products: [], shipping: [] };
    try { shop.shipping = (await api("/shipping-rates"))?.zones ?? []; } catch (e) { console.warn(`seo: shipping rates unavailable (${e.message})`); }
    try { shop.collections = (await api("/collections")) ?? []; } catch (e) { console.warn(`seo: collections unavailable (${e.message})`); }
    try {
        for (let page = 0; ; page++) {
            const grid = await api(`/products?${new URLSearchParams({ currency: CURRENCY, page: String(page), size: "100" })}`);
            shop.products.push(...(grid.items ?? []));
            if (!grid.items?.length || shop.products.length >= (grid.total ?? 0)) break;
        }
    } catch (e) { console.warn(`seo: products unavailable (${e.message})`); }
    // The grid has no wording, so each piece is asked for its own.
    shop.products = await inBatches(shop.products, 6, async (item) => {
        try {
            const d = await api(`/products/${encodeURIComponent(item.slug)}?currency=${CURRENCY}`);
            return { item, detail: d };
        } catch { return { item, detail: null }; }
    });
    return shop;
}

const page = (html, head) => {
    const start = html.indexOf(START), end = html.indexOf(END);
    if (start < 0 || end < 0) throw new Error("dist/index.html has no seo markers");
    return `${html.slice(0, start)}<!-- seo -->\n    ${head}\n    ${html.slice(end + END.length)}`;
};

// Each page is saved as <route>.html, not <route>/index.html: the host serves /products/x straight from x.html, while a
// folder's index.html makes it redirect /products/x to /products/x/, and link previews (WhatsApp) give up on that redirect.
const write = async (route, html) => {
    const parts = route.split("/").filter(Boolean);
    const file = route === "/" ? path.join(dist, "index.html") : path.join(dist, ...parts.slice(0, -1), `${parts.at(-1)}.html`);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, html);
};

async function main() {
    const template = await readFile(path.join(dist, "index.html"), "utf8");
    const shop = await liveShop();
    const listed = []; // [route, priority]
    let written = 0;

    // Collections the shop keeps out of its menu (admin: Products, By collection) are kept out of search results too.
    // A shop that has not marked its lists yet falls back to the names in code.
    const marked = shop.collections.some((c) => c.kind === "COLLECTION");
    const hidden = new Set(marked ? shop.collections.filter((c) => c.showInMenu === false).map((c) => c.slug) : HIDDEN_COLLECTIONS);
    const isHidden = (route) => route.startsWith("/collections/") && hidden.has(route.slice("/collections/".length));

    // Fixed pages.
    for (const [route, p] of Object.entries(PAGES)) {
        if (p.noindex) continue;
        const hiddenPage = isHidden(route);
        const jsonLd = hiddenPage ? [] : route === "/" ? [organizationLd(SITE), websiteLd(SITE)]
            : [breadcrumbLd(SITE, [{ name: "Home", path: "/" }, { name: p.title, path: route }])];
        await write(route, page(template, renderHead(buildMeta({ site: SITE, path: route, title: p.title, description: p.description, image: p.image, noindex: hiddenPage, jsonLd }))));
        if (!hiddenPage) listed.push([route, route === "/" ? "1.0" : route.startsWith("/collections/") ? "0.8" : "0.5"]);
        written++;
    }

    // Every live collection that has no wording of its own above.
    for (const c of shop.collections) {
        const route = `/collections/${c.slug}`;
        if (PAGES[route]) continue;
        const p = collectionPage(c.slug, c.name);
        const hiddenPage = isHidden(route);
        await write(route, page(template, renderHead(buildMeta({
            site: SITE, path: route, title: p.title, description: p.description, noindex: hiddenPage,
            jsonLd: hiddenPage ? [] : [breadcrumbLd(SITE, [{ name: "Home", path: "/" }, { name: p.title, path: route }])],
        }))));
        if (!hiddenPage) listed.push([route, "0.7"]);
        written++;
    }

    // Every product.
    for (const { item, detail } of shop.products) {
        const route = `/products/${item.slug}`;
        const meta = productMeta(SITE, {
            slug: item.slug,
            name: detail?.name || item.name,
            description: detail?.shortDescription || detail?.description || "",
            images: [...new Set([...(detail?.imageIds ?? []), item.primaryImage].filter(Boolean))],
            price: item.price ?? undefined,
            currency: item.currency,
            shipping: shop.shipping,
            available: detail?.variants ? detail.variants.some((v) => v.available) : undefined,
        });
        await write(route, page(template, renderHead(meta)));
        listed.push([route, "0.9"]);
        written++;
    }

    const today = new Date().toISOString().slice(0, 10);
    const urls = listed.map(([route, priority]) => `  <url><loc>${absoluteUrl(SITE, route)}</loc><lastmod>${today}</lastmod><priority>${priority}</priority></url>`).join("\n");
    await writeFile(path.join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
    await writeFile(path.join(dist, "robots.txt"), `User-agent: *\nAllow: /\n${BLOCKED_PATHS.map((p) => `Disallow: ${p}`).join("\n")}\n\nSitemap: ${SITE}/sitemap.xml\n`);

    console.log(`seo: wrote ${written} pages (${shop.products.length} products, ${shop.collections.length} collections), sitemap.xml and robots.txt for ${SITE}`);
}

main().catch((e) => { console.warn(`seo: skipped (${e.message})`); });
