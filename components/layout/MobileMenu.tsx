"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { CategoryNode } from "@/lib/catalog/categoryTree";
import { HEADER_LINKS, categoryHref } from "./siteLinks";

/** Category navigation on a phone (FR-061): a sheet from the left, subcategories under each category. */
export default function MobileMenu({ tree }: { tree: CategoryNode[] }) {
  return (
    <Sheet>
      <SheetTrigger
        aria-label="Meni"
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
      >
        <Menu className="h-6 w-6" aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="left" className="flex w-[85vw] max-w-sm flex-col gap-0 overflow-y-auto p-0">
        <div className="border-b border-border px-4 py-4 pr-14">
          <SheetTitle>Kategorije</SheetTitle>
          <SheetDescription className="sr-only">Izaberite kategoriju proizvoda</SheetDescription>
        </div>
        <nav aria-label="Kategorije proizvoda" className="flex-1 px-2 py-2">
          <ul>
            {tree.map(({ category, children }) => (
              <li key={category.id}>
                <SheetClose asChild>
                  <Link
                    href={categoryHref(category.slug)}
                    className="flex min-h-11 items-center rounded-md px-2 font-semibold text-foreground hover:bg-muted"
                  >
                    {category.name}
                  </Link>
                </SheetClose>
                {children.length > 0 && (
                  <ul className="mb-1 ml-2 border-l border-border pl-2">
                    {children.map((child) => (
                      <li key={child.id}>
                        <SheetClose asChild>
                          <Link
                            href={categoryHref(child.slug)}
                            className="flex min-h-11 items-center rounded-md px-2 text-sm text-foreground hover:bg-muted"
                          >
                            {child.name}
                          </Link>
                        </SheetClose>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <ul className="border-t border-border px-2 py-2">
          {HEADER_LINKS.map((link) => (
            <li key={link.href}>
              <SheetClose asChild>
                <Link href={link.href} className="flex min-h-11 items-center rounded-md px-2 text-foreground hover:bg-muted">
                  {link.label}
                </Link>
              </SheetClose>
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
