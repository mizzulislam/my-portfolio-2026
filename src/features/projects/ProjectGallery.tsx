import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Expand, ImageOff, X } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/src/components/ui/dialog";
import { getSafeImageUrl } from "@/src/lib/imageHelper";
import type { ProjectLanguage } from "./ProjectPage";

export function ProjectImage({ src, alt, priority = false, className = "size-full object-cover", onUnavailable }: {
  src: string; alt: string; priority?: boolean; className?: string; onUnavailable?: () => void;
}) {
  // Keep existing WebP covers on their cached URL. For other proxy images,
  // try a screen-sized WebP first, then the original rendition and source.
  const safe = getSafeImageUrl(src);
  const sources = safe === src ? [safe] : [safe, src];
  if (safe.startsWith("https://wsrv.nl/?url=") && !safe.includes("&") && !/\.webp$/i.test(safe)) {
    sources.unshift(safe + "&w=1280&output=webp");
  }
  const [retry, setRetry] = useState({ url: "", index: 0 });
  const index = retry.url === src ? retry.index : 0;
  const source = sources[index];
  const [failed, setFailed] = useState("");
  if (!src || src === failed) return (
    <span role="img" aria-label={alt} className="grid size-full place-items-center bg-muted text-muted-foreground"><ImageOff /></span>
  );
  return <img alt={alt} src={source} referrerPolicy="no-referrer" onError={() => {
    if (index < sources.length - 1) setRetry({ url: src, index: index + 1 });
    else {
      setFailed(src);
      onUnavailable?.();
    }
  }} fetchPriority={priority ? "high" : "auto"} loading={priority ? "eager" : "lazy"}
    decoding="async" className={className} />;
}

export function ProjectGallery({ images, title, lang, compact = false, initiallyOpen = false }: {
  images: string[];
  title: string;
  lang: ProjectLanguage;
  compact?: boolean;
  initiallyOpen?: boolean;
}) {
  const [active, setActive] = useState<number | null>(initiallyOpen ? 0 : null);
  const opener = useRef<HTMLButtonElement>(null);
  const id = lang === "id";
  const show = (offset: number) => setActive((current) => ((current ?? 0) + offset + images.length) % images.length);
  const label = (index: number) => `${title} · ${id ? "Gambar" : "Image"} ${index + 1}`;

  return (
    <Dialog open={active !== null} onOpenChange={(open) => { if (!open) setActive(null); }}>
      <div className="grid gap-3 @sm:grid-cols-2 @3xl:grid-cols-3">
        {(compact ? images.slice(0, 1) : images).map((url, i) => (
          compact ? (
            <div
              key={i}
              className="group relative aspect-video overflow-hidden rounded-lg border bg-muted only:col-span-full"
            >
              <ProjectImage
                src={url}
                alt={label(i)}
                className={`${images.length === 1 ? "size-full object-contain" : "size-full object-cover"} pointer-events-none select-none`}
              />
              <button
                ref={opener}
                type="button"
                aria-label={`${id ? "Perbesar" : "Enlarge"} ${label(i)}`}
                onClick={(event) => {
                  opener.current = event.currentTarget;
                  setActive(i);
                }}
                className="absolute right-2 bottom-2 z-10 grid size-8 cursor-zoom-in place-items-center rounded-full border border-input bg-card/95 text-card-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <Expand size={14} />
              </button>
            </div>
          ) : (
            <button key={i} type="button" aria-label={`${id ? "Perbesar" : "Enlarge"} ${label(i)}`}
              onClick={(event) => { opener.current = event.currentTarget; setActive(i); }}
              className="group relative aspect-video cursor-zoom-in overflow-hidden rounded-lg border bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring only:col-span-full">
              <ProjectImage src={url} alt={label(i)} className={images.length === 1 ? "size-full object-contain" : "size-full object-cover"} />
              <span className="absolute right-2 bottom-2 grid size-9 place-items-center rounded-full border border-input bg-card text-card-foreground shadow-xs transition-colors group-hover:bg-accent group-hover:text-accent-foreground"><Expand size={16} /></span>
            </button>
          )
        ))}
      </div>
      <DialogContent aria-describedby={undefined} onCloseAutoFocus={(e) => { e.preventDefault(); opener.current?.focus(); }}
        overlayClassName={compact ? "z-[1010]" : undefined}
        className={`max-w-6xl gap-3 bg-card sm:p-4 ${compact ? "z-[1011]" : ""}`}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") show(-1);
          if (event.key === "ArrowRight") show(1);
        }}>
        <div className="flex items-center gap-2">
          <DialogTitle className="flex-1 truncate">{title}</DialogTitle>
          <DialogClose asChild><Button size="icon" variant="outline" className="size-11" aria-label={id ? "Tutup" : "Close"}><X /></Button></DialogClose>
        </div>
        {active !== null && (
          <>
            <ProjectImage key={active} priority className="max-h-[60dvh] w-full object-contain" src={images[active]} alt={label(active)} />
            {images.length > 1 && (
              <div className="flex items-center justify-center gap-4">
                <Button variant="outline" size="icon" className="size-11" onClick={() => show(-1)} aria-label={id ? "Gambar sebelumnya" : "Previous image"}><ArrowLeft /></Button>
                <span role="status" className="text-sm tabular-nums">{active + 1} / {images.length}</span>
                <Button variant="outline" size="icon" className="size-11" onClick={() => show(1)} aria-label={id ? "Gambar berikutnya" : "Next image"}><ArrowRight /></Button>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
