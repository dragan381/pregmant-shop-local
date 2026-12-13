"use client";

import type { ReactNode } from "react";
import { CartProvider } from "@/context/CartContext";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";

// Phase 1b replaces this with the full SiteProviders of ADR-002 (CartUiProvider, sonner only).
export default function SiteProviders({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <Toaster />
      <Sonner />
      {children}
    </CartProvider>
  );
}
