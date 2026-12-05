import { useMemo } from "react"
import { CATEGORIES, COLLECTIONS, COLLECTION_TITLES, NAV, type NavLink } from "@/data/catalog"
import { useShop } from "@/store/shop"
import type { StorefrontCollection } from "@/lib/storefront-types"

export interface MenuLink extends NavLink {
    /** A product type with nothing live yet: shown, but not a link. */
    soon?: boolean;
}

/**
 * The backend holds collections and product types as one flat list. Which are shown as collections, their order and
 * their names are the site's own (COLLECTIONS); what is live comes from the backend.
 */
const slugOf = (l: NavLink) => l.to.split("/").pop() ?? "";

export interface Menu {
    collections: NavLink[];
    categories: MenuLink[];
    titles: Record<string, string>;
}

export function buildMenu(live: StorefrontCollection[] | null): Menu {
    // Until the backend answers (or when it can't), the lists in code stand in.
    if (!live) return { collections: NAV.find((n) => n.label === "Collections")?.links ?? [], categories: CATEGORIES, titles: COLLECTION_TITLES };
    const bySlug = new Map(live.map((c) => [c.slug, c]));
    return {
        collections: COLLECTIONS.filter((c) => bySlug.has(c.slug)).map((c) => ({ label: c.label, to: `/collections/${c.slug}` })),
        categories: CATEGORIES.map((c) => {
            const hit = bySlug.get(slugOf(c));
            return hit ? { label: hit.name, to: c.to } : { ...c, soon: true };
        }),
        titles: { ...COLLECTION_TITLES, ...Object.fromEntries(live.map((c) => [c.slug, c.name])), ...Object.fromEntries(COLLECTIONS.map((c) => [c.slug, c.label])) },
    };
}

export function useMenu(): Menu {
    const live = useShop((s) => s.collections);
    return useMemo(() => buildMenu(live), [live]);
}
