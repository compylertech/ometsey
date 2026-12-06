import { useState } from "react"
import type { FormEvent } from "react"
import { Area, Field, OutlineButton, PageShell } from "@/components/Form"
import { CONTACT_EMAIL, HOURS } from "@/data/catalog"
import { sendContactMessage } from "@/lib/api"
import { useContact } from "@/store/contact"

const label = "mb-3 text-[14px] uppercase underline underline-offset-4";

export function Contact() {
    const { phone, address, instagram } = useContact();
    // The Contact page gives the general address, not the sales one shown in the footer.
    const email = CONTACT_EMAIL;
    const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
    const [error, setError] = useState<string | null>(null);

    async function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        const get = (k: string) => String(f.get(k) ?? "").trim();
        // The phone is optional on the form, and the backend has no field for it, so it goes with the message.
        const phoneNote = get("phone") ? `\n\nPhone: ${get("phone")}` : "";
        setState("sending"); setError(null);
        try {
            await sendContactMessage({ name: get("name"), email: get("email"), message: get("message") + phoneNote, website: get("website") });
            form.reset();
            setState("sent");
        } catch (err) {
            setError((err as Error).message);
            setState("idle");
        }
    }

    return (
        <PageShell title="Contact Us">
            <p className="mx-auto max-w-2xl text-center text-[14px] leading-7">
                We would love to hear from you! Whether you have questions about our collections, need assistance with a bespoke order, or want to provide feedback, our team is here to help.
            </p>

            <div className="mx-auto mt-14 grid max-w-4xl gap-12 text-center text-[14px] uppercase leading-6 md:grid-cols-3">
                <div>
                    <h2 className={label}>Locate us</h2>
                    <p>{address}</p>
                </div>
                <div>
                    <h2 className={label}>Contact info</h2>
                    <p>Call / WhatsApp<br /><a href={`tel:${phone.replace(/[^+\d]/g, "")}`}>{phone}</a></p>
                    <a href={`mailto:${email}`} className="mt-2 block normal-case">{email}</a>
                    {instagram && <a href={instagram} target="_blank" rel="noopener noreferrer" className="mt-2 block normal-case underline">Instagram</a>}
                </div>
                <div>
                    <h2 className={label}>Business hours</h2>
                    {HOURS.map((h) => <p key={h.days}>{h.days}<br />{h.hours}</p>)}
                </div>
            </div>

            <form className="mx-auto mt-20 max-w-xl space-y-6" onSubmit={submit}>
                <h2 className="text-center text-[14px] uppercase tracking-[0.08em]">Have a question? Contact us</h2>
                <Field label="Name" name="name" required maxLength={120} />
                <Field label="Email" name="email" type="email" required maxLength={254} />
                <Field label="Phone" name="phone" type="tel" />
                <Area label="Message" name="message" required maxLength={4800} />
                {/* Hidden from people, tempting to bots: anything typed here makes the server drop the message. */}
                <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 opacity-0" />
                <div className="text-center"><OutlineButton type="submit" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send message"}</OutlineButton></div>
                <div aria-live="polite" className="text-center text-[12px]">
                    {state === "sent" && <p className="m-0 text-black/70">Thank you. Your message is on its way and we will be in touch.</p>}
                    {error && <p role="alert" className="m-0 text-[#9b2c2c]">{error}</p>}
                </div>
            </form>
        </PageShell>
    );
}
