import { useEffect } from "react"
import { DEFAULT_SITE_URL, buildMeta } from "@/lib/seo-core.js"

/** The address pages are listed under. A build can set VITE_SITE_URL when the shop lives somewhere else. */
export const SITE_URL: string = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/+$/, "") || DEFAULT_SITE_URL;

export type SeoMeta = ReturnType<typeof buildMeta>;

const find = (tag: { tag: string; attrs: Record<string, string> }) => {
    const { attrs } = tag;
    const key = attrs.name ? `name="${attrs.name}"` : attrs.property ? `property="${attrs.property}"` : `rel="${attrs.rel}"`;
    return document.head.querySelector(`${tag.tag}[${key}]`);
};

/**
 * Tells search engines and link previews about the page being shown: its title, description, address, picture and
 * structured data. The same tags are written into the saved pages at build time, so crawlers that do not run
 * JavaScript read them too.
 */
export function useSeo(meta: SeoMeta | null) {
    const key = meta ? JSON.stringify(meta) : "";
    useEffect(() => {
        if (!meta) return;
        document.title = meta.title;
        for (const t of meta.tags) {
            let el = find(t);
            if (!el) { el = document.createElement(t.tag); document.head.appendChild(el); }
            for (const [k, v] of Object.entries(t.attrs)) el.setAttribute(k, v);
            el.setAttribute("data-seo", "");
        }
        // The previous page's structured data goes, this page's comes.
        document.head.querySelectorAll('script[type="application/ld+json"][data-seo]').forEach((n) => n.remove());
        for (const o of meta.jsonLd) {
            const s = document.createElement("script");
            s.type = "application/ld+json";
            s.setAttribute("data-seo", "");
            s.text = JSON.stringify(o).replace(/</g, "\\u003c");
            document.head.appendChild(s);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);
}
