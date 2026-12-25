import Image from "@/components/SiteImage";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { safeBannerHref } from "@/lib/settings/banner";
import type { PromoBanner as PromoBannerData } from "@/lib/settings/types";

const linkClasses =
  "inline-flex h-11 items-center gap-2 self-start rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

/**
 * The Editor's promo banner (FR-059): title, text, image and link. The page passes it only while
 * it is visible (BR-010); with null nothing is rendered, never an empty box. Image and link are
 * optional; a link that is not a site path or an http(s) address is left out (NFR-037).
 */
export default function PromoBanner({ banner }: { banner: PromoBannerData | null }) {
  if (banner === null) return null;
  const href = safeBannerHref(banner.link);
  const label = (
    <>
      Pogledajte ponudu
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </>
  );

  return (
    <section aria-labelledby="promo-naslov" className="container-boxed py-2 md:py-4" data-testid="promo-banner">
      <div className="grid overflow-hidden rounded-lg border border-border bg-card md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {banner.image && (
          <div className="relative aspect-[16/9] bg-muted md:aspect-auto md:min-h-48">
            <Image src={banner.image.url} alt={banner.image.alt} fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" />
          </div>
        )}
        <div className="flex flex-col gap-3 p-4 md:p-6">
          <h2 id="promo-naslov" className="text-xl font-bold text-foreground md:text-2xl">
            {banner.title}
          </h2>
          {banner.text.trim() !== "" && <p className="text-base text-foreground">{banner.text}</p>}
          {href !== null &&
            (href.startsWith("/") ? (
              <Link href={href} className={linkClasses}>
                {label}
              </Link>
            ) : (
              <a href={href} className={linkClasses} rel="noopener noreferrer">
                {label}
              </a>
            ))}
        </div>
      </div>
    </section>
  );
}
