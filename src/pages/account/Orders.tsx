import { Link } from "react-router-dom"
import { OrderCard } from "@/components/account/OrderCard"
import { useOrders } from "@/components/account/AccountLayout"
import { ACCOUNT, CAMPAIGN_IMAGE, isPaid } from "@/lib/account"
import { useCustomer } from "@/store/customer"
import { useMoney } from "@/store/market"
import { useWishlist } from "@/store/wishlist"
import { useSearchParams } from "react-router-dom"

function Skeleton() {
    return <div className="h-64 animate-pulse border border-[var(--om-border)] bg-[var(--om-surface-muted)]" aria-hidden="true" />;
}

/** The overview: a greeting with a few totals, then the customer's orders, newest first. */
export function Orders() {
    const user = useCustomer((c) => c.session!.user);
    const { orders, error, reload } = useOrders();
    const { fmt } = useMoney();
    const saved = useWishlist((w) => w.handles.length);
    const [params, setParams] = useSearchParams();
    const all = params.get("all") === "1";

    const spent = (orders ?? []).filter(isPaid).reduce((n, o) => n + o.grandTotal, 0);
    const currency = orders?.find(isPaid)?.currency;
    const shown = orders && !all ? orders.slice(0, 3) : orders;
    const stats = [
        { n: orders ? String(orders.length) : "–", l: orders?.length === 1 ? "Order" : "Orders" },
        { n: orders && currency ? fmt(spent, currency).replace(/\.00$/, "") : "–", l: "Total spent" },
        { n: String(saved), l: "Saved items" },
    ];

    return (
        <div className="flex flex-col gap-10">
            <section className="-mx-5 flex flex-wrap bg-[var(--om-navy)] text-[var(--om-bg)] md:mx-0">
                <div className="flex flex-[1_1_360px] flex-col justify-between gap-8 px-6 py-10 md:px-12 md:py-12">
                    <div>
                        <p className="m-0 mb-3 text-[11px] uppercase tracking-[0.24em] text-[var(--om-sand)]">My account</p>
                        <h1 className="serif m-0 text-[44px] font-normal leading-[1.05] md:text-[60px]">Hello, <em>{user.firstName}</em></h1>
                        <p className="m-0 mt-4 break-all text-[var(--om-sand)]">{user.email}</p>
                    </div>
                    <dl className="m-0 flex flex-wrap gap-10 border-t border-white/20 pt-6">
                        {stats.map((s) => (
                            <div key={s.l}><dd className="serif m-0 text-[30px] leading-none">{s.n}</dd><dt className="mt-1.5 text-[11px] uppercase tracking-[0.16em] text-[var(--om-sand)]">{s.l}</dt></div>
                        ))}
                    </dl>
                </div>
                <img src={CAMPAIGN_IMAGE} alt="" className="hidden max-h-[340px] min-h-[280px] w-full flex-[1_1_320px] object-cover object-[50%_18%] sm:block" />
            </section>

            <section aria-labelledby="orders-h">
                <div className="mb-5 flex flex-wrap items-baseline justify-between gap-4">
                    <h2 id="orders-h" className="serif m-0 text-[34px] font-medium">Your orders</h2>
                    {orders && orders.length > 3 && (
                        <button onClick={() => setParams(all ? {} : { all: "1" })} className="text-[12px] uppercase tracking-[0.12em] underline">{all ? "Show fewer" : "View all"}</button>
                    )}
                </div>
                {error ? (
                    <div role="alert" className="border border-[var(--om-border-strong)] bg-[var(--om-surface)] p-8 text-center">
                        <p className="m-0">We couldn’t load your orders. {error}</p>
                        <button onClick={reload} className="btn-line mt-5">Try again</button>
                    </div>
                ) : !orders ? (
                    <div className="flex flex-col gap-6"><Skeleton /><Skeleton /></div>
                ) : orders.length === 0 ? (
                    <div className="border border-dashed border-[var(--om-border-strong)] p-12 text-center">
                        <p className="serif m-0 text-[26px]">You haven’t placed an order yet</p>
                        <p className="mb-6 mt-2 text-[var(--om-ink-soft)]">Orders you place while signed in will appear here.</p>
                        <Link to="/collections/all" className="btn-solid">Shop new arrivals</Link>
                    </div>
                ) : (
                    <div className="flex flex-col gap-6">{shown!.map((o) => <OrderCard key={o.orderNumber} order={o} />)}</div>
                )}
            </section>

            <section className="grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(240px,1fr))]">
                <div className="border border-[var(--om-border)] bg-[var(--om-surface)] p-6">
                    <p className="eyebrow m-0">Account details</p>
                    <p className="m-0 mt-3 font-medium">{user.firstName} {user.lastName}</p>
                    <p className="m-0 break-all text-[var(--om-ink-soft)]">{user.email}</p>
                    <Link to={`${ACCOUNT}/details`} className="mt-3 inline-block text-[12px] uppercase tracking-[0.12em] underline">View</Link>
                </div>
                <div className="border border-[var(--om-border)] bg-[var(--om-surface-muted)] p-6">
                    <p className="eyebrow m-0">Need help?</p>
                    <p className="m-0 mt-3 text-[var(--om-ink-soft)]">Questions about an order, sizing or delivery? Our client care team is happy to help.</p>
                    <Link to="/pages/contact-us" className="mt-3 inline-block text-[12px] uppercase tracking-[0.12em] underline">Contact us</Link>
                </div>
            </section>
        </div>
    );
}
