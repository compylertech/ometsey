/**
 * The shape of the site, in one place. Header, homepage, footer and collection pages all read
 * from here; swap these arrays for backend calls when the API is wired in.
 * Menu, footer and product names mirror what ometsey.com carries today.
 */

export interface NavLink { label: string; to: string }
export interface NavItem {
    label: string;
    to: string;
    /** Dropdown links shown under the item in the menu drawer. */
    links?: NavLink[];
}

export const PROMO = { text: "Worldwide Shipping", to: "/collections/all" };

/**
 * The named collections the shop shows, in this order and under these names. The backend holds more lists than
 * these (product types, one-off sets); only what is here appears as a collection.
 */
export const COLLECTIONS: { slug: string; label: string }[] = [
    { slug: "refined-basics-ii", label: "Refined Basics II" },
    { slug: "verses-of-versatile", label: "Verses of Versatility" },
    { slug: "refined-basics", label: "Refined Basics I" },
    { slug: "capsule-collection", label: "2024 Capsule Collection" },
    { slug: "siso", label: "SiSo 2023 Holiday Edit" },
];
const collectionLinks: NavLink[] = COLLECTIONS.map((c) => ({ label: c.label, to: `/collections/${c.slug}` }));

export const NAV: NavItem[] = [
    { label: "Home", to: "/" },
    { label: "Shop", to: "/collections/all" },
    { label: "New In", to: "/collections/new-in" },
    { label: "Sale", to: "/collections/sale" },
    {
        label: "Collections", to: "/collections/all",
        links: collectionLinks,
    },
    { label: "Gift Card", to: "/pages/gift-card" },
];

/** Utility links the live header carries beside the cart. */
export const ACCOUNT_LINKS: NavLink[] = [
    { label: "Order Tracking", to: "/pages/order-tracking" },
    { label: "Sign In", to: "/pages/my-account" },
    { label: "Wishlist", to: "/pages/wishlist" },
];

export const CATEGORIES: NavLink[] = [
    { label: "Dresses", to: "/collections/dress" },
    { label: "Long Dresses", to: "/collections/long-dress" },
    { label: "Corset Dresses", to: "/collections/corset-dress" },
    { label: "Mini Dresses", to: "/collections/mini-dress" },
    { label: "Maxi Dresses", to: "/collections/maxi-dress" },
    { label: "Skirts", to: "/collections/skirts" },
    { label: "Two Piece", to: "/collections/two-piece" },
    { label: "Sets", to: "/collections/sets" },
    { label: "Pants", to: "/collections/pants" },
    { label: "Wide Leg Pants", to: "/collections/wide-leg-pant" },
    { label: "Trousers", to: "/collections/trousers" },
    { label: "Tops", to: "/collections/tops" },
    { label: "Tunics", to: "/collections/tunic" },
    { label: "Kaftans", to: "/collections/kaftan" },
    { label: "Three Piece Sets", to: "/collections/three-piece-set" },
    { label: "Accessories", to: "/collections/accessories" },
];

export const FOOTER_GROUPS: { heading: string; links: NavLink[] }[] = [
    { heading: "Policies", links: [
        { label: "Privacy Policy", to: "/pages/privacy-policy" },
        { label: "Shipping & Delivery", to: "/pages/shipping-and-delivery" },
        { label: "Returns & Exchanges", to: "/pages/returns-and-exchanges" },
        { label: "Terms of Service", to: "/pages/terms-of-service" },
    ] },
    { heading: "About Ometsey", links: [
        { label: "About Us", to: "/pages/about-us" },
        { label: "Partnerships & Collaborations", to: "/pages/partnerships" },
        // { label: "Book An Appointment", to: "/pages/book-an-appointment" },
        { label: "FAQs", to: "/pages/faq" },
        { label: "Store Location", to: "/pages/store-location" },
        { label: "Gallery", to: "/pages/gallery" },
        // { label: "Blog", to: "/pages/blog" },
        { label: "Contact Us", to: "/pages/contact-us" },
    ] },
    { heading: "Shopping", links: [
        { label: "Shop Now", to: "/collections/all" },
        { label: "New In", to: "/collections/new-in" },
        { label: "Sale", to: "/collections/sale" },
        ...collectionLinks,
        { label: "Track Your Order", to: "/pages/order-tracking" },
        { label: "Size Guide", to: "/pages/size-guide" },
    ] },
];

/** Shown on the Contact page. */
export const CONTACT_EMAIL = "info@ometsey.com";

