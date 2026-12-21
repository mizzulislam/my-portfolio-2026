import { useState } from "react";
import { ImageOff } from "lucide-react";
import { getSafeImageUrl } from "@/src/lib/imageHelper";
import { isProjectVideo } from "./projectContent";

function imageSources(src: string, priority: boolean) {
  // Request a smaller thumbnail while keeping the full image for the lightbox.
  const safe = getSafeImageUrl(src);
  const sources = safe === src ? [safe] : [safe, src];
  if (!priority && safe.startsWith("https://wsrv.nl/?url=") && !safe.includes("&")) {
    sources.unshift(safe + "&w=960&output=webp");
  }
  return sources;
}

// Only prefetch the small preview that the compact folder actually displays.
export function prepareProjectCover(src?: string) {
  if (!src || isProjectVideo(src)) return;
  const preview = imageSources(src, false)[0];
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (preview === src || connection?.saveData) return;
  const image = new Image();
  image.referrerPolicy = "no-referrer";
  image.fetchPriority = "low";
  image.src = preview;
  void image.decode?.().catch(() => {});
}

export function ProjectImage({ src, alt, priority = false, className = "size-full object-cover", onUnavailable }: {
  src: string; alt: string; priority?: boolean; className?: string; onUnavailable?: () => void;
}) {
  const sources = imageSources(src, priority);
  const [retry, setRetry] = useState({ url: "", index: 0 });
  const index = retry.url === src ? retry.index : 0;
  const source = sources[index];
  const [failed, setFailed] = useState("");
  if (!src || src === failed) return (
    <span role="img" aria-label={alt} className="grid size-full place-items-center bg-muted text-muted-foreground"><ImageOff /></span>
  );
  return <img alt={alt} src={source} draggable={false} referrerPolicy="no-referrer" onError={() => {
    if (index < sources.length - 1) setRetry({ url: src, index: index + 1 });
    else {
      setFailed(src);
      onUnavailable?.();
    }
  }} fetchPriority={priority ? "high" : "auto"} loading={priority ? "eager" : "lazy"}
    decoding="async" className={className} />;
}
