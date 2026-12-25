"use client";

import type { MouseEvent } from "react";
import Image from "@/components/SiteImage";
import Link from "next/link";
import { AlertCircle, Package, Trash2 } from "lucide-react";
import QuantityStepper from "@/components/product/QuantityStepper";
import { productHref } from "@/components/layout/siteLinks";
import { useLineQuantityField } from "@/hooks/use-quantity-field";
import type { LineMark } from "@/lib/cart/cartCheck";
import type { CartLine } from "@/lib/cart/types";
import { formatPrice } from "@/lib/catalog/format";
import { fullName } from "@/lib/catalog/fullName";
import { notInTotal, outOfStock, priceChanged, productUnavailable, removeFromRequest } from "@/lib/messages/sr";

interface CartLineRowProps {
  line: CartLine;
  mark: LineMark | undefined;
  lineTotal: number;
  onQuantityChange: (quantity: number) => void;
  onRemove: (event: MouseEvent<HTMLButtonElement>) => void;
  /** Called when the product link is followed (the drawer closes). */
  onNavigate?: () => void;
}

/**
 * One cart line (FR-034): image, name, brand, šifra, packaging, unit price, quantity stepper, line
 * total and remove. FR-036 marks: a price notice, or "Nema na stanju" / "Proizvod više nije
 * dostupan" with the line left out of the total and no stepper (the line can only be removed).
 */
export default function CartLineRow({ line, mark, lineTotal, onQuantityChange, onRemove, onNavigate }: CartLineRowProps) {
  const { product } = line;
  const name = fullName(product.name, product.brand);
  const field = useLineQuantityField(line.quantity, product.quantityStep, onQuantityChange);
  const excluded = mark !== undefined && mark.status !== "priceChanged";

  return (
    <li className="flex gap-3 py-4" data-testid="cart-line" data-product-id={line.productId}>
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-muted" aria-hidden="true">
        {product.imageUrl ? (
          <Image src={product.imageUrl} alt="" fill sizes="56px" className="object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center">
            <Package className="h-6 w-6 text-muted-foreground" />
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            {mark?.status === "unavailable" ? (
              <p className="line-clamp-2 font-medium leading-snug text-muted-foreground">{product.name}</p>
            ) : (
              <Link
                href={productHref(product.slug)}
                onClick={onNavigate}
                className="line-clamp-2 rounded-sm font-medium leading-snug text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {product.name}
              </Link>
            )}
            <p className="mt-0.5 text-xs text-muted-foreground">
              {product.brand !== null && <span className="font-medium">{`${product.brand} · `}</span>}
              Šifra: <span className="tabular-nums">{product.sku}</span>
              {product.packaging !== null && ` · ${product.packaging}`}
            </p>
            <p className="text-sm tabular-nums text-muted-foreground">{`${formatPrice(product.price)} / ${product.unit}`}</p>
          </div>
          <button
            type="button"
            onClick={onRemove}
            data-remove-line=""
            aria-label={removeFromRequest(name)}
            className="-mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Trash2 className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {mark?.status === "priceChanged" && (
          <p className="mt-2 flex gap-2 rounded-md bg-muted p-2 text-sm text-foreground" data-testid="price-changed">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {priceChanged(name, formatPrice(product.price))}
          </p>
        )}
        {excluded && (
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <span className="rounded border border-destructive bg-card px-2 py-0.5 text-xs font-semibold text-destructive">
              {mark.status === "outOfStock" ? outOfStock : productUnavailable}
            </span>
            <span className="text-muted-foreground">{notInTotal}</span>
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
          {excluded ? (
            <span />
          ) : (
            <QuantityStepper field={field} unit={product.unit} label={product.name} />
          )}
          <p className={excluded ? "tabular-nums text-muted-foreground line-through" : "font-bold tabular-nums text-foreground"}>
            <span className="sr-only">Iznos stavke: </span>
            {formatPrice(lineTotal)}
          </p>
        </div>
      </div>
    </li>
  );
}
