import { useEffect, useState } from "react"
import type { FormEvent } from "react"
import { Link } from "react-router-dom"
import { Card, Label, Message, Skeleton, Toggle } from "@/components/account/ui"
import { SessionExpired, fetchMe, fetchPreferences, saveCommunication } from "@/lib/customer-api"
import type { Preferences } from "@/lib/customer-api"
import { useApi, useLoad } from "@/lib/use-api"
import { useCustomer } from "@/store/customer"

/** Name and phone, which the customer can change. Email stays as it is: it is what they sign in with. */
function Profile() {
    const user = useCustomer((c) => c.session!.user);
    const save = useCustomer((c) => c.saveProfile);
    const signOut = useCustomer((c) => c.signOut);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [ok, setOk] = useState<string | null>(null);
    const api = useApi();
    const [dob, setDob] = useState("");
    useEffect(() => { api(fetchMe).then((m) => setDob(m.dateOfBirth ?? ""), () => undefined); }, [api]);

    async function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const get = (k: string) => String(f.get(k) ?? "").trim();
        setError(null); setOk(null);
        if (!get("firstName") || !get("lastName")) { setError("Please enter your first and last name."); return; }
        setBusy(true);
        try {
            await save({ firstName: get("firstName"), lastName: get("lastName"), phoneNumber: get("phoneNumber"), ...(dob ? { dateOfBirth: dob } : {}) });
            setOk("Your details are saved.");
        } catch (err) {
            if (err instanceof SessionExpired) signOut(); else setError((err as Error).message);
        } finally { setBusy(false); }
    }

    return (
        <form onSubmit={submit} noValidate className="border border-[var(--om-border)] bg-[var(--om-surface)] p-7">
            <h2 className="eyebrow m-0 mb-5">Personal information</h2>
            <div className="grid gap-5 sm:grid-cols-2">
                <div><Label id="d-first">First name</Label><input id="d-first" name="firstName" defaultValue={user.firstName} autoComplete="given-name" className="field" /></div>
                <div><Label id="d-last">Last name</Label><input id="d-last" name="lastName" defaultValue={user.lastName} autoComplete="family-name" className="field" /></div>
                <div className="sm:col-span-2">
                    <Label id="d-email">Email</Label>
                    <input id="d-email" value={user.email} readOnly aria-describedby="d-email-h" className="field bg-[var(--om-surface-muted)]" />
                    <p id="d-email-h" className="mb-0 mt-1 text-[12px] text-[var(--om-muted)]">This is what you sign in with. To change it, <Link to="/pages/contact-us" className="underline">contact us</Link>.</p>
                </div>
                <div className="sm:col-span-2"><Label id="d-phone">Phone</Label><input id="d-phone" name="phoneNumber" type="tel" defaultValue={user.phoneNumber ?? ""} autoComplete="tel" className="field" /></div>
                <div className="sm:col-span-2"><Label id="d-dob">Date of birth (optional)</Label><input id="d-dob" type="date" value={dob} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDob(e.target.value)} className="field sm:max-w-[240px]" /></div>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4">
                <button type="submit" disabled={busy} className="btn-solid">{busy ? "Saving…" : "Save changes"}</button>
                <Message error={error} ok={ok} />
            </div>
        </form>
    );
}

