import { Link } from "react-router-dom"
import { useCustomer } from "@/store/customer"

/** Who the account belongs to. Read-only for now: changing these goes through client care. */
export function Details() {
    const user = useCustomer((c) => c.session!.user);
    const rows: [string, string | null | undefined][] = [["First name", user.firstName], ["Last name", user.lastName], ["Email", user.email], ["Phone", user.phoneNumber]];
    return (
        <section>
            <h1 className="serif m-0 mb-6 text-[40px] font-normal">Account details</h1>
            <div className="max-w-xl border border-[var(--om-border)] bg-[var(--om-surface)] p-7">
                <dl className="m-0 grid gap-5">
                    {rows.filter(([, v]) => v).map(([k, v]) => (
                        <div key={k}><dt className="eyebrow">{k}</dt><dd className="m-0 mt-1">{v}</dd></div>
                    ))}
                </dl>
                <p className="mb-0 mt-7 border-t border-[var(--om-border)] pt-5 text-[var(--om-ink-soft)]">
                    Need to change your name, email or phone number, or close your account? <Link to="/pages/contact-us" className="underline">Contact us</Link> and we will do it for you.
                </p>
            </div>
        </section>
    );
}
