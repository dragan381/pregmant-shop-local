import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import Breadcrumbs, { type Crumb } from "@/components/layout/Breadcrumbs";
import { categoryHref } from "@/components/layout/siteLinks";
import { productHref } from "@/components/product/ProductItem";
import { ProductExtraImages, ProductMainImage } from "@/components/product/ProductImages";
import ProductPurchase from "@/components/product/ProductPurchase";
import ProductSpecs from "@/components/product/ProductSpecs";
import JsonLd from "@/components/seo/JsonLd";
import { categoryTrail } from "@/lib/catalog/categoryTree";
import { fullName } from "@/lib/catalog/fullName";
import { isOnPromotion } from "@/lib/catalog/promotion";
import { siteUrl } from "@/lib/env";
import { outOfStock } from "@/lib/messages/sr";
import { breadcrumbJsonLd, productJsonLd } from "@/lib/seo/jsonLd";
import { productDescription, productTitle } from "@/lib/seo/productMetadata";
import { getCategories, getProductBySlug } from "@/services/productService";
import { getSiteSettings } from "@/services/settingsService";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

/** One load per request for `generateMetadata` and the page. */
const loadProduct = cache(async (slug: string) => {
  const product = await getProductBySlug(slug);
  if (product === null) notFound();
  return product;
});

/** FR-140 and FR-100; the canonical link folds other letter cases of the slug into one URL. */
export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const product = await loadProduct((await params).slug);
  return {
    title: productTitle(product),
    description: productDescription(product),
    alternates: { canonical: productHref(product.slug) },
  };
}

/**
 * Product page (FR-021, FR-022, FR-026, FR-101). On a phone: name, main image, price and ordering,
 * further images, then description and specification. From `lg` the images take the left column
 * and the name and ordering block the right one.
 */
export default async function ProductPage({ params }: ProductPageProps) {
  const [product, categories, settings] = await Promise.all([
    loadProduct((await params).slug),
    getCategories(),
    getSiteSettings(),
  ]);
  const name = fullName(product.name, product.brand);
  const path = productHref(product.slug);
  const trail = categoryTrail(product.categoryId, categories);
  const icon = trail.at(-1)?.icon;
  const crumbs: Crumb[] = [...trail.map((c) => ({ label: c.name, href: categoryHref(c.slug) })), { label: product.name }];
  const paragraphs = product.description
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const origin = siteUrl();

  return (
    <div className="container-boxed py-4 md:py-6">
      <JsonLd data={productJsonLd(origin, product, path)} />
      <JsonLd
        data={breadcrumbJsonLd(origin, [
          ...trail.map((c) => ({ name: c.name, path: categoryHref(c.slug) })),
          { name: product.name, path },
        ])}
      />
      <Breadcrumbs items={crumbs} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:grid-rows-[auto_1fr_auto] lg:gap-x-10 lg:gap-y-6">
        <header className="lg:col-start-2 lg:row-start-1">
          {(isOnPromotion(product) || product.outOfStock) && (
            <p className="mb-2 flex flex-wrap gap-1.5">
              {isOnPromotion(product) && (
                <span className="rounded bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">Akcija</span>
              )}
              {product.outOfStock && (
                <span className="rounded border border-destructive bg-card px-2 py-0.5 text-xs font-semibold text-destructive">
                  {outOfStock}
                </span>
              )}
            </p>
          )}
          <h1 className="break-words text-2xl font-bold leading-tight text-foreground md:text-3xl">{product.name}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {product.brand !== null && (
              <>
                Brend: <span className="font-medium text-foreground">{product.brand}</span>
                {" · "}
              </>
            )}
            Šifra: <span className="tabular-nums text-foreground">{product.sku}</span>
          </p>
        </header>

        <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <ProductMainImage images={product.images} name={name} icon={icon} />
        </div>

        <div className="lg:col-start-2 lg:row-start-2 lg:self-start">
          <ProductPurchase product={product} phone={settings.phone} />
        </div>

        <div className="lg:col-start-1 lg:row-start-3">
          <ProductExtraImages images={product.images} name={name} />
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2 lg:gap-10">
        {paragraphs.length > 0 && (
          <section aria-labelledby="opis">
            <h2 id="opis" className="mb-3 text-lg font-semibold text-foreground">
              Opis
            </h2>
            <div className="max-w-prose space-y-3 text-base text-foreground">
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </section>
        )}
        <ProductSpecs specs={product.specs} />
      </div>
    </div>
  );
}
