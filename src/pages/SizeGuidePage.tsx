import { useEffect, useState } from "react"
import { PageShell } from "@/components/Form"
import { fetchSizeGuide, type SizeGuide } from "@/lib/customer-api"
import { cell, labelOf } from "@/pages/account/Measurements"

/** The public size table: body measurements for each size, as the shop keeps them. */
export function SizeGuidePage() {
    const [guide, setGuide] = useState<SizeGuide | null>(null);
    const [failed, setFailed] = useState(false);
    useEffect(() => { fetchSizeGuide().then(setGuide, () => setFailed(true)); }, []);
    return (
        <PageShell title="Size guide">
            <div className="mx-auto max-w-2xl text-[14px] leading-7">
                <p className="mb-8 text-center">Measure your bust, waist and hips and find the size that suits you best. Between two sizes, or unsure? Write to us and we will help.</p>
                {failed && <p role="alert" className="text-center text-black/60">We couldn’t load the size guide just now. Please try again in a moment.</p>}
                {!guide && !failed && <p className="text-center text-black/50">Loading…</p>}
                {guide && (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[320px] border-collapse text-left text-[13px]">
                            <caption className="sr-only">Body measurements in {guide.unit} for each size</caption>
                            <thead><tr className="border-b border-black/30">
                                <th scope="col" className="py-3 pr-4 font-semibold">Size</th>
                                {guide.columns.map((c) => <th key={c} scope="col" className="py-3 pr-4 font-semibold">{labelOf(c)} ({guide.unit})</th>)}
                            </tr></thead>
                            <tbody>{guide.rows.map((r) => (
                                <tr key={r.size} className="border-b border-black/10">
                                    <th scope="row" className="py-3 pr-4 font-normal">{r.size}</th>
                                    {guide.columns.map((c) => <td key={c} className="py-3 pr-4">{cell(r.measurements[c])}</td>)}
                                </tr>
                            ))}</tbody>
                        </table>
                    </div>
                )}
            </div>
        </PageShell>
    );
}
