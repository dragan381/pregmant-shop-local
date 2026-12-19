"use client";

import { useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Phone } from "lucide-react";
import type { CartLine } from "@/lib/cart/types";
import { ORDER_LIMITS } from "@/lib/orders/limits";
import { hasValidPibChecksum, isPibFormat } from "@/lib/orders/pib";
import { newSubmissionId } from "@/lib/orders/submissionId";
import { REQUEST_FORM_HEADING } from "./cartFocus";
import {
  EMPTY_ORDER_FORM,
  makeOrderFormSchema,
  toOrderRequest,
  type OrderFieldErrors,
  type OrderFormField,
  type OrderFormInput,
  type OrderFormValues,
} from "@/lib/orders/schema";
import type { SubmitOrderResult } from "@/lib/orders/types";
import {
  orderForm,
  orderHasUnavailable,
  orderNotSent,
  orderRateLimited,
  pricesIncludeVat,
  removeMarkedProducts,
} from "@/lib/messages/sr";
import { telHref } from "@/lib/settings/contact";
import { cn } from "@/lib/utils";
import { submitOrder } from "@/services/orderService";

/** The settings the form shows or obeys (FR-040, FR-055, FR-106), passed from the server page. */
export interface RequestFormSettings {
  phone: string;
  paymentText: string;
  deliveryText: string;
  pickupOffered: boolean;
  submitLabel: string;
  submitNote: string;
}

interface RequestFormProps {
  settings: RequestFormSettings;
  lines: readonly CartLine[];
  /** FR-130: a marked line blocks submitting. */
  blocked: boolean;
  onSuccess: (result: Extract<SubmitOrderResult, { ok: true }>) => void;
  /** FR-126: the server found these products unavailable; the cart marks them. */
  onUnavailable: (productIds: string[]) => void;
}

type Banner = { kind: "notSent" | "rateLimited" | "unavailable" | "invalid"; text: string } | null;

const inputClass =
  "block h-11 w-full rounded-md border border-input bg-card px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[invalid=true]:border-destructive";
const choiceClass = "flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-input bg-card px-3";
const controlClass = "h-5 w-5 shrink-0 accent-foreground";

/**
 * The request form (FR-039 to FR-044, FR-055, FR-106, FR-107, FR-108 client side). React Hook Form
 * with the shared Zod schema; errors appear next to each field after the first submit and update as
 * the visitor types (D8). The submission id stays the same for retries of the same request (same
 * cart and form data), so the server can drop duplicates (Phase 10), and changes with them (F30).
 */
