import { API_BASE_URL, TENANT_ID } from "@/config";
import type { OrderStatusResponse } from "@/lib/storefront-types";

export interface CustomerUser { id: string; firstName: string; lastName: string; email: string; phoneNumber?: string | null }
export interface Session { accessToken: string; refreshToken: string; expiresAt: number; user: CustomerUser }

/** Raised when the server says the token is no longer good, so the caller can sign the customer out. */
export class SessionExpired extends Error {}

/** A refusal from the server: `code` is what to branch on, `message` is safe to show, `details` maps field to message. */
export class ApiError extends Error {
    constructor(message: string, readonly code: string | null, readonly details: Record<string, string> | null, readonly status: number) { super(message); }
}

async function call<T>(path: string, init: { method?: string; body?: unknown; token?: string; query?: Record<string, string> } = {}): Promise<T> {
    const qs = init.query ? `?${new URLSearchParams(init.query)}` : "";
    const response = await fetch(`${API_BASE_URL}${path}${qs}`, {
        method: init.method ?? (init.body === undefined ? "GET" : "POST"),
        headers: {
            Accept: "application/json", "X-Tenant-Id": TENANT_ID,
            ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
            ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
        },
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    const raw = await response.text();
    let answer: { data?: T; error?: { message?: string; code?: string; details?: Record<string, string> | null }; message?: string } | null = null;
    try { answer = raw ? JSON.parse(raw) : null; } catch { answer = null; }
    if (response.status === 401) throw new SessionExpired(answer?.error?.message ?? "Please sign in again.");
    if (!response.ok) throw new ApiError(answer?.error?.message ?? answer?.message ?? `Request failed (${response.status})`, answer?.error?.code ?? null, answer?.error?.details ?? null, response.status);
    return (answer && "data" in answer ? answer.data : answer) as T;
}

interface LoginData { accessToken: string; refreshToken: string; expiresIn: number; user: CustomerUser }
const toSession = (d: LoginData): Session => ({ accessToken: d.accessToken, refreshToken: d.refreshToken, expiresAt: Date.now() + d.expiresIn * 1000, user: d.user });

export async function login(email: string, password: string): Promise<Session> {
    return toSession(await call<LoginData>("/api/v1/auth/login", { body: { email, password, rememberMe: true } }));
}

/** Creates the account, then signs in with the same details so the customer lands signed in. */
export async function register(input: { firstName: string; lastName: string; email: string; password: string; phone?: string }): Promise<Session> {
    await call("/api/v1/auth/sign-up", { body: { firstName: input.firstName, lastName: input.lastName, email: input.email, password: input.password, phoneNumber: input.phone || undefined, createBillingAccount: false } });
    return login(input.email, input.password);
}

export async function refresh(refreshToken: string): Promise<Session> {
    return toSession(await call<LoginData>("/api/v1/auth/refresh", { body: { refreshToken } }));
}

export function logout(token: string, refreshToken: string): Promise<unknown> {
    return call("/api/v1/auth/logout", { token, body: { refreshToken } });
}

export function requestPasswordReset(email: string): Promise<unknown> {
    return call("/api/v1/credentials/forgot-password", { method: "POST", query: { email } });
}

export function fetchMyOrders(token: string): Promise<OrderStatusResponse[]> {
    return call<OrderStatusResponse[]>("/api/v1/customer/orders", { token });
}

/** Updates the customer's own name and phone. Email is deliberately not changeable here. */
export function updateProfile(token: string, userId: string, fields: { firstName: string; lastName: string; phoneNumber: string; dateOfBirth?: string }): Promise<CustomerUser> {
    return call<CustomerUser>(`/api/v1/users/${encodeURIComponent(userId)}`, { method: "PUT", token, body: fields });
}

export interface Me extends CustomerUser { dateOfBirth?: string | null }
export const fetchMe = (token: string) => call<Me>("/api/v1/users/me", { token });

export function changePassword(token: string, userId: string, input: { currentPassword: string; newPassword: string; confirmPassword: string }): Promise<unknown> {
    return call(`/api/v1/credentials/user/${encodeURIComponent(userId)}/change-password`, { method: "POST", token, body: input });
}

// ---- Addresses -------------------------------------------------------------------------------

export type AddressType = "HOME" | "WORK" | "BILLING" | "SHIPPING" | "OTHER";
export interface SavedAddress {
    id: string; label: string | null; recipientName: string | null; recipientPhone: string | null;
    address1: string; address2: string | null; landmark: string | null; city: string; region: string | null; postalCode: string | null;
    country: string; countryName: string | null; addressType: AddressType; defaultShipping: boolean; defaultBilling: boolean;
}
export type AddressInput = Omit<SavedAddress, "id" | "countryName">;

export const listAddresses = (token: string) => call<SavedAddress[]>("/api/v1/customer/addresses", { token });
export const createAddress = (token: string, a: AddressInput) => call<SavedAddress>("/api/v1/customer/addresses", { token, body: a });
export const updateAddress = (token: string, id: string, a: AddressInput) => call<SavedAddress>(`/api/v1/customer/addresses/${encodeURIComponent(id)}`, { method: "PUT", token, body: a });
export const deleteAddress = (token: string, id: string) => call<null>(`/api/v1/customer/addresses/${encodeURIComponent(id)}`, { method: "DELETE", token });
export const makeDefaultShipping = (token: string, id: string) => call<SavedAddress>(`/api/v1/customer/addresses/${encodeURIComponent(id)}/default-shipping`, { method: "PUT", token });

// ---- Measurements, usual size, communication --------------------------------------------------

export const MEASURES = ["bust", "waist", "hips", "shoulderWidth", "armLength", "height"] as const;
export type Measure = (typeof MEASURES)[number];
export type Measurements = Partial<Record<Measure, number | null>>;
export interface Preferences {
    usualSize: string | null; suggestedSize: string | null;
    measurements: Measurements | null; measurementsUpdatedAt: string | null;
    communication: { email: boolean; sms: boolean };
}

export const fetchPreferences = (token: string) => call<Preferences>("/api/v1/customer/preferences", { token });
export const setUsualSize = (token: string, size: string) => call<Preferences>("/api/v1/customer/preferences/usual-size", { method: "PUT", token, body: { size } });
export const clearUsualSize = (token: string) => call<Preferences>("/api/v1/customer/preferences/usual-size", { method: "DELETE", token });
export const saveMeasurements = (token: string, m: Measurements) => call<Preferences>("/api/v1/customer/preferences/measurements", { method: "PUT", token, body: m });
export const clearMeasurements = (token: string) => call<Preferences>("/api/v1/customer/preferences/measurements", { method: "DELETE", token });
export const saveCommunication = (token: string, c: Partial<Preferences["communication"]>) => call<Preferences>("/api/v1/customer/preferences/communication", { method: "PUT", token, body: c });

export interface SizeGuide {
    unit: string; columns: string[];
    rows: { size: string; measurements: Record<string, { min: number; max: number } | undefined> }[];
}
/** Public: the table under the measurements form. */
export const fetchSizeGuide = () => call<SizeGuide>("/api/v1/storefront/size-guide");

// ---- Wishlist ---------------------------------------------------------------------------------

export const fetchFavoriteSlugs = (token: string) => call<string[]>("/api/v1/customer/favorites/slugs", { token });
export const addFavorite = (token: string, slug: string) => call<null>(`/api/v1/customer/favorites/${encodeURIComponent(slug)}`, { method: "PUT", token });
export const removeFavorite = (token: string, slug: string) => call<null>(`/api/v1/customer/favorites/${encodeURIComponent(slug)}`, { method: "DELETE", token });

// ---- Returns, exchanges and alterations ---------------------------------------------------------

export type ReturnType = "RETURN" | "EXCHANGE" | "ALTERATION";
export type ReturnStatus = "REQUESTED" | "APPROVED" | "REJECTED" | "RECEIVED" | "REFUNDED" | "CANCELLED";
export interface ReturnReason { id: string; code: string; label: string; description: string | null }
export interface Eligibility {
    orderNumber: string; returnable: boolean; alterable: boolean; reason: string | null;
    deliveredAt: string | null; returnWindowEndsAt: string | null; alterationWindowEndsAt: string | null;
    items: { orderItemId: string; sku: string; name: string; size: string | null; orderedQuantity: number; availableQuantity: number }[];
}
export interface ReturnRequest {
    returnNumber: string; orderNumber: string; type: ReturnType; status: ReturnStatus; reasonLabel: string | null; notes: string | null;
    requestedAt: string; approvedAt: string | null; receivedAt: string | null; refundedAt: string | null; refundAmount: number; currency: string;
    items: { orderItemId: string; sku: string; name: string; quantity: number; condition: string | null }[];
    timeline: { status: ReturnStatus; at: string }[];
}
export interface ReturnInput {
    orderNumber: string; type: ReturnType; reasonId?: string; notes?: string;
    items: { orderItemId: string; quantity: number; condition?: string }[];
}

export const fetchReturnReasons = (token: string) => call<ReturnReason[]>("/api/v1/customer/returns/reasons", { token });
export const fetchEligibility = (token: string, orderNumber: string) => call<Eligibility>(`/api/v1/customer/returns/eligibility/${encodeURIComponent(orderNumber)}`, { token });
export const fetchReturns = (token: string) => call<ReturnRequest[]>("/api/v1/customer/returns", { token });
export const fileReturn = (token: string, input: ReturnInput) => call<ReturnRequest>("/api/v1/customer/returns", { token, body: input });
export const cancelReturn = (token: string, returnNumber: string) => call<ReturnRequest>(`/api/v1/customer/returns/${encodeURIComponent(returnNumber)}/cancel`, { method: "POST", token });

/** The invoice PDF needs the bearer token, so it is fetched as a blob and saved from the browser. */
export async function downloadInvoice(token: string, orderNumber: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/api/v1/customer/orders/${encodeURIComponent(orderNumber)}/invoice`, {
        headers: { "X-Tenant-Id": TENANT_ID, Authorization: `Bearer ${token}` },
    });
    if (response.status === 401) throw new SessionExpired("Please sign in again.");
    if (!response.ok) {
        let message = "The invoice isn’t available right now.";
        try { message = (await response.json())?.error?.message ?? message; } catch { /* keep the default */ }
        throw new ApiError(message, null, null, response.status);
    }
    const url = URL.createObjectURL(await response.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = `invoice-${orderNumber}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// ---- Links in emails ---------------------------------------------------------------------------

/** Whether a reset link's token can still be used. Checked first so an old link is explained before anyone types a password. */
export async function isResetTokenValid(token: string): Promise<boolean> {
    return (await call<{ valid: boolean }>("/api/v1/credentials/reset-password", { query: { token } })).valid === true;
}

export function resetPassword(token: string, newPassword: string): Promise<unknown> {
    return call("/api/v1/credentials/reset-password", { body: { resetToken: token, newPassword, confirmPassword: newPassword } });
}

export async function verifyEmail(token: string): Promise<boolean> {
    return (await call<{ verified: boolean }>("/api/v1/credentials/verify-email", { method: "POST", query: { token, tenant: TENANT_ID } })).verified === true;
}
