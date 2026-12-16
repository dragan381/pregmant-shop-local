import Link from "next/link";
import { getTopLevelCategories } from "@/services/productService";
import { getSiteSettings } from "@/services/settingsService";
import { telHref } from "@/lib/settings/contact";
import { belgradeYear } from "@/lib/time/belgrade";
import { INFO_LINKS, categoryHref } from "./siteLinks";

const linkClass =
  "inline-flex min-h-6 items-center rounded-sm hover:text-card hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-concrete-200";

/**
 * Site footer (FR-062): company identification required by law, shop contact, categories and the
 * legal and info pages. Company data comes from the site settings only (BR-017). No map here: a
 * third-party embed would break NFR-013; the map is on `/kontakt` behind "Prikaži mapu" (Phase 6).
 */
export default async function SiteFooter() {
  const [settings, categories] = await Promise.all([getSiteSettings(), getTopLevelCategories()]);
  const phoneHref = telHref(settings.phone);

  return (
    <footer className="mt-12 bg-concrete-800 text-sm text-concrete-200">
      <div className="container-boxed grid grid-cols-1 gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <section aria-labelledby="footer-company">
          <h2 id="footer-company" className="mb-3 text-base font-bold text-card">
            {settings.companyName}
          </h2>
          <dl className="space-y-1">
            <div>
              <dt className="inline text-concrete-400">Sedište: </dt>
              <dd className="inline">{settings.seatAddress}</dd>
            </div>
            <div>
              <dt className="inline text-concrete-400">Matični broj: </dt>
              <dd className="inline tabular-nums">{settings.companyRegNo}</dd>
            </div>
            <div>
              <dt className="inline text-concrete-400">PIB: </dt>
              <dd className="inline tabular-nums">{settings.pib}</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="footer-shop">
          <h2 id="footer-shop" className="mb-3 text-base font-bold text-card">
            Prodavnica
          </h2>
          <dl className="space-y-1">
            <div>
              <dt className="inline text-concrete-400">Adresa: </dt>
              <dd className="inline">{settings.shopAddress}</dd>
            </div>
            <div>
              <dt className="inline text-concrete-400">Radno vreme: </dt>
              <dd className="inline">{settings.workingHours}</dd>
            </div>
            <div>
              <dt className="inline text-concrete-400">Telefon: </dt>
              <dd className="inline tabular-nums">
                {phoneHref ? (
                  <a href={phoneHref} className={linkClass}>
                    {settings.phone}
                  </a>
                ) : (
                  settings.phone
                )}
              </dd>
            </div>
            <div>
              <dt className="inline text-concrete-400">Email: </dt>
              <dd className="inline">
                <a href={`mailto:${settings.email}`} className={linkClass}>
                  {settings.email}
                </a>
              </dd>
            </div>
          </dl>
        </section>

        <nav aria-labelledby="footer-categories">
          <h2 id="footer-categories" className="mb-3 text-base font-bold text-card">
            Kategorije
          </h2>
          <ul className="space-y-1">
            {categories.map((category) => (
              <li key={category.id}>
                <Link href={categoryHref(category.slug)} className={linkClass}>
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="footer-info">
          <h2 id="footer-info" className="mb-3 text-base font-bold text-card">
            Informacije
          </h2>
          <ul className="space-y-1">
            {INFO_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={linkClass}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-concrete-700">
        <p className="container-boxed py-4 text-concrete-400">
          © {belgradeYear(new Date())} {settings.companyName}
        </p>
      </div>
    </footer>
  );
}
