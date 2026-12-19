import CartDrawer from "@/components/cart/CartDrawer";

/** Mounts the one cart drawer, outside `<header>`, opened from the header cart control (ADR-002). */
export default function CartDrawerHost() {
  return <CartDrawer />;
}
