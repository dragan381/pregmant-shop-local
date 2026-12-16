"use client";

import CartDrawer from "@/components/CartDrawer";
import { useCartUi } from "@/context/CartUiContext";

/** Mounts the one cart drawer, opened from the header cart control (ADR-002). */
export default function CartDrawerHost() {
  const { isOpen, close } = useCartUi();
  return <CartDrawer isOpen={isOpen} onClose={close} />;
}
