"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { CheckCircle2, Phone } from "lucide-react";
import { formatPrice, formatQuantity } from "@/lib/catalog/format";
import { fullName } from "@/lib/catalog/fullName";
import { estimatedTotal, orderReceived } from "@/lib/messages/sr";
import type { SubmitOrderResult } from "@/lib/orders/types";
import { telHref } from "@/lib/settings/contact";

interface OrderConfirmationProps {
  result: Extract<SubmitOrderResult, { ok: true }>;
  phone: string;
}

/**
 * The confirmation screen (FR-051, D9): order number, lines, "Okvirni iznos" and the fixed text.
 * A honeypot submission (FR-044) has no number and no lines, and shows only the text. Focus moves
 * to the heading, so screen readers announce the result.
 */
export default function OrderConfirmation({ result, phone }: OrderConfirmationProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  const phoneHref = telHref(phone);

  return (
    <section className="mx-auto max-w-2xl space-y-6" data-testid="order-confirmation">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-1 h-7 w-7 shrink-0 text-foreground" aria-hidden="true" />
        <div className="space-y-2">
          <h1 ref={heading} tabIndex={-1} className="text-2xl font-bold text-foreground focus:outline-none md:text-3xl">
            Zahtev je primljen
          </h1>
          {result.number !== null && (
            <p className="text-base text-foreground">
              Broj zahteva:{" "}
              <strong className="tabular-nums" data-testid="order-number">
                {result.number}
              </strong>
            </p>
          )}
          <p className="text-base text-foreground">{orderReceived}</p>
        </div>
      </div>

      {result.lines.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-4">
          <h2 className="mb-2 text-lg font-semibold text-foreground">Poslati proizvodi</h2>
          <ul className="divide-y divide-border">
            {result.lines.map((line) => (
              <li key={line.productId} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{fullName(line.name, line.brand)}</p>
                  <p className="text-xs text-muted-foreground">
                    Šifra: <span className="tabular-nums">{line.sku}</span>
                  </p>
                </div>
                <p className="text-sm tabular-nums text-foreground">
                  {formatQuantity(line.quantity, line.unit)}
                  <span className="ml-4 font-bold">{formatPrice(line.lineTotal)}</span>
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-2 flex items-baseline justify-between gap-4 border-t border-border pt-3 text-lg font-bold text-foreground">
            <span>{estimatedTotal}</span>
            <span className="tabular-nums" data-testid="confirmation-total">
              {formatPrice(result.total)}
            </span>
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Nazad na početnu
        </Link>
        {phoneHref !== null && (
          <a
            href={phoneHref}
            className="inline-flex h-11 items-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium tabular-nums text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            {phone}
          </a>
        )}
      </div>
    </section>
  );
}
