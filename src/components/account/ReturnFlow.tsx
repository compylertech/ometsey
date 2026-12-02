import { useEffect, useState } from "react"
import type { FormEvent } from "react"
import { Link } from "react-router-dom"
import { Label, FieldError, Message, Sheet, Skeleton } from "@/components/account/ui"
import { ACCOUNT, dateOf, splitName } from "@/lib/account"
import { ApiError, fetchEligibility, fetchReturnReasons, fileReturn } from "@/lib/customer-api"
import type { Eligibility, ReturnReason, ReturnRequest, ReturnType } from "@/lib/customer-api"
import { useApi } from "@/lib/use-api"

const CONDITIONS = [["", "Not stated"], ["NEW", "New, unworn"], ["OPENED", "Opened"], ["USED", "Worn or used"], ["DAMAGED", "Damaged"], ["DEFECTIVE", "Faulty"]] as const;
const TYPE_LABEL: Record<ReturnType, string> = { RETURN: "Return for a refund", EXCHANGE: "Exchange for another size or colour", ALTERATION: "Alteration to fit" };

/**
 * The form to ask for a return, an exchange or an alteration on one delivered order. What is offered comes from
 * the server (windows, open quantities), never from guesses made here.
 */
export function ReturnFlow({ orderNumber, open, onClose, onFiled }: { orderNumber: string; open: boolean; onClose: () => void; onFiled: (r: ReturnRequest) => void }) {
    const api = useApi();
    const [info, setInfo] = useState<{ eligibility: Eligibility; reasons: ReturnReason[] } | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [filed, setFiled] = useState<ReturnRequest | null>(null);

    useEffect(() => {
        if (!open) return;
        let live = true;
        setInfo(null); setLoadError(null); setFiled(null);
        api(async (t) => ({ eligibility: await fetchEligibility(t, orderNumber), reasons: await fetchReturnReasons(t).catch(() => [] as ReturnReason[]) }))
            .then((r) => live && setInfo(r), (e) => live && setLoadError((e as Error).message));
        return () => { live = false; };
    }, [open, orderNumber, api]);

    return (
        <Sheet open={open} title="Return or alteration" onClose={onClose}>
            {loadError ? <p role="alert" className="m-0">We couldn’t check this order. {loadError}</p>
                : !info ? <Skeleton className="h-64" />
                : filed ? (
                    <div className="flex flex-col gap-4">
                        <p role="status" className="m-0 bg-[var(--om-success-bg)] px-4 py-3 text-[var(--om-success-fg)]">Your request <b>{filed.returnNumber}</b> has been sent. We will review it and email you.</p>
                        <div className="flex gap-3"><Link to={`${ACCOUNT}/returns`} className="btn-solid" onClick={onClose}>See my requests</Link><button className="btn-line" onClick={onClose}>Close</button></div>
                    </div>
                ) : <Form eligibility={info.eligibility} reasons={info.reasons} onFiled={(r) => { setFiled(r); onFiled(r); }} onCancel={onClose} />}
        </Sheet>
    );
}

