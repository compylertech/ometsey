import { Link } from "react-router-dom"
import { formatMoney, knownCurrency } from "@/lib/money"
import { transitDays, HANDLING_DAYS } from "@/lib/seo-core.js"
import type { ShippingZone } from "@/lib/storefront-types"

const range = (d: { min: number; max: number }) => `${d.min}–${d.max} working days`;

/** The cheapest charge among zones, written as "from ₵50". Rates are in the currency the shop charges them in. */
function from(zones: ShippingZone[]): string {
    if (!zones.length) return "";
    const cheapest = zones.reduce((a, b) => (b.rate < a.rate ? b : a));
    const cur = knownCurrency(cheapest.currency);
    return cur ? `from ${formatMoney(cheapest.rate, cur).replace(/\.00$/, "")}` : "";
}

/**
 * Delivery on every product page: how long an order takes to prepare, how long each region takes to arrive and what it costs,
 * read from the shop's own shipping zones so it always agrees with checkout and with the structured data search engines read.
 */
export function DeliveryInfo({ zones }: { zones?: ShippingZone[] }) {
    const ship = (zones ?? []).filter((z) => z.active && !z.pickup);
    const accra = ship.filter((z) => z.countries.includes("GH") && z.areas.some((a) => /accra/i.test(a)));
    const ghana = ship.filter((z) => z.countries.includes("GH") && !z.areas.some((a) => /accra/i.test(a)));
    const world = ship.filter((z) => !z.countries.includes("GH"));
    const rows: [string, string, string][] = [];
    if (accra.length) rows.push(["Accra", range(transitDays(accra[0])), from(accra)]);
    if (ghana.length) rows.push(["Elsewhere in Ghana", range(transitDays(ghana[0])), from(ghana)]);
    if (world.length) rows.push(["Worldwide, by DHL Express", range(transitDays(world[0])), from(world)]);
    return (
        <div className="mt-6 border-t border-black/10 pt-5 text-xs leading-6 text-black/65">
            <p className="label m-0 mb-2">Delivery</p>
            <p className="m-0">We prepare your order in {HANDLING_DAYS.min}–{HANDLING_DAYS.max} working days, then ship it.</p>
            {rows.length > 0 ? (
                <ul className="m-0 mt-2 list-none p-0">
                    {rows.map(([where, time, cost]) => (
                        <li key={where} className="flex justify-between gap-4"><span>{where}: {time}</span>{cost && <span className="whitespace-nowrap">{cost}</span>}</li>
                    ))}
                </ul>
            ) : <p className="m-0 mt-2">Worldwide shipping.</p>}
            <p className="m-0 mt-2">The exact cost is shown at checkout for your address. <Link to="/pages/shipping-and-delivery" className="ulink">Shipping &amp; delivery</Link></p>
        </div>
    );
}
