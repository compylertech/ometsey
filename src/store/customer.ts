import { create } from "zustand"
import { persist } from "zustand/middleware"
import * as api from "@/lib/customer-api"

interface CustomerState {
    session: api.Session | null;
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (input: Parameters<typeof api.register>[0]) => Promise<void>;
    signOut: () => void;
    /** Saves the customer's own name and phone, and keeps the saved session in step with them. */
    saveProfile: (fields: { firstName: string; lastName: string; phoneNumber: string; dateOfBirth?: string }) => Promise<void>;
    /** Changes the password, then signs in again with it: a password change can end the old tokens. */
    changePassword: (current: string, next: string) => Promise<void>;
    /** A token that is good right now, refreshing it first when it is about to lapse. null when signed out. */
    token: () => Promise<string | null>;
}

let refreshing: Promise<string | null> | null = null;

export const useCustomer = create<CustomerState>()(persist((set, get) => ({
    session: null,
    signIn: async (email, password) => { set({ session: await api.login(email, password) }); },
    signUp: async (input) => { set({ session: await api.register(input) }); },
    signOut: () => {
        const s = get().session;
        set({ session: null });
        if (s) void api.logout(s.accessToken, s.refreshToken).catch(() => undefined);
    },
    saveProfile: async (fields) => {
        const s = get().session;
        const token = await get().token();
        if (!s || !token) throw new api.SessionExpired("Please sign in again.");
        const user = await api.updateProfile(token, s.user.id, fields);
        const now = get().session;
        if (now) set({ session: { ...now, user: { ...now.user, ...user, firstName: user.firstName ?? fields.firstName, lastName: user.lastName ?? fields.lastName, phoneNumber: user.phoneNumber ?? fields.phoneNumber } } });
    },
    changePassword: async (current, next) => {
        const s = get().session;
        const token = await get().token();
        if (!s || !token) throw new api.SessionExpired("Please sign in again.");
        await api.changePassword(token, s.user.id, { currentPassword: current, newPassword: next, confirmPassword: next });
        try { set({ session: await api.login(s.user.email, next) }); } catch { set({ session: null }); }
    },
    token: async () => {
        const s = get().session;
        if (!s) return null;
        if (s.expiresAt - Date.now() > 60_000) return s.accessToken;
        // One refresh at a time, so a page that asks twice does not burn the refresh token.
        refreshing ??= api.refresh(s.refreshToken)
            .then((next) => { set({ session: next }); return next.accessToken; })
            .catch(() => { set({ session: null }); return null; })
            .finally(() => { refreshing = null; });
        return refreshing;
    },
}), { name: "ometsey-customer", partialize: (s) => ({ session: s.session }) }))
