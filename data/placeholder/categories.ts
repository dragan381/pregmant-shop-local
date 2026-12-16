import type { CatalogCategory, CatalogImage, CategoryIcon } from "@/lib/catalog/types";

/**
 * [PLACEHOLDER] Category tree for development and tests (C-10). The client supplies the real
 * list (Dep-1). Ten top-level categories, five subcategories, never deeper than two levels.
 * Some subcategories are deliberately small: they hold the exact product sets of the E2E
 * scenarios (US-002 brand filter and default sort).
 */

export const PLACEHOLDER_IMAGES = {
  cement: "/images/category-cement.jpg",
  insulation: "/images/category-insulation.jpg",
  paint: "/images/category-paint.jpg",
  tools: "/images/category-tools.jpg",
  construction: "/images/hero-construction.jpg",
} as const;

export type PlaceholderImageKey = keyof typeof PLACEHOLDER_IMAGES;

const IMAGE_SIZES: Record<PlaceholderImageKey, { width: number; height: number }> = {
  cement: { width: 512, height: 512 },
  insulation: { width: 512, height: 512 },
  paint: { width: 512, height: 512 },
  tools: { width: 512, height: 512 },
  construction: { width: 1920, height: 1080 },
};

export function placeholderImage(key: PlaceholderImageKey, alt = ""): CatalogImage {
  return { url: PLACEHOLDER_IMAGES[key], alt, ...IMAGE_SIZES[key] };
}

interface CategorySeed {
  slug: string;
  name: string;
  parent?: string;
  icon: CategoryIcon;
  /** Image reused for the products of this category; subcategories inherit the parent's. */
  image: PlaceholderImageKey;
  description: string;
}

const CATEGORY_SEEDS: CategorySeed[] = [
  { slug: "cement-i-malteri", name: "Cement i malteri", icon: "cement", image: "cement", description: "Cement, gotovi malteri i dodaci za zidanje i malterisanje." },
  { slug: "malteri", name: "Malteri", parent: "cement-i-malteri", icon: "cement", image: "cement", description: "Gotovi malteri za unutrašnje i spoljašnje zidove." },
  { slug: "keramika-i-lepkovi", name: "Keramika i lepkovi", icon: "tile", image: "construction", description: "Keramičke pločice, lepkovi i fugne." },
  { slug: "lepkovi", name: "Lepkovi", parent: "keramika-i-lepkovi", icon: "tile", image: "cement", description: "Lepkovi za pločice, kamenu vunu i gips-ploče." },
  { slug: "keramicke-plocice", name: "Keramičke pločice", parent: "keramika-i-lepkovi", icon: "tile", image: "construction", description: "Zidne i podne pločice." },
  { slug: "izolacija", name: "Izolacija", icon: "insulation", image: "insulation", description: "Termoizolacija i zvučna izolacija: stiropor, XPS i kamena vuna." },
  { slug: "boje-i-fasade", name: "Boje i fasade", icon: "paint", image: "paint", description: "Unutrašnje boje, fasadne boje i lakovi." },
  { slug: "hidroizolacija", name: "Hidroizolacija", icon: "waterproofing", image: "insulation", description: "Bitumenske trake, premazi i hidroizolacione mase." },
  { slug: "gips-i-suva-gradnja", name: "Gips i suva gradnja", icon: "drywall", image: "construction", description: "Gips-ploče, profili i ispune za suvu gradnju." },
  { slug: "vodovod-i-kanalizacija", name: "Vodovod i kanalizacija", icon: "plumbing", image: "tools", description: "Cevi, fitinzi i ventili." },
  { slug: "elektromaterijal", name: "Elektromaterijal", icon: "electrical", image: "tools", description: "Kablovi, kutije i instalacioni pribor." },
  { slug: "alat-i-pribor", name: "Alat i pribor", icon: "tools", image: "tools", description: "Ručni alat, pribor i sitna roba za gradilište." },
  { slug: "rucni-alat", name: "Ručni alat", parent: "alat-i-pribor", icon: "tools", image: "tools", description: "Mistrije, libele, metri i drugi ručni alat." },
  { slug: "pribor-i-sitna-roba", name: "Pribor i sitna roba", parent: "alat-i-pribor", icon: "tools", image: "tools", description: "Sitna roba za svaki dan na gradilištu." },
  { slug: "basta-i-dvoriste", name: "Bašta i dvorište", icon: "garden", image: "construction", description: "Đubriva, baštenski alat i oprema za dvorište." },
];

/** The image key of each category, used by the product builder for photos. */
export const CATEGORY_IMAGE_KEYS: Record<string, PlaceholderImageKey> = Object.fromEntries(
  CATEGORY_SEEDS.map((seed) => [seed.slug, seed.image]),
);

const idBySlug = new Map(CATEGORY_SEEDS.map((seed, index) => [seed.slug, String(index + 1)]));

export function categoryIdBySlug(slug: string): string {
  const id = idBySlug.get(slug);
  if (id === undefined) throw new Error(`Unknown placeholder category: ${slug}`);
  return id;
}

export const placeholderCategories: CatalogCategory[] = CATEGORY_SEEDS.map((seed, index) => ({
  id: String(index + 1),
  slug: seed.slug,
  name: seed.name,
  parentId: seed.parent === undefined ? null : categoryIdBySlug(seed.parent),
  description: `[PLACEHOLDER] ${seed.description}`,
  // Only top-level categories show an image (home grid, FR-056); subcategories appear as links.
  image: seed.parent === undefined ? placeholderImage(seed.image, seed.name) : null,
  icon: seed.icon,
  sortOrder: (index + 1) * 10,
}));