function Form({ eligibility: e, reasons, onFiled, onCancel }: { eligibility: Eligibility; reasons: ReturnReason[]; onFiled: (r: ReturnRequest) => void; onCancel: () => void }) {
    const api = useApi();
    const canReturn = e.returnable && reasons.length > 0;
    const types = ([canReturn && "RETURN", canReturn && "EXCHANGE", e.alterable && "ALTERATION"].filter(Boolean)) as ReturnType[];
    const lines = e.items.filter((i) => i.availableQuantity > 0);
    const [type, setType] = useState<ReturnType>(types[0] ?? "ALTERATION");
    const [qty, setQty] = useState<Record<string, number>>({});
    const [condition, setCondition] = useState<Record<string, string>>({});
    const [reasonId, setReasonId] = useState("");
    const [notes, setNotes] = useState("");
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    if (!types.length || !lines.length) {
        return (
            <div className="flex flex-col gap-4">
                <p className="m-0">{!lines.length && types.length ? "Everything on this order already has a request open." : e.reason ?? "Returns and alterations open once the order has been delivered."}</p>
                <div><button className="btn-line" onClick={onCancel}>Close</button></div>
            </div>
        );
    }
    const needsReason = type !== "ALTERATION";
    const ends = type === "ALTERATION" ? e.alterationWindowEndsAt : e.returnWindowEndsAt;

    async function submit(ev: FormEvent) {
        ev.preventDefault();
        const found: Record<string, string> = {};
        const items = lines.filter((i) => (qty[i.orderItemId] ?? 0) > 0);
        if (!items.length) found.items = "Choose at least one item.";
        if (needsReason && !reasonId) found.reason = "Choose a reason.";
        if (!needsReason && !notes.trim()) found.notes = "Tell us what should be altered.";
        setErrors(found); setError(null);
        if (Object.keys(found).length) return;
        setBusy(true);
        try {
            onFiled(await api((t) => fileReturn(t, {
                orderNumber: e.orderNumber, type, reasonId: needsReason ? reasonId : undefined, notes: notes.trim() || undefined,
                items: items.map((i) => ({ orderItemId: i.orderItemId, quantity: qty[i.orderItemId], ...(condition[i.orderItemId] ? { condition: condition[i.orderItemId] } : {}) })),
            })));
        } catch (err) { setError(err instanceof ApiError || err instanceof Error ? err.message : "That didn’t go through."); }
        finally { setBusy(false); }
    }

    return (
        <form onSubmit={submit} noValidate className="flex flex-col gap-6">
            <fieldset className="m-0 border-0 p-0">
                <legend className="mb-2 text-[12px] font-medium">What would you like?</legend>
                <div className="flex flex-col gap-2">
                    {types.map((t) => (
                        <label key={t} className={`flex min-h-11 items-center gap-3 border px-4 ${type === t ? "border-[var(--om-ink)]" : "border-[var(--om-border-strong)]"}`}>
                            <input type="radio" name="type" checked={type === t} onChange={() => setType(t)} /> {TYPE_LABEL[t]}
                        </label>
                    ))}
                </div>
                {ends && <p className="mb-0 mt-2 text-[12px] text-[var(--om-muted)]">{type === "ALTERATION" ? "Ask for an alteration" : "Ask"} by {dateOf(ends)}.</p>}
            </fieldset>

            <fieldset className="m-0 border-0 p-0">
                <legend className="mb-2 text-[12px] font-medium">Which items?</legend>
                <div className="flex flex-col gap-3">
                    {lines.map((i) => {
                        const { title, size } = splitName(i.name);
                        const n = qty[i.orderItemId] ?? 0;
                        return (
                            <div key={i.orderItemId} className="border border-[var(--om-border)] bg-[var(--om-surface)] p-4">
                                <div className="flex items-center justify-between gap-3">
                                    <div><div className="font-medium">{title}</div><div className="text-[12px] text-[var(--om-muted)]">{i.size ?? size ?? ""}{(i.size ?? size) ? " · " : ""}{i.availableQuantity} available</div></div>
                                    <label className="flex items-center gap-2 text-[12px]">Qty
                                        <select aria-label={`Quantity of ${title}`} value={n} onChange={(ev) => setQty((q) => ({ ...q, [i.orderItemId]: Number(ev.target.value) }))} className="field !min-h-10 !w-20">
                                            {Array.from({ length: i.availableQuantity + 1 }, (_, k) => <option key={k} value={k}>{k}</option>)}
                                        </select>
                                    </label>
                                </div>
                                {n > 0 && needsReason && (
                                    <label className="mt-3 block text-[12px]">Condition
                                        <select value={condition[i.orderItemId] ?? ""} onChange={(ev) => setCondition((c) => ({ ...c, [i.orderItemId]: ev.target.value }))} className="field mt-1">
                                            {CONDITIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                                        </select>
                                    </label>
                                )}
                            </div>
                        );
                    })}
                </div>
                <FieldError id="r-items-e">{errors.items}</FieldError>
            </fieldset>

            {needsReason && (
                <div>
                    <Label id="r-reason">Reason</Label>
                    <select id="r-reason" value={reasonId} onChange={(ev) => setReasonId(ev.target.value)} aria-invalid={!!errors.reason} className="field">
                        <option value="">Choose a reason</option>{reasons.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                    </select>
                    <FieldError id="r-reason-e">{errors.reason}</FieldError>
                </div>
            )}
            <div>
                <Label id="r-notes">{needsReason ? "Anything else we should know? (optional)" : "What should be changed?"}</Label>
                <textarea id="r-notes" rows={4} maxLength={500} value={notes} onChange={(ev) => setNotes(ev.target.value)} aria-invalid={!!errors.notes} className="field !min-h-[110px] py-3" placeholder={needsReason ? "" : "For example: shorten the hem by 3 cm"} />
                <div className="flex justify-between"><FieldError id="r-notes-e">{errors.notes}</FieldError><span className="ml-auto text-[11px] text-[var(--om-muted)]">{notes.length}/500</span></div>
            </div>
            <Message error={error} />
            <div className="flex flex-wrap gap-3">
                <button type="submit" disabled={busy} className="btn-solid">{busy ? "Sending…" : "Send request"}</button>
                <button type="button" onClick={onCancel} disabled={busy} className="btn-line">Cancel</button>
            </div>
        </form>
    );
}
