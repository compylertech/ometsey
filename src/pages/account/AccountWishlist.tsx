import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import type { Product } from "@/data/catalog"
import { SIZES } from "@/data/catalog"
import { fetchPreferences } from "@/lib/customer-api"
import { useApi } from "@/lib/use-api"
import { useCart } from "@/store/cart"
import { useMoney } from "@/store/market"
import { useProducts } from "@/store/shop"
import { useWishlist } from "@/store/wishlist"

function Item({ product, usual }: { product: Product; usual: string }) {
    const { fmtProduct } = useMoney();
    const toggle = useWishlist((w) => w.toggle);
    const add = useCart((c) => c.add);
    const sizes = product.sizes?.length ? product.sizes : SIZES;
    // Starts on the customer's usual size when this piece comes in it.
    const [size, setSize] = useState(sizes.includes(usual) ? usual : "");
    return (
        <article className="flex flex-col">
            <div className="relative aspect-[3/4] overflow-hidden bg-[var(--om-surface-muted)]">
                <Link to={`/products/${product.handle}`}><img src={product.images[0]} alt={product.title} className="size-full object-cover" loading="lazy" /></Link>
                <button onClick={() => toggle(product.handle)} aria-label={`Remove ${product.title} from wishlist`}
                    className="absolute right-2 top-2 grid size-11 place-items-center rounded-full bg-white/90">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
                </button>
            </div>
            <Link to={`/products/${product.handle}`} className="serif mt-3 text-[22px] leading-tight no-underline">{product.title}</Link>
            <div className="mb-3 font-semibold">{fmtProduct(product)}</div>
            <label className="sr-only" htmlFor={`s-${product.handle}`}>Size for {product.title}</label>
            <select id={`s-${product.handle}`} value={size} onChange={(e) => setSize(e.target.value)} className="field mb-2.5">
                <option value="">Select a size</option>
                {sizes.map((s) => <option key={s} value={s}>UK {s}</option>)}
            </select>
            <button disabled={!size} onClick={() => add(product.handle, size)} className="btn-solid">Add to bag</button>
        </article>
    );
}

/** The products the customer has hearted, with a size picker so they can go straight to the bag. */
export function AccountWishlist() {
    const handles = useWishlist((w) => w.handles);
    const products = useProducts();
    const items = handles.flatMap((h) => products.find((p) => p.handle === h) ?? []);
    const api = useApi();
    const [usual, setUsual] = useState<string | null>(null);
    useEffect(() => { api(fetchPreferences).then((p) => setUsual(p.usualSize?.replace(/^UK\s*/i, "") ?? ""), () => setUsual("")); }, [api]);
    return (
        <section>
            <div className="mb-6 flex items-baseline justify-between gap-4">
                <h1 className="serif m-0 text-[40px] font-normal">Wishlist</h1>
                <span className="text-[var(--om-muted)]">{items.length} saved</span>
            </div>
            {items.length ? (
                <div className="grid gap-x-6 gap-y-10 [grid-template-columns:repeat(auto-fill,minmax(220px,1fr))]">{usual === null ? <div className="h-72 animate-pulse bg-[var(--om-surface-muted)]" aria-hidden="true" /> : items.map((p) => <Item key={p.handle} product={p} usual={usual} />)}</div>
            ) : (
                <div className="border border-dashed border-[var(--om-border-strong)] p-12 text-center">
                    <p className="serif m-0 text-[26px]">Your wishlist is empty</p>
                    <p className="mb-6 mt-2 text-[var(--om-ink-soft)]">Tap the heart on any piece to save it here.</p>
                    <Link to="/collections/all" className="btn-solid">Shop new arrivals</Link>
                </div>
            )}
        </section>
    );
}
