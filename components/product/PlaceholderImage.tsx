import {
  BrickWall,
  Droplets,
  Grid3x3,
  Hammer,
  Layers,
  Package,
  PaintBucket,
  PanelsTopLeft,
  Plug,
  Shovel,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { CategoryIcon } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

const CATEGORY_ICON_COMPONENTS: Record<CategoryIcon, LucideIcon> = {
  cement: BrickWall,
  tile: Grid3x3,
  insulation: Layers,
  paint: PaintBucket,
  waterproofing: Droplets,
  drywall: PanelsTopLeft,
  plumbing: Wrench,
  electrical: Plug,
  tools: Hammer,
  garden: Shovel,
};

interface PlaceholderImageProps {
  /**
   * Accessible name, normally the product's full name (FR-139). Empty when nearby text already
   * names the item: the placeholder is then hidden from assistive technology.
   */
  label: string;
  /** The category's icon; a neutral package icon when unknown. */
  icon?: CategoryIcon;
  className?: string;
}

/** The consistent stand-in for a product without a photo (FR-014). Fills its parent box. */
export default function PlaceholderImage({ label, icon, className }: PlaceholderImageProps) {
  const Icon = icon ? CATEGORY_ICON_COMPONENTS[icon] : Package;
  return (
    <div
      {...(label === "" ? { "aria-hidden": true } : { role: "img", "aria-label": label })}
      className={cn("flex h-full w-full items-center justify-center bg-muted", className)}>
      <Icon className="h-1/3 max-h-16 w-1/3 max-w-16 text-muted-foreground" aria-hidden="true" strokeWidth={1.5} />
    </div>
  );
}
