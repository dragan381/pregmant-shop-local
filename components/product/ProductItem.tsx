import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/catalog/format";
import { isOnPromotion } from "@/lib/catalog/promotion";
import type { CatalogProduct, CategoryIcon } from "@/lib/catalog/types";
import { unitPrice } from "@/lib/catalog/unitPrice";
import { toCartSnapshot } from "@/lib/cart/snapshot";
import { fullName } from "@/lib/catalog/fullName";
import { outOfStock, priceIncludesVat } from "@/lib/messages/sr";
import AddToRequest from "./AddToRequest";
import CallForAvailability from "./CallForAvailability";
import PlaceholderImage from "./PlaceholderImage";

interface ProductItemProps {
  product: CatalogProduct;
  /** The product's category icon for the no-photo placeholder (FR-014). */
  icon?: CategoryIcon;
  /** The shop's phone for "Pozovite za dostupnost" (FR-017). */
  phone: string;
  /** The first row's images load eagerly; the rest lazily, below the fold. */
  eager?: boolean;
  /** 2 under a page h1 (lists); 3 under a section h2 (home page), so headings stay in order. */
  headingLevel?: 2 | 3;
}

export const productHref = (slug: string): string => `/proizvodi/${slug}`;

/**
 * One product in a list (FR-013 to FR-020): a row on a phone, a card in the grid from `md` up, so
 * one URL shows the same 24 products in every layout (FR-002). Server-rendered; only the stepper
 * and button are a client island.
 */
export default function ProductItem({ product, icon, phone, eager = false, headingLevel = 2 }: ProductItemProps) {
  const Heading = headingLevel === 3 ? "h3" : "h2";
  const href = productHref(product.slug);
  const image = product.images[0];
  const name = fullName(product.name, product.brand);
  const promoted = isOnPromotion(product);
  const perPackageUnit = unitPrice(product);

  return (
    <article className="flex h-full flex-col gap-3 rounded-lg border border-border bg-card p-3 md:p-4">
      <div className="flex gap-3 md:flex-col">
        {/* The name link below carries the accessible name; this duplicate is for pointer users. */}
        <Link
          href={href}
          tabIndex={-1}
          aria-hidden="true"
          className="relative block h-24 w-24 shrink-0 overflow-hidden rounded-md bg-muted md:aspect-[4/3] md:h-auto md:w-full"
        >
          {image ? (
            <Image
              src={image.url}
              alt={image.alt || name}
              fill
              sizes="(min-width: 1024px) 300px, (min-width: 768px) 45vw, 96px"
              loading={eager ? "eager" : "lazy"}
              className="object-cover"
            />
          ) : (
            <PlaceholderImage label={name} icon={icon} />
          )}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {(promoted || product.outOfStock) && (
            <p className="flex flex-wrap gap-1.5">
              {promoted && (
                <span className="rounded bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">Akcija</span>
              )}
              {product.outOfStock && (
                <span className="rounded border border-destructive bg-card px-2 py-0.5 text-xs font-semibold text-destructive">
                  {outOfStock}
                </span>
              )}
            </p>
          )}
          <Heading className="text-base font-semibold leading-snug text-foreground">
            <Link
              href={href}
              className="line-clamp-2 rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {product.name}
            </Link>
          </Heading>
          <p className="text-xs text-muted-foreground">
            {product.brand !== null && <span className="font-medium">{`${product.brand} · `}</span>}
            Šifra: <span className="tabular-nums">{product.sku}</span>
          </p>
          {product.packaging !== null && <p className="text-sm text-foreground">{product.packaging}</p>}
          <div className="mt-1">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-lg font-bold tabular-nums text-foreground">
                {formatPrice(product.price)}
                <span className="text-sm font-normal">{` / ${product.unit}`}</span>
              </span>
              {promoted && product.oldPrice !== null && (
                <s className="text-sm tabular-nums text-muted-foreground">
                  <span className="sr-only">Stara cena: </span>
                  {formatPrice(product.oldPrice)}
                </s>
              )}
              {/* FR-022 (Zakon o trgovini): next to every displayed price, on cards and rows too. */}
              <span className="text-xs text-muted-foreground">{priceIncludesVat}</span>
            </p>
            {perPackageUnit !== null && (
              <p className="text-xs tabular-nums text-muted-foreground">
                {`${formatPrice(perPackageUnit.price)} / ${perPackageUnit.unit}`}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="md:mt-auto">
        {product.outOfStock ? (
          <CallForAvailability phone={phone} />
        ) : (
          <AddToRequest productId={product.id} snapshot={toCartSnapshot(product)} quantityStep={product.quantityStep} />
        )}
      </div>
    </article>
  );
}
