import { useEffect, useState } from "react";
import { fetchPage } from "@/lib/api";
import type { ListItem, StructuredDef } from "@/lib/page-defaults";
import type { SavedPage } from "@/lib/storefront-types";

const cache = new Map<string, SavedPage | null>();

/**
 * The shop's own version of a written page. undefined while it is being read, null when the shop has not edited the page
 * (or it could not be read), so the page shows its built-in text.
 */
export function useSavedPage(slug: string): SavedPage | null | undefined {
    const [page, setPage] = useState<SavedPage | null | undefined>(() => (cache.has(slug) ? cache.get(slug) : undefined));
    useEffect(() => {
        if (cache.has(slug)) { setPage(cache.get(slug)); return; }
        const ctl = new AbortController();
        fetchPage(slug, ctl.signal).then(
            (p) => { cache.set(slug, p); setPage(p); },
            () => { if (!ctl.signal.aborted) setPage(null); },
        );
        return () => ctl.abort();
    }, [slug]);
    return page;
}

export interface Structured {
    /** A field's text or picture address: the shop's saved value (even if emptied) or the built-in one. */
    text: (key: string) => string;
    list: (key: string) => ListItem[];
}

/**
 * The content of a fixed-layout page (About, Partnerships): each field is the shop's saved value once it has saved the
 * page, and the built-in value until then. undefined while it is being read.
 */
export function useStructuredPage(def: StructuredDef): Structured | undefined {
    const saved = useSavedPage(def.slug);
    if (saved === undefined) return undefined;
    return {
        text: (key) => (saved?.fields && key in saved.fields ? saved.fields[key] : def.fields[key] ?? ""),
        list: (key) => (saved?.lists && key in saved.lists ? saved.lists[key] : def.lists[key] ?? []),
    };
}
