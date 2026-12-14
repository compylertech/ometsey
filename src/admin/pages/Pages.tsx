// global imports
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

// local imports
import { blocksToText, linkProblem } from "@/lib/page-text";
import type { SavedPage } from "@/lib/storefront-types";
import { DATES as PRIVACY_DATES, FOOTER as PRIVACY_FOOTER, SECTIONS as PRIVACY } from "@/pages/PrivacyPolicy";
import { DATES as RETURNS_DATES, FOOTER as RETURNS_FOOTER, SECTIONS as RETURNS } from "@/pages/ReturnsExchanges";
import { DATES as TERMS_DATES, FOOTER as TERMS_FOOTER, SECTIONS as TERMS } from "@/pages/TermsOfService";
import { GROUPS as FAQ } from "@/pages/Faq";
import { fetchSavedPages, revertSavedPage, saveSavedPage, UnauthorizedError } from "../api";
import type { SavePageBody } from "../api";
import { useAdminData } from "../data";
import { Card, Empty, Notice, PageHead, Td, Th, btn, btnDanger, btnSolid, fmtDateTime, inputCls } from "../ui";
import { UNSAVED_PROMPT, useUnsavedChanges } from "../unsavedChanges";

interface PageInfo { slug: string; title: string; kind: "SECTIONS" | "FAQ"; blurb: string }
const PAGES: PageInfo[] = [
    { slug: "faq", title: "FAQs", kind: "FAQ", blurb: "Questions and answers, in groups" },
    { slug: "terms-of-service", title: "Terms of Service", kind: "SECTIONS", blurb: "Numbered sections of text" },
    { slug: "privacy-policy", title: "Privacy Policy", kind: "SECTIONS", blurb: "Numbered sections of text" },
    { slug: "returns-and-exchanges", title: "Returns & Exchanges", kind: "SECTIONS", blurb: "Numbered sections of text" },
];

// ---------------------------------------------------------------- the draft being edited

interface SectionRow { key: number; title: string; body: string }
interface ItemRow { key: number; question: string; answer: string }
interface GroupRow { key: number; title: string; items: ItemRow[] }
interface Draft { sections: SectionRow[]; groups: GroupRow[]; footer: string; dates: string }

let keys = 1;
const k = () => keys++;

/** The text built into the site, as a draft, so an unedited page opens ready to change instead of empty. */
function builtIn(slug: string): Draft {
    if (slug === "faq") return { sections: [], footer: "", dates: "", groups: FAQ.map((g) => ({ key: k(), title: g.title, items: g.items.map((i) => ({ key: k(), question: i.q, answer: i.a })) })) };
    const [sections, footer, dates] = slug === "terms-of-service" ? [TERMS, TERMS_FOOTER, TERMS_DATES] : slug === "privacy-policy" ? [PRIVACY, PRIVACY_FOOTER, PRIVACY_DATES] : [RETURNS, RETURNS_FOOTER, RETURNS_DATES];
    return { groups: [], footer: footer.join("\n"), dates: dates.join("\n"), sections: sections.map((s) => ({ key: k(), title: s.title, body: blocksToText(s.blocks) })) };
}
function fromSaved(p: SavedPage): Draft {
    return {
        sections: p.sections.map((s) => ({ key: k(), title: s.title, body: s.body })),
        groups: p.groups.map((g) => ({ key: k(), title: g.title, items: g.items.map((i) => ({ key: k(), question: i.question, answer: i.answer })) })),
        footer: p.footer.join("\n"), dates: p.dates.join("\n"),
    };
}
const lines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);
function toBody(kind: "SECTIONS" | "FAQ", d: Draft): SavePageBody {
    return kind === "FAQ"
        ? { groups: d.groups.map((g) => ({ title: g.title.trim(), items: g.items.map((i) => ({ question: i.question.trim(), answer: i.answer.trim() })) })) }
        : { sections: d.sections.map((s) => ({ title: s.title.trim(), body: s.body.trim() })), footer: lines(d.footer), dates: lines(d.dates) };
}
const snapshot = (d: Draft) => JSON.stringify({ ...d, sections: d.sections.map((s) => ({ ...s, key: 0 })), groups: d.groups.map((g) => ({ ...g, key: 0, items: g.items.map((i) => ({ ...i, key: 0 })) })) });

