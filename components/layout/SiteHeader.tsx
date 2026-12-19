import Link from "next/link";
import { getCategories } from "@/services/productService";
import { getSiteSettings } from "@/services/settingsService";
import { buildCategoryTree } from "@/lib/catalog/categoryTree";
import CallButton from "./CallButton";
import CartButton from "./CartButton";
import CartDrawerHost from "./CartDrawerHost";
import CategoryMenu from "./CategoryMenu";
import HeaderHeightSync from "./HeaderHeightSync";
import MobileMenu from "./MobileMenu";
import SearchField from "./SearchField";
import { HEADER_LINKS } from "./siteLinks";

/**
 * Sticky site header (FR-060): wordmark, search (FR-027), call button and cart control on every
 * page, with category navigation (FR-061). One search field: it wraps to its own row on a phone and
 * sits between the wordmark and the actions from `md` up. The first row fits 360 px phones.
 * `HeaderHeightSync` keeps `--header-height` equal to its real height.
 */
export default async function SiteHeader() {
  const [categories, settings] = await Promise.all([getCategories(), getSiteSettings()]);
  const tree = buildCategoryTree(categories);

  return (
    <>
      <header id="site-header" className="sticky top-0 z-40 border-b border-border bg-card">
        <div className="container-boxed">
          <div className="flex flex-wrap items-center gap-x-1 gap-y-2 py-2 sm:gap-x-2 md:flex-nowrap md:gap-x-6 md:py-3">
            <MobileMenu tree={tree} />
            <Link
              href="/"
              className="rounded-sm text-xl font-bold italic sm:text-2xl tracking-tight text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              PREGMAT
            </Link>
            <SearchField landmarkLabel="Pretraga sajta" className="order-last basis-full md:order-none md:max-w-2xl md:flex-1 md:basis-auto" />
            <div className="ml-auto flex items-center gap-0.5 sm:gap-1 md:gap-2">
              <CallButton phone={settings.phone} />
              <CartButton />
            </div>
          </div>
          <nav aria-label="Glavna navigacija" className="hidden items-center justify-between border-t border-border md:flex">
            <CategoryMenu tree={tree} />
            <ul className="flex items-center gap-1">
              {HEADER_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex h-11 items-center rounded-md px-3 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <HeaderHeightSync targetId="site-header" />
      </header>
      {/* Outside <header>: the drawer is a dialog of the page, not part of the banner landmark. */}
      <CartDrawerHost />
    </>
  );
}
