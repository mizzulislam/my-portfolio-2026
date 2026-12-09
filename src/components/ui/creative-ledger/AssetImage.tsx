import React, { useState, useEffect } from "react";
import { cn } from "@/src/lib/utils";

interface AssetImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  fallback?: React.ReactNode;
}

/**
 * Renders an asset from `public/assets/creative-ledger/...` with a graceful
 * fallback if the user hasn't placed the generated image file yet.
 */
export function AssetImage({
  src,
  alt = "",
  fallback = null,
  className,
  ...props
}: AssetImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn(className)}
      {...props}
    />
  );
}