/** The first thing wrong with the draft, or null. */
function problem(kind: "SECTIONS" | "FAQ", d: Draft): string | null {
    if (kind === "SECTIONS") {
        if (!d.sections.length) return "Add at least one section.";
        for (const [n, s] of d.sections.entries()) {
            if (!s.title.trim()) return `Section ${n + 1} needs a title.`;
            if (!s.body.trim()) return `Section ${n + 1} (“${s.title.trim()}”) needs some text.`;
            const bad = linkProblem(s.body);
            if (bad) return `Section ${n + 1} (“${s.title.trim()}”): ${bad}`;
        }
        return null;
    }
    if (!d.groups.length) return "Add at least one group of questions.";
    for (const g of d.groups) {
        if (!g.title.trim()) return "Every group needs a title.";
        if (!g.items.length) return `The group “${g.title.trim()}” needs at least one question.`;
        for (const i of g.items) {
            if (!i.question.trim()) return `A question in “${g.title.trim()}” has no question written.`;
            if (!i.answer.trim()) return `“${i.question.trim()}” needs an answer.`;
            const bad = linkProblem(i.answer);
            if (bad) return `“${i.question.trim()}”: ${bad}`;
        }
    }
    return null;
}

const Labelled = ({ label, hint, children, className = "" }: { label: string; hint?: string; children: React.ReactNode; className?: string }) => (
    <label className={`block ${className}`}>
        <span className="mb-1 block text-[11px] text-black/50">{label}</span>{children}
        {hint && <span className="mt-1 block text-[11px] text-black/40">{hint}</span>}
    </label>
);
function swap<T>(list: T[], i: number, by: -1 | 1): T[] { const t = i + by; if (t < 0 || t >= list.length) return list; const c = [...list]; [c[i], c[t]] = [c[t], c[i]]; return c; }
const Arrows = ({ i, count, onMove }: { i: number; count: number; onMove: (by: -1 | 1) => void }) => (
    <>
        <button className={btn} aria-label="Move up" disabled={i === 0} onClick={() => onMove(-1)}>↑</button>
        <button className={btn} aria-label="Move down" disabled={i === count - 1} onClick={() => onMove(1)}>↓</button>
    </>
);

// ---------------------------------------------------------------- one page's editor

