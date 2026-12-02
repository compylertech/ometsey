import { Link } from "react-router-dom"
import { ACCOUNT, STEPS, dateOf, pillOf, productOfSku, splitName, stepsReached } from "@/lib/account"
import type { OrderStatusResponse } from "@/lib/storefront-types"
import { useCart } from "@/store/cart"
import { useMoney } from "@/store/market"
import { useProducts } from "@/store/shop"

const TONE = {
    good: "bg-[var(--om-success-bg)] text-[var(--om-success-fg)]", done: "bg-[var(--om-success-bg)] text-[var(--om-success-fg)]",
    wait: "bg-[var(--om-surface-muted)] text-[var(--om-ink)] border border-[var(--om-border-strong)]", bad: "text-[var(--om-danger)] border border-[var(--om-danger)]",
} as const;

export function StatusPill({ order }: { order: OrderStatusResponse }) {
    const pill = pillOf(order);
    return <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${TONE[pill.tone]}`}>{pill.label}</span>;
}

export function Progress({ order }: { order: OrderStatusResponse }) {
    const reached = stepsReached(order);
    return (
        <ol className="m-0 grid list-none grid-cols-4 gap-2 p-0" aria-label="Order progress">
            {STEPS.map((s, i) => (
                <li key={s} className="flex flex-col gap-2.5" aria-current={i === reached - 1 ? "step" : undefined}>
                    <div className={`h-[3px] ${i < reached ? "bg-[var(--om-navy)]" : "bg-[var(--om-border)]"}`} />
                    <span className={`text-[12px] ${i < reached ? "font-semibold" : "text-[var(--om-muted)]"}`}>{s}</span>
                </li>
            ))}
        </ol>
    );
}

/** One order: its header, progress and lines, with the ways to look at it again or buy it again. */
export function OrderCard({ order }: { order: OrderStatusResponse }) {
    const { fmt } = useMoney();
    const products = useProducts();
    const add = useCart((c) => c.add);
    const detail = `${ACCOUNT}/orders/${encodeURIComponent(order.orderNumber)}`;
    const closed = order.orderStatus === "CANCELLED" || order.orderStatus === "REFUNDED";

    return (
        <article className="border border-[var(--om-border)] bg-[var(--om-surface)]">
            <div className="flex flex-wrap items-center gap-x-12 gap-y-4 border-b border-[var(--om-border)] bg-[var(--om-surface-muted)] px-7 py-5">
                <div><div className="eyebrow">Order</div><div className="font-semibold">{order.orderNumber}</div></div>
                <div><div className="eyebrow">Placed</div><div>{dateOf(order.placedAt)}</div></div>
                <div><div className="eyebrow">Total</div><div>{fmt(order.grandTotal, order.currency)}</div></div>
                <div className="ml-auto"><StatusPill order={order} /></div>
            </div>
            {!closed && <div className="px-7 pb-2 pt-7"><Progress order={order} /></div>}
            <div className="divide-y divide-[var(--om-border)]">
                {order.items.map((i, n) => {
                    const { title, size } = splitName(i.name);
                    const product = (i.productSlug ? products.find((p) => p.handle === i.productSlug) : undefined) ?? productOfSku(i.sku, products);
                    const photo = i.image || product?.images[0];
                    const buySize = (i.size || size || "").replace(/^UK\s*/i, "");
                    const gone = i.available === false || (!!i.productSlug && !product);
                    return (
                        <div key={`${i.sku}-${n}`} className="flex flex-wrap items-center gap-6 px-7 py-6">
                            {photo
                                ? <img src={photo} alt={title} className="h-[132px] w-[104px] object-cover" loading="lazy" />
                                : <div className="h-[132px] w-[104px] bg-[var(--om-surface-muted)]" aria-hidden="true" />}
                            <div className="flex-[1_1_220px]">
                                <div className="serif text-[24px] leading-tight">{title}</div>
                                <div className="mt-1 text-[var(--om-muted)]">{size ? `${size} · ` : ""}Qty {i.quantity}</div>
                                <div className="mt-1 font-semibold">{fmt(i.totalPrice, order.currency)}</div>
                            </div>
                            <div className="flex flex-wrap gap-2.5">
                                <Link to={detail} className="btn-solid">{order.paid ? "Track order" : "View order"}</Link>
                                {product && buySize && (gone
                                    ? <span className="inline-flex min-h-11 items-center text-[12px] text-[var(--om-muted)]">No longer available</span>
                                    : <button className="btn-line" onClick={() => add(product.handle, buySize)}>Buy again</button>)}
                            </div>
                        </div>
                    );
                })}
            </div>
        </article>
    );
}
