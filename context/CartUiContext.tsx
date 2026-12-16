"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

/** Open state of the cart drawer, shared by the header control and the drawer (ADR-002). */
interface CartUiContextValue {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  setOpen: (open: boolean) => void;
}

const CartUiContext = createContext<CartUiContextValue | undefined>(undefined);

export function CartUiProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const value = useMemo<CartUiContextValue>(
    () => ({ isOpen, open: () => setOpen(true), close: () => setOpen(false), setOpen }),
    [isOpen],
  );
  return <CartUiContext.Provider value={value}>{children}</CartUiContext.Provider>;
}

export function useCartUi(): CartUiContextValue {
  const context = useContext(CartUiContext);
  if (!context) {
    throw new Error("useCartUi must be used within a CartUiProvider");
  }
  return context;
}
