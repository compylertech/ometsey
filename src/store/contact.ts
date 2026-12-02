import { create } from "zustand"
import { STORE } from "@/data/catalog"
import { fetchShopContact } from "@/lib/api"

interface Contact { phone: string; email: string; address: string; instagram: string | null }

interface ContactState extends Contact {
    loaded: boolean;
    load: () => Promise<void>;
}

/**
 * How customers reach the shop. Starts from the details written into the site, and is replaced by the shop's own
 * settings from the backend as soon as they arrive, so a change there shows up without a new release. A field the
 * shop has not set keeps the built-in value, and an unreachable backend leaves everything as it was.
 */
export const useContact = create<ContactState>()((set, get) => ({
    phone: STORE.phone, email: STORE.email, address: STORE.address, instagram: null, loaded: false,
    load: async () => {
        if (get().loaded) return;
        set({ loaded: true });
        try {
            const shop = await fetchShopContact();
            set((s) => ({ phone: shop.phone || s.phone, email: shop.email || s.email, address: shop.address || s.address, instagram: shop.instagram || s.instagram }));
        } catch { /* the built-in details stay */ }
    },
}))
