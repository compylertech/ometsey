import { useEffect, useState } from "react"
import { fetchGiftCardOptions } from "@/lib/api"
import type { GiftCardOptions } from "@/lib/api"

const OFF: GiftCardOptions = { enabled: false, currencies: [], validityMonths: 12, maxScheduleMonths: 12 };

/**
 * The shop's gift card switch and limits; null while asking. If it can't be asked, gift cards are treated as off,
 * so nothing is offered that might not work.
 */
export function useGiftCardOptions(): GiftCardOptions | null {
    const [options, setOptions] = useState<GiftCardOptions | null>(null);
    useEffect(() => {
        const ctl = new AbortController();
        fetchGiftCardOptions(ctl.signal)
            .then((o) => setOptions(o?.enabled && o.currencies?.length ? o : OFF))
            .catch(() => { if (!ctl.signal.aborted) setOptions(OFF); });
        return () => ctl.abort();
    }, []);
    return options;
}
