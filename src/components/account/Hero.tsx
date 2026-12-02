import { CAMPAIGN_IMAGE, isPaid } from "@/lib/account"
import type { OrderStatusResponse } from "@/lib/storefront-types"
import type { CustomerUser } from "@/lib/customer-api"
import { useMoney } from "@/store/market"

/** The navy band across the top of the main account page: who is signed in, and three totals. */
export function Hero({ user, orders, saved }: { user: CustomerUser; orders: OrderStatusResponse[] | null; saved: number }) {
    const { fmt } = useMoney();
    const paid = (orders ?? []).filter(isPaid);
    const currency = paid[0]?.currency;
    const spent = paid.reduce((n, o) => n + o.grandTotal, 0);
    const stats = [
        { n: orders ? String(orders.length) : "–", l: orders?.length === 1 ? "Order" : "Orders" },
        { n: orders && currency ? fmt(spent, currency).replace(/\.00$/, "") : orders ? "0" : "–", l: "Total spent" },
        { n: String(saved), l: "Saved items" },
    ];
    return (
        <section className="flex flex-wrap overflow-hidden bg-[var(--om-navy)] text-[var(--om-bg)]">
            <div className="flex flex-[1_1_420px] flex-col justify-between gap-8 px-6 py-10 md:px-14 md:py-12">
                <div>
                    <p className="m-0 mb-3 text-[11px] uppercase tracking-[0.24em] text-[var(--om-sand)]">My account</p>
                    <h1 className="serif m-0 text-[48px] font-normal leading-[1.05] md:text-[64px]">Hello, <em>{user.firstName}</em></h1>
                    <p className="m-0 mt-4 break-all text-[var(--om-sand)]">{user.email}</p>
                </div>
                <dl className="m-0 flex flex-wrap gap-10 border-t border-white/20 pt-6">
                    {stats.map((s) => (
                        <div key={s.l}><dd className="serif m-0 text-[32px] leading-none">{s.n}</dd><dt className="mt-1.5 text-[11px] uppercase tracking-[0.16em] text-[var(--om-sand)]">{s.l}</dt></div>
                    ))}
                </dl>
            </div>
            <img src={CAMPAIGN_IMAGE} alt="" className="hidden max-h-[380px] min-h-[340px] w-full flex-[1_1_420px] object-cover object-[50%_18%] sm:block" />
        </section>
    );
}
