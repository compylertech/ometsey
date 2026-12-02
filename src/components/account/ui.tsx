import { useEffect, useRef } from "react"
import type { ReactNode } from "react"

export function Label({ id, children }: { id: string; children: ReactNode }) {
    return <label htmlFor={id} className="mb-1.5 block text-[12px] font-medium">{children}</label>;
}

export function FieldError({ id, children }: { id: string; children?: string }) {
    return children ? <p id={id} role="alert" className="mb-0 mt-1 text-[12px] text-[var(--om-danger)]">{children}</p> : null;
}

export function Message({ error, ok }: { error?: string | null; ok?: string | null }) {
    if (error) return <p role="alert" className="m-0 text-[13px] text-[var(--om-danger)]">{error}</p>;
    if (ok) return <p role="status" className="m-0 bg-[var(--om-success-bg)] px-4 py-2.5 text-[13px] text-[var(--om-success-fg)]">{ok}</p>;
    return null;
}

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
    return (
        <section className={`border border-[var(--om-border)] bg-[var(--om-surface)] p-7 ${className}`}>
            {title && <h2 className="eyebrow m-0 mb-5">{title}</h2>}
            {children}
        </section>
    );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
    return (
        <div className="border border-dashed border-[var(--om-border-strong)] p-12 text-center">
            <p className="serif m-0 text-[26px]">{title}</p>
            {children && <p className="mb-0 mt-2 text-[var(--om-ink-soft)]">{children}</p>}
            {action && <div className="mt-6">{action}</div>}
        </div>
    );
}

export function Skeleton({ className = "h-48" }: { className?: string }) {
    return <div className={`animate-pulse bg-[var(--om-surface-muted)] ${className}`} aria-hidden="true" />;
}

/** A switch that reads as a toggle but is a real button, so keyboards and screen readers get it for free. */
export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean }) {
    return (
        <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
            className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${on ? "border-[var(--om-navy)] bg-[var(--om-navy)]" : "border-[var(--om-border-strong)] bg-[var(--om-surface-muted)]"}`}>
            <span aria-hidden="true" className={`absolute top-0.5 size-[18px] rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
        </button>
    );
}

/**
 * A side panel on wide screens and a full-screen sheet on phones. Escape or the dim backdrop closes it,
 * focus moves in when it opens and goes back to where it was when it closes, and the page behind stays put.
 */
export function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
    const panel = useRef<HTMLDivElement>(null);
    // The close handler is read through a ref, so a parent re-rendering never re-runs the effect and pulls focus back to the top.
    const close = useRef(onClose);
    close.current = onClose;
    useEffect(() => {
        if (!open) return;
        const before = document.activeElement as HTMLElement | null;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        panel.current?.querySelector<HTMLElement>("input,select,textarea,button")?.focus();
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") close.current();
            if (e.key !== "Tab" || !panel.current) return;
            const items = [...panel.current.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)")];
            if (!items.length) return;
            const first = items[0], last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        };
        document.addEventListener("keydown", onKey);
        return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; before?.focus?.(); };
    }, [open]);
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex justify-end">
            <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />
            <div ref={panel} role="dialog" aria-modal="true" aria-label={title} className="acct relative flex h-full w-full flex-col overflow-y-auto bg-[var(--om-bg)] sm:max-w-[520px]" style={{ minHeight: 0 }}>
                <div className="flex items-center justify-between border-b border-[var(--om-border)] px-7 py-5">
                    <h2 className="serif m-0 text-[28px] font-normal">{title}</h2>
                    <button onClick={onClose} aria-label="Close" className="grid size-11 place-items-center"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
                </div>
                <div className="flex-1 px-7 py-6">{children}</div>
            </div>
        </div>
    );
}
