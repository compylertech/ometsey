import { useEffect, useState } from "react"
import type { FormEvent } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { GiftCard3D } from "@/components/GiftCard3D"
import { Area, Field, OutlineButton, PageShell } from "@/components/Form"
import { ApiError, buyGiftCard, fetchGiftCardBalance, fetchGiftCardPurchase, sendContactMessage } from "@/lib/api"
import type { GiftCardBalance, GiftCardOptions, GiftCardPurchaseStarted, GiftCardPurchaseStatus } from "@/lib/api"
import { accraDate, amountProblem, cardAmount, cardError, formatCardCode, lastValidDay, validCardAmount } from "@/lib/giftcard"
import type { CardCurrency } from "@/lib/giftcard"
import { useGiftCardOptions } from "@/lib/use-gift-cards"
import { useContact } from "@/store/contact"
import { useCustomer } from "@/store/customer"
import { useMoney } from "@/store/market"

const asCard = (c: string): CardCurrency => (c === "USD" ? "USD" : "GHS");

/** What is written on the card as the buyer fills the form in. */
const words = (form: HTMLFormElement, name: string, sender: string) => {
    const f = new FormData(form);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    return { recipient: get(name), sender: get(sender), message: get("message") };
};
const NOTHING_WRITTEN = { recipient: "", sender: "", message: "" };

/** Today and the last day delivery can be set for, as the date picker wants them. Accra keeps no offset from UTC. */
function deliveryRange(months: number) {
    const today = new Date();
    const last = new Date(today);
    last.setUTCMonth(last.getUTCMonth() + months);
    return { min: today.toISOString().slice(0, 10), max: last.toISOString().slice(0, 10) };
}

function PurchaseForm({ options }: { options: GiftCardOptions }) {
    const { email: shopEmail } = useContact();
    const { currency } = useMoney();
    const customer = useCustomer((c) => c.session?.user ?? null);
    const [chosen, setChosen] = useState<CardCurrency | null>(null);
    // Only the currencies the shop sells in are offered.
    const sold = options.currencies.map((c) => asCard(c.currency));
    const preferred = chosen ?? asCard(currency);
    const cur = sold.includes(preferred) ? preferred : sold[0];
    const [amount, setAmount] = useState("");
    const [later, setLater] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [closed, setClosed] = useState(false);
    // Paystack charges in another currency: the buyer is told what before being sent there.
    const [confirm, setConfirm] = useState<GiftCardPurchaseStarted | null>(null);
    const [written, setWritten] = useState(NOTHING_WRITTEN);
    const range = deliveryRange(options.maxScheduleMonths);
    const limits = options.currencies.find((c) => asCard(c.currency) === cur)!;

    async function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const get = (k: string) => String(f.get(k) ?? "").trim();
        const problem = amountProblem(amount, cur, limits);
        if (problem) { setError(problem); return; }
        setBusy(true); setError(null); setConfirm(null);
        try {
            const started = await buyGiftCard({
                amount: Number(amount),
                currency: cur,
                purchaser: { firstName: get("firstName"), lastName: get("lastName"), email: get("email"), phone: get("phone") || undefined },
                recipientName: get("recipientName") || undefined,
                recipientEmail: get("recipientEmail"),
                message: get("message") || undefined,
                deliverOn: later ? get("deliverOn") || undefined : undefined,
                callbackUrl: `${window.location.origin}/pages/gift-card`,
            });
            if (started.settlementCurrency && started.settlementCurrency !== started.currency) { setConfirm(started); setBusy(false); return; }
            window.location.href = started.authorizationUrl;
        } catch (err) {
            if (err instanceof ApiError && err.code === "GIFT_CARDS_NOT_ENABLED") setClosed(true);
            else setError((err as Error).message);
            setBusy(false);
        }
    }

    if (closed) {
        return <p role="status" className="m-0 text-[14px] leading-7">Gift cards are not on sale online just yet. Write to us at <a href={`mailto:${shopEmail}`} className="ulink">{shopEmail}</a> and we will help.</p>;
    }
    return (
        <div className="grid items-start gap-10 md:grid-cols-2 lg:gap-16">
            <div className="md:sticky md:top-28">
                <GiftCard3D amount={Number(amount)} currency={cur} {...written} sender={written.sender || customer?.firstName || ""} />
            </div>
            {/* Any change makes the quoted charge stale, so the confirm step is dropped. */}
            <form className="space-y-6" onSubmit={submit} onChange={(e) => { setConfirm(null); setWritten(words(e.currentTarget, "recipientName", "firstName")); }}>
                <div className="grid grid-cols-[1fr_auto] items-end gap-4">
                    <Field label="Amount" placeholder="" name="amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} required />
                    <select aria-label="Currency" value={cur} onChange={(e) => setChosen(asCard(e.target.value))} className="border-0 border-b border-black/30 bg-transparent py-3 text-[13px] outline-none focus:border-black">
                        {sold.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>

                <h2 className="label m-0 pt-4">Who it is for</h2>
                <Field label="Recipient name (optional)" name="recipientName" maxLength={60} />
                <Field label="Recipient email" name="recipientEmail" type="email" required />
                <Area label="Message to the recipient (optional)" name="message" maxLength={500} />
                <fieldset className="m-0 space-y-2 border-0 p-0 text-[13px]">
                    <legend className="mb-2 p-0">When should we email it?</legend>
                    <label className="flex items-center gap-3"><input type="radio" name="when" checked={!later} onChange={() => setLater(false)} />As soon as it is paid for</label>
                    <label className="flex items-center gap-3"><input type="radio" name="when" checked={later} onChange={() => setLater(true)} />On a date I choose</label>
                    {later && <input type="date" name="deliverOn" aria-label="Delivery date" min={range.min} max={range.max} required className="border-0 border-b border-black/30 bg-transparent py-2 text-[13px] outline-none focus:border-black" />}
                </fieldset>

                <h2 className="label m-0 pt-4">Your details</h2>
                <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2" key={customer?.email ?? "guest"}>
                    <Field label="Your first name" name="firstName" autoComplete="given-name" defaultValue={customer?.firstName ?? ""} required />
                    <Field label="Your last name" name="lastName" autoComplete="family-name" defaultValue={customer?.lastName ?? ""} required />
                    <Field label="Your email" name="email" type="email" autoComplete="email" defaultValue={customer?.email ?? ""} required />
                    <Field label="Your phone (optional)" name="phone" type="tel" autoComplete="tel" defaultValue={customer?.phoneNumber ?? ""} />
                </div>

                <div className="text-[12px] leading-6 text-black/60">The card is delivered by email and is valid for {options.validityMonths} months from the day it is sent. A gift card purchase cannot be refunded or exchanged for cash.</div>

                {confirm ? (
                    <div role="status" className="border border-line p-4 text-center text-[13px] leading-6">
                        <p className="m-0">You will be charged {cardAmount(confirm.settlementAmount, asCard(confirm.settlementCurrency))} for a {cardAmount(confirm.amount, asCard(confirm.currency))} card.</p>
                        <a href={confirm.authorizationUrl} className="btn-black mt-4 inline-block">Continue to payment</a>
                    </div>
                ) : (
                    <div className="text-center"><OutlineButton type="submit" disabled={busy}>{busy ? "Please wait…" : "Buy gift card"}</OutlineButton></div>
                )}
                <div aria-live="polite" className="text-center text-[12px]">{error && <p role="alert" className="m-0 text-[#9b2c2c]">{error}</p>}</div>
            </form>
        </div>
    );
}

