import Image from "@/components/SiteImage";
import type { CatalogImage, CategoryIcon } from "@/lib/catalog/types";
import PlaceholderImage from "./PlaceholderImage";

/** FR-139: an empty alt text falls back to the full name, ", slika N" for the further images. */
const altText = (image: CatalogImage, name: string, index: number): string =>
  image.alt.trim() !== "" ? image.alt : index === 0 ? name : `${name}, slika ${index + 1}`;

/**
 * The main product image, or the category placeholder without a photo (FR-014). `contain`, so a
 * package photo is never cropped. It is the page's largest element, so it loads first.
 */
export function ProductMainImage({ images, name, icon }: { images: CatalogImage[]; name: string; icon?: CategoryIcon }) {
  const image = images[0];
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-border bg-card">
      {image ? (
        <Image
          src={image.url}
          alt={altText(image, name, 0)}
          fill
          sizes="(min-width: 1280px) 720px, (min-width: 1024px) 55vw, 100vw"
          loading="eager"
          fetchPriority="high"
          className="object-contain"
        />
      ) : (
        <PlaceholderImage label={name} icon={icon} />
      )}
    </div>
  );
}

/**
 * The further images, listed as plain pictures (FR-021). Thumbnails that switch the main image are
 * FR-023 (Phase 13), so these are deliberately not buttons. Renders nothing for one image or none.
 */
export function ProductExtraImages({ images, name }: { images: CatalogImage[]; name: string }) {
  const extra = images.slice(1);
  if (extra.length === 0) return null;
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Još fotografija">
      {extra.map((image, index) => (
        <li key={`${image.url}-${index}`} className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-card">
          <Image
            src={image.url}
            alt={altText(image, name, index + 1)}
            fill
            sizes="(min-width: 1024px) 240px, 50vw"
            loading="lazy"
            className="object-contain"
          />
        </li>
      ))}
    </ul>
  );
}
