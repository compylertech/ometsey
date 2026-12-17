// global imports
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, Route, Routes } from "react-router-dom";

// local imports
import "./admin.css";
import { clearSession, loadSession, login, saveSession } from "./api";
import { AdminDataProvider } from "./data";
import { BRAND } from "./brand";
import { ADMIN } from "./model";
import { useAdminLayout, useAdminTheme } from "./theme";
import { fetchPaystackSettings } from "./api";
import { usePaymentMode } from "./paymentMode";
import { Notice, inputCls } from "./ui";
import { Sidebar } from "./Sidebar";
import { Customers } from "./pages/Customers";
import { Discounts } from "./pages/Discounts";
import { Emails } from "./pages/emails/Emails";
import { GiftCards } from "./pages/GiftCards";
import { Inventory } from "./pages/Inventory";
import { Orders } from "./pages/Orders";
import { Overview } from "./pages/Overview";
import { Products } from "./pages/Products";
import { Settings } from "./pages/Settings";
import { Pages } from "./pages/Pages";
import { Popups } from "./pages/Popups";
import { Campaigns } from "./pages/Campaigns";
import { Shipping } from "./pages/Shipping";
import type { AdminSession } from "./types";

/**
 * Reads which Paystack keys are in use and, while the TEST keys are, says so across the top of every page.
 * A failed read just means no banner: the Settings card shows the real state and any error.
 */
function TestModeBanner({ token }: { token: string }) {
    const { testMode, update } = usePaymentMode();
    useEffect(() => {
        let live = true;
        fetchPaystackSettings(token).then((s) => live && update(s)).catch(() => undefined);
        return () => { live = false; };
    }, [token, update]);
    // The banner stays pinned to the top of the window. The sidebar is pinned too, so it is told how tall the
    // banner is and sits just below it instead of sliding underneath.
    const box = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const root = box.current?.closest(".admin") as HTMLElement | null;
        const el = box.current;
        if (!root) return;
        if (!testMode || !el) {
            root.style.removeProperty("--a-banner-h");
            return;
        }
        const apply = () => root.style.setProperty("--a-banner-h", `${el.offsetHeight}px`);
        apply();
        const watcher = new ResizeObserver(apply);
        watcher.observe(el);
        return () => { watcher.disconnect(); root.style.removeProperty("--a-banner-h"); };
    }, [testMode]);
    if (!testMode) return <div ref={box} hidden />;
    return (
        <div ref={box} role="alert" className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-[#b91c1c] px-4 py-2.5 text-center text-[13px] text-white">
            <strong className="tracking-wide">TEST MODE</strong>
            <span>Payments are not real: customers cannot actually pay.</span>
            <Link to={`${ADMIN}/settings`} className="font-medium text-white underline">Payment settings</Link>
        </div>
    );
}

/** Sign-in against the real project-x administrator account; the token lives in sessionStorage. */
function LoginPanel({ onSignedIn }: { onSignedIn: (s: AdminSession) => void }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function submit(e: FormEvent) {
        e.preventDefault();
        setError(null);
        setBusy(true);
        try {
            onSignedIn(await login(email.trim(), password));
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="grid min-h-screen place-items-center bg-[var(--a-side)] px-6">
            <form onSubmit={submit} noValidate className="w-full max-w-sm space-y-4 bg-[var(--a-surface-alt)] p-8">
                <div className="text-center">
                    <img src={BRAND.logo} alt={BRAND.name} className="mx-auto h-12 w-auto" style={{ filter: "var(--a-logo-on-light)" }} />
                    <p className="m-0 mt-1 text-[11px] uppercase tracking-[0.2em] text-black/45">Admin Portal</p>
                </div>
                <p className="m-0 text-center text-[13px] text-black/55">Sign in with your administrator account.</p>
                <label className="block">
                    <span className="mb-1 block text-[11px] text-black/50">Email</span>
                    <input type="email" autoFocus autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
                </label>
                <label className="block">
                    <span className="mb-1 block text-[11px] text-black/50">Password</span>
                    <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
                </label>
                {error && <Notice tone="error">{error}</Notice>}
                <button className="a-btn-solid w-full" disabled={busy || !email || !password}>{busy ? "Signing in..." : "Sign in"}</button>
            </form>
        </div>
    );
}

export default function AdminApp() {
    const [session, setSession] = useState<AdminSession | null>(() => loadSession());
    const theme = useAdminTheme((t) => t.theme);
    const { collapsed } = useAdminLayout();
    
    useEffect(() => {
        const previous = document.title;
        document.title = `${BRAND.name} Admin`;
        const meta = document.createElement("meta");
        meta.name = "robots";
        meta.content = "noindex";
        document.head.appendChild(meta);
        return () => { meta.remove(); document.title = previous; };
    }, []);

    const signOut = useCallback(() => {
        clearSession();
        setSession(null);
    }, []);

    return (
        <div className="admin" data-admin-theme={theme}>
            {!session ? (
                <LoginPanel onSignedIn={(s) => { saveSession(s); setSession(s); }} />
            ) : (
                <AdminDataProvider token={session.token} onUnauthorized={signOut}>
                    <TestModeBanner token={session.token} />
                    <div className={`min-h-screen bg-[var(--a-bg)] md:grid md:transition-[grid-template-columns] md:duration-200 ${collapsed ? "md:grid-cols-[72px_1fr]" : "md:grid-cols-[236px_1fr]"}`}>
                        <Sidebar email={session.email} token={session.token} onSignOut={signOut} />
                        <main className="min-w-0 px-5 py-8 md:px-10 md:py-10">
                            <div className="mx-auto max-w-[1180px]">
                                <Routes>
                                    <Route index element={<Overview />} />
                                    <Route path="orders" element={<Orders />} />
                                    <Route path="products" element={<Products />} />
                                    <Route path="inventory/*" element={<Inventory />} />
                                    <Route path="customers" element={<Customers />} />
                                    <Route path="emails/*" element={<Emails />} />
                                    <Route path="discounts" element={<Discounts />} />
                                    <Route path="gift-cards" element={<GiftCards />} />
                                    <Route path="shipping" element={<Shipping />} />
                                    <Route path="popups" element={<Popups />} />
                                    <Route path="campaigns" element={<Campaigns />} />
                                    <Route path="pages" element={<Pages />} />
                                    <Route path="settings" element={<Settings onSignOut={signOut} session={session} />} />
                                    <Route path="*" element={<Navigate to={ADMIN} replace />} />
                                </Routes>
                            </div>
                        </main>
                    </div>
                </AdminDataProvider>
            )}
        </div>
    );
}
