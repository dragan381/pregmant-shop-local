// Kept as a thin re-export so old references resolve; the catalogue lives in data/placeholder.
// Components must not import this file: they go through services/productService.ts.
export { placeholderCategories as categories, placeholderProducts as products } from "./placeholder";
