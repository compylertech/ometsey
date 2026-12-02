import { useState } from "react"
import type { FormEvent } from "react"
import { Card, Empty, FieldError, Label, Message, Sheet, Skeleton } from "@/components/account/ui"
import { COUNTRIES } from "@/lib/countries"
import { ApiError, createAddress, deleteAddress, listAddresses, makeDefaultShipping, updateAddress } from "@/lib/customer-api"
import type { AddressInput, AddressType, SavedAddress } from "@/lib/customer-api"
import { useApi, useLoad } from "@/lib/use-api"
import { useCustomer } from "@/store/customer"

const GH_REGIONS = ["Greater Accra", "Ashanti", "Central", "Eastern", "Western", "Western North", "Volta", "Oti", "Northern", "Savannah", "North East", "Upper East", "Upper West", "Bono", "Bono East", "Ahafo"];
const TYPES: { value: AddressType; label: string }[] = [{ value: "HOME", label: "Home" }, { value: "WORK", label: "Work" }, { value: "OTHER", label: "Other" }];

/** A Ghana number typed the way people write it (024…, 0 24…) becomes +233… ; anything else is kept as typed. */
export function normalisePhone(raw: string, country: string): string {
    const text = raw.trim();
    if (country !== "GH" || !text) return text;
    const digits = text.replace(/[^\d+]/g, "");
    if (/^\+/.test(digits)) return digits;
    if (/^233\d{9}$/.test(digits)) return `+${digits}`;
    if (/^0\d{9}$/.test(digits)) return `+233${digits.slice(1)}`;
    return text;
}

interface Draft {
    recipientName: string; recipientPhone: string; address1: string; address2: string; landmark: string; city: string;
    region: string; postalCode: string; country: string; label: string; addressType: AddressType; makeDefault: boolean;
}

const blank = (name: string, phone: string): Draft => ({
    recipientName: name, recipientPhone: phone, address1: "", address2: "", landmark: "", city: "", region: "", postalCode: "",
    country: "GH", label: "", addressType: "HOME", makeDefault: false,
});
const draftOf = (a: SavedAddress): Draft => ({
    recipientName: a.recipientName ?? "", recipientPhone: a.recipientPhone ?? "", address1: a.address1, address2: a.address2 ?? "", landmark: a.landmark ?? "",
    city: a.city, region: a.region ?? "", postalCode: a.postalCode ?? "", country: a.country, label: a.label ?? "", addressType: a.addressType, makeDefault: a.defaultShipping,
});

function problems(d: Draft): Partial<Record<keyof Draft, string>> {
    const e: Partial<Record<keyof Draft, string>> = {};
    if (!d.recipientName.trim()) e.recipientName = "Enter the name of the person receiving the parcel.";
    const digits = d.recipientPhone.replace(/\D/g, "");
    if (!d.recipientPhone.trim()) e.recipientPhone = "Enter a phone number the courier can call.";
    else if (digits.length < 7 || digits.length > 15) e.recipientPhone = "That phone number doesn’t look right.";
    if (!d.address1.trim()) e.address1 = "Enter the street address or a landmark.";
    if (!d.city.trim()) e.city = "Enter the city or town.";
    if (d.country === "GH" && !d.region) e.region = "Choose a region.";
    return e;
}

