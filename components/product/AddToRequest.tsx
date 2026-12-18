"use client";

import { ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/context/CartContext";
import { useQuantityField } from "@/hooks/use-quantity-field";
import { formatQuantity } from "@/lib/catalog/format";
import { fullName } from "@/lib/catalog/fullName";
import type { ProductId } from "@/lib/catalog/types";
import type { CartProductSnapshot } from "@/lib/cart/types";
import { addedToRequest, invalidQuantity, tooManyCartLines } from "@/lib/messages/sr";
import { cn } from "@/lib/utils";
import QuantityStepper from "./QuantityStepper";

interface AddToRequestProps {
  productId: ProductId;
  /** Built on the server with `toCartSnapshot`, so the list does not ship whole products. */
  snapshot: CartProductSnapshot;
  quantityStep: number | null;
  className?: string;
}

/**
 * Quantity stepper plus "Dodaj u zahtev" on cards, rows and the product page (FR-016). Adding shows
 * a toast and updates the header count; the drawer stays closed, so quick multi-adds are not
 * interrupted (FR-019).
 */
export default function AddToRequest({ productId, snapshot, quantityStep, className }: AddToRequestProps) {
  const { addLine } = useCart();
  const field = useQuantityField(quantityStep);

  const onAdd = () => {
    const quantity = field.commit();
    if (quantity === null) return;
    const result = addLine(productId, snapshot, quantity);
    if (result !== "ok") {
      toast.error(result === "tooManyLines" ? tooManyCartLines : invalidQuantity);
      return;
    }
    toast(addedToRequest, {
      description: `${fullName(snapshot.name, snapshot.brand)} — ${formatQuantity(quantity, snapshot.unit)}`,
    });
    field.reset();
  };

  // The button takes the rest of the row and wraps below the stepper when less than 9 rem is left
  // (narrow grid cards), so its label never gets squeezed.
  return (
    <div className={cn("flex flex-wrap items-start gap-2", className)}>
      <QuantityStepper field={field} unit={snapshot.unit} label={snapshot.name} />
      <button
        type="button"
        // Pointer-down comes before the field's blur: the click below then checks the typed text
        // itself, so a rejected value shows the BR-008 message and nothing is added.
        onPointerDown={field.holdForAdd}
        onClick={onAdd}
        className="inline-flex h-11 min-w-11 flex-1 basis-36 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <ShoppingCart className="h-4 w-4" aria-hidden="true" />
        Dodaj u zahtev
      </button>
    </div>
  );
}
