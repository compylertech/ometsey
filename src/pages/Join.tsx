import { useState } from "react"
import type { FormEvent } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { subscribeToNews } from "@/lib/api"

const PHOTO = "https://res.cloudinary.com/dm42zhzrf/image/upload/f_auto,q_auto,w_1400/v1796056874/uploads/pblfayrigg2tgix0kkq3.jpg";

const field = "w-full border-0 border-b border-black/30 bg-transparent py-3 text-[14px] outline-none placeholder:text-black/45 focus:border-black";

/**
 * The campaign sign-up page, a link to share online (`/join`, or `/join?c=launch` to tell campaigns apart). It stands alone,
 * without the shop's menu, so the only thing to do is sign up. Nobody is added until they click the link in the email we send,
 * so no one can be signed up by someone else.
 */
export function Join() {
    const [params] = useSearchParams();
    // The campaign name goes to the server, which accepts lower-case letters, digits and dashes only.
    const campaign = (params.get("c") ?? "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40) || "join";
    const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
    const [email, setEmail] = useState("");
    const [error, setError] = useState<string | null>(null);

    async function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const get = (k: string) => String(f.get(k) ?? "").trim();
        setState("sending"); setError(null);
        try {
            await subscribeToNews(get("email"), get("website"), { firstName: get("firstName"), lastName: get("lastName"), phone: get("phone"), campaign });
            setEmail(get("email"));
            setState("sent");
        } catch (err) {
            setError((err as Error).message);
            setState("idle");
        }
    }

    return (
        <div className="grid min-h-screen bg-[#f1ebdf] md:grid-cols-2">
            <div className="relative h-[46vh] md:order-2 md:h-auto">
                <img src={PHOTO} alt="An Ometsey piece" className="absolute inset-0 h-full w-full object-cover object-[50%_25%]" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent md:hidden" />
            </div>

            <div className="flex flex-col px-6 py-10 md:px-14 lg:px-24">
                <Link to="/" aria-label="Ometsey home" className="self-start"><img src="/images/brand/logo.png" alt="Ometsey" className="h-8 w-auto" /></Link>

                <div className="my-auto w-full max-w-md py-12">
                    {state === "sent" ? (
                        <div aria-live="polite">
                            <p className="m-0 mb-5 text-[11px] uppercase tracking-[0.3em] text-brand">Almost there</p>
                            <h1 className="m-0 mb-6 font-['Cormorant_Garamond',Georgia,serif] text-[44px] font-medium leading-[1.05]">Check your inbox.</h1>
                            <p className="m-0 mb-4 text-[14px] leading-7 text-black/75">We have sent a confirmation link to <strong className="font-medium text-black">{email}</strong>. Open it to finish signing up; until then you are not on the list.</p>
                            <p className="m-0 mb-10 text-[13px] leading-6 text-black/55">Nothing there after a minute or two? Look in your spam or promotions folder.</p>
                            <Link to="/collections/all" className="label ulink inline-block">Browse the collection</Link>
                        </div>
                    ) : (
                        <>
                            <p className="m-0 mb-5 text-[11px] uppercase tracking-[0.3em] text-brand">Join the list</p>
                            <h1 className="m-0 mb-5 font-['Cormorant_Garamond',Georgia,serif] text-[44px] font-medium leading-[1.05] md:text-[56px]">Be the first to know.</h1>
                            <p className="m-0 mb-9 text-[14px] leading-7 text-black/70">Early access to new collections, private offers and notes from the atelier, sent to you before anyone else. Confirm your address and your first order is 10% off.</p>

                            <form onSubmit={submit} className="space-y-5">
                                <div className="grid gap-5 sm:grid-cols-2">
                                    <input className={field} name="firstName" aria-label="First name" placeholder="First name" autoComplete="given-name" required maxLength={80} />
                                    <input className={field} name="lastName" aria-label="Last name" placeholder="Last name" autoComplete="family-name" required maxLength={80} />
                                </div>
                                <input className={field} name="email" type="email" aria-label="Email" placeholder="Email" autoComplete="email" required maxLength={254} />
                                <input className={field} name="phone" type="tel" aria-label="Phone number" placeholder="Phone number" autoComplete="tel" required maxLength={30} pattern="\+?[0-9][0-9 ()\-.]{5,28}[0-9]" title="Digits only, with an optional leading +" />
                                {/* Hidden from people, tempting to bots: anything typed here makes the server drop the sign-up. */}
                                <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 opacity-0" />
                                <button type="submit" disabled={state === "sending"} className="mt-3 w-full bg-black px-6 py-4 text-[12px] uppercase tracking-[0.25em] text-white transition-opacity hover:opacity-80 disabled:opacity-50">
                                    {state === "sending" ? "One moment…" : "Subscribe"}
                                </button>
                                <div aria-live="polite">{error && <p role="alert" className="m-0 text-[12px] text-[#9b2c2c]">{error}</p>}</div>
                                <p className="m-0 text-[11px] leading-5 text-black/50">We will email you a link to confirm. You can unsubscribe at any time. Read our <Link to="/pages/privacy-policy" className="underline">privacy policy</Link>.</p>
                            </form>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
