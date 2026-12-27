import { parseFreeText } from "@/lib/free-text"
import { linked } from "@/pages/PolicyPage"

/**
 * Text the shop wrote, shown the way it was written: paragraphs, "- " bullets, "1. " numbered lists, "## " small headings,
 * and [words](/page) links. It is shown as text, never as web code.
 */
export function FreeText({ text, className = "" }: { text: string; className?: string }) {
    return (
        <div className={`flex flex-col gap-3 ${className}`}>
            {parseFreeText(text).map((block, n) => {
                if (block.type === "h") return <h3 key={n} className="m-0 pt-1 text-[13px] font-medium text-black">{block.text}</h3>;
                if (block.type === "ul") return <ul key={n} className="m-0 list-disc space-y-1.5 pl-5 marker:text-black/40">{block.items.map((item, i) => <li key={i}>{linked(item)}</li>)}</ul>;
                if (block.type === "ol") return <ol key={n} className="m-0 list-decimal space-y-1.5 pl-5 marker:text-black/50">{block.items.map((item, i) => <li key={i}>{linked(item)}</li>)}</ol>;
                return <p key={n} className="m-0">{block.lines.map((line, i) => <span key={i} className="block">{linked(line)}</span>)}</p>;
            })}
        </div>
    );
}
