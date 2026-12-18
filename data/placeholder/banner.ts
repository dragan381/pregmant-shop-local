import type { PromoBanner } from "@/lib/settings/types";

/**
 * [PLACEHOLDER] Promo banner for development (FR-098). Inactive, so the home page shows no banner
 * box by default (FR-059, the E2E checks that). To see it, set `active: true`; the banner component
 * test covers the shown state. The client sets the real banner in the admin from Phase 9.
 */
export const placeholderBanner: PromoBanner = {
  active: false,
  title: "[PLACEHOLDER] Zimska akcija na izolaciju",
  text: "[PLACEHOLDER] Stiropor i kamena vuna po sniženim cenama do kraja januara.",
  image: {
    url: "/images/category-insulation.jpg",
    alt: "",
    width: 512,
    height: 512,
  },
  link: "/akcije",
  endDate: null,
};
