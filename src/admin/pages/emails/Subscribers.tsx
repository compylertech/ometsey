// global imports
import { useEffect, useState } from "react";

// local imports
import { UnauthorizedError, fetchSubscribers } from "../../api";
import { useAdminData } from "../../data";
import { usePaged } from "../../hooks";
import { Card, Empty, FilterField, Notice, Pagination, StatePill, Td, Th, btn, fmtDate, inputBare } from "../../ui";
import type { Subscriber } from "../../types";

const WHERE: Record<string, string> = { FOOTER: "Website sign-up box", CHECKOUT: "Checkout", ACCOUNT: "Their account" };
const where = (s: Subscriber) => WHERE[s.source] ?? s.source;

/** A leading =, +, - or @ would be run as a formula by a spreadsheet, and anyone can type an address into the sign-up box. */
const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

function download(rows: Subscriber[]) {
    const csv = ["email,signed up,where,status", ...rows.map((s) => [s.email, s.subscribedAt.slice(0, 10), where(s), s.subscribed ? "Subscribed" : "Unsubscribed"].map(cell).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `ometsey-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
}

/** Everyone who asked to hear from the shop: who they are, where they signed up and whether they still want it. */
export function Subscribers() {
    const { token, unauthorized } = useAdminData();
    const [rows, setRows] = useState<Subscriber[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [q, setQ] = useState("");

    useEffect(() => {
        let live = true;
        fetchSubscribers(token).then((r) => live && setRows(r)).catch((err) => {
            if (err instanceof UnauthorizedError) return unauthorized();
            if (live) setError((err as Error).message);
        });
        return () => { live = false; };
    }, [token, unauthorized]);

    const filtered = (rows ?? []).filter((s) => s.email.includes(q.trim().toLowerCase()));
    const paged = usePaged(filtered, q);
    const current = (rows ?? []).filter((s) => s.subscribed).length;

    if (error) return <Notice tone="error">Couldn’t load subscribers: {error}</Notice>;
    return (
        <>
            <div className="mb-5"><Notice>People who asked to hear from you. {rows && <><strong>{current}</strong> subscribed now. </>}A custom email sent to “Everyone who opted in” goes to them; anyone who has unsubscribed is left out.</Notice></div>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <FilterField label="Search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Email" className={`${inputBare} w-[220px]`} /></FilterField>
                <button className={btn} disabled={!filtered.length} onClick={() => download(filtered)}>Export CSV</button>
            </div>
            <Card flush>
                {filtered.length ? (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[560px] border-collapse">
                                <thead><tr><Th>Email</Th><Th>Signed up</Th><Th>Where</Th><Th>Status</Th></tr></thead>
                                <tbody>{paged.rows.map((s) => (
                                    <tr key={s.email} className="border-t border-[var(--a-border-soft)]">
                                        <Td className="font-medium">{s.email}</Td>
                                        <Td className="text-black/55">{fmtDate(s.subscribedAt)}</Td>
                                        <Td>{where(s)}</Td>
                                        <Td><StatePill label={s.subscribed ? "Subscribed" : "Unsubscribed"} color={s.subscribed ? "var(--a-st-done)" : "var(--a-st-ref)"} /></Td>
                                    </tr>))}</tbody>
                            </table>
                        </div>
                        <Pagination p={paged} always />
                    </>
                ) : <Empty>{rows === null ? "Loading…" : rows.length ? "No addresses match." : "No one has subscribed yet."}</Empty>}
            </Card>
        </>
    );
}