export const STORE = {
    phone: "+233 54 661 7617",
    address: "1 Pawpaw Street, East Legon, Accra, Ghana",
    email: "sales@ometsey.com",
};

/** Details the Store Location page lists for the headquarters; they differ from the Contact page's. */
export const STORE_HQ = {
    phone: "+233 546-617-617",
    address: ["Ometsey", "JRRR+V7W American House", "1 Pawpaw St, Accra", "Ghana"],
    mapQuery: "Ometsey American House 1 Pawpaw St Accra Ghana",
};

export const HOURS = [
    { days: "Tuesday – Saturday", hours: "10am – 7pm" },
    { days: "Monday & Sunday", hours: "Closed" },
];

export interface Product {
    handle: string;
    title: string;
    /** Price in Ghana cedis, as listed on ometsey.com. A product from the backend is priced in `currency` instead. */
    price: number;
    /** Set on products read from the backend: the currency `price` is already in. */
    currency?: string;
    /** Sizes the backend lists as sold. */
    sizes?: string[];
    /** The regular price, in `currency`, when the product is on sale. `price` is what is charged. */
    compareAt?: number;
    /** Set when `price` already has a discount taken off; the code that discount is applied with. */
    discountCode?: string;
    /** WooCommerce product-category slug. */
    category: string;
    tags: string[];
    /** Named collections it belongs to, per the filter on ometsey.com/shop. */
    collections: string[];
    /** Front shot first, then the hover shot, as served from public/images/products. */
    images: string[];
    /** Set from the admin to take a product off the storefront without deleting it. */
    hidden?: boolean;
    /** Price set by hand for a currency other than cedis. Without one, dollars are converted from the cedi price. */
    prices?: { USD?: number };
    /** Colour for the colour filter; falls back to the lookup below for the original products. */
    color?: string;
    description: string;
}

/** Most photos are .jpg; the exceptions are listed here. */
const EXT: Record<string, { front: string; hover: string }> = {
    "sena-mini": { front: "png", hover: "png" },
    "sage-seyi-set": { front: "png", hover: "png" },
    "baaba-nude": { front: "png", hover: "jpeg" },
};
const imagesFor = (handle: string) => {
    const e = EXT[handle] ?? { front: "jpg", hover: "jpg" };
    return [`/images/products/${handle}-front.${e.front}`, `/images/products/${handle}-hover.${e.hover}`];
};
const blurb = "Made to order in Accra. Full details, fabric and care notes to come.";

