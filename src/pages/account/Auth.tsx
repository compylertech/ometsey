import { useState } from "react"
import type { FormEvent } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { requestPasswordReset } from "@/lib/customer-api"
import { CAMPAIGN_IMAGE } from "@/lib/account"
import { useCustomer } from "@/store/customer"

type Mode = "signin" | "register" | "forgot";

const COPY: Record<Mode, { title: string; lead: string; cta: string }> = {
    signin: { title: "Welcome back", lead: "Sign in to see your orders, saved pieces and details.", cta: "Sign in" },
    register: { title: "Create your account", lead: "Keep your orders in one place and check out faster next time.", cta: "Create account" },
    forgot: { title: "Reset your password", lead: "Enter your email and we will send you a link to choose a new password.", cta: "Send reset link" },
};

function Input({ label, hint, error, ...rest }: { label: string; hint?: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
    const id = `f-${rest.name}`;
    return (
        <div>
            <label htmlFor={id} className="mb-1.5 block text-[12px] font-medium">{label}</label>
            <input id={id} className="field" aria-invalid={!!error} aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined} {...rest} />
            {error ? <p id={`${id}-e`} className="mt-1 text-[12px] text-[var(--om-danger)]">{error}</p>
                : hint ? <p id={`${id}-h`} className="mt-1 text-[12px] text-[var(--om-muted)]">{hint}</p> : null}
        </div>
    );
}

/** Sign in, create an account, or ask for a password reset: one page, three modes. */
export function Auth() {
    const { signIn, signUp } = useCustomer();
    const [params] = useSearchParams();
    const navigate = useNavigate();
    // Where to go once signed in: only a path on this site, never a full address, so the link can't send anyone elsewhere.
    const rawNext = params.get("next");
    const next = rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : null;
    const [mode, setMode] = useState<Mode>(params.get("mode") === "register" ? "register" : "signin");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [show, setShow] = useState(false);
    const go = (m: Mode) => { setMode(m); setError(null); setNotice(null); setFieldErrors({}); setShow(false); };
    const copy = COPY[mode];

    async function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const get = (k: string) => String(f.get(k) ?? "").trim();
        const password = String(f.get("password") ?? "");
        const bad: Record<string, string> = {};
        if (!/^\S+@\S+\.\S+$/.test(get("email"))) bad.email = "Enter a valid email address.";
        if (mode === "register") {
            if (!get("firstName")) bad.firstName = "Tell us your first name.";
            if (!get("lastName")) bad.lastName = "Tell us your last name.";
        }
        if (mode !== "forgot" && !password) bad.password = "Enter your password.";
        if (mode === "register" && password && password.length < 8) bad.password = "Use at least 8 characters.";
        setFieldErrors(bad);
        if (Object.keys(bad).length) return;
        setBusy(true); setError(null); setNotice(null);
        try {
            if (mode === "forgot") {
                await requestPasswordReset(get("email"));
                setNotice("If that email has an account, a reset link is on its way. Check your inbox.");
            } else if (mode === "register") {
                await signUp({ firstName: get("firstName"), lastName: get("lastName"), email: get("email"), password });
                if (next) navigate(next, { replace: true });
            } else {
                await signIn(get("email"), password);
                if (next) navigate(next, { replace: true });
            }
        } catch (err) {
            const message = (err as Error).message;
            setError(mode === "signin" ? "That email and password don’t match. Try again, or reset your password."
                : /already|exists|duplicate/i.test(message) ? "There is already an account with that email. Try signing in instead." : message);
        } finally { setBusy(false); }
    }

    return (
        <div className="acct grid min-h-screen md:grid-cols-2">
            <div className="flex flex-col px-6 py-8 md:px-14">
                <div className="flex items-center justify-between">
                    <Link to="/" className="flex min-h-11 items-center gap-2 text-[12px] uppercase tracking-[0.12em] no-underline">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
                        Back to store
                    </Link>
                </div>
                <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
                    <Link to="/" aria-label="Ometsey home" className="mb-10 block"><img src="/images/brand/logo.png" alt="Ometsey" className="h-14 w-auto" /></Link>
                    <h1 className="serif m-0 text-[40px] font-normal leading-[1.1]">{copy.title}</h1>
                    <p className="mb-8 mt-3 text-[var(--om-ink-soft)]">{copy.lead}</p>

                    <form onSubmit={submit} noValidate key={mode} className="space-y-5">
                        {mode === "register" && (
                            <div className="grid gap-5 sm:grid-cols-2">
                                <Input label="First name" name="firstName" autoComplete="given-name" error={fieldErrors.firstName} />
                                <Input label="Last name" name="lastName" autoComplete="family-name" error={fieldErrors.lastName} />
                            </div>
                        )}
                        <Input label="Email" name="email" type="email" autoComplete="email" inputMode="email" error={fieldErrors.email} />
                        {mode !== "forgot" && (
                            <div>
                                <div className="relative">
                                    <Input label="Password" name="password" type={show ? "text" : "password"} autoComplete={mode === "register" ? "new-password" : "current-password"}
                                        hint={mode === "register" ? "At least 8 characters." : undefined} error={fieldErrors.password} />
                                    <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show}
                                        className="absolute right-3 top-[30px] flex h-[48px] -translate-y-[1px] items-center text-[12px] underline">{show ? "Hide" : "Show"}</button>
                                </div>
                                {mode === "signin" && <button type="button" onClick={() => go("forgot")} className="mt-2 text-[12px] underline">Forgot your password?</button>}
                            </div>
                        )}
                        {error && <p role="alert" className="m-0 border border-[var(--om-danger)] px-4 py-3 text-[13px] text-[var(--om-danger)]">{error}</p>}
                        {notice && <p role="status" className="m-0 bg-[var(--om-success-bg)] px-4 py-3 text-[13px] text-[var(--om-success-fg)]">{notice}</p>}
                        <button type="submit" disabled={busy} className="btn-solid w-full">{busy ? "One moment…" : copy.cta}</button>
                    </form>

                    <div className="mt-8 border-t border-[var(--om-border)] pt-6 text-[13px]">
                        {mode === "signin" && <>New to Ometsey? <button onClick={() => go("register")} className="font-semibold underline">Create an account</button></>}
                        {mode === "register" && <>Already have an account? <button onClick={() => go("signin")} className="font-semibold underline">Sign in</button></>}
                        {mode === "forgot" && <button onClick={() => go("signin")} className="font-semibold underline">Back to sign in</button>}
                    </div>
                    <p className="mt-6 text-[12px] text-[var(--om-muted)]">You can still check out as a guest. An account just keeps your orders together.</p>
                </div>
            </div>
            <img src={CAMPAIGN_IMAGE} alt="" className="hidden h-full min-h-screen w-full object-cover object-[50%_18%] md:block" />
        </div>
    );
}