function Editor({ info, saved, onSaved, onReverted, onBack }: { info: PageInfo; saved: SavedPage | undefined; onSaved: (p: SavedPage) => void; onReverted: () => void; onBack: () => void }) {
    const { token, unauthorized } = useAdminData();
    const [draft, setDraft] = useState<Draft>(() => (saved ? fromSaved(saved) : builtIn(info.slug)));
    const [baseline, setBaseline] = useState(() => snapshot(draft));
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState<string | null>(null);
    const setUnsaved = useUnsavedChanges((s) => s.set);
    // An unedited page opens on the site's own text; it only becomes the shop's version once saved.
    const usingBuiltIn = !saved;
    const dirty = snapshot(draft) !== baseline;
    const issue = useMemo(() => problem(info.kind, draft), [info.kind, draft]);

    useEffect(() => {
        setUnsaved(dirty);
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = UNSAVED_PROMPT; };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty, setUnsaved]);
    useEffect(() => () => setUnsaved(false), [setUnsaved]);

    const change = (fn: (d: Draft) => Draft) => { setDone(null); setDraft(fn); };

    async function save() {
        if (issue || busy) return;
        setBusy(true);
        setError(null);
        try {
            const p = await saveSavedPage(token, info.slug, toBody(info.kind, draft));
            onSaved(p);
            setBaseline(snapshot(draft));
            setDone("Saved. This is now what shoppers read on the page (within a minute).");
        } catch (err) {
            if (err instanceof UnauthorizedError) return unauthorized();
            setError(err instanceof Error ? err.message : "The page wasn’t saved.");
        } finally { setBusy(false); }
    }
    async function revert() {
        if (!window.confirm(`Go back to the built-in text for “${info.title}”? Your saved version will be deleted.`)) return;
        setBusy(true);
        setError(null);
        try {
            await revertSavedPage(token, info.slug);
            const d = builtIn(info.slug);
            setDraft(d);
            setBaseline(snapshot(d));
            onReverted();
            setDone("Done. The page shows the built-in text again.");
        } catch (err) {
            if (err instanceof UnauthorizedError) return unauthorized();
            setError(err instanceof Error ? err.message : "Couldn’t go back to the built-in text.");
        } finally { setBusy(false); }
    }
    function discard() { const d = saved ? fromSaved(saved) : builtIn(info.slug); setDraft(d); setBaseline(snapshot(d)); setDone(null); }

    return (
        <div>
            <PageHead title={info.title} subtitle={info.kind === "FAQ" ? "Questions and answers shoppers read on the FAQ page." : "Sections shoppers read on this page. They are numbered automatically."}>
                <a className={btn} href={`/pages/${info.slug}`} target="_blank" rel="noreferrer">View live page</a>
                <button className={btn} onClick={discard} disabled={busy || !dirty}>Discard changes</button>
                <button className={btnSolid} onClick={() => void save()} disabled={!dirty || !!issue || busy}>{busy ? "Saving..." : "Save page"}</button>
            </PageHead>
            <div className="space-y-6 text-[13px]">
                <button className="a-link" onClick={onBack}>← All pages</button>
                {usingBuiltIn && !done && <Notice>You are looking at the text built into the website. Change what you like and press <b>Save page</b>: from then on the page shows your version. Nothing changes for shoppers until you save.</Notice>}
                <Notice>Write plainly. A blank line starts a new paragraph. Start lines with <b>-</b> for a bulleted list. Start a line with <b>##</b> for a small heading. Write <b>[words](/pages/faq)</b> to make a link to a page on the site (or an https:// address). Email addresses link automatically.</Notice>
                {done && <Notice>{done}</Notice>}
                {error && <Notice tone="error">{error}</Notice>}
                {issue && <Notice tone="warn">{issue}</Notice>}

                {info.kind === "SECTIONS" ? (
                    <>
                        {draft.sections.map((s, i) => (
                            <Card key={s.key} title={`${i + 1}. ${s.title.trim() || "New section"}`}
                                action={<span className="flex gap-2">
                                    <Arrows i={i} count={draft.sections.length} onMove={(by) => change((d) => ({ ...d, sections: swap(d.sections, i, by) }))} />
                                    <button className={btnDanger} onClick={() => change((d) => ({ ...d, sections: d.sections.filter((x) => x.key !== s.key) }))}>Remove</button>
                                </span>}>
                                <div className="grid gap-4 p-5">
                                    <Labelled label="Section title"><input className={inputCls} value={s.title} maxLength={150} onChange={(e) => change((d) => ({ ...d, sections: d.sections.map((x) => (x.key === s.key ? { ...x, title: e.target.value } : x)) }))} /></Labelled>
                                    <Labelled label="Text"><textarea className={`${inputCls} font-mono text-[12.5px] leading-6`} rows={Math.min(24, Math.max(6, s.body.split("\n").length + 1))} value={s.body} maxLength={20000} onChange={(e) => change((d) => ({ ...d, sections: d.sections.map((x) => (x.key === s.key ? { ...x, body: e.target.value } : x)) }))} /></Labelled>
                                </div>
                            </Card>
                        ))}
                        <div><button className={btn} onClick={() => change((d) => ({ ...d, sections: [...d.sections, { key: k(), title: "", body: "" }] }))}>Add a section</button></div>
                        <Card title="Closing lines and dates">
                            <div className="grid gap-4 p-5 sm:grid-cols-2">
                                <Labelled label="Closing lines (one per line)" hint="Shown after the last section, such as “Thank you for choosing Ometsey.”"><textarea className={inputCls} rows={4} value={draft.footer} onChange={(e) => change((d) => ({ ...d, footer: e.target.value }))} /></Labelled>
                                <Labelled label="Dates (one per line)" hint="Shown at the very end, such as “Last Updated: 6 December 2026”."><textarea className={inputCls} rows={4} value={draft.dates} onChange={(e) => change((d) => ({ ...d, dates: e.target.value }))} /></Labelled>
                            </div>
                        </Card>
                    </>
                ) : (
                    <>
                        {draft.groups.map((g, gi) => (
                            <Card key={g.key} title={`${g.title.trim() || "New group"} · ${g.items.length} question${g.items.length === 1 ? "" : "s"}`}
                                action={<span className="flex gap-2">
                                    <Arrows i={gi} count={draft.groups.length} onMove={(by) => change((d) => ({ ...d, groups: swap(d.groups, gi, by) }))} />
                                    <button className={btnDanger} onClick={() => change((d) => ({ ...d, groups: d.groups.filter((x) => x.key !== g.key) }))}>Remove group</button>
                                </span>}>
                                <div className="space-y-5 p-5">
                                    <Labelled label="Group title"><input className={inputCls} value={g.title} maxLength={150} onChange={(e) => change((d) => ({ ...d, groups: d.groups.map((x) => (x.key === g.key ? { ...x, title: e.target.value } : x)) }))} /></Labelled>
                                    {g.items.map((it, ii) => (
                                        <div key={it.key} className="border border-[var(--a-border)] p-4">
                                            <div className="mb-3 flex items-center justify-between gap-3">
                                                <span className="text-[11px] uppercase tracking-wide text-black/45">Question {ii + 1}</span>
                                                <span className="flex gap-2">
                                                    <Arrows i={ii} count={g.items.length} onMove={(by) => change((d) => ({ ...d, groups: d.groups.map((x) => (x.key === g.key ? { ...x, items: swap(x.items, ii, by) } : x)) }))} />
                                                    <button className={btnDanger} onClick={() => change((d) => ({ ...d, groups: d.groups.map((x) => (x.key === g.key ? { ...x, items: x.items.filter((y) => y.key !== it.key) } : x)) }))}>Remove</button>
                                                </span>
                                            </div>
                                            <div className="grid gap-3">
                                                <Labelled label="Question"><input className={inputCls} value={it.question} maxLength={300} onChange={(e) => change((d) => ({ ...d, groups: d.groups.map((x) => (x.key === g.key ? { ...x, items: x.items.map((y) => (y.key === it.key ? { ...y, question: e.target.value } : y)) } : x)) }))} /></Labelled>
                                                <Labelled label="Answer"><textarea className={inputCls} rows={Math.min(14, Math.max(3, it.answer.split("\n").length + 1))} value={it.answer} maxLength={5000} onChange={(e) => change((d) => ({ ...d, groups: d.groups.map((x) => (x.key === g.key ? { ...x, items: x.items.map((y) => (y.key === it.key ? { ...y, answer: e.target.value } : y)) } : x)) }))} /></Labelled>
                                            </div>
                                        </div>
                                    ))}
                                    <button className={btn} onClick={() => change((d) => ({ ...d, groups: d.groups.map((x) => (x.key === g.key ? { ...x, items: [...x.items, { key: k(), question: "", answer: "" }] } : x)) }))}>Add a question</button>
                                </div>
                            </Card>
                        ))}
                        <div><button className={btn} onClick={() => change((d) => ({ ...d, groups: [...d.groups, { key: k(), title: "", items: [{ key: k(), question: "", answer: "" }] }] }))}>Add a group</button></div>
                    </>
                )}

                {saved && <div className="border-t border-[var(--a-border)] pt-5"><button className={btnDanger} onClick={() => void revert()} disabled={busy}>Go back to the built-in text</button><span className="ml-3 text-[12px] text-black/50">Deletes your saved version of this page.</span></div>}
            </div>
        </div>
    );
}

