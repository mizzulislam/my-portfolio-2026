import { useState } from "react";
import { ImageOff } from "lucide-react";
import { getSafeImageUrl } from "@/src/lib/imageHelper";
import { isProjectVideo } from "./projectContent";
import { isMediaCarouselValue, parseMediaList } from "@/src/lib/mediaCarousel";
import { getMediaPresentationStyle, parseMediaPresentation, splitMediaUrlHash } from "@/src/lib/mediaFragments";
import { AssetImage } from "@/src/components/ui/creative-ledger/AssetImage";
import { PortfolioVideo } from "@/src/components/ui/creative-ledger/PortfolioVideo";

function imageSources(src: string, priority: boolean) {
  // Request a smaller thumbnail while keeping the full image for the lightbox.
  const safe = getSafeImageUrl(src);
  const { cleanUrl, posX, posY, zoom } = parseMediaPresentation(safe);
  const sources = cleanUrl === src ? [cleanUrl] : [cleanUrl, src];
  const { baseUrl } = splitMediaUrlHash(safe);
  if (!priority && baseUrl.startsWith("https://wsrv.nl/?url=") && !baseUrl.includes("&")) {
    sources.unshift(baseUrl + "&w=960&output=webp");
  }
  return {
    sources,
    style: getMediaPresentationStyle(safe),
    cleanSrc: cleanUrl,
    hasCustomFraming: posX !== 50 || posY !== 50 || zoom > 1.005,
  };
}

// Only prefetch the small preview that the compact folder actually displays.
export function prepareProjectCover(src?: string) {
  const first = parseMediaList(src)[0];
  if (!first || isProjectVideo(first)) return;
  const preview = imageSources(first, false)[0];
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (preview === first || connection?.saveData) return;
  const image = new Image();
  image.referrerPolicy = "no-referrer";
  image.fetchPriority = "low";
  image.src = preview;
  void image.decode?.().catch(() => {});
}

export function ProjectImage({ src, alt, priority = false, className = "size-full object-cover", onUnavailable }: {
  src: string; alt: string; priority?: boolean; className?: string; onUnavailable?: () => void;
}) {
  const { sources, style } = imageSources(src, priority);
  const [retry, setRetry] = useState({ url: "", index: 0 });
  const index = retry.url === src ? retry.index : 0;
  const source = sources[index];
  const [failed, setFailed] = useState("");
  if (!src || src === failed) return (
    <span role="img" aria-label={alt} className="grid size-full place-items-center bg-muted text-muted-foreground"><ImageOff /></span>
  );
  if (isMediaCarouselValue(src)) {
    return <AssetImage src={src} alt={alt} className={className} />;
  }
  if (isProjectVideo(src)) {
    return (
      <PortfolioVideo
        src={src}
        muted
        loop
        autoPlay
        playsInline
        preload="metadata"
        aria-label={alt || undefined}
        className={className}
      />
    );
  }
  return <img alt={alt} src={source} style={style} draggable={false} referrerPolicy="no-referrer" onError={() => {
    if (index < sources.length - 1) setRetry({ url: src, index: index + 1 });
    else {
      setFailed(src);
      onUnavailable?.();
    }
  }} fetchPriority={priority ? "high" : "auto"} loading={priority ? "eager" : "lazy"}
    decoding="async" className={className} />;
}
