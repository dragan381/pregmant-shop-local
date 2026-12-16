"use client";

import { useState } from "react";
import HeroSection from "@/components/HeroSection";
import CategoriesSection from "@/components/CategoriesSection";
import SpecialOffersSection from "@/components/SpecialOffersSection";
import ProductsSection from "@/components/ProductsSection";
import type { CatalogCategory, CatalogProduct, CategoryId } from "@/lib/catalog/types";

interface HomePageProps {
  /** All categories, subcategories included. */
  categories: CatalogCategory[];
  products: CatalogProduct[];
  promotions: CatalogProduct[];
}

/**
 * The old single page (Lovable) body, fed with server-loaded data until Phases 3-4 replace it.
 * Header, trust bar, footer and the cart drawer come from the site layout since Phase 2.
 */
export default function HomePage({ categories, products, promotions }: HomePageProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | null>(null);

  const handleNavigate = (section: string) => {
    const element = document.getElementById(section);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleSelectCategory = (categoryId: CategoryId) => {
    setSelectedCategory(categoryId);
    setTimeout(() => {
      const element = document.getElementById("products");
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
      }
    }, 100);
  };

  return (
    <div className="bg-background">
      <HeroSection onNavigate={handleNavigate} />
      <SpecialOffersSection products={promotions} />
      <CategoriesSection
        categories={categories.filter((category) => category.parentId === null)}
        onSelectCategory={handleSelectCategory}
      />
      <ProductsSection categories={categories} products={products} selectedCategory={selectedCategory} />
    </div>
  );
}
