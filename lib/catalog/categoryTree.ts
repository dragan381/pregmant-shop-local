import type { CatalogCategory } from "./types";

export interface CategoryNode {
  category: CatalogCategory;
  /** Subcategories; never nested further, categories have at most two levels (FR-137). */
  children: CatalogCategory[];
}

/**
 * Top-level categories with their subcategories beneath, both in the input order (the services
 * already sort by the owner's order). A subcategory whose parent is missing is left out.
 */
export function buildCategoryTree(categories: readonly CatalogCategory[]): CategoryNode[] {
  const nodes = categories
    .filter((category) => category.parentId === null)
    .map((category): CategoryNode => ({ category, children: [] }));
  const byId = new Map(nodes.map((node) => [node.category.id, node]));
  for (const category of categories) {
    if (category.parentId !== null) byId.get(category.parentId)?.children.push(category);
  }
  return nodes;
}
