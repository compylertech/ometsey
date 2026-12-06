import { useState } from "react"
import { Link } from "react-router-dom"
import type { Product } from "@/data/catalog"
import { useMoney } from "@/store/market"

/** Large image, then a small left-aligned title and price. Hover cycles to the next shot. */
export function ProductCard({ product }: { product: Product }) {
    const [i, setI] = useState(0);
    const { fmtProduct, fmt } = useMoney();
    const to = `/products/${product.handle}${product.discountCode ? `?discount=${encodeURIComponent(product.discountCode)}` : ""}`;
    const off = product.compareAt ? Math.round((1 - product.price / product.compareAt) * 100) : 0;
    return (
        <article>
            <Link to={to} onMouseEnter={() => setI(1)} onMouseLeave={() => setI(0)}>
                <div className="relative">
                    <img src={product.images[i] ?? product.images[0]} alt={product.title} loading="lazy" className="aspect-[5/7] w-full object-cover" />
                    {off > 0 && <span className="absolute left-0 top-3 bg-black px-2.5 py-1 text-[10.5px] uppercase tracking-[0.08em] text-white">{off}% off</span>}
                </div>
            </Link>
            <Link to={to} className="mt-4 block">
                <h3 className="text-[13px] font-normal uppercase tracking-[0.03em]">{product.title}</h3>
                <p className="mt-0.5 text-[13px] text-black/70">
                    {product.compareAt && <s className="mr-2 text-black/40">{fmt(product.compareAt, product.currency)}</s>}{fmtProduct(product)}
                </p>
            </Link>
        </article>
    )
}
