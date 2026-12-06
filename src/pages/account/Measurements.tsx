import { useEffect, useState } from "react"
import type { FormEvent } from "react"
import { Card, Message, Skeleton } from "@/components/account/ui"
import { dateOf } from "@/lib/account"
import { MEASURES, clearMeasurements, clearUsualSize, fetchPreferences, fetchSizeGuide, saveMeasurements, setUsualSize } from "@/lib/customer-api"
import type { Measure, Preferences, SizeGuide } from "@/lib/customer-api"
import { useApi, useLoad } from "@/lib/use-api"

const LABEL: Record<string, string> = { bust: "Bust", waist: "Waist", hips: "Hips", shoulderWidth: "Shoulder width", armLength: "Arm length", height: "Height" };
const FALLBACK_SIZES = ["UK 6", "UK 8", "UK 10", "UK 12", "UK 14", "UK 16", "UK 18"];
export const labelOf = (k: string) => LABEL[k] ?? k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
export const cell = (c: { min: number; max: number } | undefined) => (!c ? "—" : c.min === c.max ? String(c.min) : `${c.min}–${c.max}`);

/** The last order records a bare "12"; the buttons and the guide say "UK 12". */
const asGuideSize = (s: string, sizes: string[]) => (sizes.includes(s) ? s : sizes.find((x) => x.replace(/^UK\s*/i, "") === s.replace(/^UK\s*/i, "")) ?? s);

function UsualSize({ prefs, sizes, onChange }: { prefs: Preferences; sizes: string[]; onChange: (p: Preferences) => void }) {
    const suggested = prefs.suggestedSize ? asGuideSize(prefs.suggestedSize, sizes) : null;
    const api = useApi();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    async function pick(size: string) {
        setBusy(true); setError(null);
        try { onChange(await api((t) => (prefs.usualSize === size ? clearUsualSize(t) : setUsualSize(t, size)))); }
        catch (e) { setError((e as Error).message); }
        finally { setBusy(false); }
    }
    return (
        <Card title="Your usual size">
            <div role="group" aria-label="Your usual size" className="flex flex-wrap gap-2.5">
                {sizes.map((s) => (
                    <button key={s} type="button" aria-pressed={prefs.usualSize === s} disabled={busy} onClick={() => void pick(s)}
                        className={`min-h-11 min-w-[72px] border px-4 text-[13px] ${prefs.usualSize === s ? "border-[var(--om-ink)] bg-[var(--om-ink)] text-[var(--om-bg)]" : "border-[var(--om-border-strong)] bg-[var(--om-surface)] hover:border-[var(--om-ink)]"}`}>{s}</button>
                ))}
            </div>
            <p className="mb-0 mt-3 text-[13px] text-[var(--om-muted)]">
                {prefs.usualSize ? <>Saved. Tap it again to clear it.</> : suggested ? <>Based on your last order: {suggested}. <button type="button" className="underline" onClick={() => void pick(suggested)}>Use {suggested}</button></> : "Pick the size you usually wear."}
            </p>
            <div className="mt-3"><Message error={error} /></div>
        </Card>
    );
}

