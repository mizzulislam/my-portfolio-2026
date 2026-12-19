import React, { useState, useEffect } from "react";
import { sectionPreloadEnabled, useSectionPreload } from "../../../hooks/useSectionPreload";
import { landingImage } from "../../../lib/landingMedia";
import { cn } from "@/src/lib/utils";

interface AssetImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  fallback?: React.ReactNode;
  defer?: boolean;
  original?: boolean;
}

export function SectionImage({ src, srcSet, alt, loading, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) {
  const ref = React.useRef<HTMLImageElement>(null);
  const ready = useSectionPreload(ref);
  return (
    <img
      ref={ref}
      alt={ready ? alt : ""}
      src={ready ? src : undefined}
      srcSet={ready ? srcSet : undefined}
      decoding="async"
      loading={sectionPreloadEnabled ? "eager" : loading}
      {...props}
    />
  );
}

/**
 * Renders an asset from `public/assets/creative-ledger/...` with a graceful
 * fallback if the user hasn't placed the generated image file yet.
 */
export function AssetImage({
  src,
  alt = "",
  fallback = null,
  defer = false,
  original = false,
  className,
  ...props
}: AssetImageProps) {
  const [failed, setFailed] = useState(false);
  const [retryOriginal, setRetryOriginal] = useState(false);

  useEffect(() => {
    setFailed(false);
    setRetryOriginal(false);
  }, [src]);

  if (failed || !src) {
    return <>{fallback}</>;
  }

  const Image = defer ? SectionImage : "img";
  const source = original || retryOriginal || props.srcSet ? src : landingImage(src);
  return (
    <Image
      src={source}
      decoding="async"
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => source === src ? setFailed(true) : setRetryOriginal(true)}
      className={cn(className)}
      {...props}
    />
  );
}
