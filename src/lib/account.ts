import type { Product } from "@/data/catalog"
import type { OrderStatusResponse } from "@/lib/storefront-types"

export const ACCOUNT = "/pages/my-account";
export const CAMPAIGN_IMAGE = "/images/account/campaign.jpg";
export const STEPS = ["Order placed", "Payment confirmed", "Shipped", "Delivered"] as const;

/** How many of the four steps an order has reached. The backend records paid, shipped and delivered as these states. */
export function stepsReached(o: OrderStatusResponse): number {
    if (o.orderStatus === "COMPLETED") return 4;
    if (o.orderStatus === "FULFILLING") return 3;
    return o.paid ? 2 : 1;
}

export type Pill = { label: string; tone: "good" | "wait" | "bad" | "done" };

export function pillOf(o: OrderStatusResponse): Pill {
    if (o.orderStatus === "CANCELLED") return { label: "Cancelled", tone: "bad" };
    if (o.orderStatus === "REFUNDED" || o.paymentStatus === "REFUNDED") return { label: "Refunded", tone: "bad" };
    if (o.paymentStatus === "FAILED") return { label: "Payment failed", tone: "bad" };
    if (!o.paid && o.paymentStatus === "RECONCILIATION_NEEDED") return { label: "Being checked", tone: "wait" };
    if (o.orderStatus === "COMPLETED") return { label: "Delivered", tone: "done" };
    if (o.orderStatus === "FULFILLING") return { label: "Shipped", tone: "done" };
    return o.paid ? { label: "Paid", tone: "good" } : { label: "Awaiting payment", tone: "wait" };
}

/** "Anna Trouser Set, UK 12" becomes the product name and its size. */
export function splitName(name: string | null): { title: string; size: string | null } {
    const [title, ...rest] = (name ?? "Item").split(", ");
    return { title, size: rest.length ? rest.join(", ") : null };
}

/** The product a line was bought from: SKUs are the product's handle plus the size. */
export function productOfSku(sku: string, products: Product[]): Product | undefined {
    const up = sku.toUpperCase();
    return products.filter((p) => up.startsWith(`${p.handle.toUpperCase()}-`)).sort((a, b) => b.handle.length - a.handle.length)[0];
}

export const dateOf = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";

/** Whether the order was paid for: the only ones that count towards "total spent". */
export const isPaid = (o: OrderStatusResponse) => o.paid && o.orderStatus !== "CANCELLED" && o.orderStatus !== "REFUNDED";

export const dateTimeOf = (iso: string | null | undefined) =>
    iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";

/** A tracking link is only followed if it is a web address, never anything else a record might hold. */
export const safeLink = (url: string | null | undefined) => (url && /^https?:\/\//i.test(url) ? url : null);
