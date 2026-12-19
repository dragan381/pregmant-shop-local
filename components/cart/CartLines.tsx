"use client";

import { useCart } from "@/context/CartContext";
import type { CartCheckStatus } from "@/context/CartCheckContext";
import type { LineMark } from "@/lib/cart/cartCheck";
import type { CartLine } from "@/lib/cart/types";
import { cartCheckFailed } from "@/lib/messages/sr";
import { cn } from "@/lib/utils";
import CartLineRow from "./CartLineRow";
import { cartScope, focusAfterRender, removeButtonSelector } from "./cartFocus";

export interface CartRow {
  line: CartLine;
  lineTotal: number;
  mark: LineMark | undefined;
}

interface CartLinesProps {
  rows: readonly CartRow[];
  status: CartCheckStatus;
  onNavigate?: () => void;
  className?: string;
}

/** The cart lines of the drawer and `/zahtev` (FR-033, FR-034), with the cart-check notice (D7). */
export default function CartLines({ rows, status, onNavigate, className }: CartLinesProps) {
  const { setQuantity, removeItem } = useCart();
  return (
    <div className={className}>
      {status === "error" && (
        <p role="status" className="mb-2 rounded-md bg-muted p-3 text-sm text-foreground">
          {cartCheckFailed}
        </p>
      )}
      <ul className={cn("divide-y divide-border")} aria-label="Proizvodi u zahtevu">
        {rows.map(({ line, lineTotal, mark }) => (
          <CartLineRow
            key={line.productId}
            line={line}
            mark={mark}
            lineTotal={lineTotal}
            onQuantityChange={(quantity) => setQuantity(line.productId, quantity)}
            onRemove={(event) => {
              // Focus moves to the next row's remove button (or the previous one, or the empty state).
              const index = rows.findIndex((row) => row.line.productId === line.productId);
              const neighbour = rows[index + 1] ?? rows[index - 1];
              const scope = cartScope(event.currentTarget);
              removeItem(line.productId);
              focusAfterRender(scope, neighbour ? removeButtonSelector(neighbour.line.productId) : null);
            }}
            onNavigate={onNavigate}
          />
        ))}
      </ul>
    </div>
  );
}