const RAW_PRODUCTS: Omit<Product, "images" | "collections">[] = [
    { handle: "sena-mini", title: "Sena-Mini", price: 1500, category: "refined-basics-ii", tags: ["new-in", "two-piece"], description: blurb },
    { handle: "anna-trouser-set", title: "Anna Trouser Set", price: 1450, category: "refined-basics-ii", tags: ["new-in", "two-piece"], description: blurb },
    { handle: "araba-beige", title: "Araba-Beige", price: 1850, category: "refined-basics-ii", tags: ["new-in", "two-piece"], description: blurb },
    { handle: "shannon", title: "Shannon", price: 1350, category: "dress", tags: ["new-in"], description: blurb },
    { handle: "june-set-black", title: "June Set-Black", price: 1700, category: "corset-dress", tags: ["two-piece"], description: blurb },
    { handle: "june-set-denim-blue", title: "June Set-Denim Blue", price: 1700, category: "corset-dress", tags: [], description: blurb },
    { handle: "june-set", title: "June Set-Burgundy", price: 1700, category: "corset-dress", tags: [], description: blurb },
    { handle: "enyo-pant", title: "Enyo Pant", price: 1200, category: "pants", tags: [], description: blurb },
    { handle: "aba-shorts-set", title: "Aba Shorts Set", price: 1300, category: "refined-basics", tags: ["two-piece"], description: blurb },
    { handle: "aba-trouser-set", title: "Aba Trouser Set", price: 1500, category: "refined-basics", tags: ["two-piece"], description: blurb },
    { handle: "red-afriyie", title: "Afriyie", price: 1500, category: "dress", tags: [], description: blurb },
    { handle: "amal-short-set", title: "Amal Short Set", price: 650, category: "sets", tags: [], description: blurb },
    { handle: "baaba-nude", title: "Baaba-Tan", price: 2000, category: "long-dress", tags: [], description: blurb },
    { handle: "ohemaa-burnt-orange", title: "Ohemaa-Burnt Orange", price: 1750, category: "sets", tags: ["two-piece"], description: blurb },
    { handle: "ohemaa-olive", title: "Ohemaa-Olive", price: 1750, category: "sets", tags: ["two-piece"], description: blurb },
    { handle: "ivy-pant-set", title: "Ivy Pant Set", price: 1750, category: "refined-basics", tags: ["sets"], description: blurb },
    { handle: "sage-seyi-set", title: "Seyi-Sage", price: 1200, category: "sets", tags: [], description: blurb },
    { handle: "olive-shika-shorts-set", title: "Shika Shorts Set", price: 1000, category: "sets", tags: [], description: blurb },
    { handle: "anna", title: "Anna", price: 1200, category: "refined-basics", tags: [], description: blurb },
    { handle: "dede", title: "Dede", price: 1000, category: "refined-basics", tags: [], description: blurb },
    { handle: "ivy-top", title: "Ivy Top", price: 750, category: "refined-basics", tags: [], description: blurb },
    { handle: "mirekua-black", title: "Mirekua-Black", price: 1750, category: "dress", tags: [], description: blurb },
    { handle: "mirekua-olive", title: "Mirekua-Olive", price: 1750, category: "dress", tags: [], description: blurb },
    { handle: "ohemaa-mustard", title: "Ohemaa-Mustard", price: 1750, category: "two-piece", tags: ["two-piece"], description: blurb },
    { handle: "otubea-neutral", title: "Otubea-Neutral", price: 1300, category: "dress", tags: [], description: blurb },
    { handle: "rena-beige", title: "Rena-Beige", price: 1000, category: "mini-dress", tags: [], description: blurb },
    { handle: "rena-black", title: "Rena-Black", price: 1000, category: "dress", tags: [], description: blurb },
    { handle: "riwah", title: "Riwah", price: 1450, category: "dress", tags: [], description: blurb },
    { handle: "riwah-black", title: "Riwah-Black", price: 1450, category: "maxi-dress", tags: [], description: blurb },
    { handle: "ivy-sage", title: "Ivy-Sage", price: 1200, category: "dress", tags: [], description: blurb },
    { handle: "ivy-black", title: "Ivy-Black", price: 1200, category: "dress", tags: [], description: blurb },
    { handle: "zeina-set-marble-print", title: "Zeina – Marble Print", price: 1200, category: "two-piece", tags: ["two-piece"], description: blurb },
    { handle: "luna-corset-skirt", title: "Luna Corset Skirt", price: 1000, category: "skirts", tags: [], description: blurb },
    { handle: "amal-trouser-set", title: "Amal Trouser Set", price: 800, category: "sets", tags: [], description: blurb },
    { handle: "solace-dress", title: "Solace", price: 1000, category: "dress", tags: [], description: blurb },
    { handle: "zayda-dress", title: "Zayda", price: 1200, category: "dress", tags: [], description: blurb },
];

const COLLECTION_MEMBERS: Record<string, string[]> = {
    "aba-shorts-set": ["refined-basics"],
    "aba-trouser-set": ["refined-basics"],
    "anna": ["refined-basics"],
    "dede": ["refined-basics"],
    "ivy-pant-set": ["refined-basics"],
    "ivy-top": ["refined-basics"],
    "mirekua-black": ["refined-basics"],
    "mirekua-olive": ["refined-basics"],
    "ohemaa-mustard": ["refined-basics"],
    "otubea-neutral": ["refined-basics"],
    "rena-beige": ["refined-basics"],
    "rena-black": ["refined-basics"],
    "riwah": ["refined-basics"],
    "riwah-black": ["refined-basics"],
    "ivy-sage": ["capsule-collection"],
    "ivy-black": ["capsule-collection"],
    "zeina-set-marble-print": ["capsule-collection"],
    "red-afriyie": ["siso"],
    "luna-corset-skirt": ["siso"],
    "olive-shika-shorts-set": ["siso"],
    "amal-short-set": ["2023-capsule-collection"],
    "amal-trouser-set": ["2023-capsule-collection"],
    "solace-dress": ["2023-capsule-collection"],
    "zayda-dress": ["modern-retro-2"],
    "sena-mini": ["refined-basics-ii"],
    "anna-trouser-set": ["refined-basics-ii"],
    "araba-beige": ["refined-basics-ii"],
    "shannon": ["refined-basics-ii"],
};

