import { useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { Link } from "react-router-dom"
import { FOOTER_GROUPS } from "@/data/catalog"
import { subscribeToNews } from "@/lib/api"
import { useContact } from "@/store/contact"
import { useMenu } from "@/lib/menu"
import { HeartIcon } from "@/components/Icons"

/** A footer list folded away until asked for, so the page does not end in a wall of links. */
function Fold({ title, children }: { title: string; children: ReactNode }) {
    return (
        <details className="group border-b border-line">
            <summary className="label-wide flex cursor-pointer list-none items-center justify-between py-4 [&::-webkit-details-marker]:hidden">
                {title}<span aria-hidden="true" className="text-base tracking-normal group-open:hidden">+</span><span aria-hidden="true" className="hidden text-base tracking-normal group-open:inline">−</span>
            </summary>
            <div className="pb-5">{children}</div>
        </details>
    )
}

export function Footer() {
    const [sent, setSent] = useState(false);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    async function subscribe(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setSending(true); setError(null);
        try {
            await subscribeToNews(String(f.get("email") ?? "").trim(), String(f.get("website") ?? ""));
            setSent(true);
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setSending(false);
        }
    }
    const menu = useMenu();
    const contact = useContact();
    // The Shopping list shows the live collections, after the two fixed links and before Track Your Order.
    const groups = FOOTER_GROUPS.map((g) => g.heading !== "Shopping" ? g : {
        ...g,
        links: [
            ...g.links.filter((l) => l.to === "/collections/all" || l.to === "/collections/new-in" || l.to === "/collections/sale"),
            ...menu.collections,
            ...g.links.filter((l) => !l.to.startsWith("/collections/")),
        ],
    });
    return (
        <footer className="bg-paper">
            <section className="px-5 py-16 text-center lg:px-6">
                <p className="label-wide">Tag @ometsey</p>
                <p className="mx-auto mt-4 max-w-xl text-[11px] leading-5 text-black/60">
                    for a chance to be featured on our platforms. By tagging us on Instagram, you grant us permission to repost and feature your content across our digital platforms, including our website, social media and marketing materials.
                </p>
            </section>

            <section className="grid gap-12 border-t border-line px-5 py-12 md:grid-cols-2 lg:grid-cols-3 lg:px-6">
                <div className="border-t border-line">
                    {groups.filter((g) => g.heading === "Policies").map((g) => (
                        <Fold key={g.heading} title={g.heading}>
                            <ul>{g.links.map((l) => <li key={l.label}><Link to={l.to} className="label block py-1.5 text-black/70 hover:text-black">{l.label}</Link></li>)}</ul>
                        </Fold>
                    ))}
                    <Fold title="Shop by category">
                        <ul className="grid grid-cols-2 gap-x-4 gap-y-3">
                            {menu.categories.map((c) => (
                                <li key={c.to}>{c.soon
                                    ? <span title="Coming soon" className="label text-black/35">{c.label}</span>
                                    : <Link to={c.to} className="label hover:underline">{c.label}</Link>}</li>
                            ))}
                        </ul>
                    </Fold>
                    {groups.filter((g) => g.heading !== "Policies").map((g) => (
                        <Fold key={g.heading} title={g.heading}>
                            <ul>{g.links.map((l) => <li key={l.label}><Link to={l.to} className="label block py-1.5 text-black/70 hover:text-black">{l.label}</Link></li>)}</ul>
                        </Fold>
                    ))}
                </div>
                <div>
                    <h4 className="label-wide mb-5">Store Details</h4>
                    <p className="label py-1.5 text-black/70">{contact.phone}</p>
                    <p className="label py-1.5 normal-case text-black/70">{contact.address}</p>
                    <a href={`mailto:${contact.email}`} className="label block py-1.5 normal-case text-black/70 hover:text-black">{contact.email}</a>
                </div>
                <div>
                    <h4 className="label-wide mb-3">Join the mailing list</h4>
                    <p className="mb-5 max-w-md text-[12px] leading-5 text-black/70">10% off your first purchase + early access to new releases.</p>
                    {sent ? <p className="text-sm">Check your email and click the link to confirm.</p> : (
                        <form onSubmit={subscribe} className="flex max-w-md border-b border-black">
                            <input required type="email" name="email" aria-label="Email" placeholder="Email" className="flex-1 border-0 bg-transparent py-3 text-sm outline-none" />
                            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 opacity-0" />
                            <button className="label-wide" disabled={sending}>{sending ? "Sending…" : "Subscribe"}</button>
                        </form>
                    )}
                    {error && <p role="alert" className="mt-2 text-[12px] text-red-700">{error}</p>}
                </div>
            </section>
            <div className="flex flex-col items-center gap-2 px-5 pb-8 text-center text-[11px] text-black/50 sm:flex-row sm:justify-center sm:gap-6 lg:px-6">
                <p className="m-0">© {new Date().getFullYear()} Ometsey</p>
                <p className="m-0 flex items-center gap-1.5">Made with <HeartIcon className="text-brand" /> by <a href="https://compyler.io" target="_blank" rel="noopener noreferrer" className="ulink text-black/70">Compyler</a></p>
            </div>
        </footer>
    )
}
