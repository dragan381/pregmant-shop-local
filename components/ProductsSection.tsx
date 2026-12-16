"use client";

import { useState, useMemo } from "react";
import ProductCard from "./ProductCard";
import { applyListQuery } from "@/lib/catalog/listQuery";
import { DEFAULT_LIST_PARAMS } from "@/lib/catalog/listParams";
import { isQueryTooShort } from "@/lib/catalog/search";
import type { CatalogCategory, CatalogProduct, CategoryId, SortKey } from "@/lib/catalog/types";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  SlidersHorizontal,
  Layers,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface ProductsSectionProps {
  /** All categories: the select shows the top level, the engine needs the subcategories too. */
  categories: CatalogCategory[];
  products: CatalogProduct[];
  selectedCategory: CategoryId | null;
}

/** Whole RSD from a price input, or no limit. */
function parsePriceInput(text: string): number | null {
  return /^\d{1,8}$/.test(text.trim()) ? Number(text.trim()) : null;
}

// Temporary client-side list over the pure engine; Phase 3 moves lists to server pages with URL state.
const ProductsSection = ({ categories, products, selectedCategory }: ProductsSectionProps) => {
  const topLevelCategories = categories.filter((category) => category.parentId === null);
  const iconByCategoryId = new Map(categories.map((category) => [category.id, category.icon]));
  const [activeCategory, setActiveCategory] = useState<CategoryId>(
    selectedCategory ?? topLevelCategories[0]?.id ?? ""
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("naziv-az");

  // Follow a category picked in CategoriesSection (state adjusted during render, not in an effect).
  const [lastSelectedCategory, setLastSelectedCategory] = useState(selectedCategory);
  if (selectedCategory !== lastSelectedCategory) {
    setLastSelectedCategory(selectedCategory);
    if (selectedCategory) {
      setActiveCategory(selectedCategory);
    }
  }

  // The page belongs to one filter combination, so any filter change shows page 1 again.
  const filterKey = JSON.stringify([activeCategory, searchQuery, minPrice, maxPrice, sortBy]);
  const [pageState, setPageState] = useState({ filterKey, page: 1 });
  if (pageState.filterKey !== filterKey) {
    setPageState({ filterKey, page: 1 });
  }
  const currentPage = pageState.filterKey === filterKey ? pageState.page : 1;
  const setCurrentPage = (page: number) => setPageState({ filterKey, page });

  const result = useMemo(
    () =>
      applyListQuery(products, categories, {
        ...DEFAULT_LIST_PARAMS,
        categoryId: activeCategory,
        // A one-letter query would list nothing (FR-031); here it simply does not filter yet.
        q: isQueryTooShort(searchQuery) ? "" : searchQuery.trim(),
        priceFrom: parsePriceInput(minPrice),
        priceTo: parsePriceInput(maxPrice),
        sort: sortBy,
        page: currentPage,
      }),
    [products, categories, activeCategory, searchQuery, minPrice, maxPrice, sortBy, currentPage]
  );

  const totalPages = result.total === 0 ? 0 : result.pageCount;
  const paginatedProducts = result.items;

  const activeCategoryName = categories.find(
    (c) => c.id === activeCategory
  )?.name;

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    const element = document.getElementById("products");
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section id="products" className="py-12 md:py-16 bg-muted">
      <div className="container-boxed">
        <h2 className="section-title text-center">Proizvodi</h2>

        {/* Search, Filters & Sort */}
        <div className="bg-card rounded-lg p-4 mb-8 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Category Filter */}
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-muted-foreground" />
              <Select
                value={activeCategory}
                onValueChange={(value) => setActiveCategory(value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Kategorija" />
                </SelectTrigger>
                <SelectContent>
                  {topLevelCategories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Pretraži proizvode..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Min Price */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground whitespace-nowrap">
                Cena od:
              </span>
              <Input
                type="number"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-full"
              />
            </div>

            {/* Max Price */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground whitespace-nowrap">
                Cena do:
              </span>
              <Input
                type="number"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-full"
              />
            </div>

            {/* Sort */}
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
              <Select
                value={sortBy}
                onValueChange={(value: SortKey) => setSortBy(value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Sortiraj" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="naziv-az">Ime (A-Ž)</SelectItem>
                  <SelectItem value="naziv-za">Ime (Ž-A)</SelectItem>
                  <SelectItem value="cena-rastuce">Cena (najniža)</SelectItem>
                  <SelectItem value="cena-opadajuce">Cena (najviša)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <p className="text-center text-muted-foreground mb-8">
          Prikazuje se:{" "}
          <span className="font-medium text-foreground">
            {activeCategoryName}
          </span>
          {" • "}
          <span className="font-medium text-foreground">
            {result.total}
          </span>{" "}
          proizvoda
          {totalPages > 1 && (
            <>
              {" • "}
              Strana{" "}
              <span className="font-medium text-foreground">
                {currentPage}
              </span>{" "}
              od{" "}
              <span className="font-medium text-foreground">{totalPages}</span>
            </>
          )}
        </p>

        {/* Products Grid */}
        {paginatedProducts.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {paginatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} categoryIcon={iconByCategoryId.get(product.categoryId)} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-8">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (page) => (
                    <Button
                      key={page}
                      variant={currentPage === page ? "default" : "outline"}
                      size="icon"
                      onClick={() => handlePageChange(page)}
                      className="w-10 h-10"
                    >
                      {page}
                    </Button>
                  )
                )}

                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-lg">
              Nema proizvoda koji odgovaraju kriterijumima pretrage.
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setMinPrice("");
                setMaxPrice("");
              }}
              className="mt-4 text-accent-text hover:underline"
            >
              Resetuj filtere
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default ProductsSection;
