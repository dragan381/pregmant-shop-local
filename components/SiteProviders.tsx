"use client";

import type { ReactNode } from "react";
import { CartProvider } from "@/context/CartContext";
import { CartUiProvider } from "@/context/CartUiContext";
import { Toaster } from "@/components/ui/sonner";

/** Providers of the shop route group only; the Payload admin gets none of them (ADR-002). */
export default function SiteProviders({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <CartUiProvider>
        {children}
        <Toaster />
      </CartUiProvider>
    </CartProvider>
  );
}
