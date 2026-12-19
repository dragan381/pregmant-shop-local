import type { Metadata } from "next";
import RequestPage from "@/components/cart/RequestPage";
import { getTopLevelCategories } from "@/services/productService";
import { getSiteSettings } from "@/services/settingsService";

export const metadata: Metadata = {
  title: "Zahtev za porudžbinu",
  description: "Pregledajte izabrane proizvode i pošaljite neobavezujući zahtev za porudžbinu.",
  // A visitor's own cart, never a search result (FR-102, D10).
  robots: { index: false, follow: true },
};

/** `/zahtev`: server page with the cart and form as one client island (ADR-002). */
export default async function RequestRoute() {
  const [settings, categories] = await Promise.all([getSiteSettings(), getTopLevelCategories()]);
  return (
    <div className="container-boxed py-4 md:py-6">
      <RequestPage
        settings={{
          phone: settings.phone,
          paymentText: settings.paymentText,
          deliveryText: settings.deliveryText,
          pickupOffered: settings.pickupOffered,
          submitLabel: settings.submitLabel,
          submitNote: settings.submitNote,
        }}
        categories={categories.map(({ slug, name }) => ({ slug, name }))}
      />
    </div>
  );
}