function BalanceCheck() {
    const [code, setCode] = useState("");
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState<GiftCardBalance | null>(null);
    const [error, setError] = useState<string | null>(null);

    async function submit(e: FormEvent) {
        e.preventDefault();
        if (!code.trim()) return;
        setBusy(true); setError(null); setResult(null);
        try {
            setResult(await fetchGiftCardBalance(code));
        } catch (err) {
            setError(cardError(err) ?? (err as Error).message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="mt-16 border-t border-line pt-10">
            <h2 className="label m-0">Check a balance</h2>
            <form onSubmit={submit} className="mt-4 flex max-w-md items-end gap-4">
                <Field label="Gift card code" value={code} autoComplete="off" spellCheck={false} onChange={(e) => { setCode(formatCardCode(e.target.value)); setResult(null); setError(null); }} />
                <OutlineButton type="submit" disabled={busy || !code}>{busy ? "Checking…" : "Check"}</OutlineButton>
            </form>
            <div aria-live="polite" className="mt-3 text-[13px]">
                {result && <p className="m-0">{cardAmount(result.balance, asCard(result.currency))} left, valid until {lastValidDay(result.expiresAt)}.</p>}
                {error && <p role="alert" className="m-0 text-[#9b2c2c]">{error}</p>}
            </div>
        </section>
    );
}

/** The page Paystack returns the buyer to. Mobile money can take a while, so a pending payment is asked about again. */
const POLL_MS = 3000;
const MAX_POLLS = 10;

function PurchaseResult({ reference }: { reference: string }) {
    const { email } = useContact();
    const [purchase, setPurchase] = useState<GiftCardPurchaseStatus | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [settled, setSettled] = useState(false);

    useEffect(() => {
        const ctl = new AbortController();
        let timer = 0;
        let polls = 0;
        const load = async () => {
            try {
                const next = await fetchGiftCardPurchase(reference, ctl.signal);
                setPurchase(next); setError(null);
                polls += 1;
                if (next.state !== "PENDING" || polls >= MAX_POLLS) setSettled(true);
                else timer = window.setTimeout(() => void load(), POLL_MS);
            } catch (err) {
                if (!ctl.signal.aborted) setError(err instanceof ApiError && err.status === 404 ? "We could not find this purchase." : (err as Error).message);
            }
        };
        void load();
        return () => { ctl.abort(); window.clearTimeout(timer); };
    }, [reference]);

    const to = purchase ? purchase.recipientName || purchase.recipientEmail : "";
    return (
        <div aria-live="polite" className="mx-auto max-w-md py-10 text-center text-[13px] leading-6">
            {error ? <><p className="text-[15px]">Something went wrong</p><p className="text-black/65">{error} If you were charged, write to {email} with your payment reference.</p></>
                : !purchase ? <p className="text-black/50">Confirming your payment…</p>
                : purchase.state === "PAID" ? <>
                    <p className="text-[16px]">Thank you. Your gift card is paid for.</p>
                    <p className="text-black/65">The {cardAmount(purchase.amount, asCard(purchase.currency))} card for {to} {purchase.deliverOn ? `will be sent on ${accraDate(purchase.deliverOn)}` : "is on its way"}, to {purchase.recipientEmail}.</p>
                </>
                : purchase.state === "FAILED" ? <>
                    <p className="text-[16px]">Your payment didn’t go through</p>
                    <p className="text-black/65">No gift card was sent.</p>
                </>
                : <>
                    <p className="text-[16px]">{settled ? "We haven’t received your payment yet" : "Confirming your payment…"}</p>
                    {settled && <p className="text-black/65">If you have paid, it can take a few minutes. A receipt will follow by email.</p>}
                </>}
            <Link to="/pages/gift-card" className="label ulink mt-6 inline-block">{purchase?.state === "FAILED" ? "Start again" : "Back to gift cards"}</Link>
        </div>
    );
}

/** While cards are not sold online, a buyer asks for one and the shop arranges payment. */
function RequestForm() {
    const { email } = useContact();
    const { currency } = useMoney();
    const [amount, setAmount] = useState("");
    const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
    const [error, setError] = useState<string | null>(null);
    const [written, setWritten] = useState(NOTHING_WRITTEN);
    const cur = asCard(currency);

    async function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        const get = (k: string) => String(f.get(k) ?? "").trim();
        const value = Number(amount);
        if (!validCardAmount(value)) { setError("Enter the amount for the gift card."); return; }
        setState("sending"); setError(null);
        try {
            await sendContactMessage({
                name: get("fromName"), email: get("fromEmail"), website: get("website"),
                message: [
                    "GIFT CARD REQUEST",
                    `Amount: ${cardAmount(value, cur)}`,
                    `For: ${get("toName")} <${get("toEmail")}>`,
                    `From: ${get("fromName")} <${get("fromEmail")}>`,
                    get("message") ? `Message to the recipient: ${get("message")}` : "",
                ].filter(Boolean).join("\n"),
            });
            form.reset(); setAmount(""); setWritten(NOTHING_WRITTEN); setState("sent");
        } catch (err) {
            setError((err as Error).message); setState("idle");
        }
    }

    return (
        <div className="grid items-start gap-10 md:grid-cols-2 lg:gap-16">
            <div className="md:sticky md:top-28">
                <GiftCard3D amount={Number(amount)} currency={cur} {...written} />
            </div>
            <form className="space-y-6" onSubmit={submit} onChange={(e) => setWritten(words(e.currentTarget, "toName", "fromName"))}>
                <Field label={`Amount (${cur})`} name="amount" type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} required />
                <Field label="Recipient name" name="toName" maxLength={60} required />
                <Field label="Recipient email" name="toEmail" type="email" required />
                <Field label="Your name" name="fromName" maxLength={60} required />
                <Field label="Your email" name="fromEmail" type="email" required />
                <Area label="Message to the recipient" name="message" maxLength={500} />
                <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 opacity-0" />
                <div className="text-center"><OutlineButton type="submit" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Request gift card"}</OutlineButton></div>
                <div aria-live="polite" className="text-center text-[12px]">
                    {state === "sent" && <p className="m-0 text-black/70">Thank you. We have your request and will contact you to arrange payment. Questions: {email}.</p>}
                    {error && <p role="alert" className="m-0 text-[#9b2c2c]">{error}</p>}
                </div>
            </form>
        </div>
    );
}

export function GiftCard() {
    const options = useGiftCardOptions();
    const [params] = useSearchParams();
    const reference = params.get("reference") ?? params.get("trxref");
    return (
        <PageShell title="Gift card">
            <div className="mx-auto max-w-6xl">
                {reference ? <PurchaseResult reference={reference} />
                    : !options ? <p className="py-16 text-center text-black/50">Loading…</p>
                    : options.enabled ? (
                        <>
                            <p className="mb-10 mt-0 text-[14px] leading-7">Give the gift of OMETSEY. Choose an amount, tell us who it is for, and we email them the card.</p>
                            <PurchaseForm options={options} />
                            <BalanceCheck />
                        </>
                    ) : (
                        <>
                            <p className="mb-10 mt-0 text-[14px] leading-7">Give the gift of OMETSEY. Tell us the amount and who it is for. Our team will contact you to arrange payment, then email them the card.</p>
                            <RequestForm />
                        </>
                    )}
            </div>
        </PageShell>
    );
}
