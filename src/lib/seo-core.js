// What search engines and link previews are told about each page.
//
// Plain JavaScript on purpose: the browser (src/lib/seo.ts) and the build step (scripts/seo-build.mjs) both use it,
// so a page's title, description and structured data are written once and cannot drift apart.

export const BRAND = "Ometsey";
/** The address the site is meant to be found at. A build can override it with VITE_SITE_URL. */
export const DEFAULT_SITE_URL = "https://www.ometsey.com";
export const SHARE_IMAGE = "/images/hero/slide-1.jpeg";

export const BRAND_DESCRIPTION =
    "Ometsey is a contemporary womenswear brand from Accra, Ghana. Timeless, elegant pieces for the modern woman, with worldwide shipping.";

/**
 * Pages whose wording is fixed. `noindex` keeps a page out of search results (baskets, accounts and other private or
 * one-off screens); everything else is listed in the sitemap.
 * @type {Record<string, { title: string; description: string; noindex?: boolean; image?: string }>}
 */
export const PAGES = {
    "/": { title: "Ometsey | Contemporary Womenswear from Ghana", description: "Shop Ometsey, a contemporary womenswear brand from Accra, Ghana. Classic, elegant dresses, sets and separates made with care, shipped worldwide." },
    "/collections/all": { title: "Shop All Womenswear", description: "Browse every Ometsey piece: dresses, two-piece sets, skirts, trousers and more. Timeless womenswear from Ghana with worldwide shipping." },
    "/collections/new-in": { title: "New In", description: "The latest arrivals from Ometsey. Be first to shop new dresses, sets and separates from our Accra studio." },
    "/collections/sale": { title: "Sale", description: "Ometsey pieces at a lower price. Shop the sale for womenswear from Ghana, while it lasts." },
    "/collections/refined-basics-ii": { title: "Refined Basics II", description: "Refined Basics II by Ometsey: clean cuts and effortless pieces made to order in Accra. Shop the collection." },
    "/collections/verses-of-versatile": { title: "Verses of Versatility", description: "Verses of Versatility by Ometsey: pieces that move easily from day to evening. Shop the collection." },
    "/collections/refined-basics": { title: "Refined Basics I", description: "Refined Basics I by Ometsey: wardrobe essentials with refined finishes. Shop the collection." },
    "/collections/capsule-collection": { title: "2024 Capsule Collection", description: "The 2024 Capsule Collection by Ometsey: a focused edit of elegant womenswear from Ghana." },
    "/collections/siso": { title: "SiSo 2023 Holiday Edit", description: "The SiSo 2023 Holiday Edit by Ometsey: festive, elegant pieces for the season." },
    "/pages/about-us": { title: "About Ometsey", description: "Ometsey is a contemporary womenswear brand founded in 2017 by Darkwaa Edna in Ghana. Discover our story, the meaning of the name and our design philosophy." },
    "/pages/partnerships": { title: "Partnerships & Collaborations", description: "Models, creatives, photographers, artisans and brands: collaborate with Ometsey. Find out who we work with and how to get in touch." },
    "/pages/contact-us": { title: "Contact Us", description: "Contact Ometsey for questions about our collections, bespoke orders or feedback. Find our address in East Legon, Accra, phone and opening hours." },
    "/pages/store-location": { title: "Store Location", description: "Visit Ometsey at 1 Pawpaw Street, East Legon, Accra, Ghana. Find directions and opening hours." },
    "/pages/faq": { title: "FAQs", description: "Answers to common questions about ordering, sizing, shipping, returns and bespoke pieces at Ometsey." },
    "/pages/gallery": { title: "Gallery", description: "Campaign imagery and looks from Ometsey: contemporary womenswear from Ghana." },
    "/pages/gift-card": { title: "Gift Cards", description: "Give the gift of Ometsey. Send a digital gift card by email, now or on a date you choose.", image: "/images/giftcard/front.jpg" },
    "/pages/size-guide": { title: "Size Guide", description: "Find your Ometsey size. Bust, waist and hip measurements in inches for UK sizes 6 to 22." },
    "/pages/order-tracking": { title: "Track Your Order", description: "Follow your Ometsey order using your order number and email." },
    "/pages/book-an-appointment": { title: "Book an Appointment", description: "Book a bespoke consultation or fitting with Ometsey in Accra." },
    "/pages/blog": { title: "Journal", description: "News, stories and style notes from Ometsey." },
    "/pages/terms-of-service": { title: "Terms of Service", description: "The terms that apply when you use the Ometsey website or buy from us, including orders, pricing, returns and bespoke pieces." },
    "/pages/privacy-policy": { title: "Privacy Policy", description: "How Ometsey collects, uses and protects your personal information, and the choices you have." },
    "/pages/shipping-and-delivery": { title: "Shipping & Delivery", description: "How Ometsey ships worldwide from Ghana: delivery charges, customs and duties, tracking and delays." },
    "/pages/returns-and-exchanges": { title: "Returns & Exchanges", description: "How returns, exchanges and alterations work at Ometsey, including the return window and what cannot be returned." },
    "/join": { title: "Join the List", description: "Join the Ometsey list for early access to new collections, private offers and notes from the atelier, and get 10% off your first order.", image: "https://res.cloudinary.com/dm42zhzrf/image/upload/f_jpg,q_auto,c_fill,g_auto,w_1200,h_630/v1796056874/uploads/pblfayrigg2tgix0kkq3.jpg" },
    // Private or one-off screens: never listed.
    "/cart": { title: "Shopping Bag", description: "Your Ometsey shopping bag.", noindex: true },
    "/checkout": { title: "Checkout", description: "Complete your Ometsey order.", noindex: true },
    "/order-status": { title: "Order Status", description: "The status of your Ometsey order.", noindex: true },
    "/confirm-subscription": { title: "Mailing List", description: "Confirm your Ometsey mailing list sign-up.", noindex: true },
    "/unsubscribe": { title: "Unsubscribe", description: "Unsubscribe from Ometsey news and offers.", noindex: true },
    "/reset-password": { title: "Reset Password", description: "Choose a new Ometsey password.", noindex: true },
    "/verify-email": { title: "Verify Email", description: "Confirm your Ometsey email address.", noindex: true },
    "/pages/my-account": { title: "My Account", description: "Your Ometsey account.", noindex: true },
    "/pages/wishlist": { title: "Wishlist", description: "Your saved Ometsey pieces.", noindex: true },
};

