import { API_BASE_URL, TENANT_ID } from "@/config";
import type { CheckoutRequest, CheckoutResponse, GridResponse, OrderStatusResponse, Quote, QuoteRequest, StorefrontCollection, StorefrontProduct } from "@/lib/storefront-types";

/** The public storefront calls. They need only the tenant header; the backend wraps answers in { success, data }. */
async function request<T>(path: string, signal?: AbortSignal, body?: unknown, token?: string | null): Promise<T> {
    const response = await fetch(`${API_BASE_URL}/api/v1/storefront${path}`, {
        signal,
        method: body === undefined ? "GET" : "POST",
        headers: { Accept: "application/json", "X-Tenant-Id": TENANT_ID, ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    // A non-JSON body (a proxy error page, say) must not surface as a parse error.
    const raw = await response.text();
    let answer: { data?: T; error?: { message?: string } } | null = null;
    try { answer = raw ? JSON.parse(raw) : null; } catch { answer = null; }
    if (!response.ok) throw new Error(answer?.error?.message ?? `Request failed (${response.status})`);
    return (answer && "data" in answer ? answer.data : answer) as T;
}

/**
 * Every live product as a card, priced in one currency. Cached for a minute by the server, so the
 * currency is always sent: it is what keeps the cache key per currency.
 */
export function fetchProductGrid(currency: string, page = 0, signal?: AbortSignal): Promise<GridResponse> {
    return request<GridResponse>(`/products?${new URLSearchParams({ currency, page: String(page), size: "100" })}`, signal);
}

/** One product with its images and variants. A currency it can't be priced in is refused (400). */
export function fetchProductDetail(slug: string, currency: string, signal?: AbortSignal): Promise<StorefrontProduct> {
    return request<StorefrontProduct>(`/products/${encodeURIComponent(slug)}?currency=${encodeURIComponent(currency)}`, signal);
}

/** The collections that have at least one live product, in display order. */
export function fetchCollections(signal?: AbortSignal): Promise<StorefrontCollection[]> {
    return request<StorefrontCollection[]>("/collections", signal);
}

/** What the basket costs, shipping and discount included. Creates nothing, so the totals can never disagree with the charge. */
export function fetchQuote(payload: QuoteRequest, signal?: AbortSignal): Promise<Quote> {
    return request<Quote>("/quote", signal, payload);
}

/** Creates the order and returns the hosted payment page to send the buyer to. */
export function createCheckout(payload: CheckoutRequest, token?: string | null): Promise<CheckoutResponse> {
    // The token is optional: with it the order is linked to the signed-in customer, without it this is a guest order.
    return request<CheckoutResponse>("/checkout", undefined, payload, token);
}

export function fetchOrderStatus(reference: string, signal?: AbortSignal): Promise<OrderStatusResponse> {
    return request<OrderStatusResponse>(`/orders/${encodeURIComponent(reference)}`, signal);
}

/** How to reach the shop, from the shop's own settings. A field it has not set is null. */
export interface ShopContact { name: string | null; website: string | null; email: string | null; phone: string | null; instagram: string | null; address: string | null }
export function fetchShopContact(signal?: AbortSignal): Promise<ShopContact> {
    return request<ShopContact>("/shop", signal);
}

/** The mailing list box. `website` is the hidden spam trap, as on the contact form. */
export async function subscribeToNews(email: string, website: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/api/v1/storefront/subscribe`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json", "X-Tenant-Id": TENANT_ID },
        body: JSON.stringify({ email, website }),
    });
    if (response.status === 429) throw new Error("Too many tries. Please try again later.");
    if (response.status === 400) throw new Error("Enter a valid email address.");
    if (!response.ok) throw new Error("We couldn’t add you just now. Please try again.");
}

/** The contact form. `website` is the hidden spam trap: it must stay empty for a real visitor. */
export async function sendContactMessage(input: { name: string; email: string; message: string; website?: string }): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/api/v1/storefront/contact`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json", "X-Tenant-Id": TENANT_ID },
        body: JSON.stringify(input),
    });
    if (response.status === 429) throw new Error("You have sent a few messages already. Please try again later, or email us directly.");
    if (response.ok) return;
    let message = "We couldn’t send your message. Please try again, or email us directly.";
    try { const body = await response.json(); if (response.status === 400 && body?.error?.details) message = Object.values(body.error.details as Record<string, string>).join(" "); } catch { /* keep the default */ }
    throw new Error(message);
}
