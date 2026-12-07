// global imports
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// local imports
import { fetchShippingZones, saveShippingZones, UnauthorizedError } from "../api";
import { useAdminData } from "../data";
import { Card, Empty, Notice, PageHead, btn, btnDanger, btnSolid, inputCls } from "../ui";
import { UNSAVED_PROMPT, useUnsavedChanges } from "../unsavedChanges";
import { matchZone } from "@/lib/shipping";
import type { ShippingZone } from "@/lib/storefront-types";

/** A zone as typed: lists are comma separated text, the rate is text until it is saved. */
interface Row { key: number; name: string; countries: string; areas: string; rate: string; currency: string; pickup: boolean; active: boolean; note: string }

const list = (text: string) => text.split(",").map((x) => x.trim()).filter(Boolean);
const toRow = (z: ShippingZone, key: number): Row => ({
    key, name: z.name, countries: z.countries.join(", "), areas: z.areas.join(", "), rate: String(z.rate), currency: z.currency,
    pickup: z.pickup, active: z.active, note: z.note ?? "",
});
const toZone = (r: Row): ShippingZone => ({
    name: r.name.trim(), countries: r.pickup ? [] : list(r.countries).map((c) => c.toUpperCase()), areas: r.pickup ? [] : list(r.areas),
    rate: Number(r.rate), currency: r.currency.trim().toUpperCase(), pickup: r.pickup, active: r.active, note: r.note.trim() || null,
});
const snapshot = (rows: Row[]) => JSON.stringify(rows.map((r) => ({ ...r, key: 0 })));

/** What is wrong with a row, or null. */
function problem(r: Row, all: Row[]): string | null {
    if (!r.name.trim()) return "Give this zone a name.";
    if (all.filter((o) => o.name.trim().toLowerCase() === r.name.trim().toLowerCase()).length > 1) return "Two zones have this name.";
    if (!/^\d+(\.\d{1,2})?$/.test(r.rate.trim()) || Number(r.rate) > 1_000_000) return "The rate must be a number, like 50 (0 for free).";
    if (!/^[A-Za-z]{3}$/.test(r.currency.trim())) return "The currency is a 3-letter code, like GHS.";
    if (!r.pickup) {
        const codes = list(r.countries);
        if (!codes.length) return "List the countries it covers, such as GH, or * for the rest of the world.";
        if (codes.some((c) => !/^([A-Za-z]{2}|\*)$/.test(c))) return "Countries are 2-letter codes (GH, NG) or * for the rest of the world.";
    }
    if (r.pickup && r.active && all.some((o) => o.key !== r.key && o.pickup && o.active)) return "Only one pick-up zone can be switched on.";
    return null;
}

const Labelled = ({ label, hint, children, className = "" }: { label: string; hint?: string; children: React.ReactNode; className?: string }) => (
    <label className={`block ${className}`}>
        <span className="mb-1 block text-[11px] text-black/50">{label}</span>{children}
        {hint && <span className="mt-1 block text-[11px] text-black/40">{hint}</span>}
    </label>
);

/**
 * The shop's shipping rates. Zones are tried from the top and the first that fits the buyer's address is the one
 * charged, so narrow zones ("Within Accra") go above wide ones ("Outside Accra"). Checkout and the Shipping & Delivery
 * page both read what is saved here.
 */
