"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, LayoutGrid } from "lucide-react";
import type { CategoryNode } from "@/lib/catalog/categoryTree";
import { cn } from "@/lib/utils";
import { categoryHref } from "./siteLinks";

/**
 * Category navigation on desktop (FR-061): one "Sve kategorije" disclosure with every top-level
 * category and its subcategories in columns, so any number of categories fits (a row of 10 names
 * does not). A plain disclosure (button + panel in DOM order) instead of Radix NavigationMenu, whose
 * hidden focus proxy fails axe `aria-hidden-focus`. Closes on Escape (focus back to the button), on
 * a click outside and on choosing a link.
 */
export default function CategoryMenu({ tree }: { tree: CategoryNode[] }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "inline-flex h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          open && "bg-muted",
        )}
      >
        <LayoutGrid className="h-4 w-4" aria-hidden="true" />
        Sve kategorije
        <ChevronDown className={cn("h-3 w-3 transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      <div
        id={panelId}
        hidden={!open}
        className="absolute left-0 top-full z-50 mt-1 rounded-md border border-border bg-popover text-popover-foreground shadow-lg"
      >
        <ul className="grid w-[min(90vw,56rem)] grid-cols-3 gap-x-6 gap-y-4 p-5 lg:grid-cols-4">
          {tree.map(({ category, children }) => (
            <li key={category.id}>
              <Link
                href={categoryHref(category.slug)}
                onClick={close}
                className="block rounded-sm py-1 font-semibold text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {category.name}
              </Link>
              {children.length > 0 && (
                <ul className="mt-1 space-y-1">
                  {children.map((child) => (
                    <li key={child.id}>
                      <Link
                        href={categoryHref(child.slug)}
                        onClick={close}
                        className="block rounded-sm py-0.5 text-sm text-muted-foreground hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {child.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
