import { formatPrice } from "@/lib/catalog/format";
import { estimatedTotal, pricesIncludeVat } from "@/lib/messages/sr";
import { cn } from "@/lib/utils";

/**
 * "Okvirni iznos" (BR-002, BR-020) with the one VAT note of the cart (FR-022, FR-055, D5). The
 * total is announced politely when it changes.
 */
export default function CartTotal({ total, className }: { total: number; className?: string }) {
  return (
    <div className={cn("space-y-1", className)}>
      <p className="flex items-baseline justify-between gap-4 text-lg font-bold text-foreground" aria-live="polite">
        <span>{estimatedTotal}</span>
        <span className="tabular-nums" data-testid="cart-total">
          {formatPrice(total)}
        </span>
      </p>
      <p className="text-xs text-muted-foreground">
        {`${pricesIncludeVat}. Konačnu cenu, količinu i isporuku dogovaramo telefonom.`}
      </p>
    </div>
  );
}
