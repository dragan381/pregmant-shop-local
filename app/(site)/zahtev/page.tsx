import type { Metadata } from "next";
import RequestPage from "@/components/cart/RequestPage";
import { buildRobots, NOINDEX_FOLLOW } from "@/lib/seo/robots";
import { getTopLevelCategories } from "@/services/productService";
import { getSiteSettings } from "@/services/settingsService";

// generateMetadata, not a constant: the robots value depends on the pre-launch state at request time.
export function generateMetadata(): Metadata {
  return {
    title: "Zahtev za porudžbinu",
    description: "Pregledajte izabrane proizvode i pošaljite neobavezujući zahtev za porudžbinu.",
    // A visitor's own cart, never a search result (FR-102, D10).
    robots: buildRobots(NOINDEX_FOLLOW),
  };
}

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
