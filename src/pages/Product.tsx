import { useEffect, useState } from "react"
import { Link, useParams, useSearchParams } from "react-router-dom"
import { SIZES } from "@/data/catalog"
import { fetchProductDetail } from "@/lib/api"
import type { StorefrontProduct } from "@/lib/storefront-types"
import { findDiscount, withDiscount } from "@/lib/discounts"
import { productMeta } from "@/lib/seo-core.js"
import { Gallery } from "@/components/Gallery"
import { SITE_URL, useSeo } from "@/lib/seo"
import { useDiscounts, useProducts, useShopStatus } from "@/store/shop"
import { useMoney } from "@/store/market"
import { FreeText } from "@/components/FreeText"
import { ProductCard } from "@/components/ProductCard"
import { SizeGuideDialog } from "@/pages/SizeGuidePage"
import { useCart } from "@/store/cart"
import { useWishlist } from "@/store/wishlist"


export function Product() {
    const { handle } = useParams();
    const products = useProducts();
    const { fmtProduct, fmt, currency } = useMoney();
    const status = useShopStatus();
    const listed = products.find((p) => p.handle === handle);
    // Arriving from the Sale page carries the discount's code; it only counts while that discount is on.
    const [query] = useSearchParams();
    const discounts = useDiscounts();
    const discount = handle ? findDiscount(discounts, handle, query.get("discount")) : undefined;
    const product = listed ? withDiscount(listed, discount) : undefined;
    const [size, setSize] = useState("");
    const [guideOpen, setGuideOpen] = useState(false);
    const [detail, setDetail] = useState<StorefrontProduct | null>(null);
    const [failed, setFailed] = useState(false);
    const add = useCart((s) => s.add);
    const { handles, toggle } = useWishlist();

    // The grid card has one image and no copy, so the page asks for the full product. Offline, the card stands in.
    const live = product?.currency !== undefined;
    useEffect(() => {
        if (!handle || !live) { setDetail(null); setFailed(false); return; }
        setFailed(false);
        const ctl = new AbortController();
        fetchProductDetail(handle, currency, ctl.signal).then(setDetail).catch(() => { setDetail(null); setFailed(true); });
        return () => ctl.abort();
    }, [handle, live, currency]);

    // Search engines and link previews are told about this piece at its regular price, whatever discount a link carries.
    useSeo(listed ? productMeta(SITE_URL, {
        slug: listed.handle,
        name: listed.title,
        description: detail?.shortDescription || detail?.description || listed.description,
        images: [...new Set([...(detail?.imageIds ?? []), ...listed.images])],
        price: listed.price,
        currency: listed.currency,
        available: detail ? detail.variants.some((v) => v.available) : undefined,
    }) : null);

    if (!product && (status === "idle" || status === "loading")) return <p className="py-32 text-center text-black/50">Loading…</p>;
    if (!product) return <p className="py-32 text-center">Product not found. <Link to="/collections/all" className="underline">Shop all</Link></p>;
    const images = [...new Set(detail?.imageIds?.length ? detail.imageIds : detail?.primaryImageId ? [detail.primaryImageId] : product.images)];
    // Sizes the backend lists as sold; the static list stands in offline.
    // A live product's sizes come from its detail; until that arrives nothing is offered, so a sold-out size is never briefly selectable.
    const loadingSizes = live && !detail && !failed;
    const sizes = loadingSizes ? [] : detail ? [...new Map(detail.variants.filter((v) => v.optionValues?.size).map((v) => [v.optionValues!.size, v.available])).entries()].sort((a, b) => Number(a[0]) - Number(b[0])) : (product.sizes?.length ? product.sizes : SIZES).map((s) => [s, true] as const);
    // Sizes with only a few left say so: for the chosen size, or for each one until a size is chosen.
    const low = (detail?.variants ?? []).filter((v) => v.optionValues?.size && v.available && v.stockLeft).sort((a, b) => Number(a.optionValues!.size) - Number(b.optionValues!.size));
    const lowNote = (size ? low.filter((v) => v.optionValues!.size === size) : low).map((v) => (size ? `Only ${v.stockLeft} left` : `Only ${v.stockLeft} left in size ${v.optionValues!.size}`)).join(" · ");
    const description = detail?.description || detail?.shortDescription || product.description;
    // The label and value rows the shop writes for a product (fabric, fit, care), shown only when there are some.
    const details = (detail?.attributes?.details ?? []).filter((r) => r.label?.trim() && r.value?.trim());
    // And free text about the piece, written as paragraphs and bullets.
    const detailsText = (detail?.attributes?.detailsText ?? "").trim();
    const related = products.filter((p) => p.category === product.category && p.handle !== product.handle).slice(0, 4);

    return (
        <>
            <section className="mx-auto grid gap-10 px-5 py-10 lg:grid-cols-[1.4fr_1fr] lg:px-10">
                <Gallery images={images} title={product.title} />
                <div className="lg:sticky lg:top-28 lg:self-start">
                    <h1 className="label text-sm">{product.title}</h1>
                    <p className="mt-3">
                        {product.compareAt && <s className="mr-3 text-black/40">{fmt(product.compareAt, product.currency)}</s>}{fmtProduct(product)}
                    </p>
                    <p className="mt-6 text-sm leading-6 text-black/70">{description}</p>
                    <div className="mb-3 mt-8 flex items-baseline justify-between">
                        <p className="label m-0">Size</p>
                        <button type="button" onClick={() => setGuideOpen(true)} className="label ulink">Size guide</button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {loadingSizes && <p className="py-3 text-xs text-black/50">Loading sizes…</p>}
                        {sizes.map(([s, available]) => (
                            <button key={s} disabled={!available} onClick={() => setSize(s)}
                                className={`h-11 w-14 border text-xs tracking-widest disabled:opacity-30 disabled:line-through ${size === s ? "border-black bg-black text-white" : "border-black/30 bg-transparent"}`}>{s}</button>
                        ))}
                    </div>
                    {lowNote && <p role="status" className="mt-3 text-[12px] uppercase tracking-[0.08em] text-[#b45309]">{lowNote}</p>}
                    <button disabled={!size} onClick={() => add(product.handle, size, product.discountCode)} className="btn-black mt-8 w-full disabled:opacity-40">
                        {size ? "Add to Bag" : "Select a size"}
                    </button>
                    <button onClick={() => toggle(product.handle)} className="mt-3 w-full border border-black/25 py-3 text-[12px] uppercase tracking-[0.15em]">
                        {handles.includes(product.handle) ? "Saved to wishlist" : "Add to wishlist"}
                    </button>
                    <p className="mt-4 text-xs text-black/60">Worldwide shipping.</p>
                    {(detailsText || details.length > 0) && (
                        <section aria-labelledby="product-details" className="mt-8 border-t border-black/15 pt-6">
                            <h2 id="product-details" className="label m-0 mb-3 text-sm">Product details</h2>
                            {detailsText && <FreeText text={detailsText} className="text-sm leading-6 text-black/75" />}
                            {details.length > 0 && (
                                <dl className={`m-0 text-sm ${detailsText ? "mt-4" : ""}`}>
                                    {details.map((row, n) => (
                                        <div key={`${row.label}-${n}`} className="grid grid-cols-[minmax(90px,130px)_1fr] gap-4 border-b border-black/10 py-3">
                                            <dt className="text-black/50">{row.label}</dt>
                                            <dd className="m-0 whitespace-pre-line text-black/80">{row.value}</dd>
                                        </div>
                                    ))}
                                </dl>
                            )}
                        </section>
                    )}
                    {guideOpen && <SizeGuideDialog onClose={() => setGuideOpen(false)} />}
                </div>
            </section>
            {related.length > 0 && (
                <section className="mx-auto px-5 pb-20 lg:px-10">
                    <h2 className="label mb-8 text-center">You may also like</h2>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 lg:gap-x-6">
                        {related.map((p) => <ProductCard key={p.handle} product={p} />)}
                    </div>
                </section>
            )}
        </>
    )
}
