import { useCallback, useEffect, useRef, useState } from "react"
import { SessionExpired } from "@/lib/customer-api"
import { useCustomer } from "@/store/customer"

/** Runs a signed-in call with a fresh token. If the server says the session is over, the customer is signed out. */
export function useApi() {
    const getToken = useCustomer((c) => c.token);
    const signOut = useCustomer((c) => c.signOut);
    return useCallback(async <T,>(fn: (token: string) => Promise<T>): Promise<T> => {
        const token = await getToken();
        if (!token) throw new SessionExpired("Please sign in again.");
        try { return await fn(token); }
        catch (e) { if (e instanceof SessionExpired) signOut(); throw e; }
    }, [getToken, signOut]);
}

export interface Loaded<T> { data: T | null; error: string | null; loading: boolean; reload: () => void; set: (next: T) => void }

/** Loads something for a page once, with a way to try again and to replace it from a save's answer. */
export function useLoad<T>(fn: (token: string) => Promise<T>): Loaded<T> {
    const api = useApi();
    const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: true });
    const [tick, setTick] = useState(0);
    const latest = useRef(fn);
    latest.current = fn;
    useEffect(() => {
        let live = true;
        setState((s) => ({ ...s, error: null, loading: true }));
        api((t) => latest.current(t)).then(
            (data) => live && setState({ data, error: null, loading: false }),
            (e) => live && setState({ data: null, error: e instanceof SessionExpired ? null : (e as Error).message, loading: false }),
        );
        return () => { live = false; };
    }, [api, tick]);
    return { ...state, reload: useCallback(() => setTick((n) => n + 1), []), set: useCallback((data: T) => setState({ data, error: null, loading: false }), []) };
}
