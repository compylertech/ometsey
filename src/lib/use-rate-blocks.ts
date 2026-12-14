import type { PolicyBlock } from "@/pages/PolicyPage";
import { useShippingRates, zoneGroup } from "@/lib/shipping";
import { useMoney } from "@/store/market";

/**
 * Replaces the live shipping-fees placeholder in a page's blocks with the shop's own rates, Ghana then International, read
 * from what Admin → Shipping has saved so the page and the checkout always agree. With no rates set up it leaves the
 * placeholder out. Blocks without the placeholder come back unchanged.
 */
export function useRateBlocks(): (blocks: PolicyBlock[]) => PolicyBlock[] {
    const { fmt } = useMoney();
    const zones = useShippingRates()?.zones ?? [];
    // Whole amounts read better here: "₵ 50", not "₵ 50.00".
    const price = (rate: number, currency: string) => (rate === 0 ? "Free" : fmt(rate, currency).replace(/\.00$/, ""));
    const group = (name: "Ghana" | "International") => zones.filter((z) => zoneGroup(z) === name)
        .map((z): [string, string, string?] => [z.name, price(z.rate, z.currency), z.note ?? undefined]);
    const ghana = group("Ghana");
    const abroad = group("International");
    const tables: PolicyBlock[] = [
        ...(ghana.length ? [{ sub: "Ghana" }, { rates: ghana }] : []),
        ...(abroad.length ? [{ sub: "International" }, { rates: abroad }] : []),
    ];
    return (blocks) => blocks.flatMap((b) => (typeof b === "object" && "live" in b ? tables : [b]));
}
