import { useState } from "react"
import type { FormEvent } from "react"
import { GiftCardPreview } from "@/components/GiftCardPreview"
import { Area, Field, OutlineButton, PageShell } from "@/components/Form"
import { sendContactMessage } from "@/lib/api"
import { cardAmount, validCardAmount } from "@/lib/giftcard"
import type { CardCurrency } from "@/lib/giftcard"
import { useContact } from "@/store/contact"
import { useMoney } from "@/store/market"

export function GiftCard() {
    const { email } = useContact();
    const { currency } = useMoney();
    const [amount, setAmount] = useState("");
    const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
    const [error, setError] = useState<string | null>(null);
    const cur: CardCurrency = currency === "USD" ? "USD" : "GHS";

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
            form.reset(); setAmount(""); setState("sent");
        } catch (err) {
            setError((err as Error).message); setState("idle");
        }
    }

    return (
        <PageShell title="Gift card">
            <div className="mx-auto grid max-w-4xl items-start gap-10 md:grid-cols-[1fr_320px]">
                <div>
                    <p className="mb-10 text-[14px] leading-7">
                        Give the gift of OMETSEY. Tell us the amount and who it is for. Our team will contact you to arrange payment, then email them the card.
                    </p>
                    <form className="space-y-6" onSubmit={submit}>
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
                <figure className="m-0">
                    <GiftCardPreview amount={Number(amount)} currency={cur} />
                    <figcaption className="mt-3 text-center text-[12px] text-black/60">What they will receive</figcaption>
                </figure>
            </div>
        </PageShell>
    );
}
