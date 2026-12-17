import { API_BASE_URL, TENANT_ID } from "@/config";
import { accessParam } from "@/lib/early";
import type { CheckoutRequest, CheckoutResponse, GridResponse, OrderStatusResponse, Quote, QuoteRequest, Popup, SaleDiscount, SavedPage, ShippingRates, StorefrontCollection, StorefrontProduct } from "@/lib/storefront-types";

/** A refusal from the server, keeping its code: some cases need their own screen. */
export class ApiError extends Error {
    constructor(message: string, readonly status: number, readonly code?: string) { super(message); }
}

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
    let answer: { data?: T; error?: { code?: string; message?: string; details?: Record<string, string> } } | null = null;
    try { answer = raw ? JSON.parse(raw) : null; } catch { answer = null; }
    if (!response.ok) {
        const error = answer?.error;
        // A rejected field says what is wrong under details; that reads better than the general line.
        const details = error?.code === "VALIDATION_ERROR" && error.details ? Object.values(error.details).join(" ") : "";
        throw new ApiError(details || error?.message || `Request failed (${response.status})`, response.status, error?.code);
    }
    return (answer && "data" in answer ? answer.data : answer) as T;
}

/**
 * Every live product as a card, priced in one currency. Cached for a minute by the server, so the
 * currency is always sent: it is what keeps the cache key per currency.
 */
export function fetchProductGrid(currency: string, page = 0, signal?: AbortSignal): Promise<GridResponse> {
    return request<GridResponse>(`/products?${new URLSearchParams({ currency, page: String(page), size: "100", ...accessParam() })}`, signal);
}

/** One product with its images and variants. A currency it can't be priced in is refused (400). */
export function fetchProductDetail(slug: string, currency: string, signal?: AbortSignal): Promise<StorefrontProduct> {
    return request<StorefrontProduct>(`/products/${encodeURIComponent(slug)}?${new URLSearchParams({ currency, ...accessParam() })}`, signal);
}

/** The collections that have at least one live product, in display order. */
export function fetchCollections(signal?: AbortSignal): Promise<StorefrontCollection[]> {
    return request<StorefrontCollection[]>(`/collections${Object.keys(accessParam()).length ? `?${new URLSearchParams(accessParam())}` : ""}`, signal);
}

/** What the shop charges for shipping, set from its admin. Empty zones when it has not set any up. */
export function fetchShippingRates(signal?: AbortSignal): Promise<ShippingRates> {
    return request<ShippingRates>("/shipping-rates", signal);
}

/** The pop-ups the shop has switched on, in the order they are considered. */
export function fetchPopups(signal?: AbortSignal): Promise<Popup[]> {
    return request<Popup[]>("/popups", signal);
}

/** The shop's own version of a written page, or null when it has not edited that page (the built-in text is used). */
export async function fetchPage(slug: string, signal?: AbortSignal): Promise<SavedPage | null> {
    return (await request<SavedPage | null>(`/pages/${encodeURIComponent(slug)}`, signal)) ?? null;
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

/** Discounts that are on now, for the Sale page. A revoked discount is not in the list. */
export function fetchSaleDiscounts(signal?: AbortSignal): Promise<SaleDiscount[]> {
    return request<SaleDiscount[]>("/discount-links", signal);
}

/** Where a guest's order is. Needs the order number and the email it was placed with; a wrong pair reads as "not found". */
export function trackOrder(orderNumber: string, email: string, signal?: AbortSignal): Promise<OrderStatusResponse> {
    return request<OrderStatusResponse>("/orders/track", signal, { orderNumber: orderNumber.trim(), email: email.trim() });
}

// Gift cards. The code is money: it only ever travels in a request body, never in a URL, a log or storage.

export interface GiftCardPurchase {
    amount: number;
    currency: string;
    purchaser: { firstName: string; lastName: string; email: string; phone?: string };
    recipientName?: string;
    recipientEmail: string;
    message?: string;
    /** yyyy-MM-dd. Left out, the card is sent as soon as it is paid for. */
    deliverOn?: string;
    callbackUrl?: string;
}
export interface GiftCardPurchaseStarted { reference: string; authorizationUrl: string; amount: number; currency: string; settlementAmount: number; settlementCurrency: string }
export interface GiftCardPurchaseStatus { reference: string; state: "PAID" | "PENDING" | "FAILED"; amount: number; currency: string; recipientName: string | null; recipientEmail: string; deliverOn: string | null }
export interface GiftCardBalance { balance: number; currency: string; expiresAt: string }

/** Whether the shop sells and accepts gift cards, and within what limits. */
export interface GiftCardOptions { enabled: boolean; currencies: { currency: string; min: number; max: number }[]; validityMonths: number; maxScheduleMonths: number }
export const fetchGiftCardOptions = (signal?: AbortSignal) => request<GiftCardOptions>("/gift-cards/options", signal);

export const buyGiftCard = (purchase: GiftCardPurchase) => request<GiftCardPurchaseStarted>("/gift-cards", undefined, purchase);
export const fetchGiftCardPurchase = (reference: string, signal?: AbortSignal) => request<GiftCardPurchaseStatus>(`/gift-cards/purchase/${encodeURIComponent(reference)}`, signal);
export const fetchGiftCardBalance = (code: string) => request<GiftCardBalance>("/gift-cards/balance", undefined, { code });

/** How to reach the shop, from the shop's own settings. A field it has not set is null. */
export interface ShopContact { name: string | null; website: string | null; email: string | null; phone: string | null; instagram: string | null; address: string | null }
export function fetchShopContact(signal?: AbortSignal): Promise<ShopContact> {
    return request<ShopContact>("/shop", signal);
}

/** What a campaign sign-up page sends besides the address. `campaign` is the short name from the link (`/join?c=launch`). */
export interface SignupDetails { firstName: string; lastName: string; phone: string; campaign: string }

/** The mailing list box, and the campaign sign-up page. `website` is the hidden spam trap, as on the contact form. */
export async function subscribeToNews(email: string, website: string, details?: SignupDetails): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/api/v1/storefront/subscribe`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json", "X-Tenant-Id": TENANT_ID },
        body: JSON.stringify({ email, website, ...details }),
    });
    if (response.status === 429) throw new Error("Too many tries. Please try again later.");
    if (response.ok) return;
    // A 400 is not always a bad address: the confirmation email may have failed to send, and that must be said.
    let error: { code?: string; message?: string } | undefined;
    try { error = (await response.json())?.error; } catch { error = undefined; }
    if (error?.code === "VALIDATION_ERROR") throw new Error(details ? "Please check your details and try again." : "Enter a valid email address.");
    throw new Error((response.status === 400 && error?.message) || "We couldn’t add you just now. Please try again.");
}

/** The links in sign-up and unsubscribe emails: each carries a signed token naming the address. */
export const confirmSubscription = (token: string) => request<void>("/subscribe/confirm", undefined, { token });
export const unsubscribeFromNews = (token: string) => request<unknown>("/email/unsubscribe", undefined, { token });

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
