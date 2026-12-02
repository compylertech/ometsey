import { API_BASE_URL, TENANT_ID } from "@/config";
import type { OrderStatusResponse } from "@/lib/storefront-types";

export interface CustomerUser { id: string; firstName: string; lastName: string; email: string; phoneNumber?: string | null }
export interface Session { accessToken: string; refreshToken: string; expiresAt: number; user: CustomerUser }

/** Raised when the server says the token is no longer good, so the caller can sign the customer out. */
export class SessionExpired extends Error {}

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
    let answer: { data?: T; error?: { message?: string }; message?: string } | null = null;
    try { answer = raw ? JSON.parse(raw) : null; } catch { answer = null; }
    if (response.status === 401) throw new SessionExpired(answer?.error?.message ?? "Please sign in again.");
    if (!response.ok) throw new Error(answer?.error?.message ?? answer?.message ?? `Request failed (${response.status})`);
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
export function updateProfile(token: string, userId: string, fields: { firstName: string; lastName: string; phoneNumber: string }): Promise<CustomerUser> {
    return call<CustomerUser>(`/api/v1/users/${encodeURIComponent(userId)}`, { method: "PUT", token, body: fields });
}

export function changePassword(token: string, userId: string, input: { currentPassword: string; newPassword: string; confirmPassword: string }): Promise<unknown> {
    return call(`/api/v1/credentials/user/${encodeURIComponent(userId)}/change-password`, { method: "POST", token, body: input });
}
