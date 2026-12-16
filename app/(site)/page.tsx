import HomePage from "@/components/HomePage";
import { getAllProducts, getCategories, getPromotions } from "@/services/productService";

/**
 * The old single-page shop, now fed by the services on the server. Phases 2-4 replace it with
 * the multi-page redesign.
 */
export default async function Home() {
  const [categories, products, promotions] = await Promise.all([
    getCategories(),
    getAllProducts(),
    getPromotions(),
  ]);

  return <HomePage categories={categories} products={products} promotions={promotions} />;
}
