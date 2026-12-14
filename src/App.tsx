import { MarketingPopup } from "@/components/MarketingPopup"
import { Suspense, lazy, useEffect } from "react"
import { Route, Routes, useLocation } from "react-router-dom"
import { Header } from "@/components/Header"
import { Footer } from "@/components/Footer"
import { CartDrawer } from "@/components/CartDrawer"
import { useMoney } from "@/store/market"
import { useShop } from "@/store/shop"
import { Home } from "@/pages/Home"
import { Collection } from "@/pages/Collection"
import { Product } from "@/pages/Product"
import { Page } from "@/pages/Page"
import { About } from "@/pages/About"
import { Faq } from "@/pages/Faq"
import { Contact } from "@/pages/Contact"
import { StoreLocation } from "@/pages/StoreLocation"
import { BookAppointment } from "@/pages/BookAppointment"
import { Gallery } from "@/pages/Gallery"
import { GiftCard } from "@/pages/GiftCard"
import { OrderTracking } from "@/pages/OrderTracking"
import { Partnerships } from "@/pages/Partnerships"
import { RouteSeo } from "@/components/RouteSeo"
import { SizeGuidePage } from "@/pages/SizeGuidePage"
import { TermsOfService } from "@/pages/TermsOfService"
import { PrivacyPolicy } from "@/pages/PrivacyPolicy"
import { ShippingDelivery } from "@/pages/ShippingDelivery"
import { ReturnsExchanges } from "@/pages/ReturnsExchanges"
import { Account } from "@/pages/Account"
import { useContact } from "@/store/contact"
import { ResetPassword, VerifyEmail } from "@/pages/account/EmailLinks"
import { Wishlist } from "@/pages/Wishlist"
import { Blog } from "@/pages/Blog"
import { Cart } from "@/pages/Cart"
import { Checkout } from "@/pages/Checkout"
import { OrderStatus } from "@/pages/OrderStatus"
import { ConfirmSubscription, Unsubscribe } from "@/pages/EmailChoices"
import { Join } from "@/pages/Join"// The admin is only for staff, so shoppers never download it.
const AdminApp = lazy(() => import("@/admin/AdminApp"))

function ScrollToTop() {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);
    return null;
}

/** Loads the catalog in the visitor's currency, and again whenever they switch it. */
function ShopLoader() {
    const { currency } = useMoney();
    const load = useShop((s) => s.load);
    const loadCollections = useShop((s) => s.loadCollections);
    const loadDiscounts = useShop((s) => s.loadDiscounts);
    useEffect(() => { void load(currency); }, [currency, load]);
    useEffect(() => { void loadCollections(); }, [loadCollections]);
    useEffect(() => { void loadDiscounts(); }, [loadDiscounts]);
    const loadContact = useContact((c) => c.load);
    useEffect(() => { void loadContact(); }, [loadContact]);
    return null;
}

const ACCOUNT_PATH = "/pages/my-account";

export default function App() {
    // The account page is a full-screen split layout with its own way back, like the reference.
    const { pathname } = useLocation();
    const bare = pathname === "/join" || pathname === "/reset-password" || pathname === "/verify-email" || pathname === ACCOUNT_PATH || pathname.startsWith(`${ACCOUNT_PATH}/`) || pathname.startsWith("/admin");
    if (pathname.startsWith("/admin")) return <Suspense fallback={<p className="py-32 text-center text-black/50">Loading…</p>}><Routes><Route path="/admin/*" element={<AdminApp />} /></Routes></Suspense>;
    return (
        <>
            <ScrollToTop />
            <RouteSeo />
            <ShopLoader />
            {!bare && <Header />}
            <main>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/collections/:handle" element={<Collection />} />
                    <Route path="/products/:handle" element={<Product />} />
                    <Route path="/cart" element={<Cart />} />
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/order-status" element={<OrderStatus />} />
                    <Route path="/join" element={<Join />} />
                    <Route path="/confirm-subscription" element={<ConfirmSubscription />} />
                    <Route path="/unsubscribe" element={<Unsubscribe />} />
                    <Route path="/pages/about-us" element={<About />} />
                    <Route path="/pages/partnerships" element={<Partnerships />} />
                    <Route path="/pages/faq" element={<Faq />} />
                    <Route path="/pages/contact-us" element={<Contact />} />
                    <Route path="/pages/store-location" element={<StoreLocation />} />
                    <Route path="/pages/book-an-appointment" element={<BookAppointment />} />
                    <Route path="/pages/gallery" element={<Gallery />} />
                    <Route path="/pages/gift-card" element={<GiftCard />} />
                    <Route path="/pages/order-tracking" element={<OrderTracking />} />
                    <Route path="/pages/size-guide" element={<SizeGuidePage />} />
                    <Route path="/pages/terms-of-service" element={<TermsOfService />} />
                    <Route path="/pages/privacy-policy" element={<PrivacyPolicy />} />
                    <Route path="/pages/shipping-and-delivery" element={<ShippingDelivery />} />
                    <Route path="/pages/returns-and-exchanges" element={<ReturnsExchanges />} />
                    <Route path={`${ACCOUNT_PATH}/*`} element={<Account />} />
                    <Route path="/reset-password" element={<ResetPassword />} />
                    <Route path="/verify-email" element={<VerifyEmail />} />
                    <Route path="/pages/wishlist" element={<Wishlist />} />
                    <Route path="/pages/blog" element={<Blog />} />
                    <Route path="/pages/:slug" element={<Page />} />
                    <Route path="*" element={<Page />} />
                </Routes>
            </main>
            {!bare && <Footer />}
            <CartDrawer />
            <MarketingPopup />
        </>
    )
}
