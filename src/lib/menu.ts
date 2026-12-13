import { useMemo } from "react"
import { CATEGORIES, COLLECTIONS, COLLECTION_TITLES, NAV, type NavLink } from "@/data/catalog"
import { useShop } from "@/store/shop"
import type { StorefrontCollection } from "@/lib/storefront-types"

export interface MenuLink extends NavLink {
    /** A product type with nothing live yet: shown, but not a link. */
    soon?: boolean;
}

export interface Menu {
    /** The named collections for the menu, in the shop's order. */
    collections: NavLink[];
    /** The product types, for the filter pills and the footer. */
    categories: MenuLink[];
    /** Collections pictured on the home page. */
    home: NavLink[];
    /** Addresses the shop keeps out of its menus (and so out of search results). */
    hidden: string[];
    titles: Record<string, string>;
}

const slugOf = (l: NavLink) => l.to.split("/").pop() ?? "";
const link = (c: StorefrontCollection): NavLink => ({ label: c.name, to: `/collections/${c.slug}` });
const inOrder = (list: StorefrontCollection[]) => [...list].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

/**
 * What the shop's collections and product types look like in the menu, the filter pills, the footer and the home page.
 *
 * They come from the shop itself (admin: Products, By collection): which are collections and which are product types,
 * their names and order, and which are shown in the menu or on the home page. Until the shop has marked its lists (a
 * server that sends no `kind`) or while it cannot be reached, the lists in code stand in.
 */
export function buildMenu(live: StorefrontCollection[] | null): Menu {
    const fallback: Menu = {
        collections: NAV.find((n) => n.label === "Collections")?.links ?? [],
        categories: CATEGORIES,
        home: COLLECTIONS.filter((c) => c.slug !== "siso").map((c) => ({ label: c.label, to: `/collections/${c.slug}` })),
        hidden: ["amal-set", "2023-capsule-collection", "modern-retro-2"],
        titles: COLLECTION_TITLES,
    };
    if (!live) return fallback;

    const bySlug = new Map(live.map((c) => [c.slug, c]));
    const marked = live.some((c) => c.kind === "COLLECTION");
    if (!marked) {
        return {
            ...fallback,
            collections: COLLECTIONS.filter((c) => bySlug.has(c.slug)).map((c) => ({ label: c.label, to: `/collections/${c.slug}` })),
            categories: CATEGORIES.map((c) => {
                const hit = bySlug.get(slugOf(c));
                return hit ? { label: hit.name, to: c.to } : { ...c, soon: true };
            }),
            titles: { ...COLLECTION_TITLES, ...Object.fromEntries(live.map((c) => [c.slug, c.name])), ...Object.fromEntries(COLLECTIONS.map((c) => [c.slug, c.label])) },
        };
    }

    const shown = live.filter((c) => c.showInMenu !== false);
    return {
        collections: inOrder(shown.filter((c) => c.kind === "COLLECTION")).map(link),
        categories: inOrder(shown.filter((c) => c.kind !== "COLLECTION")).map(link),
        home: inOrder(shown.filter((c) => c.kind === "COLLECTION" && c.showOnHome !== false)).map(link),
        hidden: live.filter((c) => c.showInMenu === false).map((c) => c.slug),
        titles: { ...COLLECTION_TITLES, ...Object.fromEntries(live.map((c) => [c.slug, c.name])) },
    };
}

export function useMenu(): Menu {
    const live = useShop((s) => s.collections);
    return useMemo(() => buildMenu(live), [live]);
}
