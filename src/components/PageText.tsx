import { Fragment } from "react";
import { parseBody } from "@/lib/page-text";
import { linked } from "@/pages/PolicyPage";

/** Plain page text as paragraphs: a blank line starts one, "- " lines make a list, and [words](/page) is a link. */
export function Paras({ text }: { text: string }) {
    return (
        <>
            {parseBody(text).map((b, i) => typeof b === "string" ? <p key={i}>{linked(b)}</p>
                : "list" in b ? <ul key={i} className="list-disc space-y-1 pl-5 text-left">{b.list.map((x) => <li key={x}>{linked(x)}</li>)}</ul>
                : "sub" in b ? <h3 key={i} className="m-0 text-[13px]">{b.sub}</h3>
                : "lines" in b ? <p key={i}>{b.lines.map((x, k) => <span key={k} className="block">{linked(x)}</span>)}</p> : null)}
        </>
    );
}

/** Text with each line on its own line (a tagline). */
export function Lines({ text }: { text: string }) {
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    return <>{lines.map((l, i) => <Fragment key={i}>{i > 0 && <br />}{l}</Fragment>)}</>;
}
