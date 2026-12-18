import type { Metadata } from "next";
import CategoryGrid from "@/components/home/CategoryGrid";
import ContactStrip from "@/components/home/ContactStrip";
import Hero from "@/components/home/Hero";
import PromoBanner from "@/components/home/PromoBanner";
import PromoGrid from "@/components/home/PromoGrid";
import type { CategoryIcon } from "@/lib/catalog/types";
import { getCategories, getPromotions } from "@/services/productService";
import { getActiveBanner, getSiteSettings } from "@/services/settingsService";

/** Products in the home "Akcije" section (FR-057). */
const HOME_PROMOTIONS = 8;

export const metadata: Metadata = {
  title: { absolute: "PREGMAT | Građevinski materijal i alat" },
  description:
    "Građevinski materijal i alat za izvođače i majstore: pregledajte katalog i cene, pa pošaljite zahtev za porudžbinu online ili nas pozovite.",
  alternates: { canonical: "/" },
};

/**
 * Home page (FR-056, FR-057, FR-059, FR-065, FR-120): hero with search and call, the category grid,
 * the promo banner while one is active, the top promotions and the contact strip. Rendered per
 * request (site layout), so a banner's end date is checked on every visit (BR-010).
 */
export default async function Home() {
  const [settings, categories, promotions, banner] = await Promise.all([
    getSiteSettings(),
    getCategories(),
    getPromotions(HOME_PROMOTIONS),
    getActiveBanner(new Date()),
  ]);
  const icons = new Map<string, CategoryIcon>(categories.map((category) => [category.id, category.icon]));

  return (
    <>
      <Hero title={settings.heroTitle} subtitle={settings.heroSubtitle} phone={settings.phone} />
      <CategoryGrid categories={categories.filter((category) => category.parentId === null)} />
      <PromoBanner banner={banner} />
      <PromoGrid products={promotions} icons={icons} phone={settings.phone} />
      <ContactStrip settings={settings} />
    </>
  );
}
