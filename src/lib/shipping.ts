import { useEffect, useState } from "react"
import { fetchShippingRates } from "@/lib/api"
import type { ShippingRates, ShippingZone } from "@/lib/storefront-types"

let cached: ShippingRates | null = null;

/** The shop's shipping rates, or null while they load or if they cannot be reached. Asked for once per visit. */
export function useShippingRates(): ShippingRates | null {
    const [rates, setRates] = useState<ShippingRates | null>(cached);
    useEffect(() => {
        if (cached) return;
        let live = true;
        fetchShippingRates().then((r) => { cached = r; if (live) setRates(r); }, () => undefined);
        return () => { live = false; };
    }, []);
    return rates;
}

/** "Ghana" for a zone that covers Ghana or is collected from the shop, else "International". */
export const zoneGroup = (z: ShippingZone): "Ghana" | "International" => (z.pickup || z.countries.includes("GH") ? "Ghana" : "International");

const words = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/**
 * Which delivery zone an address falls in: the first active one, in order, that covers the country and, if it lists
 * areas, names one of them as a whole word in the city or region. The same rule the server charges by.
 */
export function matchZone(zones: ShippingZone[], country: string, city: string, region: string): ShippingZone | null {
    const place = ` ${words(`${city} ${region}`)} `;
    const code = country.trim().toUpperCase();
    return zones.find((z) => z.active && !z.pickup && z.countries.some((c) => c === "*" || c.toUpperCase() === code)
        && (!z.areas.length || z.areas.some((a) => { const w = words(a); return w !== "" && place.includes(` ${w} `); }))) ?? null;
}
