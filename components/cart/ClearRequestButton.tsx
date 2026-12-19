"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useRef } from "react";
import { useCart } from "@/context/CartContext";
import { cn } from "@/lib/utils";
import { cartScope, focusAfterRender } from "./cartFocus";

/** "Isprazni zahtev" (FR-038) with a confirmation, so one stray tap never empties a long list (D6). */
export default function ClearRequestButton({ className }: { className?: string }) {
  const { clear, count } = useCart();
  const trigger = useRef<HTMLButtonElement>(null);
  const cleared = useRef(false);
  return (
    <AlertDialog>
      <AlertDialogTrigger
        ref={trigger}
        className={cn(
          "inline-flex h-11 items-center rounded-md px-3 text-sm font-medium text-foreground underline underline-offset-4 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          className,
        )}
      >
        Isprazni zahtev
      </AlertDialogTrigger>
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          if (!cleared.current) return;
          // The trigger left with the list; focus goes to the empty state of the same surface.
          cleared.current = false;
          event.preventDefault();
          focusAfterRender(cartScope(trigger.current), null);
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Isprazniti zahtev?</AlertDialogTitle>
          <AlertDialogDescription>
            {`Uklonićete sve proizvode iz zahteva (${count}). Ovo ne može da se vrati.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11">Odustani</AlertDialogCancel>
          <AlertDialogAction
            className="h-11"
            onClick={() => {
              cleared.current = true;
              clear();
            }}
          >
            Da, isprazni
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
