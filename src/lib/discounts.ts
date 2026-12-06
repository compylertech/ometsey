import type { Product } from "@/data/catalog"
import type { SaleDiscount } from "@/lib/storefront-types"

/**
 * Discounts the shop has switched on (the admin's Discounts page). A revoked one is not in the list, so everything
 * here follows it: the Sale page, the price shown, and the code sent at checkout.
 */

/** What a discount takes off a price, or the same price when this kind of discount can't be shown in its currency. */
export function discountedPrice(price: number, currency: string | undefined, d: SaleDiscount): number {
    let next = price;
    if (d.discountType === "PERCENTAGE") next = price * (1 - d.discountValue / 100);
    else if (d.currency && d.currency === currency) next = price - d.discountValue;
    return next > 0 ? Math.round(next * 100) / 100 : price;
}

/** The product as it will be charged under a discount: the lower price, with the earlier price struck through. */
export function withDiscount(product: Product, d: SaleDiscount | undefined): Product {
    if (!d || product.currency === undefined) return product;
    const price = discountedPrice(product.price, product.currency, d);
    if (price >= product.price) return product;
    return { ...product, price, compareAt: product.compareAt ?? product.price, discountCode: d.code };
}

/** The live discount for a product, optionally only when it is the one with this code. */
export function findDiscount(discounts: SaleDiscount[], handle: string, code?: string | null): SaleDiscount | undefined {
    return discounts.find((d) => d.productSlug === handle && (code === undefined || (!!code && d.code.toLowerCase() === code.toLowerCase())));
}

/** Everything on sale: pieces with a sale price in the catalog, and pieces with a discount that is on. */
export function saleProducts(products: Product[], discounts: SaleDiscount[]): Product[] {
    return products.flatMap((p) => {
        const d = findDiscount(discounts, p.handle);
        if (d) return [withDiscount(p, d)];
        return p.compareAt != null && p.compareAt > p.price ? [p] : [];
    });
}