// ---------------------------------------------------------------- the list

/**
 * The written pages shoppers read (FAQ, Terms, Privacy, Returns). A page shows the text built into the website until the
 * shop saves its own version here. Each opens on its own, the way Pop-ups do.
 */
export function Pages() {
    const { token, unauthorized } = useAdminData();
    const [saved, setSaved] = useState<SavedPage[] | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [params, setParams] = useSearchParams();

    const load = useCallback(async () => {
        setLoadError(null);
        try { setSaved(await fetchSavedPages(token)); } catch (err) {
            if (err instanceof UnauthorizedError) return unauthorized();
            setLoadError(err instanceof Error ? err.message : "Couldn’t load the pages.");
        }
    }, [token, unauthorized]);
    useEffect(() => { void load(); }, [load]);

    const open = PAGES.find((p) => p.slug === params.get("open"));
    const savedOf = (slug: string) => saved?.find((p) => p.slug === slug);

    if (open && saved) {
        const here = savedOf(open.slug);
        return <Editor key={open.slug} info={open} saved={here}
            onSaved={(p) => setSaved((list) => [p, ...(list ?? []).filter((x) => x.slug !== p.slug)])}
            onReverted={() => setSaved((list) => (list ?? []).filter((x) => x.slug !== open.slug))}
            onBack={() => setParams({})} />;
    }
    return (
        <div>
            <PageHead title="Pages" subtitle="The written pages on your website. Edit the words without a developer." />
            <div className="space-y-6 text-[13px]">
                <Notice>Each page shows the text built into the website until you save your own version here. Open a page to read and change it; <b>View live page</b> shows what shoppers see.</Notice>
                {loadError ? <Notice tone="error">{loadError} <button className="a-link" onClick={() => void load()}>Try again</button></Notice> : !saved ? <Empty>Loading…</Empty> : (
                    <Card flush>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[640px] border-collapse">
                                <thead><tr><Th>Page</Th><Th>Text</Th><Th>Last saved</Th><Th right /></tr></thead>
                                <tbody>{PAGES.map((p) => {
                                    const s = savedOf(p.slug);
                                    return (
                                        <tr key={p.slug} className="cursor-pointer border-t border-[var(--a-border-soft)]" onClick={() => setParams({ open: p.slug })}>
                                            <Td><button className="font-medium underline-offset-2 hover:underline" onClick={(e) => { e.stopPropagation(); setParams({ open: p.slug }); }}>{p.title}</button><span className="block text-[11px] text-black/45">{p.blurb} · /pages/{p.slug}</span></Td>
                                            <Td><span className={`px-1.5 py-0.5 text-[10px] uppercase tracking-wide ${s ? "bg-green-100 text-green-800" : "bg-black/10 text-black/55"}`}>{s ? "Edited by you" : "Built-in text"}</span></Td>
                                            <Td>{s?.updatedAt ? fmtDateTime(s.updatedAt) : "—"}</Td>
                                            <Td right><span className="text-[12px] text-black/50">Open →</span></Td>
                                        </tr>
                                    );
                                })}</tbody>
                            </table>
                        </div>
                    </Card>
                )}
            </div>
        </div>
    );
}
