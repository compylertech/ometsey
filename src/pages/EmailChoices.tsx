import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { OutlineButton, PageShell } from "@/components/Form"
import { confirmSubscription, unsubscribeFromNews } from "@/lib/api"

/**
 * Where an emailed link lands. It acts on a button press, never on opening: mail scanners open links, and they
 * must not sign anyone up or off.
 */
function EmailChoice({ title, ask, button, done, act }: { title: string; ask: string; button: string; done: string; act: (token: string) => Promise<unknown> }) {
    const [params] = useSearchParams();
    const token = params.get("t");
    const [state, setState] = useState<"idle" | "busy" | "done">("idle");
    const [error, setError] = useState<string | null>(null);

    async function run() {
        if (!token) return;
        setState("busy"); setError(null);
        try {
            await act(token);
            setState("done");
        } catch (err) {
            setError((err as Error).message); setState("idle");
        }
    }

    return (
        <PageShell title={title}>
            <div aria-live="polite" className="mx-auto flex max-w-md flex-col items-center gap-8 py-20 text-center text-[15px] leading-7">
                {!token ? <p>This link is incomplete. Please open it from the email again.</p>
                    : state === "done" ? <p>{done}</p>
                    : <><p className="text-[18px]">{ask}</p><OutlineButton type="button" onClick={() => void run()} disabled={state === "busy"}>{state === "busy" ? "One moment…" : button}</OutlineButton></>}
                {error && <p role="alert" className="text-[13px] text-[#9b2c2c]">{error}</p>}
                <Link to="/collections/all" className="label ulink inline-block">Continue shopping</Link>
            </div>
        </PageShell>
    );
}

export const ConfirmSubscription = () => (
    <EmailChoice title="Mailing list" ask="Confirm that you would like news from Ometsey." button="Yes, sign me up"
        done="Thank you — you're on the list. Use this email address at checkout and your first order gets 10% off." act={confirmSubscription} />
);

export const Unsubscribe = () => (
    <EmailChoice title="Unsubscribe" ask="Stop receiving news and offers from Ometsey? Emails about your orders still come." button="Unsubscribe"
        done="You have been unsubscribed." act={unsubscribeFromNews} />
);
