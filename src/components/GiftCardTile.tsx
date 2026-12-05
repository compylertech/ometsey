import { Link } from "react-router-dom"
import { formatMoney } from "@/lib/money"
import { useGiftCardOptions } from "@/lib/use-gift-cards"
import { useMoney } from "@/store/market"

/** The gift card as it appears among the products. It is bought, or asked for, on its own page. */
export function GiftCardTile() {
    const { currency } = useMoney();
    const options = useGiftCardOptions();
    const limit = options?.currencies.find((c) => c.currency === currency);
    return (
        <article>
            <Link to="/pages/gift-card">
                <div className="flex aspect-[5/7] w-full items-center bg-[#593217]">
                    <img src="/images/giftcard/front.jpg" alt="Ometsey gift card" loading="lazy" className="w-full" />
                </div>
            </Link>
            <Link to="/pages/gift-card" className="mt-4 block">
                <h3 className="text-[13px] font-normal uppercase tracking-[0.03em]">Gift Card</h3>
                <p className="mt-0.5 text-[13px] text-black/70">{limit ? `From ${formatMoney(limit.min, currency)}` : "Choose your amount"}</p>
            </Link>
        </article>
    )
}
