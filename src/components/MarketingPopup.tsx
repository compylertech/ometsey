import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { PopupCard } from "@/components/PopupCard";
import { fetchPopups } from "@/lib/api";
import { markShown, pickPopup, readSeen, shownThisSession } from "@/lib/popups";
import { isPreviewFrame } from "@/lib/preview";
import type { Popup } from "@/lib/storefront-types";
import { useCustomer } from "@/store/customer";

/**
 * Shows the shop's marketing pop-up: after a short delay, to the shoppers and on the pages the shop chose, and no more
 * often than it chose. Never more than one per visit, and never over checkout or the account. What it shows, who it is
 * for and how often are all set in the admin (Pop-ups).
 */
export function MarketingPopup() {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const signedIn = useCustomer((c) => !!c.session);
    const [popups, setPopups] = useState<Popup[] | null>(null);
    const [open, setOpen] = useState<Popup | null>(null);
    const opener = useRef<Element | null>(null);

    useEffect(() => {
        const ctl = new AbortController();
        fetchPopups(ctl.signal).then(setPopups, () => setPopups([]));
        return () => ctl.abort();
    }, []);

    // Pick when the page or sign-in state changes; a timer so it never greets the shopper before the page has settled.
    useEffect(() => {
        if (!popups?.length || open || isPreviewFrame()) return;
        const next = pickPopup(popups, { signedIn, pathname, now: Date.now(), seen: readSeen(), shownThisSession: shownThisSession() });
        if (!next) return;
        const timer = window.setTimeout(() => {
            // Check again: the shopper may have opened another pop-up's page or been shown one meanwhile.
            if (shownThisSession()) return;
            opener.current = document.activeElement;
            markShown(next);
            setOpen(next);
        }, Math.max(0, next.delaySeconds) * 1000);
        return () => window.clearTimeout(timer);
    }, [popups, signedIn, pathname, open]);

    const close = () => { setOpen(null); (opener.current as HTMLElement | null)?.focus?.(); };

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
        window.addEventListener("keydown", onKey);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        document.querySelector<HTMLElement>("[data-popup-close]")?.focus();
        return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; };
    }, [open]);

    if (!open) return null;
    return (
        <div className="fixed inset-0 z-[90] grid place-items-center overflow-y-auto bg-black/45 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
            <div role="dialog" aria-modal="true" aria-label={open.title || open.headline || "Offer"} className="my-auto w-full max-w-[440px]">
                <PopupCard popup={open} onClose={close} onAction={(e) => {
                    const link = open.buttonLink ?? "";
                    // A link within the site goes through the router, so the page doesn't reload.
                    if (link.startsWith("/") && !e.metaKey && !e.ctrlKey) { e.preventDefault(); close(); navigate(link); }
                }} />
            </div>
        </div>
    );
}
