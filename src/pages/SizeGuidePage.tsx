import { useEffect, useRef, useState } from "react"
import { PageShell } from "@/components/Form"
import { fetchSizeGuide, type SizeGuide } from "@/lib/customer-api"
import { labelOf } from "@/pages/account/Measurements"

/** The shop keeps the guide in centimetres; shoppers read it in inches, to the nearest half. */
const inches = (cm: number) => Math.round((cm / 2.54) * 2) / 2;
const inchCell = (c: { min: number; max: number } | undefined) => {
    if (!c) return "—";
    const lo = inches(c.min), hi = inches(c.max);
    return lo === hi ? String(lo) : `${lo}–${hi}`;
};

/** Loads the shop's size table and draws it. Shared by the page and the product page's pop-up. */
function SizeTable() {
    const [guide, setGuide] = useState<SizeGuide | null>(null);
    const [failed, setFailed] = useState(false);
    useEffect(() => { fetchSizeGuide().then(setGuide, () => setFailed(true)); }, []);
    return (
        <>
            {failed && <p role="alert" className="text-center text-black/60">We couldn’t load the size guide just now. Please try again in a moment.</p>}
            {!guide && !failed && <p className="text-center text-black/50">Loading…</p>}
            {guide && (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[320px] border-collapse text-left text-[13px]">
                        <caption className="sr-only">Body measurements in inches for each size</caption>
                        <thead><tr className="border-b border-black/30">
                            <th scope="col" className="py-3 pr-4 font-semibold">Size</th>
                            {guide.columns.map((c) => <th key={c} scope="col" className="py-3 pr-4 font-semibold">{labelOf(c)} (in)</th>)}
                        </tr></thead>
                        <tbody>{guide.rows.map((r) => (
                            <tr key={r.size} className="border-b border-black/10">
                                <th scope="row" className="py-3 pr-4 font-normal">{r.size}</th>
                                {guide.columns.map((c) => <td key={c} className="py-3 pr-4">{inchCell(r.measurements[c])}</td>)}
                            </tr>
                        ))}</tbody>
                    </table>
                </div>
            )}
        </>
    );
}

const INTRO = "Measure your bust, waist and hips and find the size that suits you best. Between two sizes, or unsure? Write to us and we will help.";

/** The public size table: body measurements for each size, as the shop keeps them. */
export function SizeGuidePage() {
    return (
        <PageShell title="Size guide">
            <div className="mx-auto max-w-2xl text-[14px] leading-7">
                <p className="mb-8 text-center">{INTRO}</p>
                <SizeTable />
            </div>
        </PageShell>
    );
}

/** The same table in a pop-up, so a shopper can check a size without leaving the product. */
export function SizeGuideDialog({ onClose }: { onClose: () => void }) {
    const ref = useRef<HTMLDialogElement>(null);
    useEffect(() => { ref.current?.showModal(); }, []);
    return (
        <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}
            aria-labelledby="size-guide-title" className="m-auto w-[min(92vw,40rem)] border border-black/20 bg-paper p-0 backdrop:bg-black/40">
            <div className="p-6 text-[14px] leading-7">
                <div className="mb-4 flex items-start justify-between gap-4">
                    <h2 id="size-guide-title" className="label m-0">Size guide</h2>
                    <button type="button" onClick={onClose} className="label ulink">Close</button>
                </div>
                <p className="mb-6">{INTRO}</p>
                <SizeTable />
            </div>
        </dialog>
    );
}