/** The catalog as shipped in code. The storefront and admin read the merged list from store/catalog.ts. */
export const BASE_PRODUCTS: Product[] = RAW_PRODUCTS.map((p) => ({
    ...p,
    collections: COLLECTION_MEMBERS[p.handle] ?? [],
    images: imagesFor(p.handle),
}));

export const COLLECTION_TITLES: Record<string, string> = {
    all: "Shop", "new-in": "New In", sale: "Sale",
    "refined-basics": "Refined Basics", "capsule-collection": "2024 Capsule Collection",
    siso: "SiSo – 2023 Holiday Edit", "2023-capsule-collection": "2023 Capsule Collection",
    "modern-retro-2": "Modern Retro II", "refined-basics-ii": "Refined Basics II",
    skirts: "Skirts", "wide-leg-pant": "Wide Leg Pants", trousers: "Trousers", tops: "Tops", tunic: "Tunics", kaftan: "Kaftans", "three-piece-set": "Three Piece Sets",
    "verses-of-versatile": "Verses of Versatile", "amal-set": "Amal Set", "mini-dress": "Mini Dresses", "maxi-dress": "Maxi Dresses",
    dress: "Dresses", "long-dress": "Long Dresses", "corset-dress": "Corset Dresses",
    "two-piece": "Two Piece", sets: "Sets", pants: "Pants", accessories: "Accessories",
    ...Object.fromEntries(COLLECTIONS.map((c) => [c.slug, c.label])),
};

export function productsFor(products: Product[], handle: string): Product[] {
    if (handle === "all") return products;
    // The Sale page is every piece currently priced below its earlier price.
    if (handle === "sale") return products.filter((p) => p.compareAt != null && p.compareAt > p.price);
    return products.filter((p) => p.collections.includes(handle) || p.category === handle || p.tags.includes(handle));
}

/** Ometsey prices in Ghana cedis. */
/** Cedis, for the admin, which works in the store's base currency. The storefront uses useMoney(). */
export const money = (n: number) => `₵ ${n.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

/** Homepage imagery, all from ometsey.com. */
export const HERO_SLIDES = [
    "/images/hero/slide-4.jpeg",
    "/images/hero/slide-5.jpeg",
];

/** The earlier landscape banners, kept for the gallery page. */
export const EARLIER_HERO_SLIDES = [
    "/images/hero/slide-1.jpeg",
    "/images/hero/slide-2.jpeg",
    "/images/hero/slide-3.jpeg",
];

export const BEST_SELLERS = [
    { title: "Ivy Dress", to: "/products/ivy-pant-set", image: "/images/collections/ometsey19-scaled.jpg" },
    { title: "Shika Set", to: "/products/olive-shika-shorts-set", image: "/images/collections/0F0A9941-scaled.jpg" },
    { title: "Henewa Dress", to: "/collections/all", image: "/images/collections/henewa-front-view.png" },
];

/** Filter facets for collection pages. Colour is only set where the photo makes it unambiguous. */
/** UK sizes, as the old site sells them. Used until the backend says which sizes a product has. */
export const SIZES = ["6", "8", "10", "12", "14", "16", "18", "20", "22"];

export const COLOR_SWATCH: Record<string, string> = {
    Beige: "#d9c7a8", Black: "#111", Blue: "#4d79b8", Burgundy: "#6e1f2e", Olive: "#6b6a35",
    Mustard: "#c9a227", Orange: "#bf5a1f", Red: "#a3281e", Sage: "#8da08a", Tan: "#b99672",
};

const COLOR_OF: Record<string, string> = {
    "sena-mini": "Olive", "anna-trouser-set": "Olive", "araba-beige": "Beige", shannon: "Blue",
    "june-set-black": "Black", "june-set-denim-blue": "Blue", "june-set": "Burgundy", "red-afriyie": "Red",
    "baaba-nude": "Tan", "ohemaa-burnt-orange": "Orange", "ohemaa-olive": "Olive",
    "sage-seyi-set": "Sage", "olive-shika-shorts-set": "Olive",
    "mirekua-black": "Black", "mirekua-olive": "Olive", "rena-black": "Black", "riwah-black": "Black", "ivy-black": "Black",
    "rena-beige": "Beige", "ivy-sage": "Sage", "ohemaa-mustard": "Mustard",
};
export const colorOf = (p: Pick<Product, "handle" | "color">): string | undefined => p.color || COLOR_OF[p.handle];