function AddressForm({ initial, editing, onSaved, onCancel, sole }: { initial: Draft; editing: SavedAddress | null; onSaved: (list: SavedAddress[]) => void; onCancel: () => void; sole: boolean }) {
    const api = useApi();
    const [d, setD] = useState(initial);
    const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const set = <K extends keyof Draft>(k: K) => (v: Draft[K]) => { setD((x) => ({ ...x, [k]: v })); setErrors((x) => (x[k] ? { ...x, [k]: undefined } : x)); };
    const text = (k: keyof Draft) => ({ id: `a-${k}`, value: d[k] as string, onChange: (e: { target: { value: string } }) => set(k)(e.target.value as never), "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `a-${k}-e` : undefined, className: "field" });

    async function submit(e: FormEvent) {
        e.preventDefault();
        const found = problems(d);
        setErrors(found); setError(null);
        if (Object.keys(found).length) { document.getElementById(`a-${Object.keys(found)[0]}`)?.focus(); return; }
        const body: AddressInput = {
            label: d.label.trim() || null, recipientName: d.recipientName.trim(), recipientPhone: normalisePhone(d.recipientPhone, d.country),
            address1: d.address1.trim(), address2: d.address2.trim() || null, landmark: d.landmark.trim() || null, city: d.city.trim(),
            region: d.region.trim() || null, postalCode: d.postalCode.trim() || null, country: d.country, addressType: d.addressType,
            defaultShipping: d.makeDefault, defaultBilling: editing?.defaultBilling ?? false,
        };
        setBusy(true);
        try {
            onSaved(await api(async (t) => {
                // The saved address can only turn a default on; moving it is its own call, made when the box is ticked.
                const saved = editing ? await updateAddress(t, editing.id, body) : await createAddress(t, body);
                if (d.makeDefault && !saved.defaultShipping) await makeDefaultShipping(t, saved.id);
                return listAddresses(t);
            }));
        } catch (err) {
            if (err instanceof ApiError && err.details) {
                const known = Object.entries(err.details).filter(([k]) => k in d);
                if (known.length) setErrors(Object.fromEntries(known));
            }
            setError((err as Error).message);
        } finally { setBusy(false); }
    }

    return (
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
            <div><Label id="a-recipientName">Full name</Label><input {...text("recipientName")} autoComplete="name" /><FieldError id="a-recipientName-e">{errors.recipientName}</FieldError></div>
            <div><Label id="a-recipientPhone">Phone</Label><input {...text("recipientPhone")} type="tel" inputMode="tel" autoComplete="tel" /><FieldError id="a-recipientPhone-e">{errors.recipientPhone}</FieldError></div>
            <div><Label id="a-country">Country</Label>
                <select id="a-country" value={d.country} onChange={(e) => setD((x) => ({ ...x, country: e.target.value, region: "" }))} className="field">
                    {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                </select>
            </div>
            <div><Label id="a-address1">Street address or landmark</Label><input {...text("address1")} autoComplete="address-line1" /><FieldError id="a-address1-e">{errors.address1}</FieldError></div>
            <div><Label id="a-address2">Apartment, suite or house number (optional)</Label><input {...text("address2")} autoComplete="address-line2" /></div>
            <div><Label id="a-city">City or town</Label><input {...text("city")} autoComplete="address-level2" /><FieldError id="a-city-e">{errors.city}</FieldError></div>
            <div><Label id="a-region">{d.country === "GH" ? "Region" : "Region or state (optional)"}</Label>
                {d.country === "GH" ? (
                    <select {...{ ...text("region"), onChange: (e: { target: { value: string } }) => set("region")(e.target.value) }} autoComplete="address-level1">
                        <option value="">Choose a region</option>{GH_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                ) : <input {...text("region")} autoComplete="address-level1" />}
                <FieldError id="a-region-e">{errors.region}</FieldError>
            </div>
            <div><Label id="a-postalCode">{d.country === "GH" ? "GhanaPost GPS or postal code (optional)" : "Postal code (optional)"}</Label><input {...text("postalCode")} autoComplete="postal-code" /></div>
            <div className="grid gap-5 sm:grid-cols-2">
                <div><Label id="a-label">Label (optional)</Label><input {...text("label")} placeholder="Home, Office…" maxLength={40} /></div>
                <div><Label id="a-addressType">Type</Label>
                    <select id="a-addressType" value={d.addressType} onChange={(e) => set("addressType")(e.target.value as AddressType)} className="field">
                        {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                </div>
            </div>
            {(!sole && !editing?.defaultShipping) && (
                <label className="flex items-center gap-3"><input type="checkbox" checked={d.makeDefault} onChange={(e) => set("makeDefault")(e.target.checked)} className="size-4" /> Use as my default delivery address</label>
            )}
            {editing && <p className="m-0 text-[12px] text-[var(--om-muted)]">Changing an address here doesn’t change orders you have already placed. They keep the address they were sent to.</p>}
            <Message error={error} />
            <div className="flex flex-wrap gap-3">
                <button type="submit" disabled={busy} className="btn-solid">{busy ? "Saving…" : editing ? "Save changes" : "Save address"}</button>
                <button type="button" onClick={onCancel} disabled={busy} className="btn-line">Cancel</button>
            </div>
        </form>
    );
}

function AddressCard({ a, onEdit, onRemove, onDefault, busy }: { a: SavedAddress; onEdit: () => void; onRemove: () => void; onDefault: () => void; busy: boolean }) {
    const country = a.countryName ?? COUNTRIES.find((c) => c.code === a.country)?.name ?? a.country;
    return (
        <article className={`flex flex-col border bg-[var(--om-surface)] p-6 ${a.defaultShipping ? "border-[var(--om-navy)]" : "border-[var(--om-border)]"}`}>
            <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="eyebrow m-0">{a.label || (a.addressType === "WORK" ? "Work" : a.addressType === "OTHER" ? "Other" : "Home")}</h3>
                {a.defaultShipping && <span className="rounded-full bg-[var(--om-navy)] px-2.5 py-0.5 text-[11px] font-semibold text-white">Default</span>}
            </div>
            <address className="m-0 flex-1 not-italic leading-6">
                {a.recipientName && <div className="font-medium">{a.recipientName}</div>}
                <div>{a.address1}</div>
                {a.address2 && <div>{a.address2}</div>}
                {a.landmark && <div>{a.landmark}</div>}
                <div>{[a.city, a.region].filter(Boolean).join(", ")}</div>
                {a.postalCode && <div>{a.postalCode}</div>}
                <div>{country}</div>
                {a.recipientPhone && <div className="text-[var(--om-muted)]">{a.recipientPhone}</div>}
            </address>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[12px] uppercase tracking-[0.1em]">
                <button onClick={onEdit} disabled={busy} className="min-h-9 underline">Edit</button>
                {!a.defaultShipping && <button onClick={onDefault} disabled={busy} className="min-h-9 underline">Make default</button>}
                <button onClick={onRemove} disabled={busy} className="min-h-9 text-[var(--om-danger)] underline">Remove</button>
            </div>
        </article>
    );
}

/** The customer's address book. Checkout starts from the default one. */
export function Addresses() {
    const list = useLoad(listAddresses);
    const api = useApi();
    const user = useCustomer((c) => c.session!.user);
    const [panel, setPanel] = useState<{ editing: SavedAddress | null } | null>(null);
    const [confirm, setConfirm] = useState<SavedAddress | null>(null);
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [ok, setOk] = useState<string | null>(null);
    const addresses = list.data ?? [];

    async function run(id: string, job: (t: string) => Promise<unknown>, done: string) {
        setBusy(id); setError(null); setOk(null);
        try { await api(job); list.set(await api(listAddresses)); setOk(done); }
        catch (e) { setError((e as Error).message); }
        finally { setBusy(null); }
    }

    return (
        <section>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <h1 className="serif m-0 text-[40px] font-normal">Addresses</h1>
                <button onClick={() => setPanel({ editing: null })} className="btn-solid">Add new address</button>
            </div>
            <div aria-live="polite" className="mb-4"><Message error={error} ok={ok} /></div>
            {list.loading ? <Skeleton /> : list.error ? (
                <div role="alert" className="border border-[var(--om-danger)] p-6">We couldn’t load your addresses. {list.error} <button onClick={list.reload} className="underline">Try again</button></div>
            ) : addresses.length === 0 ? (
                <Empty title="No saved addresses yet" action={<button onClick={() => setPanel({ editing: null })} className="btn-solid">Add an address</button>}>Save one and checkout will start from it.</Empty>
            ) : (
                <div className="grid gap-5 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">
                    {addresses.map((a) => (
                        <AddressCard key={a.id} a={a} busy={busy === a.id}
                            onEdit={() => setPanel({ editing: a })} onRemove={() => setConfirm(a)}
                            onDefault={() => void run(a.id, (t) => makeDefaultShipping(t, a.id), "Default address updated.")} />
                    ))}
                    <button onClick={() => setPanel({ editing: null })} className="grid min-h-[200px] place-items-center border border-dashed border-[var(--om-border-strong)] p-6 text-[12px] uppercase tracking-[0.12em]">+ Add another address</button>
                </div>
            )}

            <Sheet open={!!panel} title={panel?.editing ? "Edit address" : "New address"} onClose={() => setPanel(null)}>
                {panel && (
                    <AddressForm key={panel.editing?.id ?? "new"} editing={panel.editing} sole={addresses.length === 0}
                        initial={panel.editing ? draftOf(panel.editing) : blank(`${user.firstName} ${user.lastName}`.trim(), user.phoneNumber ?? "")}
                        onCancel={() => setPanel(null)}
                        onSaved={(next) => { list.set(next); setOk(panel.editing ? "Address updated." : "Address saved."); setPanel(null); }} />
                )}
            </Sheet>
            <Sheet open={!!confirm} title="Remove address" onClose={() => setConfirm(null)}>
                {confirm && (
                    <div className="flex flex-col gap-5">
                        <p className="m-0">Remove <b>{confirm.label || confirm.address1}</b>? {confirm.defaultShipping && addresses.length > 1 ? "Your oldest remaining address will become the default. " : ""}Orders you have already placed aren’t affected.</p>
                        <div className="flex gap-3">
                            <button className="btn-solid" onClick={() => { const a = confirm; setConfirm(null); void run(a.id, (t) => deleteAddress(t, a.id), "Address removed."); }}>Remove</button>
                            <button className="btn-line" onClick={() => setConfirm(null)}>Keep it</button>
                        </div>
                    </div>
                )}
            </Sheet>
            <Card className="mt-8"><p className="m-0 text-[var(--om-ink-soft)]">At checkout you can fill in your delivery details from any of these in one tap.</p></Card>
        </section>
    );
}
