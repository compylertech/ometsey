import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { PageShell } from "@/components/Form"
import { parseBody } from "@/lib/page-text"
import { useRateBlocks } from "@/lib/use-rate-blocks"
import { useSavedPage } from "@/lib/use-saved-page"

/** A paragraph, a bulleted list, or lines set one under another (an address block). */
export type PolicyBlock = string | { sub: string } | { rates: [string, string, string?][] } | { list: string[] } | { lines: string[] } | { live: "shipping-rates" };
export interface PolicySection { title: string; blocks: PolicyBlock[] }

/** An email address in a line becomes a mailto link. */
const withEmail = (line: string): ReactNode => {
    const match = line.match(/^(.*?)([\w.+-]+@[\w-]+\.[\w.]+)(.*)$/);
    return match ? <>{match[1]}<a href={`mailto:${match[2]}`} className="ulink">{match[2]}</a>{match[3]}</> : line;
};

/** A line of text: [words](/page) is a link (inside the site, or https/mailto), and an email address is a mailto link. */
export const linked = (line: string): ReactNode => {
    const parts: ReactNode[] = [];
    let last = 0;
    let n = 0;
    for (const m of line.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
        if (m.index > last) parts.push(<span key={n++}>{withEmail(line.slice(last, m.index))}</span>);
        const url = m[2];
        parts.push(url.startsWith("/") && !url.startsWith("//")
            ? <Link key={n++} to={url} className="ulink">{m[1]}</Link>
            : /^(https:\/\/|mailto:)/i.test(url) ? <a key={n++} href={url} className="ulink">{m[1]}</a> : <span key={n++}>{m[1]}</span>);
        last = m.index + m[0].length;
    }
    if (!parts.length) return withEmail(line);
    if (last < line.length) parts.push(<span key={n++}>{withEmail(line.slice(last))}</span>);
    return <>{parts}</>;
};

/** One layout for every written policy: a numbered, readable column of sections. */
export function PolicyPage({ title, sections, footer, dates }: { title: string; sections: PolicySection[]; footer?: string[]; dates?: string[] }) {
    return (
        <PageShell title={title} centered>
            <article className="mx-auto max-w-3xl text-[14px] leading-7 text-black/75">
                <p className="m-0 mb-12 text-[12px] uppercase tracking-[0.3em] text-brand">Ometsey</p>
                {sections.map((s, n) => (
                    <section key={s.title} className="mb-12">
                        <h2 className="m-0 mb-5 text-[15px] font-normal uppercase tracking-[0.08em] text-black">{n + 1}. {s.title}</h2>
                        <div className="space-y-4">
                            {s.blocks.map((b, i) => typeof b === "string"
                                ? <p key={i}>{linked(b)}</p>
                                : "sub" in b
                                    ? <h3 key={i} className="m-0 !mt-7 text-[13px] font-normal uppercase tracking-[0.08em] text-black">{b.sub}</h3>
                                : "live" in b
                                    ? null
                                : "rates" in b
                                    ? <table key={i} className="w-full border-collapse text-[14px]"><tbody>{b.rates.map(([place, fee, note]) => <tr key={place} className="border-b border-line"><td className="py-3 pr-4">{place}{note && <span className="block text-[12px] text-black/55">{note}</span>}</td><td className="py-3 text-right">{fee}</td></tr>)}</tbody></table>
                                : "list" in b
                                    ? <ul key={i} className="list-disc space-y-2 pl-5">{b.list.map((x) => <li key={x}>{linked(x)}</li>)}</ul>
                                    : <p key={i}>{b.lines.map((x, k) => <span key={k} className="block">{linked(x)}</span>)}</p>)}
                        </div>
                    </section>
                ))}
                {footer?.map((f) => <p key={f} className="m-0 mb-4">{f}</p>)}
                {dates && <p className="m-0 mt-10 border-t border-line pt-6 text-[13px] text-black/60">{dates.map((d) => <span key={d} className="block">{d}</span>)}</p>}
            </article>
        </PageShell>
    );
}

/**
 * A written policy that shows the shop's own text once it has edited the page in its admin, and the text built into this
 * site until then. Nothing is shown in the page body while that is being read, so old text never flashes before new.
 */
export function SavedPolicyPage({ slug, title, sections, footer, dates }: { slug: string; title: string; sections: PolicySection[]; footer?: string[]; dates?: string[] }) {
    const saved = useSavedPage(slug);
    const expand = useRateBlocks();
    const withRates = (list: PolicySection[]): PolicySection[] => list.map((s) => ({ ...s, blocks: expand(s.blocks) }));
    if (saved === undefined) return <PageShell title={title} centered><div className="min-h-[40vh]" /></PageShell>;
    if (!saved || !saved.sections.length) return <PolicyPage title={title} sections={withRates(sections)} footer={footer} dates={dates} />;
    return <PolicyPage title={title} sections={withRates(saved.sections.map((s) => ({ title: s.title, blocks: parseBody(s.body) })))} footer={saved.footer} dates={saved.dates.length ? saved.dates : undefined} />;
}
