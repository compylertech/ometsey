import { useRef, useState } from "react"
import type { PointerEvent } from "react"
import { cardAmount, validCardAmount } from "@/lib/giftcard"
import type { CardCurrency } from "@/lib/giftcard"

interface Props {
    amount: number;
    currency: CardCurrency;
    recipient?: string;
    sender?: string;
    message?: string;
}

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The gift card as an object: it settles into place, leans towards the pointer and can be turned over to show what is
 * written for the person receiving it. The styles are in index.css (".gc-").
 */
export function GiftCard3D({ amount, currency, recipient = "", sender = "", message = "" }: Props) {
    const [flipped, setFlipped] = useState(false);
    const card = useRef<HTMLDivElement>(null);
    // Until a real amount is typed no figure is shown, so nothing is mistaken for a price.
    const worth = validCardAmount(amount) ? cardAmount(amount, currency) : "";

    function lean(e: PointerEvent<HTMLDivElement>) {
        const el = card.current;
        if (!el || still()) return;
        const box = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - box.left) / box.width - 0.5;
        const y = (e.clientY - box.top) / box.height - 0.5;
        el.style.setProperty("--ry", `${x * 26}deg`);
        el.style.setProperty("--rx", `${-y * 18}deg`);
        el.style.setProperty("--shine", `${50 + x * 90}%`);
    }
    function rest() {
        for (const p of ["--rx", "--ry", "--shine"]) card.current?.style.removeProperty(p);
    }

    return (
        <div>
            <div className="gc-stage" onPointerMove={lean} onPointerLeave={rest}>
                <div className="gc-position">
                    <div ref={card} className={`gc-card${flipped ? " is-flipped" : ""}`} role="img"
                        aria-label={`Ometsey gift card${worth ? ` worth ${worth}` : ""}${recipient ? `, for ${recipient}` : ""}`}>
                        <div className="gc-face gc-front" aria-hidden="true">
                            <img src="/images/giftcard/gold-top.png" alt="" className="gc-gold gc-gold-top" />
                            <img src="/images/giftcard/gold-bottom.png" alt="" className="gc-gold gc-gold-bottom" />
                            <span className="gc-brand">Ometsey</span>
                            <span className="gc-title">Gift<br />Card</span>
                            {worth && <span className="gc-worth">{worth}</span>}
                            <span className="gc-shine" />
                        </div>
                        <div className="gc-face gc-back" aria-hidden="true">
                            <img src="/images/giftcard/gold-bottom.png" alt="" className="gc-gold gc-gold-bottom gc-gold-faint" />
                            <span className="gc-small">For {recipient || "someone you love"}</span>
                            <span className="gc-amount">{worth || "Your amount"}</span>
                            <p className="gc-note">{message || "Your message appears here."}</p>
                            <span className="gc-foot">
                                <span>{sender ? `From ${sender}` : "The code arrives by email"}</span>
                                <span>ometsey.com</span>
                            </span>
                            <span className="gc-shine" />
                        </div>
                    </div>
                </div>
            </div>
            <div className="mt-4 text-center">
                <button type="button" onClick={() => setFlipped((f) => !f)} className="border-b border-black pb-0.5 text-[12px]">
                    {flipped ? "Show the front" : "Turn the card"}
                </button>
            </div>
        </div>
    );
}