function Password() {
    const change = useCustomer((c) => c.changePassword);
    const signOut = useCustomer((c) => c.signOut);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [ok, setOk] = useState<string | null>(null);

    async function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        const current = String(f.get("current") ?? ""), next = String(f.get("next") ?? ""), again = String(f.get("again") ?? "");
        setError(null); setOk(null);
        if (!current) { setError("Enter your current password."); return; }
        if (next.length < 8) { setError("Your new password needs at least 8 characters."); return; }
        if (next !== again) { setError("The two new passwords don’t match."); return; }
        if (next === current) { setError("Choose a password you haven’t used here before."); return; }
        setBusy(true);
        try {
            await change(current, next);
            form.reset();
            setOk("Your password has been changed.");
        } catch (err) {
            if (err instanceof SessionExpired) signOut(); else setError(/current|incorrect|invalid|match/i.test((err as Error).message) ? "Your current password isn’t right." : (err as Error).message);
        } finally { setBusy(false); }
    }

    return (
        <form onSubmit={submit} noValidate className="border border-[var(--om-border)] bg-[var(--om-surface)] p-7">
            <h2 className="eyebrow m-0 mb-5">Password</h2>
            <div className="grid max-w-md gap-5">
                <div><Label id="p-cur">Current password</Label><input id="p-cur" name="current" type="password" autoComplete="current-password" className="field" /></div>
                <div><Label id="p-new">New password</Label><input id="p-new" name="next" type="password" autoComplete="new-password" aria-describedby="p-new-h" className="field" /><p id="p-new-h" className="mb-0 mt-1 text-[12px] text-[var(--om-muted)]">At least 8 characters.</p></div>
                <div><Label id="p-again">Confirm new password</Label><input id="p-again" name="again" type="password" autoComplete="new-password" className="field" /></div>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4">
                <button type="submit" disabled={busy} className="btn-solid">{busy ? "Updating…" : "Update password"}</button>
                <Message error={error} ok={ok} />
            </div>
        </form>
    );
}

/** Which emails the customer gets. Order and delivery emails always come: they are about something they bought. */
function Communication() {
    const prefs = useLoad(fetchPreferences);
    const api = useApi();
    const [error, setError] = useState<string | null>(null);
    const [ok, setOk] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    async function change(patch: Partial<Preferences["communication"]>) {
        setBusy(true); setError(null); setOk(null);
        try { prefs.set(await api((t) => saveCommunication(t, patch))); setOk("Saved."); }
        catch (e) { setError((e as Error).message); }
        finally { setBusy(false); }
    }
    const c = prefs.data?.communication;
    const rows = c ? [
        { label: "Order updates by email", note: "Confirmation, dispatch and delivery. These always come, because they are about your order.", on: true, locked: true, set: () => undefined },
        { label: "New collections & offers by email", note: "Occasional news from Ometsey. Turn this off and we stop sending it to you.", on: c.email, locked: false, set: (v: boolean) => void change({ email: v }) },
        { label: "Text messages", note: "Saved for when we start sending texts. We don’t send any yet.", on: c.sms, locked: false, set: (v: boolean) => void change({ sms: v }) },
    ] : [];
    return (
        <Card title="Communication preferences">
            {prefs.loading ? <Skeleton className="h-40" /> : prefs.error || !c ? (
                <p role="alert" className="m-0">We couldn’t load your preferences. <button onClick={prefs.reload} className="underline">Try again</button></p>
            ) : (
                <>
                    <ul className="m-0 list-none divide-y divide-[var(--om-border)] p-0">
                        {rows.map((r) => (
                            <li key={r.label} className="flex items-start justify-between gap-5 py-4 first:pt-0 last:pb-0">
                                <div><div className="font-medium">{r.label}</div><div className="text-[13px] text-[var(--om-muted)]">{r.note}</div></div>
                                <Toggle on={r.on} label={r.label} disabled={r.locked || busy} onChange={r.set} />
                            </li>
                        ))}
                    </ul>
                    <div className="mt-4 min-h-6" aria-live="polite"><Message error={error} ok={ok} /></div>
                </>
            )}
        </Card>
    );
}

export function Details() {
    return (
        <section>
            <h1 className="serif m-0 mb-6 text-[40px] font-normal">Account details</h1>
            <div className="flex max-w-2xl flex-col gap-8">
                <Profile />
                <Communication />
                <Password />
                <p className="m-0 text-[var(--om-ink-soft)]">To close your account, <Link to="/pages/contact-us" className="underline">contact us</Link> and we will take care of it.</p>
            </div>
        </section>
    );
}
