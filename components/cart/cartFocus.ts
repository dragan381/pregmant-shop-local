/**
 * Focus after a cart change unmounts the focused control (WCAG 2.4.3): a removed row's button or the
 * cleared list. The drawer dialog or `<main>` stays mounted, so the next target is looked up there
 * once React has rendered the change.
 */

/** Marks the element that takes focus when the cart becomes empty (drawer and `/zahtev`). */
export const EMPTY_CART_FOCUS = { "data-cart-empty-focus": "" } as const;
/** Marks the request form heading, focused by the drawer's "Nazad na formular". */
export const REQUEST_FORM_HEADING = { "data-request-form-heading": "" } as const;

/** The surface (drawer dialog or page main) that holds `element`. */
export function cartScope(element: Element | null): Element | null {
  return element?.closest('[role="dialog"], main') ?? null;
}

/** After the next render, focuses `selector` in `scope`, or the empty-cart target when it is gone. */
export function focusAfterRender(scope: Element | null, selector: string | null) {
  requestAnimationFrame(() => {
    const root: ParentNode = scope?.isConnected ? scope : document;
    const target =
      (selector ? root.querySelector<HTMLElement>(selector) : null) ?? root.querySelector<HTMLElement>("[data-cart-empty-focus]");
    target?.focus();
  });
}

/** The remove button of a product's row. */
export function removeButtonSelector(productId: string): string {
  return `[data-product-id="${productId}"] button[data-remove-line]`;
}
