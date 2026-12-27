import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { BEST_SELLERS, HERO_SLIDES, productsFor, type Product } from "@/data/catalog"
import { useMenu } from "@/lib/menu"
import { useProducts } from "@/store/shop"
import { ProductCard } from "@/components/ProductCard"

/** Where each hero picture is anchored (horizontal, vertical), so faces stay in view when it is cropped to the screen. */
const HERO_FRAMING = ["object-[50%_22%] md:object-[50%_17%]", "object-[50%_22%] md:object-[50%_19%]"];

function Hero() {
    const [i, setI] = useState(0);
    useEffect(() => {
        const id = setInterval(() => setI((n) => (n + 1) % HERO_SLIDES.length), 5000);
        return () => clearInterval(id);
    }, []);
    return (
        <section className="relative h-[calc(100vh-45px)] min-h-[560px] overflow-hidden bg-black">
            <h1 className="sr-only">Ometsey: contemporary womenswear from Ghana</h1>
            {/* The pictures are portrait, so each is framed on the models: a wide band on a computer, the whole height on a phone. */}
            {HERO_SLIDES.map((src, n) => (
                <img key={src} src={src} alt={n === 0 ? "Ometsey womenswear campaign" : ""} aria-hidden={n === 0 ? undefined : true} fetchPriority={n === 0 ? "high" : undefined}
                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${HERO_FRAMING[n] ?? "object-center"} ${n === i ? "opacity-100" : "opacity-0"}`} />
            ))}
            <div className="absolute inset-0 bg-black/20" />
            <div className="absolute inset-x-0 bottom-0 pb-12 text-center text-white">
                <Link to="/collections/all" className="label ulink inline-block">Shop Now</Link>
                <div className="mt-6 flex justify-center gap-2">
                    {HERO_SLIDES.map((_, n) => (
                        <button key={n} aria-label={`Slide ${n + 1}`} onClick={() => setI(n)}
                            className={`h-1.5 w-1.5 rounded-full ${n === i ? "bg-white" : "bg-white/40"}`} />
                    ))}
                </div>
            </div>
        </section>
    )
}

/** One heading style for every section, so the page reads as a set. */
function SectionHead({ eyebrow, title, to }: { eyebrow?: string; title: string; to?: string }) {
    return (
        <div className="mb-8 text-center">
            {eyebrow && <p className="mb-1 text-[9px] uppercase tracking-[0.1em]">{eyebrow}</p>}
            <h2 className="text-[22px] font-light uppercase tracking-wide text-brand">{title}</h2>
            {to && <Link to={to} className="label ulink mt-3 inline-block">Shop Now</Link>}
        </div>
    )
}

function ProductRow({ eyebrow, title, to, products }: { eyebrow?: string; title: string; to: string; products: Product[] }) {
    if (!products.length) return null;
    return (
        <section className="px-5 py-12 lg:px-6">
            <SectionHead eyebrow={eyebrow} title={title} to={to} />
            <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-4">
                {products.map((p) => <ProductCard key={p.handle} product={p} />)}
            </div>
        </section>
    )
}

function Tiles({ title, items, columns }: { title: string; items: { title: string; to: string; image: string }[]; columns: string }) {
    if (!items.length) return null;
    return (
        <section className="px-5 py-12 lg:px-6">
            <SectionHead title={title} />
            <div className={`grid gap-4 ${columns}`}>
                {items.map((t) => (
                    <Link key={t.title} to={t.to} className="group relative block overflow-hidden">
                        <img src={t.image} alt={t.title} loading="lazy" className="aspect-[3/4] w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-4 pt-12 text-white">
                            <p className="text-[15px] font-light">{t.title}</p>
                            <span className="label ulink mt-2 inline-block">Shop Now</span>
                        </div>
                    </Link>
                ))}
            </div>
        </section>
    )
}

export function Home() {
    const products = useProducts();
    // Nothing appears twice: the pieces marked new are kept for "New In", so the collection shows its others
    // (unless it has too few of them to fill a row).
    const collection = productsFor(products, "sculpted-elegance-2026-holiday");
    const others = collection.filter((p) => !p.tags.includes("new-in"));
    const refined = (others.length >= 4 ? others : collection).slice(0, 4);
    // const newIn = products.filter((p) => p.tags.includes("new-in") && !refined.includes(p)).slice(0, 4);
    const newIn = (collection).slice(4, collection.length - 1);
    // Each collection is pictured by one of its own pieces, in the shop's order.
    const menu = useMenu();
    const tiles = menu.home.flatMap((c) => {
        const image = productsFor(products, c.to.split("/").pop() ?? "").find((p) => p.images[0])?.images[0];
        return image ? [{ title: c.label, to: c.to, image }] : [];
    });
    return (
        <>
            <Hero />

            <ProductRow title="Sculpted Elegance 2026 Holiday" to="/collections/sculpted-elegance-2026-holiday" products={refined} />
            {/*<!-- Change later on --> (hack because need to change the new collection "sculpted-elegance-2026-holiday"
                 to new-in tags and remove the current new-in tags from the products"*/}
            <ProductRow eyebrow="Just landed" title="New In" to="/collections/sculpted-elegance-2026-holiday" products={newIn} /> 
            <Tiles title="Collections" items={tiles} columns="grid-cols-2 lg:grid-cols-4" />
            <Tiles title="Best Sellers" items={BEST_SELLERS} columns="md:grid-cols-3" />

            {/* Brand statement, as worded on ometsey.com */}
            <section className="mx-auto max-w-4xl px-5 py-24 text-center">
                <h2 className="text-3xl font-light uppercase tracking-wide text-brand">Classic. Elegant. Graceful.</h2>
                <p className="label mt-10">Woman of substance</p>
                <p className="mx-auto mt-4 max-w-3xl text-[14px] leading-7 text-black/70">
                    “To be a woman of substance is to be a woman of power, positive influence and a woman of meaning. To be branded as such is one of the greatest compliments one can have”
                </p>
                <p className="label-wide mt-6 text-black/50">#OmetseyWoman</p>
                <Link to="/pages/about-us" className="label ulink mt-8 inline-block">About Us</Link>
            </section>

            {/* Social strip */}
            <section className="rail flex gap-1 overflow-x-auto">
                {products.map((p) => <img key={p.handle} src={p.images[0]} alt="" loading="lazy" className="aspect-square w-60 shrink-0 object-cover" />)}
            </section>
        </>
    )
}