/** Collections the shop has taken out of its menus: they stay reachable by address but are kept out of search results. */
export const HIDDEN_COLLECTIONS = ["amal-set", "2023-capsule-collection", "modern-retro-2"];

/** Paths a crawler should be told to stay away from. */
export const BLOCKED_PATHS = ["/cart", "/checkout", "/order-status", "/reset-password", "/verify-email", "/pages/my-account", "/admin"];

/** A collection page with no wording of its own gets a sentence built from its name. */
export function collectionPage(handle, name) {
    const title = name || handle.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    return {
        title,
        description: `Shop ${title} from Ometsey, a contemporary womenswear brand from Accra, Ghana. Timeless, elegant pieces with worldwide shipping.`,
    };
}

export const normalisePath = (path) => {
    const clean = (path || "/").split("?")[0].split("#")[0].replace(/\/+$/, "");
    return clean === "" ? "/" : clean;
};

export const titleFor = (title) => (!title || title.includes(BRAND) ? title || BRAND : `${title} | ${BRAND}`);

/** Plain text, one line, cut at a word so it fits a search result. */
export function snippet(text, max = 155) {
    const plain = String(text ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
    if (plain.length <= max) return plain;
    const cut = plain.slice(0, max - 1);
    return `${cut.slice(0, cut.lastIndexOf(" ") > 80 ? cut.lastIndexOf(" ") : cut.length).replace(/[.,;:!-]+$/, "")}…`;
}

export const absoluteUrl = (site, path) => {
    if (/^https?:\/\//i.test(path)) return path;
    return `${site.replace(/\/+$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
};

/**
 * Product photographs are stored at full size. Asking the image host for a width, and for the best format the visitor's
 * browser can show, makes pages much lighter, which search engines count.
 */
export function cdnUrl(url, width) {
    if (!url || !/^https?:\/\/res\.cloudinary\.com\//i.test(url) || !url.includes("/upload/")) return url;
    return url.replace(/\/upload\/(?:[a-z]_[^/]*\/)*/i, `/upload/f_auto,q_auto,w_${width}/`);
}

/**
 * Everything one page tells the outside world.
 * @param {{ site: string; path: string; title: string; description: string; image?: string; type?: string; noindex?: boolean; jsonLd?: object[] }} page
 */
export function buildMeta({ site, path, title, description, image, type = "website", noindex = false, jsonLd = [] }) {
    const url = absoluteUrl(site, normalisePath(path));
    const fullTitle = titleFor(title);
    const picture = absoluteUrl(site, image || SHARE_IMAGE);
    const meta = (key, content, attr = "name") => ({ tag: "meta", attrs: { [attr]: key, content } });
    return {
        title: fullTitle,
        canonical: url,
        tags: [
            meta("description", description),
            meta("robots", noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large"),
            { tag: "link", attrs: { rel: "canonical", href: url } },
            meta("og:site_name", BRAND, "property"),
            meta("og:locale", "en_GB", "property"),
            meta("og:type", type, "property"),
            meta("og:title", fullTitle, "property"),
            meta("og:description", description, "property"),
            meta("og:url", url, "property"),
            meta("og:image", picture, "property"),
            meta("twitter:card", "summary_large_image"),
            meta("twitter:title", fullTitle),
            meta("twitter:description", description),
            meta("twitter:image", picture),
        ],
        jsonLd,
    };
}

// ---------- structured data ----------

export function organizationLd(site) {
    return {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: BRAND,
        url: site,
        logo: absoluteUrl(site, "/images/brand/icon.png"),
        description: BRAND_DESCRIPTION,
        foundingDate: "2017",
        founder: { "@type": "Person", name: "Darkwaa Edna" },
        address: { "@type": "PostalAddress", streetAddress: "1 Pawpaw Street, East Legon", addressLocality: "Accra", addressCountry: "GH" },
        contactPoint: { "@type": "ContactPoint", contactType: "customer service", email: "info@ometsey.com", telephone: "+233546617617", areaServed: "Worldwide", availableLanguage: "English" },
    };
}

export const websiteLd = (site) => ({ "@context": "https://schema.org", "@type": "WebSite", name: BRAND, url: site });

/** @param {{ name: string; path: string }[]} trail */
export function breadcrumbLd(site, trail) {
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: trail.map((step, i) => ({ "@type": "ListItem", position: i + 1, name: step.name, item: absoluteUrl(site, step.path) })),
    };
}

/** Working days from dispatch to delivery for a shipping zone, as the Shipping & Delivery policy states them. */
export function transitDays(zone) {
    const ghana = (zone.countries || []).includes("GH");
    if (!ghana) return { min: 3, max: 5 };
    return (zone.areas || []).some((a) => /accra/i.test(a)) ? { min: 1, max: 3 } : { min: 2, max: 5 };
}

/** Days an order is prepared before it is handed to the courier (the policy's 1-2 working days). */
export const HANDLING_DAYS = { min: 1, max: 2 };

const days = (d) => ({ "@type": "QuantitativeValue", minValue: d.min, maxValue: d.max, unitCode: "DAY" });

/**
 * What it costs and how long it takes to deliver, for every zone the shop ships to, in the shape Google's product listings
 * read. Rates are in the currency they are charged in, which is the currency the prices are in.
 * @param {{ name: string; countries: string[]; areas: string[]; rate: number; currency: string; pickup: boolean; active: boolean }[]} zones
 */
export function shippingDetailsLd(zones) {
    return (zones || [])
        .filter((z) => z.active && !z.pickup && z.rate != null && z.currency && (z.countries || []).some((c) => c !== "*"))
        .map((z) => ({
            "@type": "OfferShippingDetails",
            shippingRate: { "@type": "MonetaryAmount", value: Number(z.rate).toFixed(2), currency: z.currency },
            shippingDestination: z.countries.filter((c) => c !== "*").map((c) => ({
                "@type": "DefinedRegion", addressCountry: c, ...(z.areas && z.areas.length ? { addressRegion: z.areas } : {}),
            })),
            deliveryTime: { "@type": "ShippingDeliveryTime", handlingTime: days(HANDLING_DAYS), transitTime: days(transitDays(z)) },
        }));
}

/** @param {{ slug: string; name: string; description: string; images: string[]; price?: number; currency?: string; available?: boolean; shipping?: any[] }} p */
export function productLd(site, p) {
    const offer = p.price != null && p.currency
        ? {
            "@type": "Offer",
            url: absoluteUrl(site, `/products/${p.slug}`),
            priceCurrency: p.currency,
            price: Number(p.price).toFixed(2),
            availability: p.available === false ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition",
            ...(shippingDetailsLd(p.shipping).length ? { shippingDetails: shippingDetailsLd(p.shipping) } : {}),
        }
        : undefined;
    return {
        "@context": "https://schema.org",
        "@type": "Product",
        name: p.name,
        description: p.description,
        image: p.images.filter(Boolean),
        sku: p.slug,
        brand: { "@type": "Brand", name: BRAND },
        ...(offer ? { offers: offer } : {}),
    };
}

/** The meta for a product page, shared by the browser and the build. */
export function productMeta(site, p) {
    // Wording that is still a placeholder ("details to come") is not shown in search results.
    const written = snippet(p.description);
    const description = written.length >= 40 && !/\bto come\b|coming soon|lorem/i.test(written)
        ? written
        : `${p.name} by Ometsey: elegant womenswear designed in Accra, Ghana. Shop online with worldwide shipping.`;
    const image = cdnUrl(p.images[0], 1200);
    return buildMeta({
        site,
        path: `/products/${p.slug}`,
        title: p.name,
        description,
        image,
        type: "product",
        jsonLd: [
            productLd(site, { ...p, description, images: p.images.slice(0, 4).map((i) => cdnUrl(i, 1200)) }),
            breadcrumbLd(site, [{ name: "Home", path: "/" }, { name: "Shop", path: "/collections/all" }, { name: p.name, path: `/products/${p.slug}` }]),
        ],
    });
}

// ---------- writing it out ----------

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The tags as HTML, for the pages written at build time. Each is marked data-seo so the browser can replace it. */
export function renderHead(meta) {
    const tags = meta.tags.map((t) => `<${t.tag} ${Object.entries(t.attrs).map(([k, v]) => `${k}="${esc(v)}"`).join(" ")} data-seo>`);
    const ld = meta.jsonLd.map((o) => `<script type="application/ld+json" data-seo>${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`);
    return [`<title>${esc(meta.title)}</title>`, ...tags, ...ld].join("\n    ");
}
