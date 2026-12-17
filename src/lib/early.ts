const KEY = "ometsey-early";

/**
 * The early-access code from a private launch link (`?early=...`). It is kept for the rest of the visit, and the next
 * ones, so the visitor keeps seeing the collection as they browse, put it in the bag and check out. Without a code
 * the shop simply does not list an early-access collection, so a stale code does no harm once the collection is public.
 */
export function earlyAccessCode(): string | null {
    if (typeof window === "undefined") return null;
    try {
        const fromLink = new URLSearchParams(window.location.search).get("early");
        if (fromLink) {
            window.localStorage.setItem(KEY, fromLink);
            return fromLink;
        }
        return window.localStorage.getItem(KEY);
    } catch {
        return null;
    }
}

/** `access` for a shop request, or nothing when the visitor holds no code. */
export function accessParam(): Record<string, string> {
    const code = earlyAccessCode();
    return code ? { access: code } : {};
}
