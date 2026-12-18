"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import type { CatalogProduct, ProductId } from "@/lib/catalog/types";
import { cartCount, cartReducer, checkAdd, EMPTY_CART, type AddCheck } from "@/lib/cart/cartReducer";
import { loadCart, saveCart, STORAGE_KEY } from "@/lib/cart/cartStorage";
import { priceLines } from "@/lib/cart/priceLines";
import { toCartSnapshot } from "@/lib/cart/snapshot";
import type { CartLine, CartProductSnapshot } from "@/lib/cart/types";

interface CartContextValue {
  lines: CartLine[];
  /** Number of lines, shown in the header (FR-037). */
  count: number;
  /** "Okvirni iznos" from the prices stored with the lines; Phase 5 adds the FR-036 check. */
  total: number;
  /** False until the stored cart has been read, so the server and first client render agree. */
  isHydrated: boolean;
  /** Returns why an add was refused, so the caller can show the Serbian message. */
  addItem: (product: CatalogProduct, quantity: number) => AddCheck;
  /** Same as `addItem`, from a snapshot built on the server, so lists do not ship whole products. */
  addLine: (productId: ProductId, snapshot: CartProductSnapshot, quantity: number) => AddCheck;
  setQuantity: (productId: ProductId, quantity: number) => void;
  removeItem: (productId: ProductId) => void;
  clear: () => void;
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
  const addItem = useCallback(
    (product: CatalogProduct, quantity: number): AddCheck => addLine(product.id, toCartSnapshot(product), quantity),
    [addLine],
  );
  const setQuantity = useCallback(
    (productId: ProductId, quantity: number) => dispatch({ type: "setQuantity", productId, quantity }),
    [],
  );
  const removeItem = useCallback((productId: ProductId) => dispatch({ type: "remove", productId }), []);
  const clear = useCallback(() => dispatch({ type: "clear" }), []);

  const value = useMemo<CartContextValue>(
    () => ({
      lines: state.lines,
      count: cartCount(state),
      total: priceLines(state.lines.map((line) => ({ unitPrice: line.product.price, quantity: line.quantity }))).total,
      isHydrated,
      addItem,
      addLine,
      setQuantity,
      removeItem,
      clear,
    }),
    [state, isHydrated, addItem, addLine, setQuantity, removeItem, clear],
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
