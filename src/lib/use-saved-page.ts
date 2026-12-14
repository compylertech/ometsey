import { useEffect, useState } from "react";
import { fetchPage } from "@/lib/api";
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
