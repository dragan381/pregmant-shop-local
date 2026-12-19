"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import type { ProductId } from "@/lib/catalog/types";
import { cartCount, cartReducer, checkAdd, EMPTY_CART, type AddCheck } from "@/lib/cart/cartReducer";
import { loadCart, saveCart, STORAGE_KEY } from "@/lib/cart/cartStorage";
import { priceLines } from "@/lib/cart/priceLines";
import type { CartLine, CartProductSnapshot, CurrentProduct } from "@/lib/cart/types";

interface CartContextValue {
  lines: CartLine[];
  /** Number of lines, shown in the header (FR-037). */
  count: number;
  /** "Okvirni iznos" from the prices stored with the lines, without the FR-036 marks (`useCartCheck`). */
  total: number;
  /** False until the stored cart has been read, so the server and first client render agree. */
  isHydrated: boolean;
  /**
   * Adds from a snapshot built on the server, so pages do not ship whole products. Returns why an
   * add was refused, so the caller can show the Serbian message.
   */
  addLine: (productId: ProductId, snapshot: CartProductSnapshot, quantity: number) => AddCheck;
  setQuantity: (productId: ProductId, quantity: number) => void;
  removeItem: (productId: ProductId) => void;
  clear: () => void;
  /** Stores the cart check's current data for the checked lines (FR-036). */
  applyCheck: (checkedIds: readonly ProductId[], current: readonly CurrentProduct[]) => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, EMPTY_CART);
  const [isHydrated, setIsHydrated] = useState(false);
  const stateRef = useRef(state);
  // Set when the lines came from storage (another tab), so they are not written straight back.
  const skipNextSave = useRef(false);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // localStorage exists only in the browser, so the stored cart is read after the first render.
  useEffect(() => {
    dispatch({ type: "hydrate", lines: loadCart(window.localStorage, Date.now()) });
    setIsHydrated(true); // eslint-disable-line react-hooks/set-state-in-effect -- one-time sync from browser storage

    // Another tab changed the cart: take its version instead of overwriting it with ours.
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      skipNextSave.current = true;
      dispatch({ type: "replace", lines: loadCart(window.localStorage, Date.now()) });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    saveCart(window.localStorage, state.lines, Date.now());
  }, [isHydrated, state.lines]);

  const addLine = useCallback((productId: ProductId, snapshot: CartProductSnapshot, quantity: number): AddCheck => {
    const check = checkAdd(stateRef.current, productId, quantity);
    if (check === "ok") {
      dispatch({ type: "add", productId, product: snapshot, quantity });
    }
    return check;
  }, []);
  const setQuantity = useCallback(
    (productId: ProductId, quantity: number) => dispatch({ type: "setQuantity", productId, quantity }),
    [],
  );
  const removeItem = useCallback((productId: ProductId) => dispatch({ type: "remove", productId }), []);
  const clear = useCallback(() => dispatch({ type: "clear" }), []);
  const applyCheck = useCallback(
    (checkedIds: readonly ProductId[], current: readonly CurrentProduct[]) =>
      dispatch({ type: "refresh", checkedIds, current }),
    [],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      lines: state.lines,
      count: cartCount(state),
      total: priceLines(state.lines.map((line) => ({ unitPrice: line.product.price, quantity: line.quantity }))).total,
      isHydrated,
      addLine,
      setQuantity,
      removeItem,
      clear,
      applyCheck,
    }),
    [state, isHydrated, addLine, setQuantity, removeItem, clear, applyCheck],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
