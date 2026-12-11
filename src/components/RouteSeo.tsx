import { useLocation } from "react-router-dom"
import { useMenu } from "@/lib/menu"
import { HIDDEN_COLLECTIONS, PAGES, breadcrumbLd, buildMeta, collectionPage, normalisePath, organizationLd, websiteLd } from "@/lib/seo-core.js"
import { SITE_URL, useSeo } from "@/lib/seo"

/** The tags for every page that is not a product, chosen by its address. Product pages set their own. */
export function RouteSeo() {
    const { pathname } = useLocation();
    const menu = useMenu();
    const path = normalisePath(pathname);
    const isProduct = path.startsWith("/products/");

    let page = PAGES[path];
    if (!page && path.startsWith("/collections/")) {
        const handle = path.slice("/collections/".length);
        page = collectionPage(handle, menu.titles[handle]);
        if (HIDDEN_COLLECTIONS.includes(handle)) page = { ...page, noindex: true };
    }
    // Anything else is an address the site does not have.
    const unknown = !page;
    page ??= { title: "Page not found", description: "This page could not be found on the Ometsey website.", noindex: true };

    const jsonLd = path === "/" ? [organizationLd(SITE_URL), websiteLd(SITE_URL)]
        : page.noindex ? []
        : [breadcrumbLd(SITE_URL, [{ name: "Home", path: "/" }, { name: page.title, path }])];

    useSeo(isProduct ? null : buildMeta({ site: SITE_URL, path, title: page.title, description: page.description, image: page.image, noindex: page.noindex || unknown, jsonLd }));
    return null;
}
