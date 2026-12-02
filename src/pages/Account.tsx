import { useEffect, useState } from "react"
import type { FormEvent } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { Field, OutlineButton } from "@/components/Form"
import { SessionExpired, fetchMyOrders, requestPasswordReset } from "@/lib/customer-api"
import type { OrderStatusResponse } from "@/lib/storefront-types"
import { useCustomer } from "@/store/customer"
import { useMoney } from "@/store/market"

type Mode = "signin" | "register" | "forgot";

const TITLES: Record<Mode, string> = {
    signin: "Sign in to access your account",
    register: "Create your account",
    forgot: "Reset your password",
};

const PAY_LABEL: Record<string, string> = { COMPLETED: "Paid", PENDING: "Awaiting payment", PROCESSING: "Awaiting payment", FAILED: "Payment failed", CANCELLED: "Cancelled", REFUNDED: "Refunded", PARTIALLY_REFUNDED: "Partly refunded" };

/** The signed-in view: who you are and the orders placed while signed in. */
function Orders() {
    const getToken = useCustomer((c) => c.token);
    const signOut = useCustomer((c) => c.signOut);
    const { fmt } = useMoney();
    const [orders, setOrders] = useState<OrderStatusResponse[] | null>(null);
    const [error, setError] = useState<string | null>(null);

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
    }, [getToken, signOut]);

    if (error) return <p className="mt-10 text-[13px] text-black/60">{error}</p>;
    if (!orders) return <p className="mt-10 text-[13px] text-black/50">Loading your orders…</p>;
    if (!orders.length) return <p className="mt-10 text-[13px] text-black/60">No orders yet. Orders you place while signed in will show up here.</p>;
    return (
        <ul className="mt-10 max-w-xl divide-y divide-black/10 border-y border-black/10">
            {orders.map((o) => (
                <li key={o.orderNumber} className="py-5 text-[13px] leading-6">
                    <div className="flex items-baseline justify-between gap-4">
                        <span>{o.orderNumber}</span>
                        <span>{fmt(o.grandTotal, o.currency)}</span>
                    </div>
                    <div className="text-black/60">
                        {o.placedAt ? new Date(o.placedAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : ""} · {o.paid ? "Paid" : PAY_LABEL[o.paymentStatus] ?? "Awaiting payment"}
                    </div>
                    <div className="text-black/60">{o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}</div>
                </li>
            ))}
        </ul>
    );
}

/** Full-page split layout, as on the reference: no site header, just a way back. */
export function Account() {
    const session = useCustomer((c) => c.session);
    const { signIn, signUp, signOut } = useCustomer();
    const navigate = useNavigate();
    const from = (useLocation().state as { from?: string } | null)?.from;

    const [mode, setMode] = useState<Mode>("signin");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const go = (m: Mode) => { setMode(m); setError(null); setNotice(null); };

    async function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const get = (k: string) => String(f.get(k) ?? "").trim();
        setBusy(true); setError(null); setNotice(null);
        try {
            if (mode === "forgot") {
                await requestPasswordReset(get("email"));
                setNotice("If that email has an account, a reset link is on its way.");
            } else if (mode === "register") {
                if (String(f.get("password")).length < 8) throw new Error("Use at least 8 characters for the password.");
                await signUp({ firstName: get("firstName"), lastName: get("lastName"), email: get("email"), password: String(f.get("password")) });
                if (from) navigate(from, { replace: true });
            } else {
                await signIn(get("email"), String(f.get("password")));
                if (from) navigate(from, { replace: true });
            }
        } catch (err) {
            setError(mode === "signin" ? "That email and password don’t match." : (err as Error).message);
        } finally { setBusy(false); }
    }

    return (
        <div className="grid min-h-screen md:grid-cols-2">
            <div className="px-6 pb-16 pt-8 md:px-10">
                <Link to="/" className="text-[13px]">‹&nbsp;&nbsp;Back to Home</Link>
                {session ? (
                    <>
                        <h1 className="mt-24 text-[20px] font-normal">Hello, {session.user.firstName}</h1>
                        <p className="mt-2 text-[13px] text-black/60">{session.user.email}</p>
                        <div className="mt-8"><OutlineButton onClick={signOut}>Sign out</OutlineButton></div>
                        <h2 className="label mt-16">Your orders</h2>
                        <Orders />
                    </>
                ) : (
                    <>
                        <h1 className="mt-24 text-[20px] font-normal">{TITLES[mode]}</h1>
                        <form className="mt-10 max-w-md space-y-6" onSubmit={submit} key={mode}>
                            {mode === "register" && (
                                <>
                                    <Field label="First name*" name="firstName" autoComplete="given-name" required />
                                    <Field label="Last name*" name="lastName" autoComplete="family-name" required />
                                </>
                            )}
                            <Field label="Email*" name="email" type="email" autoComplete="email" required />
                            {mode !== "forgot" && <Field label="Password*" name="password" type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} required />}
                            <div className="flex items-center gap-6">
                                <OutlineButton type="submit" disabled={busy}>{busy ? "One moment…" : mode === "signin" ? "Sign In" : mode === "register" ? "Create Account" : "Send reset link"}</OutlineButton>
                                {mode === "signin" && <button type="button" onClick={() => go("forgot")} className="border-b border-black text-[12px]">Forgot your password?</button>}
                                {mode === "forgot" && <button type="button" onClick={() => go("signin")} className="border-b border-black text-[12px]">Back to sign in</button>}
                            </div>
                            {error && <p role="alert" className="text-[12px] leading-5 text-red-700">{error}</p>}
                            {notice && <p role="status" className="text-[12px] leading-5 text-black/60">{notice}</p>}
                        </form>
                        {mode === "signin" && (
                            <div className="mt-24">
                                <p className="mb-4 text-[14px]">Don’t have an account?</p>
                                <OutlineButton onClick={() => go("register")}>Create Account</OutlineButton>
                            </div>
                        )}
                        {mode === "register" && (
                            <div className="mt-24">
                                <p className="mb-4 text-[14px]">Already have an account?</p>
                                <OutlineButton onClick={() => go("signin")}>Sign In</OutlineButton>
                            </div>
                        )}
                    </>
                )}
            </div>
            <img src="/images/hero/slide-2.jpeg" alt="" className="hidden h-full min-h-screen w-full object-cover md:block" />
        </div>
    );
}
