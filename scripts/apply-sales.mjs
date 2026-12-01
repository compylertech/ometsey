// Puts the sale prices from the client's sheet onto the tenant.
//
//   ADMIN_EMAIL=... ADMIN_PASSWORD=... node --no-warnings scripts/apply-sales.mjs [--apply]
//
// A product with a "regularPrice" in scripts/data/ometsey-products.json is on sale: the old site shows its regular price
// struck through next to the price now. The backend works this out from price rows: the storefront charges a variant's own
// price (already the sale price) and strikes through the highest of at least two active price rows. So this raises the
// product's BASE row to the regular price and adds a SALE row at the sale price. Safe to re-run; without --apply it only prints.
// Env: API_BASE_URL (default http://localhost:8083), TENANT_ID (default ometsey).

import { readFileSync } from "node:fs";

const API = process.env.API_BASE_URL ?? "http://localhost:8083";
const TENANT = process.env.TENANT_ID ?? "ometsey";
const apply = process.argv.includes("--apply");
const sheet = JSON.parse(readFileSync(new URL("./data/ometsey-products.json", import.meta.url), "utf8")).filter((p) => p.regularPrice);
const squash = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const list = (r) => (Array.isArray(r) ? r : r?.content ?? []);

let token = "";
async function call(method, path, body) {
    const res = await fetch(`${API}${path}`, {
        method,
        headers: { Accept: "application/json", "X-Tenant-Id": TENANT, ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { /* non-JSON error page */ }
    if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${json?.error?.message ?? text.slice(0, 120)}`);
    return json?.data ?? json;
}

token = (await call("POST", "/api/v1/auth/login", { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })).accessToken;
const products = await call("GET", "/api/v1/admin/storefront/products?includeHidden=true");

for (const p of sheet) {
    const product = products.find((x) => squash(x.name) === squash(p.name));
    if (!product) { console.log(`${p.name}: not on the tenant`); continue; }
    const rows = list(await call("GET", `/api/v1/catalog/prices/by-product/${product.id}`));
    const base = rows.find((r) => r.priceType === "BASE");
    const sale = rows.find((r) => r.priceType === "SALE" && r.active);
    const variants = list(await call("GET", `/api/v1/catalog/variants/by-product/${product.id}`));
    const charged = new Set(variants.filter((v) => v.optionValues?.size).map((v) => Number(v.priceOverride)));
    console.log(`${p.name}: regular ${p.regularPrice}, now ${p.price} | base row ${base?.price}, sale row ${sale?.price ?? "none"}, variants charge ${[...charged].join("/")}`);
    if (charged.size !== 1 || ![...charged][0] || [...charged][0] !== p.price) { console.log("    SKIP: the variants do not all charge the sale price"); continue; }
    if (Number(base?.price) !== p.regularPrice) { console.log(`    base row -> ${p.regularPrice}`); if (apply) await call("PUT", `/api/v1/catalog/prices/${base.id}`, { price: p.regularPrice }); }
    if (Number(sale?.price) !== p.price) {
        console.log(`    sale row -> ${p.price}`);
        if (apply) {
            if (sale) await call("PUT", `/api/v1/catalog/prices/${sale.id}`, { price: p.price });
            else await call("POST", "/api/v1/catalog/prices", { productId: product.id, name: "Sale price", price: p.price, currency: "GHS", priceType: "SALE", active: true });
        }
    }
}
console.log(apply ? "Done." : "Dry run: nothing changed.");