export default function RequestForm({ settings, lines, blocked, onSuccess, onUnavailable }: RequestFormProps) {
  const ids = useId();
  const [banner, setBanner] = useState<Banner>(null);
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);
  // The id of the last request and what it contained (the request without its id).
  const submission = useRef<{ id: string; content: string } | null>(null);

  const { pickupOffered } = settings;
  const ruleSettings = useMemo(() => ({ pickupOffered }), [pickupOffered]);
  const resolver = useMemo(() => zodResolver(makeOrderFormSchema(ruleSettings)), [ruleSettings]);
  const form = useForm<OrderFormInput, unknown, OrderFormValues>({
    resolver,
    defaultValues: EMPTY_ORDER_FORM,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });
  const { register, handleSubmit, control, setError, setFocus, formState } = form;
  const { errors } = formState;

  const deliveryMethod = useWatch({ control, name: "deliveryMethod" });
  const isCompany = useWatch({ control, name: "isCompany" });
  const pib = useWatch({ control, name: "pib" }).trim();
  const pickup = settings.pickupOffered && deliveryMethod === "preuzimanje";
  const pibWarning = isCompany && isPibFormat(pib) && !hasValidPibChecksum(pib);

  const showServerErrors = (fieldErrors: OrderFieldErrors) => {
    let first: OrderFormField | null = null;
    for (const [key, message] of Object.entries(fieldErrors)) {
      if (key === "form" || message === undefined) continue;
      setError(key as OrderFormField, { type: "server", message });
      first ??= key as OrderFormField;
    }
    if (first !== null) setFocus(first);
    if (fieldErrors.form !== undefined) setBanner({ kind: "invalid", text: fieldErrors.form });
  };

  const onValid = async (values: OrderFormValues) => {
    if (blocked) return;
    setSubmitting(true);
    setBanner(null);

    let result: SubmitOrderResult;
    try {
      // Same cart and form data → same id (a retry); anything changed → a new request.
      const content = JSON.stringify(toOrderRequest(values, lines, "", ruleSettings));
      if (submission.current?.content !== content) submission.current = { id: newSubmissionId(), content };
      result = await submitOrder(toOrderRequest(values, lines, submission.current.id, ruleSettings));
    } catch {
      // Whatever failed (network, the action, building the request), FR-107 applies.
      result = { ok: false, code: "server_error" };
    } finally {
      setSubmitting(false);
    }

    if (result.ok) {
      submission.current = null;
      onSuccess(result);
      return;
    }
    switch (result.code) {
      case "validation":
        showServerErrors(result.fieldErrors);
        return;
      case "unavailable":
        setBanner({ kind: "unavailable", text: orderHasUnavailable });
        onUnavailable(result.productIds);
        return;
      case "rate_limited":
        setBanner({ kind: "rateLimited", text: orderRateLimited });
        return;
      case "server_error":
        setBanner({ kind: "notSent", text: orderNotSent });
    }
  };

  // FR-108 (client side): one request at a time, whatever the number of taps. The guard is set
  // before validation, so a tap during a send never starts a second one once the first ends.
  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    if (inFlight.current) {
      event.preventDefault();
      return;
    }
    inFlight.current = true;
    try {
      await handleSubmit(onValid)(event);
    } finally {
      inFlight.current = false;
    }
  };

  const fieldId = (name: string) => `${ids}-${name}`;
  const errorId = (name: string) => `${ids}-${name}-greska`;
  const describedBy = (name: OrderFormField, extra?: string) =>
    [errors[name] ? errorId(name) : null, extra ?? null].filter(Boolean).join(" ") || undefined;

  const field = (name: OrderFormField, label: string, optional: boolean, input: ReactNode, hint?: ReactNode) => (
    <div className="space-y-1.5">
      <label htmlFor={fieldId(name)} className="block text-sm font-medium text-foreground">
        {label}
        {optional && <span className="font-normal text-muted-foreground"> (nije obavezno)</span>}
      </label>
      {input}
      {errors[name]?.message !== undefined && (
        <p id={errorId(name)} className="text-sm text-destructive">
          {errors[name]?.message}
        </p>
      )}
      {hint}
    </div>
  );

  const textInput = (
    name: Exclude<FieldPath<OrderFormInput>, "isCompany">,
    required: boolean,
    extra: Record<string, unknown> = {},
    describedByExtra?: string,
  ) => (
    <input
      id={fieldId(name)}
      className={inputClass}
      aria-required={required || undefined}
      aria-invalid={errors[name as OrderFormField] ? true : undefined}
      aria-describedby={describedBy(name as OrderFormField, describedByExtra)}
      {...extra}
      {...register(name)}
    />
  );
  const pibWarningId = `${ids}-pib-upozorenje`;
  const blockedNoteId = `${ids}-blokirano`;
  const deliveryErrorId = `${ids}-nacin-greska`;

  const phoneHref = telHref(settings.phone);

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate aria-labelledby={`${ids}-naslov`} className="space-y-5">
      <h2 id={`${ids}-naslov`} tabIndex={-1} className="text-xl font-bold text-foreground focus:outline-none" {...REQUEST_FORM_HEADING}>
        Vaši podaci
      </h2>

      {field("name", "Ime i prezime", false, textInput("name", true, { autoComplete: "name", maxLength: ORDER_LIMITS.nameMax }))}
      {field(
        "phone",
        "Telefon",
        false,
        textInput("phone", true, { type: "tel", inputMode: "tel", autoComplete: "tel", maxLength: 40 }),
      )}

      {settings.pickupOffered && (
        <fieldset className="space-y-2" aria-describedby={errors.deliveryMethod ? deliveryErrorId : undefined}>
          <legend className="mb-1.5 text-sm font-medium text-foreground">Način preuzimanja</legend>
          <label className={choiceClass}>
            <input type="radio" value="dostava" className={controlClass} {...register("deliveryMethod")} />
            <span className="text-sm text-foreground">Dostava</span>
          </label>
          <label className={choiceClass}>
            <input type="radio" value="preuzimanje" className={controlClass} {...register("deliveryMethod")} />
            <span className="text-sm text-foreground">Preuzimanje u radnji</span>
          </label>
          {errors.deliveryMethod?.message !== undefined && (
            <p id={deliveryErrorId} className="text-sm text-destructive">
              {errors.deliveryMethod.message}
            </p>
          )}
        </fieldset>
      )}

      {!pickup &&
        field(
          "address",
          "Adresa dostave",
          false,
          textInput("address", true, { autoComplete: "street-address", maxLength: ORDER_LIMITS.addressMax }),
        )}
      {field("email", "Email", true, textInput("email", false, {
          type: "email",
          inputMode: "email",
          autoComplete: "email",
          maxLength: ORDER_LIMITS.emailMax,
        }))}
      {field(
        "note",
        "Napomena",
        true,
        <textarea
          id={fieldId("note")}
          rows={3}
          maxLength={ORDER_LIMITS.noteMax}
          className={cn(inputClass, "h-auto py-2")}
          aria-invalid={errors.note ? true : undefined}
          aria-describedby={describedBy("note")}
          {...register("note")}
        />,
      )}

      <div className="space-y-3">
        <label className={choiceClass}>
          <input type="checkbox" className={controlClass} {...register("isCompany")} />
          <span className="text-sm text-foreground">Poručujem kao firmu</span>
        </label>
        {isCompany && (
          <div className="space-y-4 border-l-2 border-border pl-3">
            {field("companyName", "Naziv firme", false, textInput("companyName", true, {
                autoComplete: "organization",
                maxLength: ORDER_LIMITS.companyNameMax,
              }))}
            {field(
              "pib",
              "PIB",
              false,
              textInput("pib", true, { inputMode: "numeric", autoComplete: "off", maxLength: 12 }, pibWarning ? pibWarningId : undefined),
              // Always rendered while the company fields show, so the live region announces the warning.
              <p id={pibWarningId} aria-live="polite" className="text-sm text-muted-foreground" data-testid="pib-warning">
                {pibWarning ? orderForm.pibChecksumWarning : ""}
              </p>,
            )}
          </div>
        )}
      </div>

      {/* FR-044 honeypot: off-screen, out of the tab order and hidden from assistive technology. */}
      <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
        <label htmlFor={fieldId("website")}>Ne popunjavajte ovo polje</label>
        <input id={fieldId("website")} type="text" tabIndex={-1} autoComplete="off" {...register("website")} />
      </div>

      {/* FR-055: payment, delivery and VAT next to the submit button. */}
      <div className="space-y-2 rounded-md bg-muted p-3 text-sm text-foreground" data-testid="request-terms">
        <p>
          <span className="font-semibold">Plaćanje: </span>
          {settings.paymentText}
        </p>
        <p>
          <span className="font-semibold">{settings.pickupOffered ? "Isporuka i preuzimanje: " : "Isporuka: "}</span>
          {settings.deliveryText}
        </p>
        <p>{`${pricesIncludeVat}.`}</p>
        <p>
          <Link href="/uslovi-kupovine" className="text-accent-text underline underline-offset-4">
            Uslovi kupovine
          </Link>
          {" · "}
          <Link href="/privatnost" className="text-accent-text underline underline-offset-4">
            Politika privatnosti
          </Link>
        </p>
      </div>

      {banner !== null && (
        <div role="alert" className="space-y-2 rounded-md border border-destructive bg-card p-3 text-sm text-foreground">
          <p className="font-medium">{banner.text}</p>
          {(banner.kind === "notSent" || banner.kind === "rateLimited") && phoneHref !== null && (
            <a
              href={phoneHref}
              className="inline-flex h-11 items-center gap-2 rounded-md border border-input bg-card px-4 font-medium tabular-nums text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              {settings.phone}
            </a>
          )}
        </div>
      )}

      {blocked && (
        <p id={blockedNoteId} className="text-sm font-medium text-destructive" data-testid="blocked-note">
          {removeMarkedProducts}
        </p>
      )}

      <div className="space-y-3">
        {/* FR-106: the note directly above the button. */}
        <p className="text-sm text-foreground" data-testid="submit-note">
          {settings.submitNote}
        </p>
        <button
          type="submit"
          // FR-130: disabled while marked lines remain. While sending it only looks disabled, so focus
          // stays on it; the in-flight guard of `onSubmit` drops further taps.
          disabled={blocked}
          aria-disabled={submitting || undefined}
          aria-describedby={blocked ? blockedNoteId : undefined}
          className="inline-flex h-12 w-full items-center justify-center rounded-md bg-primary px-4 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-wait aria-disabled:opacity-60"
        >
          {submitting ? "Šalje se…" : settings.submitLabel}
        </button>
      </div>
    </form>
  );
}
