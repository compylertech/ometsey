import { create } from "zustand"
import { persist } from "zustand/middleware"
import { addFavorite, fetchFavoriteSlugs, removeFavorite } from "@/lib/customer-api"
import { useCustomer } from "@/store/customer"

interface WishlistState {
    handles: string[];
    toggle: (handle: string) => void;
    /** Signed in: bring this device and the account together. Hearts made as a guest are kept and saved to the account. */
    pull: () => Promise<void>;
}

const without = (list: string[], handle: string) => list.filter((h) => h !== handle);

/**
 * The wishlist. Guests keep it on this device; once signed in it lives on the account, so it follows
 * the customer to any device. Changes show at once and are undone if the server refuses them.
 */
export const useWishlist = create<WishlistState>()(persist((set, get) => ({
    handles: [],
    toggle: (handle) => {
        const adding = !get().handles.includes(handle);
        set((s) => ({ handles: adding ? [...s.handles, handle] : without(s.handles, handle) }));
        if (!useCustomer.getState().session) return;
        void (async () => {
            try {
                const token = await useCustomer.getState().token();
                if (!token) return;
                await (adding ? addFavorite(token, handle) : removeFavorite(token, handle));
            } catch {
                set((s) => ({ handles: adding ? without(s.handles, handle) : s.handles.includes(handle) ? s.handles : [...s.handles, handle] }));
            }
        })();
    },
    pull: async () => {
        const token = await useCustomer.getState().token();
        if (!token) return;
        try {
            const saved = await fetchFavoriteSlugs(token);
            const local = get().handles.filter((h) => !saved.includes(h));
            // Anything hearted before signing in goes up to the account; one the shop no longer sells is dropped.
            const kept = (await Promise.all(local.map((h) => addFavorite(token, h).then(() => h, () => null)))).filter((h): h is string => !!h);
            set({ handles: [...kept, ...saved] });
        } catch { /* keep what is on this device until the next try */ }
    },
}), { name: "ometsey-wishlist" }))

// Signing in loads the account's wishlist; signing out clears it, since it belongs to the person who was signed in.
let wasSignedIn = !!useCustomer.getState().session;
if (wasSignedIn) void useWishlist.getState().pull();
useCustomer.subscribe((s) => {
    const now = !!s.session;
    if (now && !wasSignedIn) void useWishlist.getState().pull();
    if (!now && wasSignedIn) useWishlist.setState({ handles: [] });
    wasSignedIn = now;
});
