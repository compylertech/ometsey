import type { Popup } from "@/lib/storefront-types";

const DAY = 24 * 60 * 60 * 1000;
/** Pages a shopper is in the middle of something on; a pop-up never interrupts these. */
const QUIET = ["/checkout", "/cart", "/order-status", "/reset-password", "/verify-email", "/pages/my-account", "/admin"];

export const popupKey = (p: Popup) => `${p.id}:${p.version ?? 0}`;

export interface Situation {
    signedIn: boolean;
    pathname: string;
    now: number;
    /** When each pop-up (by popupKey) was last shown in this browser. */
    seen: Record<string, number>;
    /** True once any pop-up has been shown in this browsing session: one per visit is plenty. */
    shownThisSession: boolean;
}

/** The pop-up to show now, or null. The first in the shop's order that suits the shopper and the page. */
export function pickPopup(popups: Popup[], s: Situation): Popup | null {
    if (s.shownThisSession) return null;
    if (QUIET.some((q) => s.pathname === q || s.pathname.startsWith(`${q}/`))) return null;
    return popups.find((p) => {
        if (!p.id || !p.active) return false;
        if (p.audience === "GUESTS" && s.signedIn) return false;
        if (p.audience === "SIGNED_IN" && !s.signedIn) return false;
        if (p.showOn === "HOME" && s.pathname !== "/") return false;
        // Pointless to offer a button to the page the shopper is already on.
        if (p.buttonLink && p.buttonLink.split(/[?#]/)[0] === s.pathname) return false;
        const last = s.seen[popupKey(p)];
        if (last === undefined) return true;
        if (p.frequency === "DAILY") return s.now - last >= DAY;
        if (p.frequency === "WEEKLY") return s.now - last >= 7 * DAY;
        return p.frequency === "SESSION"; // ONCE: never again; SESSION: shownThisSession already limits it
    }) ?? null;
}

const SEEN = "om-popups-seen";
const SESSION = "om-popups-session";

export function readSeen(): Record<string, number> {
    try { return JSON.parse(localStorage.getItem(SEEN) ?? "{}") as Record<string, number>; } catch { return {}; }
}
export function markShown(p: Popup, now = Date.now()) {
    try {
        localStorage.setItem(SEEN, JSON.stringify({ ...readSeen(), [popupKey(p)]: now }));
        sessionStorage.setItem(SESSION, "1");
    } catch { /* private window: it may show again, which is harmless */ }
}
export function shownThisSession(): boolean {
    try { return sessionStorage.getItem(SESSION) === "1"; } catch { return false; }
}