export function Shipping() {
    const { token, unauthorized } = useAdminData();
    const [rows, setRows] = useState<Row[] | null>(null);
    const [baseline, setBaseline] = useState("");
    const [loadError, setLoadError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [saved, setSaved] = useState(false);
    const next = useRef(1);
    const setUnsaved = useUnsavedChanges((s) => s.set);

    const load = useCallback(async () => {
        setLoadError(null);
        try {
            const zones = await fetchShippingZones(token);
            const r = zones.map((z) => toRow(z, next.current++));
            setRows(r);
            setBaseline(snapshot(r));
        } catch (err) {
            if (err instanceof UnauthorizedError) return unauthorized();
            setLoadError(err instanceof Error ? err.message : "Couldn’t load the shipping rates.");
        }
    }, [token, unauthorized]);
    useEffect(() => { void load(); }, [load]);

    const dirty = !!rows && snapshot(rows) !== baseline;
    useEffect(() => {
        setUnsaved(dirty);
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = UNSAVED_PROMPT; };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty, setUnsaved]);
    useEffect(() => () => setUnsaved(false), [setUnsaved]);

    const problems = useMemo(() => new Map((rows ?? []).map((r) => [r.key, problem(r, rows ?? [])])), [rows]);
    const valid = !!rows && rows.every((r) => !problems.get(r.key));

    const patch = (key: number, change: Partial<Row>) => { setSaved(false); setRows((rs) => rs?.map((r) => (r.key === key ? { ...r, ...change } : r)) ?? rs); };
    const move = (index: number, by: -1 | 1) => { setSaved(false); setRows((rs) => { if (!rs) return rs; const t = index + by; if (t < 0 || t >= rs.length) return rs; const c = [...rs]; [c[index], c[t]] = [c[t], c[index]]; return c; }); };
    const remove = (key: number) => { setSaved(false); setRows((rs) => rs?.filter((r) => r.key !== key) ?? rs); };
    const add = (pickup: boolean) => { setSaved(false); setRows((rs) => [...(rs ?? []), { key: next.current++, name: "", countries: pickup ? "" : "GH", areas: "", rate: "0", currency: rs?.[0]?.currency || "GHS", pickup, active: true, note: "" }]); };

    async function save() {
        if (!rows || !valid || busy) return;
        setBusy(true);
        setError(null);
        try {
            const zones = await saveShippingZones(token, rows.map(toZone));
            const r = zones.map((z) => toRow(z, next.current++));
            setRows(r);
            setBaseline(snapshot(r));
            setSaved(true);
        } catch (err) {
            if (err instanceof UnauthorizedError) return unauthorized();
            setError(err instanceof Error ? err.message : "The rates weren’t saved.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <div>
            <PageHead title="Shipping" subtitle="What buyers are charged for delivery, by where they live.">
                <button className={btn} onClick={() => void load()} disabled={busy || !dirty}>Discard changes</button>
                <button className={btnSolid} onClick={() => void save()} disabled={!dirty || !valid || busy}>{busy ? "Saving..." : "Save shipping"}</button>
            </PageHead>

            <div className="space-y-6 text-[13px]">
                <Notice>Zones are tried from the top, and the first one that fits the address is charged, so put narrow zones (like Within Accra) above wide ones (like Outside Accra). Use <b>*</b> as the country on the last zone to cover everywhere else. Once any delivery zone is on, an address no zone fits can’t check out. Rates are written in the zone’s currency and converted for buyers paying in another. New orders only; orders already placed keep what they were charged.</Notice>
                {saved && <Notice>Saved. Checkout and the Shipping &amp; Delivery page now use these rates.</Notice>}
                {error && <Notice tone="error">{error}</Notice>}

                {loadError ? <Notice tone="error">{loadError}</Notice> : !rows ? <Empty>Loading…</Empty> : (
                    <>
                        {rows.length === 0 && <Notice tone="warn">No shipping zones are set up, so buyers are charged the older per-product rates (or nothing). Add your zones below.</Notice>}
                        {rows.map((r, i) => (
                            <Card key={r.key} title={`${i + 1}. ${r.name.trim() || (r.pickup ? "Pick-up" : "New zone")}${r.pickup ? " · collected from the shop" : ""}${r.active ? "" : " · switched off"}`}
                                action={<span className="flex gap-2">
                                    <button className={btn} aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                                    <button className={btn} aria-label="Move down" disabled={i === rows.length - 1} onClick={() => move(i, 1)}>↓</button>
                                    <button className={btnDanger} onClick={() => remove(r.key)}>Remove</button>
                                </span>}>
                                <div className="grid gap-4 p-5 sm:grid-cols-[2fr_1fr_1fr]">
                                    <Labelled label="Name (shown to buyers)"><input className={inputCls} value={r.name} maxLength={100} onChange={(e) => patch(r.key, { name: e.target.value })} /></Labelled>
                                    <Labelled label="Rate (0 for free)"><input className={inputCls} value={r.rate} inputMode="decimal" onChange={(e) => patch(r.key, { rate: e.target.value })} /></Labelled>
                                    <Labelled label="Currency"><input className={`${inputCls} uppercase`} value={r.currency} maxLength={3} onChange={(e) => patch(r.key, { currency: e.target.value })} /></Labelled>
                                    {!r.pickup && <>
                                        <Labelled label="Countries" hint="2-letter codes, separated by commas: GH, NG. Use * for the rest of the world." className="sm:col-span-1"><input className={`${inputCls} uppercase`} value={r.countries} onChange={(e) => patch(r.key, { countries: e.target.value })} /></Labelled>
                                        <Labelled label="Only these areas (optional)" hint="Words in the buyer’s city or region, e.g. Accra, Tema. Leave empty for the whole country." className="sm:col-span-2"><input className={inputCls} value={r.areas} onChange={(e) => patch(r.key, { areas: e.target.value })} /></Labelled>
                                    </>}
                                    <Labelled label="Note (optional, shown on the shipping page)" className="sm:col-span-3"><input className={inputCls} value={r.note} maxLength={300} onChange={(e) => patch(r.key, { note: e.target.value })} /></Labelled>
                                    <label className="flex items-center gap-2 sm:col-span-3"><input type="checkbox" checked={r.active} onChange={(e) => patch(r.key, { active: e.target.checked })} />Switched on</label>
                                </div>
                                {problems.get(r.key) && <p role="alert" className="m-0 border-t border-[var(--a-border-soft)] px-5 py-3 text-[12px] text-red-700">{problems.get(r.key)}</p>}
                            </Card>
                        ))}
                        <div className="flex flex-wrap gap-3">
                            <button className={btn} onClick={() => add(false)}>Add a delivery zone</button>
                            {!rows.some((r) => r.pickup) && <button className={btn} onClick={() => add(true)}>Add store pick-up</button>}
                        </div>
                        <Checker rows={rows} />
                    </>
                )}
            </div>
        </div>
    );
}

/** Try an address against the zones as they are on screen (saved or not) to see what it would be charged. */
function Checker({ rows }: { rows: Row[] }) {
    const [country, setCountry] = useState("GH");
    const [city, setCity] = useState("");
    const [region, setRegion] = useState("");
    const zones = rows.filter((r) => !problem(r, rows)).map(toZone);
    const hit = matchZone(zones, country, city, region);
    const any = zones.some((z) => z.active && !z.pickup);
    return (
        <Card title="Check an address">
            <div className="grid gap-4 p-5 sm:grid-cols-3">
                <Labelled label="Country code"><input className={`${inputCls} uppercase`} value={country} maxLength={2} onChange={(e) => setCountry(e.target.value)} /></Labelled>
                <Labelled label="City"><input className={inputCls} value={city} onChange={(e) => setCity(e.target.value)} /></Labelled>
                <Labelled label="Region"><input className={inputCls} value={region} onChange={(e) => setRegion(e.target.value)} /></Labelled>
            </div>
            <p className="m-0 border-t border-[var(--a-border-soft)] px-5 py-3 text-[13px]">
                {!any ? "No delivery zone is on, so the older per-product rates would apply."
                    : hit ? <>Charged <b>{hit.name}</b>: {hit.rate === 0 ? "free" : `${hit.rate} ${hit.currency}`}.</>
                        : <span className="text-red-700">No zone fits this address, so it couldn’t check out.</span>}
            </p>
        </Card>
    );
}
