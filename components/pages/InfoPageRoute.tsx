import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import type { InfoPageSlug } from "@/lib/pages/types";
import { getInfoPage } from "@/services/pageService";
import PageBody from "./PageBody";

const pagePath = (slug: InfoPageSlug) => `/${slug}`;

/** Unique title, description and a canonical link for an info page (FR-066, FR-100). */
export async function infoPageMetadata(slug: InfoPageSlug): Promise<Metadata> {
  const page = await getInfoPage(slug);
  if (page === null) return {};
  return { title: page.title, description: page.description, alternates: { canonical: pagePath(slug) } };
}

/**
 * One info or legal page: breadcrumbs, the one h1, optional content above the text (the contact
 * block on `/kontakt`, FR-068) and the page text.
 */
export default async function InfoPageRoute({ slug, before }: { slug: InfoPageSlug; before?: ReactNode }) {
  const page = await getInfoPage(slug);
  if (page === null) notFound();
  return (
    <div className="container-boxed py-4 md:py-6">
      <Breadcrumbs items={[{ label: page.title }]} />
      <h1 className="mb-4 text-2xl font-bold text-foreground md:text-3xl">{page.title}</h1>
      {before}
      <PageBody blocks={page.body} />
    </div>
  );
}
