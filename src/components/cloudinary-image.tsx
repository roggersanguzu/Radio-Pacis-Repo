"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { optimizedCloudinaryUrl } from "@/lib/media-url";

type Props = Omit<ImageProps, "src"> & { src?: string | null; transformationWidth?: number; blankOnError?: boolean };

export function CloudinaryImage({ src, alt, transformationWidth = 1400, blankOnError = true, onError, ...props }: Props) {
  const [failed, setFailed] = useState(false);
  if (!src || (failed && blankOnError)) return null;
  return <Image {...props} alt={alt} src={optimizedCloudinaryUrl(src, transformationWidth)} onError={event => { setFailed(true); onError?.(event); }} />;
}
