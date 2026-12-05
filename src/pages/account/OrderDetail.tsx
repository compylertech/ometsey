import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { ReturnFlow } from "@/components/account/ReturnFlow"
import { Message } from "@/components/account/ui"
import { downloadInvoice } from "@/lib/customer-api"
import { useApi } from "@/lib/use-api"
import { useContact } from "@/store/contact"
import { StatusPill } from "@/components/account/OrderCard"
import { useOrders } from "@/components/account/AccountLayout"
import { ACCOUNT, STEPS, dateOf, dateTimeOf, productOfSku, safeLink, splitName, stepsReached } from "@/lib/account"
import { useCart } from "@/store/cart"
import { useMoney } from "@/store/market"
import { useProducts } from "@/store/shop"

const STAMPS = ["Order placed", "Payment confirmed", "Shipped", "Delivered"];

/** One order in full: where it is now, what is in it and what it cost. */
export function OrderDetail() {
    const { orderNumber } = useParams();
    const { orders, error } = useOrders();
    const { fmt } = useMoney();
    const products = useProducts();
    const add = useCart((c) => c.add);
    const order = orders?.find((o) => o.orderNumber === orderNumber);
    const api = useApi();
    const contact = useContact();
    const [returning, setReturning] = useState(false);
    const [filed, setFiled] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [invoiceError, setInvoiceError] = useState<string | null>(null);
    async function invoice() {
        if (!order) return;
        setSaving(true); setInvoiceError(null);
        try { await api((t) => downloadInvoice(t, order.orderNumber)); } catch (e) { setInvoiceError((e as Error).message); } finally { setSaving(false); }
    }

    if (error) return <p role="alert">We couldn’t load this order. {error}</p>;
    if (!orders) return <div className="h-72 animate-pulse bg-[var(--om-surface-muted)]" aria-hidden="true" />;
    if (!order) {
        return (
            <div className="border border-dashed border-[var(--om-border-strong)] p-12 text-center">
                <p className="serif m-0 text-[26px]">Order not found</p>
                <p className="mb-6 mt-2 text-[var(--om-ink-soft)]">We couldn’t find that order on your account.</p>
                <Link to={ACCOUNT} className="btn-solid">Back to orders</Link>
            </div>
        );
    }
    const reached = stepsReached(order);
    const count = order.items.reduce((n, i) => n + i.quantity, 0);
    const stamps = [dateTimeOf(order.placedAt), dateTimeOf(order.paidAt), dateTimeOf(order.shippedAt), dateTimeOf(order.deliveredAt)];
    const closed = order.orderStatus === "CANCELLED" || order.orderStatus === "REFUNDED";

    return (
        <div className="flex flex-col gap-8">
            <nav aria-label="Breadcrumb" className="text-[12px] text-[var(--om-muted)]">
                <Link to={ACCOUNT} className="underline">My account</Link> / Order
            </nav>
            <div className="flex flex-wrap items-end justify-between gap-6">
                <div>
                    <p className="eyebrow m-0">Order</p>
                    <h1 className="serif m-0 text-[36px] font-normal leading-tight md:text-[40px]">{order.orderNumber}</h1>
                    <p className="m-0 mt-1 text-[var(--om-ink-soft)]">Placed {dateOf(order.placedAt)} · {count} item{count === 1 ? "" : "s"}</p>
                </div>
                <div className="flex flex-wrap gap-3">
                    {order.paid && <button onClick={() => void invoice()} disabled={saving} className="btn-line">{saving ? "Preparing…" : "Download invoice"}</button>}
                    <a href={`mailto:${contact.email}?subject=${encodeURIComponent(`Order ${order.orderNumber}`)}`} className="btn-solid">Contact client care</a>
                </div>
            </div>
            {invoiceError && <div aria-live="polite"><Message error={invoiceError} /></div>}

            <div className="flex flex-wrap gap-8">
                <div className="flex min-w-0 flex-[3_1_380px] flex-col gap-8">
                    <section className="border border-[var(--om-border)] bg-[var(--om-surface)] p-7">
                        <div className="mb-6 flex items-center justify-between gap-4"><h2 className="eyebrow m-0">Order status</h2><StatusPill order={order} /></div>
                        {!order.paid && order.paymentStatus === "RECONCILIATION_NEEDED" ? <p className="m-0 text-[var(--om-ink-soft)]">Your payment arrived, but the gift card part could not be taken. We will be in touch. Please do not pay again.</p> : closed ? <p className="m-0 text-[var(--om-ink-soft)]">This order was {order.orderStatus === "CANCELLED" ? "cancelled" : "refunded"}. If that isn’t what you expected, please contact us.</p> : (
                            <>
                                <ol className="m-0 list-none p-0">
                                    {STAMPS.map((s, i) => {
                                        const done = i < reached;
                                        return (
                                            <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
                                                {i < STAMPS.length - 1 && <span aria-hidden="true" className={`absolute left-[9px] top-6 h-[calc(100%-24px)] w-px ${i < reached - 1 ? "bg-[var(--om-navy)]" : "bg-[var(--om-border)]"}`} />}
                                                <span aria-hidden="true" className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border ${done ? "border-[var(--om-navy)] bg-[var(--om-navy)] text-white" : "border-[var(--om-border-strong)] bg-white"}`}>
                                                    {done && <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12l5 5 9-10" /></svg>}
                                                </span>
                                                <div>
                                                    <div className={done ? "font-semibold" : "text-[var(--om-muted)]"}>{STEPS[i]}</div>
                                                    <div className="text-[12px] text-[var(--om-muted)]">{done ? stamps[i] || "Done" : "Pending"}</div>
                                                    {i === 2 && done && (order.carrier || order.trackingNumber) && (
                                                        <div className="mt-1 text-[13px]">
                                                            {[order.carrier, order.trackingNumber].filter(Boolean).join(" · ")}
                                                            {safeLink(order.trackingUrl) && <> · <a href={safeLink(order.trackingUrl)!} target="_blank" rel="noopener noreferrer" className="underline">Track your parcel</a></>}
                                                        </div>
                                                    )}
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ol>
                            </>
                        )}
                    </section>

                    <section className="border border-[var(--om-border)] bg-[var(--om-surface)]">
                        <h2 className="eyebrow m-0 border-b border-[var(--om-border)] px-7 py-5">Items</h2>
                        <div className="divide-y divide-[var(--om-border)]">
                            {order.items.map((i, n) => {
                                const { title, size } = splitName(i.name);
                                // The backend says what each line is; the older guess from the SKU only fills in when it doesn't.
                                const product = (i.productSlug ? products.find((p) => p.handle === i.productSlug) : undefined) ?? productOfSku(i.sku, products);
                                const photo = i.image || product?.images[0];
                                const buySize = (i.size || size || "").replace(/^UK\s*/i, "");
                                const gone = i.available === false || (!!i.productSlug && !product);
                                return (
                                    <div key={`${i.sku}-${n}`} className="flex flex-wrap items-center gap-5 px-7 py-5">
                                        {photo ? <img src={photo} alt={title} className="h-[104px] w-20 object-cover" loading="lazy" /> : <div className="h-[104px] w-20 bg-[var(--om-surface-muted)]" aria-hidden="true" />}
                                        <div className="flex-[1_1_200px]">
                                            <div className="serif text-[22px] leading-tight">{title}</div>
                                            <div className="text-[var(--om-muted)]">{size ? `${size} · ` : ""}Qty {i.quantity}</div>
                                            {product && buySize && (gone
                                                ? <span className="mt-1 block text-[12px] text-[var(--om-muted)]">No longer available</span>
                                                : <button className="mt-1 text-[12px] underline" onClick={() => add(product.handle, buySize)}>Buy again</button>)}
                                        </div>
                                        <div className="font-semibold">{fmt(i.totalPrice, order.currency)}</div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                </div>

                <aside className="flex min-w-0 flex-[2_1_280px] flex-col gap-8">
                    <section className="border border-[var(--om-border)] bg-[var(--om-surface)] p-7">
                        <h2 className="eyebrow m-0 mb-4">Summary</h2>
                        <dl className="m-0 grid grid-cols-[1fr_auto] gap-y-2">
                            <dt>Subtotal</dt><dd className="m-0 text-right">{fmt(order.subtotal, order.currency)}</dd>
                            <dt>Delivery</dt><dd className="m-0 text-right">{order.shippingTotal > 0 ? fmt(order.shippingTotal, order.currency) : "Free"}</dd>
                            {order.discountTotal > 0 && <><dt>Discount</dt><dd className="m-0 text-right">−{fmt(order.discountTotal, order.currency)}</dd></>}
                            {order.taxTotal > 0 && <><dt>Tax</dt><dd className="m-0 text-right">{fmt(order.taxTotal, order.currency)}</dd></>}
                            <dt className="mt-2 border-t border-[var(--om-border)] pt-3 font-semibold">{order.paid && !order.giftCardAmount ? "Total paid" : "Total"}</dt>
                            <dd className="m-0 mt-2 border-t border-[var(--om-border)] pt-3 text-right font-semibold">{fmt(order.grandTotal, order.currency)}</dd>
                            {!!order.giftCardAmount && <><dt>Gift card</dt><dd className="m-0 text-right">−{fmt(order.giftCardAmount, order.currency)}</dd></>}
                        </dl>
                        {order.settlementCurrency && order.settlementCurrency !== order.currency && !!order.settlementAmount && (
                            <p className="m-0 mt-3 text-[12px] text-[var(--om-muted)]">Charged as {fmt(order.settlementAmount, order.settlementCurrency)}.</p>
                        )}
                    </section>
                    {(order.shipToName || order.shipToAddress || order.shipToCity) && (
                        <section className="border border-[var(--om-border)] bg-[var(--om-surface)] p-7">
                            <h2 className="eyebrow m-0 mb-3">Delivery</h2>
                            <address className="m-0 not-italic leading-6">
                                {order.shipToName && <div className="font-medium">{order.shipToName}</div>}
                                {order.shipToAddress && <div>{order.shipToAddress}</div>}
                                {[order.shipToCity, order.shipToRegion].filter(Boolean).length > 0 && <div>{[order.shipToCity, order.shipToRegion].filter(Boolean).join(", ")}</div>}
                                {order.shipToCountry && <div>{order.shipToCountry}</div>}
                                {order.shipToPhoneMasked && <div className="text-[var(--om-muted)]">{order.shipToPhoneMasked}</div>}
                            </address>
                        </section>
                    )}
                    {order.paid && (order.paymentMethod || order.paidAt) && (
                        <section className="border border-[var(--om-border)] bg-[var(--om-surface)] p-7">
                            <h2 className="eyebrow m-0 mb-3">Payment</h2>
                            {order.paymentMethod && <div>{order.paymentMethod}</div>}
                            {order.paidAt && <div className="text-[var(--om-muted)]">Paid {dateOf(order.paidAt)}</div>}
                        </section>
                    )}
                    <section className="border border-[var(--om-border)] bg-[var(--om-surface-muted)] p-7">
                        <h2 className="eyebrow m-0 mb-3">Returns &amp; alterations</h2>
                        {order.orderStatus === "COMPLETED" ? (
                            <>
                                <p className="m-0 text-[var(--om-ink-soft)]">A different size, a change to fit, or a return? Ask here and we will review it.</p>
                                <button onClick={() => setReturning(true)} className="btn-solid mt-4">Start a return or alteration</button>
                                {filed && <p role="status" className="mb-0 mt-3 text-[13px] text-[var(--om-success-fg)]">Request {filed} sent. <Link to={`${ACCOUNT}/returns`} className="underline">See my requests</Link></p>}
                            </>
                        ) : (
                            <>
                                <p className="m-0 text-[var(--om-ink-soft)]">Returns and alterations open once your order has been delivered.</p>
                                <Link to={`${ACCOUNT}/returns`} className="mt-3 inline-block text-[12px] uppercase tracking-[0.12em] underline">My requests</Link>
                            </>
                        )}
                    </section>
                </aside>
            </div>
            <ReturnFlow orderNumber={order.orderNumber} open={returning} onClose={() => setReturning(false)} onFiled={(r) => setFiled(r.returnNumber)} />
        </div>
    );
}
