"use client";

import type { ReactNode } from "react";
import { CartProvider } from "@/context/CartContext";
import { CartCheckProvider } from "@/context/CartCheckContext";
import { CartUiProvider } from "@/context/CartUiContext";
import { ImageOptimizationProvider } from "@/context/ImageOptimizationContext";
import { Toaster } from "@/components/ui/sonner";

/**
 * Providers of the shop route group only; the Payload admin gets none of them (ADR-002).
 * `imagesUnoptimized` comes from the layout, per request (Phase 7b, ImageOptimizationContext).
 */
export default function SiteProviders({ children, imagesUnoptimized }: { children: ReactNode; imagesUnoptimized: boolean }) {
  return (
    <ImageOptimizationProvider unoptimized={imagesUnoptimized}>
      <CartProvider>
        <CartCheckProvider>
          <CartUiProvider>
            {children}
            <Toaster />
          </CartUiProvider>
        </CartCheckProvider>
      </CartProvider>
    </ImageOptimizationProvider>
  );
}
