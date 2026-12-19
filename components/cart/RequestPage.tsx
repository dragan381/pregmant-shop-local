"use client";

import { useState } from "react";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { categoryHref } from "@/components/layout/siteLinks";
import { useCart } from "@/context/CartContext";
import { useCartCheck } from "@/context/CartCheckContext";
import { emptyRequest } from "@/lib/messages/sr";
import type { SubmitOrderResult } from "@/lib/orders/types";
import CartLines from "./CartLines";
import CartTotal from "./CartTotal";
import { EMPTY_CART_FOCUS } from "./cartFocus";
import ClearRequestButton from "./ClearRequestButton";
import OrderConfirmation from "./OrderConfirmation";
import RequestForm, { type RequestFormSettings } from "./RequestForm";

interface RequestPageProps {
  settings: RequestFormSettings;
  /** Top-level categories for the empty state. */
  categories: readonly { slug: string; name: string }[];
}

/**
 * `/zahtev` (FR-033 to FR-044, FR-051, FR-055, FR-106, FR-107, FR-130): the cart lines with the
 * "Okvirni iznos", then the form; two columns from `lg`. After a successful submit the page shows
 * the confirmation and the cart is emptied.
 */
export default function RequestPage({ settings, categories }: RequestPageProps) {
  const { lines, isHydrated, clear } = useCart();
  const { rows, total, status, hasBlockingMarks, markUnavailable } = useCartCheck(true);
  const [confirmation, setConfirmation] = useState<Extract<SubmitOrderResult, { ok: true }> | null>(null);

  if (confirmation !== null) return <OrderConfirmation result={confirmation} phone={settings.phone} />;

  if (!isHydrated) {
    return (
      <>
        <h1 className="mb-4 text-2xl font-bold text-foreground md:text-3xl">Zahtev za porudžbinu</h1>
        <p className="text-muted-foreground" role="status">
          Učitavanje zahteva…
        </p>
      </>
    );
  }

  if (lines.length === 0) {
    return (
      <>
        <h1 tabIndex={-1} className="mb-4 text-2xl font-bold text-foreground focus:outline-none md:text-3xl" {...EMPTY_CART_FOCUS}>
          Zahtev za porudžbinu
        </h1>
        <div className="flex flex-col items-center gap-4 rounded-lg border border-border bg-card px-4 py-10 text-center">
          <ShoppingCart className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
          <p className="text-base font-medium text-foreground">{emptyRequest}</p>
          <p className="text-sm text-foreground">Izaberite proizvode iz kategorija:</p>
          <ul className="flex flex-wrap justify-center gap-2">
            {categories.map((category) => (
              <li key={category.slug}>
                <Link
                  href={categoryHref(category.slug)}
                  className="inline-flex h-11 items-center rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </>
    );
  }

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold text-foreground md:text-3xl">Zahtev za porudžbinu</h1>
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
        <section aria-labelledby="zahtev-proizvodi" className="rounded-lg border border-border bg-card p-4 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 id="zahtev-proizvodi" className="text-xl font-bold text-foreground">
              {`Proizvodi (${lines.length})`}
            </h2>
            <ClearRequestButton />
          </div>
          <CartLines rows={rows} status={status} />
          <CartTotal total={total} className="border-t border-border pt-3" />
        </section>
        <div className="rounded-lg border border-border bg-card p-4 lg:sticky lg:top-[calc(var(--header-height,0px)+1rem)] lg:col-span-5">
          <RequestForm
            settings={settings}
            lines={lines}
            blocked={hasBlockingMarks}
            onSuccess={(result) => {
              setConfirmation(result);
              clear();
              window.scrollTo({ top: 0 });
            }}
            onUnavailable={markUnavailable}
          />
        </div>
      </div>
    </>
  );
}
