import { CURRENCIES, type Currency } from "@/lib/money"
import { useMarket, useMoney } from "@/store/market"
import { useShop } from "@/store/shop"

/**
 * Pick a currency. Where the visitor is decides the starting one; this just lets them change it,
 * and the choice is remembered.
 */
export function CurrencySelect({ className = "" }: { className?: string }) {
    const { currency } = useMoney();
    const setCurrency = useMarket((s) => s.setCurrency);
    // Only currencies every product can be priced in; until the shop has loaded, the two it always sells in.
    const sellable = useShop((s) => s.currencies);
    const offered = (Object.keys(CURRENCIES) as Currency[]).filter((c) => c === currency || (sellable.length ? sellable.includes(c) : c === "GHS" || c === "USD"));
    return (
        <label className={className}>
            <span className="sr-only">Currency</span>
            <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="cursor-pointer border-0 bg-transparent py-0.5 pr-1 text-[13px] outline-none"
                style={{ color: "inherit" }}
            >
                {offered.map((c) => <option key={c} value={c} className="text-black">{CURRENCIES[c].label}</option>)}
            </select>
        </label>
    );
}
