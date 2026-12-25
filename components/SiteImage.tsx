"use client";

import Image, { type ImageProps } from "next/image";
import { useImagesUnoptimized } from "@/context/ImageOptimizationContext";

/**
 * The shop's only `next/image` (ESLint forbids the direct import elsewhere). It skips the optimizer
 * while the pre-launch protection is on (see ImageOptimizationContext), and is `next/image`
 * otherwise.
 */
export default function SiteImage(props: ImageProps) {
  const unoptimized = useImagesUnoptimized();
  return <Image {...props} unoptimized={props.unoptimized || unoptimized} />;
}
