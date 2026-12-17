import { useEffect, useRef, useState } from "react"
import { cdnUrl } from "@/lib/seo-core.js"

/** Product photo carousel: swipe or scroll on touch, arrows and thumbnails on desktop, left/right keys when focused. */
export function Gallery({ images, title }: { images: string[]; title: string }) {
    const track = useRef<HTMLDivElement>(null);
    const [index, setIndex] = useState(0);
    const count = images.length;

    // A different product (or a late-arriving image list) starts again at the first photo.
    const key = images.join("|");
    useEffect(() => {
        setIndex(0);
        track.current?.scrollTo({ left: 0 });
    }, [key]);

    const go = (n: number) => {
        const el = track.current;
        if (!el || count === 0) return;
        const next = (n + count) % count;
        el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
        setIndex(next);
    };

    const onScroll = () => {
        const el = track.current;
        if (!el || !el.clientWidth) return;
        const n = Math.round(el.scrollLeft / el.clientWidth);
        if (n !== index) setIndex(n);
    };

    if (count === 0) return <div className="aspect-[5/7] w-full bg-black/5" />;

    return (
        <div className="mx-auto w-full min-w-0 max-w-[640px] select-none" role="region" aria-roledescription="carousel" aria-label={`${title} photos`}>
            <div className="relative">
                <div
                    ref={track}
                    onScroll={onScroll}
                    tabIndex={0}
                    onKeyDown={(e) => {
                        if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1); }
                        if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); }
                    }}
                    className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    data-gallery-track
                >
                    {images.map((src, n) => (
                        <img
                            key={src}
                            src={cdnUrl(src, 1400)}
                            alt={n === 0 ? title : `${title}, view ${n + 1}`}
                            loading={n === 0 ? "eager" : "lazy"}
                            decoding="async"
                            draggable={false}
                            className="aspect-[5/7] w-full shrink-0 snap-center object-cover"
                        />
                    ))}
                </div>
                {count > 1 && (
                    <>
                        <button type="button" aria-label="Previous photo" onClick={() => go(index - 1)}
                            className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-lg shadow hover:bg-white">‹</button>
                        <button type="button" aria-label="Next photo" onClick={() => go(index + 1)}
                            className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-lg shadow hover:bg-white">›</button>
                        <p className="absolute bottom-3 right-3 bg-white/85 px-2 py-1 text-[11px] tracking-widest" aria-live="polite">{index + 1} / {count}</p>
                    </>
                )}
            </div>
            {count > 1 && (
                <div className="mt-3 flex gap-2 overflow-x-auto">
                    {images.map((src, n) => (
                        <button key={src} type="button" aria-label={`Show photo ${n + 1}`} aria-current={n === index} onClick={() => go(n)}
                            className={`h-20 w-14 shrink-0 border ${n === index ? "border-black" : "border-transparent opacity-60 hover:opacity-100"}`}>
                            <img src={cdnUrl(src, 200)} alt="" loading="lazy" className="h-full w-full object-cover" />
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
}
