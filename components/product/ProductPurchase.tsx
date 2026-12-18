import { formatPrice } from "@/lib/catalog/format";
import { isOnPromotion } from "@/lib/catalog/promotion";
import type { CatalogProduct } from "@/lib/catalog/types";
import { unitPrice } from "@/lib/catalog/unitPrice";
import { toCartSnapshot } from "@/lib/cart/snapshot";
import { priceIncludesVat } from "@/lib/messages/sr";
import AddToRequest from "./AddToRequest";
import CallForAvailability from "./CallForAvailability";

/**
 * Price and ordering block of the product page: price per unit with "cena sa PDV-om" (FR-022),
 * the old price on promotion (FR-015), the unit price (FR-026), packaging, and the stepper with
 * "Dodaj u zahtev" or, for a flagged product, "Pozovite za dostupnost" (FR-017).
 */
export default function ProductPurchase({ product, phone }: { product: CatalogProduct; phone: string }) {
  const promoted = isOnPromotion(product);
  const perPackageUnit = unitPrice(product);

  return (
    <section aria-label="Cena i poručivanje" className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4">
      <div>
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-3xl font-bold tabular-nums text-foreground" data-testid="product-price">
            {formatPrice(product.price)}
            <span className="text-base font-normal">{` / ${product.unit}`}</span>
          </span>
          {promoted && product.oldPrice !== null && (
            <s className="text-base tabular-nums text-muted-foreground">
              <span className="sr-only">Stara cena: </span>
              {formatPrice(product.oldPrice)}
            </s>
          )}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{priceIncludesVat}</p>
        {perPackageUnit !== null && (
          <p className="mt-1 text-sm tabular-nums text-foreground" data-testid="unit-price">
            {`${formatPrice(perPackageUnit.price)} / ${perPackageUnit.unit}`}
          </p>
        )}
      </div>

      {product.packaging !== null && (
        <p className="text-sm text-foreground">
          <span className="text-muted-foreground">Pakovanje: </span>
          {product.packaging}
        </p>
      )}

      {product.outOfStock ? (
        <CallForAvailability phone={phone} />
      ) : (
        <AddToRequest productId={product.id} snapshot={toCartSnapshot(product)} quantityStep={product.quantityStep} />
      )}
    </section>
  );
}
