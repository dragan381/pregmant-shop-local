"use client";

import { ShoppingCart } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useCartUi } from "@/context/CartUiContext";

/** The drawer returns focus here when it closes (it is opened from context, not a Radix trigger). */
export const CART_BUTTON_ID = "cart-button";

/** Header cart control (FR-037): visible label "Zahtev" and the number of lines, opens the drawer. */
export default function CartButton() {
  const { count, isHydrated } = useCart();
  const { open, isOpen } = useCartUi();
  return (
    <button
      type="button"
      id={CART_BUTTON_ID}
      onClick={open}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      className="inline-flex h-11 items-center gap-2 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ShoppingCart className="h-5 w-5" aria-hidden="true" />
      <span>Zahtev</span>
      <span
        data-testid="cart-count"
        // Set once React runs and the stored cart is read; E2E waits for it before typing.
        data-hydrated={isHydrated ? "true" : undefined}
        className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold tabular-nums text-accent-foreground"
      >
        <span className="sr-only">, broj proizvoda: </span>
        {count}
      </span>
    </button>
  );
}
