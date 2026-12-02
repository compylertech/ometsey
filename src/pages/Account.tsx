import { useEffect } from "react"
import { Route, Routes, useLocation } from "react-router-dom"
import { AccountLayout } from "@/components/account/AccountLayout"
import { AccountWishlist } from "@/pages/account/AccountWishlist"
import { Auth } from "@/pages/account/Auth"
import { Details } from "@/pages/account/Details"
import { OrderDetail } from "@/pages/account/OrderDetail"
import { Orders } from "@/pages/account/Orders"
import { useCustomer } from "@/store/customer"

/** Everything under /pages/my-account. Signed out, every address shows the sign-in page, and signing in lands on the same page. */
export function Account() {
    const signedIn = useCustomer((c) => !!c.session);
    const { pathname } = useLocation();
    useEffect(() => { document.title = signedIn ? "My account | Ometsey" : "Sign in | Ometsey"; }, [signedIn, pathname]);
    if (!signedIn) return <Auth next={pathname} />;
    return (
        <Routes>
            <Route element={<AccountLayout />}>
                <Route index element={<Orders />} />
                <Route path="orders/:orderNumber" element={<OrderDetail />} />
                <Route path="wishlist" element={<AccountWishlist />} />
                <Route path="details" element={<Details />} />
                <Route path="*" element={<Orders />} />
            </Route>
        </Routes>
    );
}
