"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import CategoriesSection from "@/components/CategoriesSection";
import SpecialOffersSection from "@/components/SpecialOffersSection";
import ProductsSection from "@/components/ProductsSection";
import AdBanner from "@/components/AdBanner";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import { useCartUi } from "@/context/CartUiContext";
import type { CatalogCategory, CatalogProduct, CategoryId } from "@/lib/catalog/types";

interface HomePageProps {
  /** All categories, subcategories included. */
  categories: CatalogCategory[];
  products: CatalogProduct[];
  promotions: CatalogProduct[];
}

/** The old single page (Lovable), fed with server-loaded data until the redesign replaces it. */
export default function HomePage({ categories, products, promotions }: HomePageProps) {
  const cartUi = useCartUi();
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | null>(null);

  const handleNavigate = (section: string) => {
    if (section === "cart") {
      cartUi.open();
      return;
    }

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
    <div className="min-h-screen bg-background">
      <Navbar onNavigate={handleNavigate} />
      <HeroSection onNavigate={handleNavigate} />
      <AdBanner />
      <SpecialOffersSection products={promotions} />
      <CategoriesSection
        categories={categories.filter((category) => category.parentId === null)}
        onSelectCategory={handleSelectCategory}
      />
      <ProductsSection categories={categories} products={products} selectedCategory={selectedCategory} />
      <AdBanner />
      <Footer />
      <CartDrawer isOpen={cartUi.isOpen} onClose={cartUi.close} />
    </div>
  );
}