function Body({ prefs, onChange }: { prefs: Preferences; onChange: (p: Preferences) => void }) {
    const api = useApi();
    const saved = prefs.measurements;
    const [values, setValues] = useState<Record<Measure, string>>(() => Object.fromEntries(MEASURES.map((m) => [m, saved?.[m] != null ? String(saved[m]) : ""])) as Record<Measure, string>);
    const [errors, setErrors] = useState<Partial<Record<Measure, string>>>({});
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [ok, setOk] = useState<string | null>(null);
    // The form follows the saved set when it changes elsewhere (cleared, or saved from another tab).
    useEffect(() => { setValues(Object.fromEntries(MEASURES.map((m) => [m, prefs.measurements?.[m] != null ? String(prefs.measurements[m]) : ""])) as Record<Measure, string>); }, [prefs.measurements]);

    async function submit(e: FormEvent) {
        e.preventDefault();
        setError(null); setOk(null);
        const found: Partial<Record<Measure, string>> = {};
        const body: Record<string, number> = {};
        for (const m of MEASURES) {
            const raw = values[m].trim().replace(",", ".");
            if (!raw) continue;
            const n = Number(raw);
            if (!Number.isFinite(n) || n < 10 || n > 300) found[m] = "Enter a number between 10 and 300.";
            else body[m] = n;
        }
        setErrors(found);
        if (Object.keys(found).length) return;
        if (!Object.keys(body).length) { setError("Enter at least one measurement."); return; }
        setBusy(true);
        try { onChange(await api((t) => saveMeasurements(t, body))); setOk("Your measurements are saved."); }
        catch (err) { setError((err as Error).message); }
        finally { setBusy(false); }
    }
    async function clear() {
        setBusy(true); setError(null); setOk(null);
        try { onChange(await api(clearMeasurements)); setOk("Your measurements were cleared."); }
        catch (err) { setError((err as Error).message); }
        finally { setBusy(false); }
    }

    return (
        <form onSubmit={submit} noValidate className="border border-[var(--om-border)] bg-[var(--om-surface)] p-7">
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="eyebrow m-0">Body measurements (cm)</h2>
                <span className="text-[12px] text-[var(--om-muted)]">Last updated: {prefs.measurementsUpdatedAt ? dateOf(prefs.measurementsUpdatedAt) : "never"}</span>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {MEASURES.map((m) => (
                    <div key={m}>
                        <label htmlFor={`m-${m}`} className="mb-1.5 block text-[12px] font-medium">{LABEL[m]}</label>
                        <input id={`m-${m}`} inputMode="decimal" value={values[m]} onChange={(e) => setValues((v) => ({ ...v, [m]: e.target.value }))}
                            aria-invalid={!!errors[m]} aria-describedby={errors[m] ? `m-${m}-e` : undefined} placeholder="cm" className="field" />
                        {errors[m] && <p id={`m-${m}-e`} role="alert" className="mb-0 mt-1 text-[12px] text-[var(--om-danger)]">{errors[m]}</p>}
                    </div>
                ))}
            </div>
            <details className="mt-5 text-[13px] text-[var(--om-ink-soft)]">
                <summary className="cursor-pointer underline">How to measure</summary>
                <ul className="mb-0 mt-2 list-disc pl-5 leading-6">
                    <li><b>Bust:</b> around the fullest part of your chest, tape level.</li>
                    <li><b>Waist:</b> around the narrowest part of your waist.</li>
                    <li><b>Hips:</b> around the fullest part of your hips.</li>
                    <li><b>Shoulder width:</b> across your back from one shoulder bone to the other.</li>
                    <li><b>Arm length:</b> from the shoulder bone to the wrist, arm slightly bent.</li>
                    <li><b>Height:</b> standing, without shoes.</li>
                </ul>
            </details>
            <p className="mb-0 mt-4 text-[12px] text-[var(--om-muted)]">Saving replaces your whole set, so anything you leave empty is cleared.</p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
                <button type="submit" disabled={busy} className="btn-solid">{busy ? "Saving…" : "Save measurements"}</button>
                {saved && <button type="button" disabled={busy} onClick={() => void clear()} className="btn-line">Clear all</button>}
                <Message error={error} ok={ok} />
            </div>
        </form>
    );
}

function Guide({ guide, usual }: { guide: SizeGuide; usual: string | null }) {
    return (
        <Card title="Ometsey size guide">
            <div className="overflow-x-auto">
                <table className="w-full min-w-[320px] border-collapse text-left">
                    <caption className="sr-only">Body measurements in {guide.unit} for each size</caption>
                    <thead><tr className="border-b border-[var(--om-border-strong)]">
                        <th scope="col" className="py-2.5 pr-4 text-[12px] font-semibold">Size</th>
                        {guide.columns.map((c) => <th key={c} scope="col" className="py-2.5 pr-4 text-[12px] font-semibold">{labelOf(c)} ({guide.unit})</th>)}
                    </tr></thead>
                    <tbody>{guide.rows.map((r) => (
                        <tr key={r.size} aria-current={r.size === usual ? "true" : undefined} className={`border-b border-[var(--om-border)] ${r.size === usual ? "bg-[var(--om-surface-muted)] font-semibold" : ""}`}>
                            <th scope="row" className="py-2.5 pr-4 font-inherit">{r.size}{r.size === usual && <span className="ml-2 text-[11px] font-normal text-[var(--om-muted)]">your size</span>}</th>
                            {guide.columns.map((c) => <td key={c} className="py-2.5 pr-4">{cell(r.measurements[c])}</td>)}
                        </tr>
                    ))}</tbody>
                </table>
            </div>
        </Card>
    );
}

export function Measurements() {
    const prefs = useLoad(fetchPreferences);
    const [guide, setGuide] = useState<SizeGuide | null>(null);
    useEffect(() => { fetchSizeGuide().then(setGuide, () => setGuide(null)); }, []);
    const sizes = guide?.rows.length ? guide.rows.map((r) => r.size) : FALLBACK_SIZES;
    return (
        <section>
            <h1 className="serif m-0 mb-6 text-[40px] font-normal">Measurements &amp; sizing</h1>
            {prefs.loading ? <Skeleton className="h-96" /> : prefs.error || !prefs.data ? (
                <div role="alert" className="border border-[var(--om-danger)] p-6">We couldn’t load your measurements. {prefs.error} <button onClick={prefs.reload} className="underline">Try again</button></div>
            ) : (
                <div className="flex max-w-3xl flex-col gap-8">
                    <UsualSize prefs={prefs.data} sizes={sizes} onChange={prefs.set} />
                    <Body prefs={prefs.data} onChange={prefs.set} />
                    {guide && guide.rows.length > 0 && <Guide guide={guide} usual={prefs.data.usualSize} />}
                </div>
            )}
        </section>
    );
}
