import { useEffect, useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { ACCOUNT } from "@/lib/account"
import { isResetTokenValid, resetPassword, verifyEmail } from "@/lib/customer-api"

function Shell({ title, children }: { title: string; children: ReactNode }) {
    useEffect(() => { document.title = `${title} | Ometsey`; }, [title]);
    return (
        <div className="acct flex min-h-screen flex-col items-center px-6 py-10">
            <Link to="/" aria-label="Ometsey home"><img src="/images/brand/logo.png" alt="Ometsey" className="h-14 w-auto" /></Link>
            <main className="my-auto w-full max-w-md py-12">
                <h1 className="serif m-0 text-[40px] font-normal leading-[1.1]">{title}</h1>
                <div className="mt-6">{children}</div>
            </main>
        </div>
    );
}

const Dead = ({ children }: { children: ReactNode }) => (
    <>
        <p className="m-0 text-[var(--om-ink-soft)]">{children}</p>
        <div className="mt-6"><Link to={ACCOUNT} className="btn-solid">Back to sign in</Link></div>
    </>
);

/** Where the link in a password-reset email lands. */
export function ResetPassword() {
    const token = useSearchParams()[0].get("token") ?? "";
    const [state, setState] = useState<"checking" | "ready" | "dead" | "done">(token ? "checking" : "dead");
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [show, setShow] = useState(false);

    useEffect(() => {
        if (!token) return;
        let live = true;
        isResetTokenValid(token).then((ok) => live && setState(ok ? "ready" : "dead"), () => live && setState("dead"));
        return () => { live = false; };
    }, [token]);

    async function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const next = String(f.get("next") ?? ""), again = String(f.get("again") ?? "");
        if (next.length < 8) { setError("Your new password needs at least 8 characters."); return; }
        if (next !== again) { setError("The two passwords don’t match."); return; }
        setBusy(true); setError(null);
        try { await resetPassword(token, next); setState("done"); }
        catch (err) { setError(/expired|invalid/i.test((err as Error).message) ? "This link has expired. Ask for a new one from the sign-in page." : (err as Error).message); }
        finally { setBusy(false); }
    }

    return (
        <Shell title="Choose a new password">
            {state === "checking" && <div className="h-40 animate-pulse bg-[var(--om-surface-muted)]" aria-hidden="true" />}
            {state === "dead" && <Dead>This reset link has expired or has already been used. Go back to sign in and choose “Forgot your password?” to get a new one.</Dead>}
            {state === "done" && (
                <>
                    <p role="status" className="m-0 bg-[var(--om-success-bg)] px-4 py-3 text-[var(--om-success-fg)]">Your password has been changed. You can sign in with it now.</p>
                    <div className="mt-6"><Link to={ACCOUNT} className="btn-solid">Sign in</Link></div>
                </>
            )}
            {state === "ready" && (
                <form onSubmit={submit} noValidate className="space-y-5">
                    <div>
                        <label htmlFor="r-next" className="mb-1.5 block text-[12px] font-medium">New password</label>
                        <input id="r-next" name="next" type={show ? "text" : "password"} autoComplete="new-password" className="field" aria-describedby="r-hint" />
                        <p id="r-hint" className="mb-0 mt-1 text-[12px] text-[var(--om-muted)]">At least 8 characters.</p>
                    </div>
                    <div>
                        <label htmlFor="r-again" className="mb-1.5 block text-[12px] font-medium">Confirm new password</label>
                        <input id="r-again" name="again" type={show ? "text" : "password"} autoComplete="new-password" className="field" />
                    </div>
                    <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords</label>
                    {error && <p role="alert" className="m-0 border border-[var(--om-danger)] px-4 py-3 text-[13px] text-[var(--om-danger)]">{error}</p>}
                    <button type="submit" disabled={busy} className="btn-solid w-full">{busy ? "Saving…" : "Change password"}</button>
                </form>
            )}
        </Shell>
    );
}

/** Where the link in a verification email lands. The token is used once, on arrival. */
export function VerifyEmail() {
    const token = useSearchParams()[0].get("token") ?? "";
    const [state, setState] = useState<"working" | "ok" | "bad">(token ? "working" : "bad");
    useEffect(() => {
        if (!token) return;
        let live = true;
        verifyEmail(token).then((ok) => live && setState(ok ? "ok" : "bad"), () => live && setState("bad"));
        return () => { live = false; };
    }, [token]);
    return (
        <Shell title={state === "ok" ? "Email confirmed" : "Confirming your email"}>
            {state === "working" && <p role="status" className="m-0 text-[var(--om-ink-soft)]">One moment…</p>}
            {state === "ok" && (
                <>
                    <p role="status" className="m-0 bg-[var(--om-success-bg)] px-4 py-3 text-[var(--om-success-fg)]">Thank you. Your email address is confirmed.</p>
                    <div className="mt-6"><Link to={ACCOUNT} className="btn-solid">Go to my account</Link></div>
                </>
            )}
            {state === "bad" && <Dead>We couldn’t confirm your email. The link may have expired or been used already. If you can sign in, your account is fine; otherwise please contact us.</Dead>}
        </Shell>
    );
}
