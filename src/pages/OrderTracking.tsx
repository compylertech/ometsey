import { useState } from "react"
import { Field, OutlineButton, PageShell } from "@/components/Form"
import { ApiError, trackOrder } from "@/lib/api"
import { STEPS, dateOf, pillOf, safeLink, splitName, stepsReached } from "@/lib/account"
import type { OrderStatusResponse } from "@/lib/storefront-types"
import { useContact } from "@/store/contact"

const NOT_FOUND = "We couldn’t find an order with that number and email. Please check them and try again.";

export function OrderTracking() {
    const { email: shopEmail } = useContact();
    const [orderNumber, setOrderNumber] = useState("");
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [order, setOrder] = useState<OrderStatusResponse | null>(null);

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setBusy(true); setError(null); setOrder(null);
        try {
            setOrder(await trackOrder(orderNumber, email));
        } catch (err) {
            const api = err instanceof ApiError ? err : null;
            setError(api?.status === 404 ? NOT_FOUND : api?.code === "TRACK_TOO_MANY_ATTEMPTS" ? api.message : "We couldn’t check that just now. Please try again in a moment.");
        } finally {
            setBusy(false);
        }
    }

    const reached = order ? stepsReached(order) : 0;
    const closed = order?.orderStatus === "CANCELLED" || order?.orderStatus === "REFUNDED";
    const stamps = order ? [dateOf(order.placedAt), "", dateOf(order.shippedAt ?? null), dateOf(order.deliveredAt ?? null)] : [];
    const link = safeLink(order?.trackingUrl);

    return (
        <PageShell title="Order tracking">
            <div className="mx-auto max-w-xl">
                <p className="mb-10 text-center text-[14px] leading-7">
                    To track your order please enter your Order ID and the email you ordered with, then press the “Track” button. Your Order ID is on your receipt and in the confirmation email.
                </p>
                <form className="space-y-6" onSubmit={(e) => void submit(e)}>
                    <Field label="Order ID" required value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} />
                    <Field label="Billing email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                    <div className="text-center"><OutlineButton type="submit" disabled={busy}>{busy ? "Checking…" : "Track"}</OutlineButton></div>
                </form>
                <div aria-live="polite" className="mt-10">
                    {error && (
                        <p role="alert" className="text-center text-[13px] leading-6 text-[#9b2c2c]">
                            {error} Still stuck? Email <a href={`mailto:${shopEmail}`} className="underline">{shopEmail}</a> with your order ID.
                        </p>
                    )}
                    {order && (
                        <div className="border border-black/15 p-6 text-[13px]">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <h2 className="m-0 text-[16px] font-normal">Order {order.orderNumber}</h2>
                                <span className="text-black/60">{pillOf(order).label}</span>
                            </div>
                            {order.placedAt && <p className="mt-1 text-black/60">Placed {dateOf(order.placedAt)}</p>}
                            {closed ? (
                                <p className="mt-5 leading-6">This order was {order.orderStatus === "CANCELLED" ? "cancelled" : "refunded"}. If that isn’t what you expected, please email <a href={`mailto:${shopEmail}`} className="underline">{shopEmail}</a>.</p>
                            ) : (
                                <ol className="mt-6 list-none p-0">
                                    {STEPS.map((s, i) => {
                                        const done = i < reached;
                                        return (
                                            <li key={s} className="relative flex gap-4 pb-5 last:pb-0">
                                                {i < STEPS.length - 1 && <span aria-hidden="true" className={`absolute left-[9px] top-6 h-[calc(100%-24px)] w-px ${i < reached - 1 ? "bg-black" : "bg-black/15"}`} />}
                                                <span aria-hidden="true" className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border ${done ? "border-black bg-black text-white" : "border-black/30 bg-white"}`}>
                                                    {done && <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12l5 5 9-10" /></svg>}
                                                </span>
                                                <div>
                                                    <div className={done ? "font-semibold" : "text-black/50"}>{s}</div>
                                                    <div className="text-[12px] text-black/50">{done ? stamps[i] || "Done" : "Pending"}</div>
                                                    {i === 2 && done && (order.carrier || order.trackingNumber || link) && (
                                                        <div className="mt-1">
                                                            {[order.carrier, order.trackingNumber].filter(Boolean).join(" · ")}
                                                            {link && <>{order.carrier || order.trackingNumber ? " · " : ""}<a href={link} target="_blank" rel="noopener noreferrer" className="underline">Track your parcel</a></>}
                                                        </div>
                                                    )}
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ol>
                            )}
                            {order.items.length > 0 && (
                                <ul className="m-0 mt-6 list-none space-y-1 border-t border-black/10 p-0 pt-4 text-black/70">
                                    {order.items.map((it, n) => {
                                        const { title, size } = splitName(it.name);
                                        return <li key={`${it.sku}-${n}`}>{title}{size ? ` · ${size}` : ""} × {it.quantity}</li>;
                                    })}
                                </ul>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </PageShell>
    );
}
