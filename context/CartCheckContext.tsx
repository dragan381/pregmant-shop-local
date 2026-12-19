"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useCart } from "@/context/CartContext";
import {
  cartCheckUrl,
  isExcluded,
  mergeCheckMarks,
  parseCartCheckResponse,
  priceCart,
  type LineMark,
} from "@/lib/cart/cartCheck";
import type { ProductId } from "@/lib/catalog/types";

export type CartCheckStatus = "idle" | "checking" | "done" | "error";

interface CartCheckContextValue {
  /** FR-036 marks of the lines in the cart; lines without a mark are fine. */
  marks: ReadonlyMap<ProductId, LineMark>;
  status: CartCheckStatus;
  /** Ids checked during this visit (a new line is checked once it appears). */
  checkedIds: ReadonlySet<ProductId>;
  /**
   * Checks the given lines, or all lines, against the current product data. With `onlyNew`, ids
   * already checked or being checked are skipped (so activation and a new line never double up).
   */
  check: (ids?: readonly ProductId[], options?: { onlyNew?: boolean }) => void;
  /**
   * FR-126: the server refused the request for these products. They are marked at once (so FR-130
   * blocks even when the cart check cannot run), then checked to tell "flagged" from "gone".
   */
  markUnavailable: (ids: readonly ProductId[]) => void;
}

const CartCheckContext = createContext<CartCheckContextValue | undefined>(undefined);

/**
 * The cart check of FR-036, shared by the drawer and `/zahtev` so both show the same marks and one
 * check's price notice is not lost when the other runs. The answer refreshes the stored snapshots,
 * so the notice is not repeated on the next visit; it stays visible for the rest of this one.
 */
export function CartCheckProvider({ children }: { children: ReactNode }) {
  const { lines, applyCheck } = useCart();
  const [marks, setMarks] = useState<ReadonlyMap<ProductId, LineMark>>(() => new Map());
  const [status, setStatus] = useState<CartCheckStatus>("idle");
  const [checkedIds, setCheckedIds] = useState<ReadonlySet<ProductId>>(() => new Set());
  const linesRef = useRef(lines);
  // Checks still running, and whether one of them failed since the last check of the whole cart:
  // the D7 notice must not be hidden by a later, smaller check that succeeded.
  const pending = useRef(0);
  const failed = useRef(false);
  // Same content as `checkedIds`, but updated at once, for `onlyNew` calls in the same commit.
  const requested = useRef(new Set<ProductId>());

  // A layout effect: it runs before the passive effects of `useCartCheck` in the same commit (those
  // run child-first), so a check started on hydration already sees the stored lines.
  useLayoutEffect(() => {
    linesRef.current = lines;
  }, [lines]);

  const check = useCallback(
    (ids?: readonly ProductId[], options?: { onlyNew?: boolean }) => {
      const wanted = (ids ?? linesRef.current.map((line) => line.productId)).filter(
        (id) => !options?.onlyNew || !requested.current.has(id),
      );
      if (wanted.length === 0) return;
      for (const id of wanted) requested.current.add(id);
      if (ids === undefined) failed.current = false;
      pending.current += 1;
      setCheckedIds((previous) => new Set([...previous, ...wanted]));
      setStatus("checking");

      void (async () => {
        try {
          const response = await fetch(cartCheckUrl(wanted), { cache: "no-store" });
          const current = response.ok ? parseCartCheckResponse(await response.json()) : null;
          if (current === null) throw new Error(`Cart check failed (${response.status})`);
          // Marks compare with the lines before the refresh below stores the new data.
          const before = linesRef.current;
          setMarks((previous) => mergeCheckMarks(previous, before, wanted, current));
          applyCheck(wanted, current);
        } catch {
          // The stored prices stay; the server prices every request itself (D7).
          failed.current = true;
        } finally {
          pending.current -= 1;
          if (pending.current === 0) setStatus(failed.current ? "error" : "done");
        }
      })();
    },
    [applyCheck],
  );

  const markUnavailable = useCallback(
    (ids: readonly ProductId[]) => {
      if (ids.length === 0) return;
      setMarks((previous) => {
        const next = new Map(previous);
        for (const id of ids) {
          if (!isExcluded(next.get(id))) next.set(id, { status: "unavailable", previousPrice: null });
        }
        return next;
      });
      check(ids);
    },
    [check],
  );

  // Only marks of lines still in the cart count.
  const liveMarks = useMemo(() => {
    const inCart = new Set(lines.map((line) => line.productId));
    return new Map([...marks].filter(([id]) => inCart.has(id)));
  }, [marks, lines]);

  const value = useMemo<CartCheckContextValue>(
    () => ({ marks: liveMarks, status, checkedIds, check, markUnavailable }),
    [liveMarks, status, checkedIds, check, markUnavailable],
  );
  return <CartCheckContext.Provider value={value}>{children}</CartCheckContext.Provider>;
}

/**
 * Runs the cart check while `active` (drawer open, `/zahtev` shown): all lines when it becomes
 * active, then each line added meanwhile. Call it once per surface (drawer, `/zahtev`). Returns the
 * priced rows, the "Okvirni iznos" and whether any line blocks submitting (FR-130).
 */
export function useCartCheck(active: boolean) {
  const context = useContext(CartCheckContext);
  if (!context) throw new Error("useCartCheck must be used within a CartCheckProvider");
  const { lines, isHydrated } = useCart();
  const { check, checkedIds, marks } = context;
  const ready = active && isHydrated;

  useEffect(() => {
    if (ready) check();
  }, [ready, check]);

  const unchecked = ready
    ? lines.filter((line) => !checkedIds.has(line.productId)).map((line) => line.productId).join(",")
    : "";
  useEffect(() => {
    if (unchecked !== "") check(unchecked.split(","), { onlyNew: true });
  }, [unchecked, check]);

  const priced = useMemo(() => priceCart(lines, marks), [lines, marks]);
  const hasBlockingMarks = lines.some((line) => isExcluded(marks.get(line.productId)));
  return {
    ...context,
    /** Lines with their line totals, in cart order. */
    rows: priced.lines.map(({ line, lineTotal }) => ({ line, lineTotal, mark: marks.get(line.productId) })),
    /** "Okvirni iznos" without the marked lines (FR-036). */
    total: priced.total,
    hasBlockingMarks,
  };
}
