// global imports
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

// local imports
import {
    addCollectionProducts, createCollection, deleteCollection, fetchCollectionProducts, fetchCollections, removeCollectionProduct,
    reorderCollections, setProductCollections, UnauthorizedError, updateCollection,
} from "../api";
import { useAdminData } from "../data";
import { Card, Drawer, Empty, Notice, StatePill, Td, Th, btn, btnDanger, btnSolid, inputBare, inputCls, linkBtn } from "../ui";
import type { AdminCollection, AdminProductSummary, CollectionKind, CollectionProduct, CollectionRef } from "../types";

const KIND_LABEL: Record<CollectionKind, string> = { COLLECTION: "Collections", TYPE: "Product types" };
const KIND_HELP: Record<CollectionKind, string> = {
    COLLECTION: "A named release or edit, like Refined Basics II. Shown under Collections in the menu.",
    TYPE: "A kind of garment, like Dresses or Two Piece. Shown as a filter on the shop pages.",
};

/** The shop's collections, loaded once for whoever needs them, with a way to ask again after a change. */
export function useCollectionList() {
    const { token, unauthorized } = useAdminData();
    const [collections, setCollections] = useState<AdminCollection[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const load = useCallback(async () => {
        try {
            setCollections(await fetchCollections(token));
            setError(null);
        } catch (err) {
            if (err instanceof UnauthorizedError) return unauthorized();
            setError(err instanceof Error ? err.message : "Couldn’t load the collections.");
        }
    }, [token, unauthorized]);
    useEffect(() => { void load(); }, [load]);
    return { collections, error, reload: load, set: setCollections };
}

export const toRef = (c: AdminCollection): CollectionRef => ({ id: c.id, name: c.name, slug: c.slug, kind: c.kind, active: c.active });

/** A product's collections as small tags. Collections first, then product types. */
export function CollectionChips({ of, max = 3 }: { of: CollectionRef[] | undefined; max?: number }) {
    if (!of) return <span className="text-black/35">—</span>;
    if (!of.length) return <span className="text-black/35">None</span>;
    const ordered = [...of].sort((a, b) => Number(b.kind === "COLLECTION") - Number(a.kind === "COLLECTION"));
    const shown = ordered.slice(0, max);
    return (
        <span className="flex flex-wrap gap-1">
            {shown.map((c) => (
                <span key={c.id} title={`${KIND_LABEL[c.kind].replace(/s$/, "")}${c.active ? "" : " (switched off)"}`}
                    className={`border px-1.5 py-0.5 text-[11px] leading-4 ${c.kind === "COLLECTION" ? "border-[var(--a-border)] bg-[var(--a-subtle)]" : "border-[var(--a-border-soft)] text-black/60"} ${c.active ? "" : "opacity-50"}`}>{c.name}</span>
            ))}
            {ordered.length > max && <span title={ordered.slice(max).map((c) => c.name).join(", ")} className="px-1 py-0.5 text-[11px] text-black/50">+{ordered.length - max}</span>}
        </span>
    );
}

/** Tick the collections and product types a product belongs in. */
export function CollectionPicker({ collections, chosen, onChange, disabled }: { collections: AdminCollection[]; chosen: string[]; onChange: (ids: string[]) => void; disabled?: boolean }) {
    const toggle = (id: string) => onChange(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id]);
    const group = (kind: CollectionKind) => collections.filter((c) => c.kind === kind);
    return (
        <div className="space-y-4">
            {(["COLLECTION", "TYPE"] as const).map((kind) => group(kind).length > 0 && (
                <div key={kind}>
                    <p className="m-0 mb-1.5 text-[11px] text-black/50">{KIND_LABEL[kind]}</p>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                        {group(kind).map((c) => (
                            <label key={c.id} className={`flex items-center gap-2 text-[13px] ${c.active ? "" : "opacity-55"}`}>
                                <input type="checkbox" disabled={disabled} checked={chosen.includes(c.id)} onChange={() => toggle(c.id)} />
                                <span>{c.name}{!c.active && <span className="text-black/45"> (off)</span>}</span>
                            </label>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}

/**
 * Pick a product's collections and its product type from two dropdowns. A product has one type (Dresses, Skirts) and can
 * be in several collections, so the type is a plain list and the collections a list with a tick beside each.
 */
export function CollectionSelects({ collections, collectionIds, typeId, onChange, disabled }: {
    collections: AdminCollection[]; collectionIds: string[]; typeId: string; disabled?: boolean;
    onChange: (next: { collectionIds: string[]; typeId: string }) => void;
}) {
    const [open, setOpen] = useState(false);
    const box = useRef<HTMLDivElement>(null);
    const lists = collections.filter((c) => c.kind === "COLLECTION");
    const types = collections.filter((c) => c.kind === "TYPE");

    useEffect(() => {
        if (!open) return;
        const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
        const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
        document.addEventListener("mousedown", away);
        document.addEventListener("keydown", esc);
        return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
    }, [open]);

    const toggle = (id: string) => onChange({ typeId, collectionIds: collectionIds.includes(id) ? collectionIds.filter((x) => x !== id) : [...collectionIds, id] });
    const names = lists.filter((c) => collectionIds.includes(c.id)).map((c) => c.name);
    const summary = names.length === 0 ? "None" : names.length <= 2 ? names.join(", ") : `${names.slice(0, 2).join(", ")} +${names.length - 2}`;

    return (
        <div className="grid grid-cols-2 gap-3">
            {types.length > 0 && (
                <label className="block">
                    <span className="mb-1 block text-[11px] text-black/50">Product type</span>
                    <select className={inputCls} disabled={disabled} value={typeId} onChange={(e) => onChange({ collectionIds, typeId: e.target.value })}>
                        <option value="">None</option>
                        {types.map((c) => <option key={c.id} value={c.id}>{c.name}{c.active ? "" : " (off)"}</option>)}
                    </select>
                </label>
            )}
            {lists.length > 0 && (
                <div className="relative" ref={box}>
                    <span className="mb-1 block text-[11px] text-black/50" id="collections-label">Collections</span>
                    <button type="button" disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-labelledby="collections-label" onClick={() => setOpen((o) => !o)}
                        className={`${inputCls} !flex w-full items-center justify-between gap-2 !text-left`}>
                        <span className="truncate">{summary}</span><span aria-hidden className="shrink-0 text-black/45">▾</span>
                    </button>
                    {open && (
                        <div role="group" aria-label="Collections" className="absolute left-0 right-0 z-20 mt-1 max-h-[260px] overflow-auto border border-[var(--a-border)] bg-white p-2 shadow-lg" style={{ boxShadow: "0 8px 24px rgb(0 0 0 / .12)" }}>
                            {lists.map((c) => (
                                <label key={c.id} className={`flex cursor-pointer items-center gap-2 px-2 py-1.5 text-[13px] hover:bg-[var(--a-subtle)] ${c.active ? "" : "opacity-55"}`}>
                                    <input type="checkbox" checked={collectionIds.includes(c.id)} onChange={() => toggle(c.id)} />
                                    <span>{c.name}{!c.active && <span className="text-black/45"> (off)</span>}</span>
                                </label>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

const Labelled = ({ label, hint, children, className = "" }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) => (
    <label className={`block ${className}`}>
        <span className="mb-1 block text-[11px] text-black/50">{label}</span>{children}
        {hint && <span className="mt-1 block text-[11px] text-black/40">{hint}</span>}
    </label>
);

/** Make or change a collection. */
function CollectionForm({ existing, onSaved, onDeleted, onCancel }: { existing: AdminCollection | null; onSaved: (c: AdminCollection) => void; onDeleted: () => void; onCancel: () => void }) {
    const { token, unauthorized } = useAdminData();
    const [name, setName] = useState(existing?.name ?? "");
    const [slug, setSlug] = useState(existing?.slug ?? "");
    const [description, setDescription] = useState(existing?.description ?? "");
    const [kind, setKind] = useState<CollectionKind>(existing?.kind ?? "COLLECTION");
    const [showInMenu, setShowInMenu] = useState(existing?.showInMenu ?? true);
    const [showOnHome, setShowOnHome] = useState(existing?.showOnHome ?? true);
    const [active, setActive] = useState(existing?.active ?? true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const slugOk = !slug.trim() || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug.trim());
    const valid = name.trim().length > 0 && slugOk;

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        if (!valid || busy) return;
        setBusy(true);
        setError(null);
        const body = { name: name.trim(), ...(slug.trim() ? { slug: slug.trim() } : {}), description: description.trim(), kind, showInMenu, showOnHome, active };
        try {
            onSaved(existing ? await updateCollection(token, existing.id, body) : await createCollection(token, body));
        } catch (err) {
            if (err instanceof UnauthorizedError) return unauthorized();
            setError(err instanceof Error ? err.message : "It wasn’t saved.");
            setBusy(false);
        }
    }

    async function remove() {
        if (!existing) return;
        setBusy(true);
        setError(null);
        try {
            await deleteCollection(token, existing.id);
            onDeleted();
        } catch (err) {
            if (err instanceof UnauthorizedError) return unauthorized();
            setError(err instanceof Error ? err.message : "It wasn’t deleted.");
            setBusy(false);
            setConfirmDelete(false);
        }
    }

    return (
        <form onSubmit={submit} noValidate className="space-y-5 text-[13px]">
            {!existing && <Notice>It shows on the shop once it has a product on sale in it. Add products to it from this page after saving.</Notice>}
            <Labelled label="Name (shown to shoppers)"><input className={inputCls} value={name} maxLength={200} autoFocus onChange={(e) => setName(e.target.value)} /></Labelled>
            <Labelled label="Web address" hint={<>The page is <b>/collections/{slug.trim() || "…"}</b>.{existing ? " Changing it breaks links people already have." : " Made from the name if you leave it empty."}</>}>
                <input className={inputCls} value={slug} aria-invalid={!slugOk} placeholder={existing ? "" : "From the name if empty"} onChange={(e) => setSlug(e.target.value.toLowerCase())} />
                {!slugOk && <span className="mt-1 block text-[11px] text-red-700">Lowercase letters, numbers and dashes only.</span>}
            </Labelled>
            <Labelled label="Description (optional)"><textarea className={inputCls} rows={3} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} /></Labelled>
            <fieldset className="m-0 space-y-2 border-0 p-0">
                <legend className="mb-1 p-0 text-[11px] text-black/50">What is it?</legend>
                {(["COLLECTION", "TYPE"] as const).map((k) => (
                    <label key={k} className="flex items-start gap-2"><input type="radio" name="kind" className="mt-1" checked={kind === k} onChange={() => setKind(k)} /><span><b className="font-medium">{KIND_LABEL[k].replace(/s$/, "")}</b><span className="block text-[12px] text-black/55">{KIND_HELP[k]}</span></span></label>
                ))}
            </fieldset>
            <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={showInMenu} onChange={(e) => setShowInMenu(e.target.checked)} /><span>Show it in the menu<span className="block text-[12px] text-black/55">Untick to keep it out of the menu and out of search results. The page still opens for anyone with the link.</span></span></label>
            {kind === "COLLECTION" && <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={showOnHome} onChange={(e) => setShowOnHome(e.target.checked)} /><span>Show it on the home page<span className="block text-[12px] text-black/55">Pictured in the Collections row on the home page, by one of its own pieces.</span></span></label>}
            <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={active} onChange={(e) => setActive(e.target.checked)} /><span>Switched on<span className="block text-[12px] text-black/55">Off takes it off the shop altogether. Its products stay in it.</span></span></label>
            {error && <Notice tone="error">{error}</Notice>}
            <div className="flex flex-wrap items-center gap-3">
                <button className={btnSolid} disabled={!valid || busy}>{busy ? "Saving..." : existing ? "Save changes" : "Add collection"}</button>
                <button type="button" className={btn} disabled={busy} onClick={onCancel}>Cancel</button>
                {existing && !confirmDelete && <button type="button" className={`${linkBtn} ml-auto`} disabled={busy} onClick={() => setConfirmDelete(true)}>Delete…</button>}
            </div>
            {existing && confirmDelete && (
                <div className="border border-[var(--a-st-can)] p-4">
                    <p className="m-0 mb-3">{existing.totalCount > 0 ? <>This collection still has {existing.totalCount} {existing.totalCount === 1 ? "product" : "products"}, so it can’t be deleted. Take them out first, or switch it off.</> : <>Delete <b>{existing.name}</b>? This can’t be undone.</>}</p>
                    <div className="flex gap-3">
                        <button type="button" className={btnDanger} disabled={busy || existing.totalCount > 0} onClick={() => void remove()}>Delete collection</button>
                        <button type="button" className={btn} onClick={() => setConfirmDelete(false)}>Keep it</button>
                    </div>
                </div>
            )}
        </form>
    );
}

/** The products in one collection: take some out, or search the catalog and add more. */
function CollectionProducts({ collection, onChanged }: { collection: AdminCollection; onChanged: () => void }) {
    const { token, unauthorized, products, reloadProducts } = useAdminData();
    const [members, setMembers] = useState<CollectionProduct[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [adding, setAdding] = useState(false);
    const [q, setQ] = useState("");
    const [picked, setPicked] = useState<string[]>([]);
    const [busy, setBusy] = useState<string | null>(null);

    useEffect(() => {
        let live = true;
        setMembers(null); setError(null); setAdding(false); setPicked([]); setQ("");
        fetchCollectionProducts(token, collection.id).then((m) => live && setMembers(m)).catch((err) => {
            if (err instanceof UnauthorizedError) return unauthorized();
            if (live) setError(err instanceof Error ? err.message : "Couldn’t load the products.");
        });
        return () => { live = false; };
    }, [token, collection.id, unauthorized]);

    async function run(label: string, work: () => Promise<CollectionProduct[]>) {
        setBusy(label); setError(null);
        try {
            setMembers(await work());
            onChanged();
            void reloadProducts();
        } catch (err) {
            if (err instanceof UnauthorizedError) return unauthorized();
            setError(err instanceof Error ? err.message : "That didn’t go through.");
        } finally {
            setBusy(null);
        }
    }

    const inside = useMemo(() => new Set((members ?? []).map((m) => m.id)), [members]);
    const candidates = useMemo(() => products.filter((p: AdminProductSummary) => p.status !== "ARCHIVED" && !inside.has(p.id)
        && (!q.trim() || `${p.name} ${p.code}`.toLowerCase().includes(q.trim().toLowerCase()))), [products, inside, q]);

    return (
        <div className="space-y-4 text-[13px]">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="m-0 text-black/60">{members ? `${members.length} ${members.length === 1 ? "product" : "products"}` : "Loading…"}{collection.active ? "" : " · switched off"}</p>
                <button className={btn} onClick={() => { setAdding((a) => !a); setPicked([]); }}>{adding ? "Close" : "Add products"}</button>
            </div>
            {error && <Notice tone="error">{error}</Notice>}
            {adding && (
                <div className="space-y-3 border border-[var(--a-border)] p-4">
                    <input className={`${inputBare} w-full`} placeholder="Search products to add" value={q} autoFocus onChange={(e) => setQ(e.target.value)} />
                    <div className="max-h-[260px] overflow-y-auto">
                        {candidates.length ? candidates.slice(0, 80).map((p) => (
                            <label key={p.id} className="flex items-center gap-3 border-t border-[var(--a-border-soft)] py-1.5 first:border-t-0">
                                <input type="checkbox" checked={picked.includes(p.id)} onChange={() => setPicked((cur) => (cur.includes(p.id) ? cur.filter((x) => x !== p.id) : [...cur, p.id]))} />
                                {p.imageUrl ? <img src={p.imageUrl} alt="" className="h-9 w-7 shrink-0 object-cover" /> : <span className="h-9 w-7 shrink-0 bg-[var(--a-subtle)]" />}
                                <span>{p.name}<span className="ml-2 text-[12px] text-black/45">{p.code}</span></span>
                            </label>
                        )) : <p className="m-0 py-3 text-black/45">{q ? "No other products match." : "Every product is already in this collection."}</p>}
                    </div>
                    <button className={btnSolid} disabled={!picked.length || busy !== null} onClick={() => void run("add", async () => { const next = await addCollectionProducts(token, collection.id, picked); setPicked([]); setAdding(false); return next; })}>
                        {busy === "add" ? "Adding..." : picked.length ? `Add ${picked.length} ${picked.length === 1 ? "product" : "products"}` : "Choose products"}
                    </button>
                </div>
            )}
            {members && (members.length ? (
                <div className="overflow-x-auto border border-[var(--a-border-soft)]">
                    <table className="w-full border-collapse">
                        <thead><tr><Th>Product</Th><Th>Status</Th><Th /></tr></thead>
                        <tbody>{members.map((m) => (
                            <tr key={m.id} className="border-t border-[var(--a-border-soft)]">
                                <Td><span className="flex items-center gap-3">{m.imageUrl ? <img src={m.imageUrl} alt="" loading="lazy" className="h-12 w-9 shrink-0 object-cover" /> : <span className="h-12 w-9 shrink-0 bg-[var(--a-subtle)]" />}<span>{m.name}<span className="block text-[12px] text-black/50">{m.code}</span></span></span></Td>
                                <Td><StatePill label={m.visible ? "Live" : "Hidden"} color={m.visible ? "var(--a-st-done)" : "var(--a-st-pay)"} /></Td>
                                <Td right><button className={linkBtn} disabled={busy !== null} onClick={() => void run(m.id, () => removeCollectionProduct(token, collection.id, m.id))}>{busy === m.id ? "…" : "Remove"}</button></Td>
                            </tr>
                        ))}</tbody>
                    </table>
                </div>
            ) : <Empty>No products in this collection yet.</Empty>)}
        </div>
    );
}

/**
 * The catalog seen by collection: every collection and product type with how many products are in it, which of them
 * the menu shows, and which products are in each. What is set here is what the shop's menu and collection pages show.
 */
export function CollectionsView() {
    const { token, unauthorized } = useAdminData();
    const { collections, error, reload, set } = useCollectionList();
    const [selected, setSelected] = useState<string | null>(null);
    const [form, setForm] = useState<{ existing: AdminCollection | null } | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [moveError, setMoveError] = useState<string | null>(null);

    const current = collections?.find((c) => c.id === selected) ?? null;
    useEffect(() => { if (collections && !selected && collections.length) setSelected(collections.find((c) => c.kind === "COLLECTION")?.id ?? collections[0].id); }, [collections, selected]);

    async function move(c: AdminCollection, by: -1 | 1) {
        if (!collections || busy) return;
        const same = collections.filter((x) => x.kind === c.kind);
        const at = same.findIndex((x) => x.id === c.id);
        const to = at + by;
        if (to < 0 || to >= same.length) return;
        const swapped = [...same];
        [swapped[at], swapped[to]] = [swapped[to], swapped[at]];
        // The collections are listed first, then the product types, so each group keeps to its own run of positions.
        const ids = [...collections.filter((x) => x.kind === "COLLECTION" && c.kind !== "COLLECTION"), ...(c.kind === "COLLECTION" ? swapped : []), ...collections.filter((x) => x.kind === "TYPE" && c.kind !== "TYPE"), ...(c.kind === "TYPE" ? swapped : [])].map((x) => x.id);
        setBusy(true); setMoveError(null);
        try {
            set(await reorderCollections(token, ids));
        } catch (err) {
            if (err instanceof UnauthorizedError) return unauthorized();
            setMoveError(err instanceof Error ? err.message : "The order wasn’t saved.");
        } finally {
            setBusy(false);
        }
    }

    if (error) return <Notice tone="error">{error}</Notice>;
    if (!collections) return <Empty>Loading…</Empty>;

    return (
        <div className="space-y-5">
            <Notice>Collections and product types are how shoppers browse the shop. A collection shows on the shop once it has a product on sale in it. The order here is the order in the menu.</Notice>
            {notice && <Notice>{notice}</Notice>}
            {moveError && <Notice tone="error">{moveError}</Notice>}
            <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
                <Card title="Collections" action={<button className={btnSolid} onClick={() => setForm({ existing: null })}>Add collection</button>} flush>
                    {(["COLLECTION", "TYPE"] as const).map((kind) => {
                        const rows = collections.filter((c) => c.kind === kind);
                        return (
                            <div key={kind}>
                                <p className="m-0 border-b border-t border-[var(--a-border-soft)] bg-[var(--a-subtle)] px-4 py-2 text-[11px] uppercase tracking-[0.08em] text-black/50 first:border-t-0">{KIND_LABEL[kind]}</p>
                                {rows.length ? rows.map((c, i) => (
                                    <div key={c.id} className={`flex items-center gap-2 border-b border-[var(--a-border-soft)] px-4 py-2.5 ${c.id === selected ? "bg-[var(--a-subtle)]" : ""}`}>
                                        <button className="min-w-0 flex-1 cursor-pointer border-0 bg-transparent p-0 text-left text-[13px]" onClick={() => setSelected(c.id)}>
                                            <span className={`block truncate ${c.active ? "" : "opacity-50"}`}>{c.name}</span>
                                            <span className="block text-[11px] text-black/45">
                                                {c.liveCount} on sale{c.totalCount > c.liveCount ? ` · ${c.totalCount} in all` : ""}
                                                {!c.showInMenu && " · not in menu"}{!c.active && " · off"}
                                            </span>
                                        </button>
                                        <button className={btn} aria-label={`Move ${c.name} up`} disabled={i === 0 || busy} onClick={() => void move(c, -1)}>↑</button>
                                        <button className={btn} aria-label={`Move ${c.name} down`} disabled={i === rows.length - 1 || busy} onClick={() => void move(c, 1)}>↓</button>
                                    </div>
                                )) : <p className="m-0 px-4 py-3 text-[12px] text-black/45">None yet.</p>}
                            </div>
                        );
                    })}
                </Card>

                {current ? (
                    <Card title={current.name} action={<button className={btn} onClick={() => setForm({ existing: current })}>Edit</button>}>
                        <div className="space-y-4 p-5">
                            <p className="m-0 text-[12px] text-black/50">
                                {KIND_LABEL[current.kind].replace(/s$/, "")} · /collections/{current.slug}
                                {" · "}{current.showInMenu ? "shown in the menu" : "not in the menu"}
                                {current.kind === "COLLECTION" && ` · ${current.showOnHome ? "on the home page" : "not on the home page"}`}
                            </p>
                            {current.description && <p className="m-0 text-[13px] text-black/70">{current.description}</p>}
                            <CollectionProducts collection={current} onChanged={() => void reload()} />
                        </div>
                    </Card>
                ) : <Empty>{collections.length ? "Choose a collection to see its products." : "No collections yet. Add one to start."}</Empty>}
            </div>

            <Drawer open={form !== null} onClose={() => setForm(null)} title={form?.existing ? `Edit ${form.existing.name}` : "Add collection"}>
                {form && <CollectionForm key={form.existing?.id ?? "new"} existing={form.existing}
                    onSaved={(c) => { setForm(null); setSelected(c.id); setNotice(`${c.name} saved.`); void reload(); }}
                    onDeleted={() => { setForm(null); setSelected(null); setNotice("Collection deleted."); void reload(); }}
                    onCancel={() => setForm(null)} />}
            </Drawer>
        </div>
    );
}

/** On a product: the collections it is in, and a way to change them. */
export function ProductCollections({ product }: { product: AdminProductSummary }) {
    const { token, unauthorized, upsertProduct, reloadProducts } = useAdminData();
    const [editing, setEditing] = useState(false);
    const { collections, error: loadError } = useCollectionList();
    const [chosen, setChosen] = useState<string[]>([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [saved, setSaved] = useState(false);

    function start() {
        setChosen((product.collections ?? []).map((c) => c.id));
        setSaved(false); setError(null); setEditing(true);
    }

    async function save() {
        if (!collections) return;
        setBusy(true); setError(null);
        try {
            await setProductCollections(token, product.id, chosen);
            // The row the table holds is updated at once, then confirmed from the server.
            upsertProduct({ ...product, collections: collections.filter((c) => chosen.includes(c.id)).map(toRef) });
            void reloadProducts();
            setEditing(false); setSaved(true);
        } catch (err) {
            if (err instanceof UnauthorizedError) return unauthorized();
            setError(err instanceof Error ? err.message : "The collections weren’t saved.");
        } finally {
            setBusy(false);
        }
    }

    if (!editing) {
        return (
            <div className="space-y-2 text-[13px]">
                <CollectionChips of={product.collections} max={20} />
                <div className="flex items-center gap-3">
                    <button className={linkBtn} onClick={start}>Change</button>
                    {saved && <span className="text-[12px] text-black/50">Saved.</span>}
                </div>
            </div>
        );
    }
    return (
        <div className="space-y-3 text-[13px]">
            {loadError ? <Notice tone="error">{loadError}</Notice> : !collections ? <p className="m-0 text-black/45">Loading…</p>
                : collections.length ? <CollectionPicker collections={collections} chosen={chosen} onChange={setChosen} disabled={busy} /> : <p className="m-0 text-black/50">No collections yet. Add one under Products, By collection.</p>}
            {error && <Notice tone="error">{error}</Notice>}
            <div className="flex gap-3">
                <button className={btnSolid} disabled={busy || !collections} onClick={() => void save()}>{busy ? "Saving..." : "Save collections"}</button>
                <button className={btn} disabled={busy} onClick={() => setEditing(false)}>Cancel</button>
            </div>
        </div>
    );
}
