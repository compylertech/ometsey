import { createContext, useCallback, useContext, useEffect, useState } from "react"
import { Link, NavLink, Outlet, useLocation } from "react-router-dom"
import { Hero } from "@/components/account/Hero"
import { BagIcon } from "@/components/Icons"
import { SessionExpired, fetchMyOrders } from "@/lib/customer-api"
import type { OrderStatusResponse } from "@/lib/storefront-types"
import { ACCOUNT } from "@/lib/account"
import { useCart } from "@/store/cart"
import { useCustomer } from "@/store/customer"
import { useWishlist } from "@/store/wishlist"

interface OrdersState { orders: OrderStatusResponse[] | null; error: string | null; reload: () => void }
const Ctx = createContext<OrdersState>({ orders: null, error: null, reload: () => undefined });
export const useOrders = () => useContext(Ctx);

const NAV = [
    { to: ACCOUNT, label: "Orders", end: true },
    { to: `${ACCOUNT}/wishlist`, label: "Wishlist" },
    { to: `${ACCOUNT}/addresses`, label: "Addresses" },
    { to: `${ACCOUNT}/returns`, label: "Returns" },
    { to: `${ACCOUNT}/details`, label: "Account details" },
    { to: `${ACCOUNT}/measurements`, label: "Measurements & sizing" },
];

/** The frame shared by every signed-in account page, and the one place the customer's orders are loaded. */
export function AccountLayout() {
    const getToken = useCustomer((c) => c.token);
    const signOut = useCustomer((c) => c.signOut);
    const wishlist = useWishlist((w) => w.handles.length);
    const setBag = useCart((c) => c.setOpen);
    const [orders, setOrders] = useState<OrderStatusResponse[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [tick, setTick] = useState(0);
    const user = useCustomer((c) => c.session!.user);
    const onOverview = useLocation().pathname.replace(/\/$/, "") === ACCOUNT;
    const reload = useCallback(() => { setOrders(null); setError(null); setTick((n) => n + 1); }, []);

    useEffect(() => {
        let live = true;
        (async () => {
            const token = await getToken();
            if (!token) return;
            try { const list = await fetchMyOrders(token); if (live) setOrders(list); }
            catch (e) {
                if (!live) return;
                if (e instanceof SessionExpired) signOut(); else setError((e as Error).message);
            }
        })();
        return () => { live = false; };
    }, [getToken, signOut, tick]);

    return (
        <Ctx.Provider value={{ orders, error, reload }}>
            <div className="acct">
                <header className="border-b border-[var(--om-border)]">
                    <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-5 py-3 md:px-8">
                        <Link to="/" className="flex min-h-11 items-center gap-2 text-[12px] uppercase tracking-[0.12em] no-underline">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
                            Continue shopping
                        </Link>
                        <Link to="/" aria-label="Ometsey home" className="flex items-center"><img src="/images/brand/logo.png" alt="Ometsey" className="h-12 w-auto md:h-14" /></Link>
                        <button aria-label="Shopping bag" onClick={() => setBag(true)} className="grid size-11 place-items-center"><BagIcon /></button>
                    </div>
                </header>
                {onOverview && <div className="mx-auto max-w-[1280px] px-5 pt-8 md:px-8"><Hero user={user} orders={orders} saved={wishlist} /></div>}
                <div className="mx-auto flex max-w-[1280px] flex-wrap items-start gap-x-12 gap-y-8 px-5 py-10 md:px-8">
                    <aside className="min-w-[200px] max-w-[260px] flex-[1_1_220px] max-md:max-w-none max-md:basis-full">
                        <nav aria-label="Account" className="flex flex-col max-md:flex-row max-md:gap-6 max-md:overflow-x-auto">
                            {NAV.map((n) => (
                                <NavLink key={n.to} to={n.to} end={n.end}
                                    className={({ isActive }) => `flex items-center justify-between gap-3 border-b border-[var(--om-border)] py-3.5 no-underline max-md:whitespace-nowrap ${isActive ? "font-semibold" : "text-[var(--om-ink-soft)]"}`}>
                                    {n.label}
                                    {n.label === "Orders" && orders && orders.length > 0 && <span className="rounded-full bg-[var(--om-ink)] px-2.5 text-[12px] text-[var(--om-bg)]">{orders.length}</span>}
                                    {n.label === "Wishlist" && wishlist > 0 && <span className="rounded-full border border-[var(--om-border-strong)] px-2.5 text-[12px]">{wishlist}</span>}
                                </NavLink>
                            ))}
                        </nav>
                        <button onClick={signOut} className="btn-line mt-6">Sign out</button>
                    </aside>
                    <div className="min-w-0 flex-[999_1_560px]"><Outlet /></div>
                </div>
                <footer className="border-t border-[var(--om-border)] py-6 text-center text-[12px] text-[var(--om-muted)]">
                    © {new Date().getFullYear()} Ometsey ·{" "}
                    <Link to="/pages/faq" className="underline">FAQ</Link> · <Link to="/pages/order-tracking" className="underline">Track an order</Link> · <Link to="/pages/contact-us" className="underline">Contact us</Link>
                </footer>
            </div>
        </Ctx.Provider>
    );
}
