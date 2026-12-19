"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { CART_BUTTON_ID } from "@/components/layout/CartButton";
import { REQUEST_HREF } from "@/components/layout/siteLinks";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCart } from "@/context/CartContext";
import { useCartCheck } from "@/context/CartCheckContext";
import { useRef } from "react";
import { useCartUi } from "@/context/CartUiContext";
import { emptyRequest } from "@/lib/messages/sr";
import CartLines from "./CartLines";
import CartTotal from "./CartTotal";
import ClearRequestButton from "./ClearRequestButton";
import { EMPTY_CART_FOCUS } from "./cartFocus";

const primaryLinkClass =
  "inline-flex h-11 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
const secondaryButtonClass =
  "inline-flex h-11 items-center justify-center rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * The cart drawer (FR-033, FR-034, FR-036, FR-038, D1): a dialog from the right, full width on a
 * phone. Rows scroll; the "Okvirni iznos" and the actions stay at the bottom. Mounted once, next to
 * the header (ADR-002).
 */
export default function CartDrawer() {
  const { isOpen, setOpen, close } = useCartUi();
  const { count } = useCart();
  const { rows, total, status } = useCartCheck(isOpen);
  const onRequestPage = usePathname() === REQUEST_HREF;
  // Where focus goes when the drawer closes: the cart control, unless a link was followed (the new
  // page takes over) or "Nazad na formular" was chosen (the form heading).
  const closeTarget = useRef<"cart" | "none" | "form">("cart");
  const navigate = () => {
    closeTarget.current = "none";
    close();
  };

  return (
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
        data-testid="cart-drawer"
        // Radix returns focus only to its own trigger; this drawer opens from the header control.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const target = closeTarget.current;
          closeTarget.current = "cart";
          if (target === "cart") document.getElementById(CART_BUTTON_ID)?.focus();
          if (target === "form") document.querySelector<HTMLElement>("[data-request-form-heading]")?.focus();
        }}
      >
        <SheetHeader className="border-b border-border p-4 pr-14 text-left">
          <SheetTitle>{`Zahtev (${count})`}</SheetTitle>
          <SheetDescription className="sr-only">Izabrani proizvodi i okvirni iznos.</SheetDescription>
        </SheetHeader>

        {count === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <ShoppingCart className="h-12 w-12 text-muted-foreground" aria-hidden="true" />
            <p className="text-foreground">{emptyRequest}</p>
            <SheetClose className={secondaryButtonClass} {...EMPTY_CART_FOCUS}>
              Nastavi kupovinu
            </SheetClose>
          </div>
        ) : (
          <>
            <CartLines rows={rows} status={status} onNavigate={navigate} className="flex-1 overflow-y-auto px-4" />
            <div className="space-y-3 border-t border-border p-4">
              <CartTotal total={total} />
              {onRequestPage ? (
                <SheetClose className={primaryLinkClass} onClick={() => (closeTarget.current = "form")}>
                  Nazad na formular
                </SheetClose>
              ) : (
                <Link href={REQUEST_HREF} onClick={navigate} className={primaryLinkClass}>
                  Pregledaj i pošalji zahtev
                </Link>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SheetClose className={secondaryButtonClass}>Nastavi kupovinu</SheetClose>
                <ClearRequestButton />
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
