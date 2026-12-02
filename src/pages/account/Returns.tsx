import { useState } from "react"
import { Link } from "react-router-dom"
import { Empty, Message, Skeleton } from "@/components/account/ui"
import { ACCOUNT, dateOf, splitName } from "@/lib/account"
import { cancelReturn, fetchReturns } from "@/lib/customer-api"
import type { ReturnRequest, ReturnStatus, ReturnType } from "@/lib/customer-api"
import { useApi, useLoad } from "@/lib/use-api"
import { useMoney } from "@/store/market"

const KIND: Record<ReturnType, string> = { RETURN: "Return", EXCHANGE: "Exchange", ALTERATION: "Alteration" };
const STATUS: Record<ReturnStatus, string> = { REQUESTED: "Requested", APPROVED: "Approved", REJECTED: "Declined", RECEIVED: "Received", REFUNDED: "Refunded", CANCELLED: "Withdrawn" };
const TONE: Record<ReturnStatus, string> = {
    REQUESTED: "border border-[var(--om-border-strong)] bg-[var(--om-surface-muted)]", APPROVED: "bg-[var(--om-success-bg)] text-[var(--om-success-fg)]", RECEIVED: "bg-[var(--om-success-bg)] text-[var(--om-success-fg)]",
    REFUNDED: "bg-[var(--om-success-bg)] text-[var(--om-success-fg)]", REJECTED: "border border-[var(--om-danger)] text-[var(--om-danger)]", CANCELLED: "border border-[var(--om-border-strong)] text-[var(--om-muted)]",
};
const FLOW: ReturnStatus[] = ["REQUESTED", "APPROVED", "RECEIVED", "REFUNDED"];

function Request({ r, onChange }: { r: ReturnRequest; onChange: (r: ReturnRequest) => void }) {
    const api = useApi();
    const { fmt } = useMoney();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const at = (s: ReturnStatus) => r.timeline.find((t) => t.status === s)?.at;
    // An alteration is never refunded, and a closed request shows only what happened to it.
    const steps = r.type === "ALTERATION" ? FLOW.slice(0, 3) : FLOW;
    const closed = r.status === "REJECTED" || r.status === "CANCELLED";
    const reached = Math.max(0, ...steps.map((s, i) => (at(s) ? i + 1 : 0)));
    async function withdraw() {
        setBusy(true); setError(null);
        try { onChange(await api((t) => cancelReturn(t, r.returnNumber))); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
    }
    return (
        <article className="border border-[var(--om-border)] bg-[var(--om-surface)] p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <p className="eyebrow m-0">{KIND[r.type]} · {r.returnNumber}</p>
                    <p className="m-0 mt-1 text-[var(--om-ink-soft)]">Order <Link to={`${ACCOUNT}/orders/${r.orderNumber}`} className="underline">{r.orderNumber}</Link> · asked {dateOf(r.requestedAt)}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-[12px] font-semibold ${TONE[r.status]}`}>{STATUS[r.status]}</span>
            </div>
            <ul className="mb-0 mt-4 list-none p-0">
                {r.items.map((i) => <li key={i.orderItemId}>{splitName(i.name).title}{splitName(i.name).size ? `, ${splitName(i.name).size}` : ""} × {i.quantity}</li>)}
            </ul>
            {(r.reasonLabel || r.notes) && <p className="mb-0 mt-3 text-[13px] text-[var(--om-muted)]">{[r.reasonLabel, r.notes].filter(Boolean).join(" · ")}</p>}
            {!closed && (
                <ol aria-label="Progress" className="m-0 mt-5 grid list-none gap-2 p-0" style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }}>
                    {steps.map((s, i) => (
                        <li key={s} aria-current={i === reached - 1 ? "step" : undefined} className="flex flex-col gap-2">
                            <div className={`h-[3px] ${i < reached ? "bg-[var(--om-navy)]" : "bg-[var(--om-border)]"}`} />
                            <span className={`text-[12px] ${i < reached ? "font-semibold" : "text-[var(--om-muted)]"}`}>{STATUS[s]}</span>
                        </li>
                    ))}
                </ol>
            )}
            {r.status === "REFUNDED" && r.refundAmount > 0 && <p className="mb-0 mt-4 font-semibold">Refunded {fmt(r.refundAmount, r.currency)}</p>}
            {r.status === "REQUESTED" && (
                <div className="mt-4 flex items-center gap-4">
                    <button onClick={() => void withdraw()} disabled={busy} className="btn-line">{busy ? "Withdrawing…" : "Withdraw request"}</button>
                    <Message error={error} />
                </div>
            )}
        </article>
    );
}

/** Every return, exchange and alteration the customer has asked for, and where each one stands. */
export function Returns() {
    const list = useLoad(fetchReturns);
    const items = list.data ?? [];
    return (
        <section>
            <h1 className="serif m-0 mb-6 text-[40px] font-normal">Returns &amp; alterations</h1>
            {list.loading ? <Skeleton /> : list.error ? (
                <div role="alert" className="border border-[var(--om-danger)] p-6">We couldn’t load your requests. {list.error} <button onClick={list.reload} className="underline">Try again</button></div>
            ) : items.length === 0 ? (
                <Empty title="No requests yet" action={<Link to={ACCOUNT} className="btn-solid">See my orders</Link>}>Once an order has been delivered you can ask for a return, an exchange or an alteration from its page.</Empty>
            ) : (
                <div className="flex max-w-3xl flex-col gap-5">{items.map((r) => <Request key={r.returnNumber} r={r} onChange={(next) => list.set(items.map((x) => (x.returnNumber === next.returnNumber ? next : x)))} />)}</div>
            )}
        </section>
    );
}
