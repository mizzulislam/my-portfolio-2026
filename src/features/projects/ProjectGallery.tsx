import { mediaUrl } from "../../lib/mediaUrl";
import { createContext, useContext, useRef, useState, type MouseEvent } from "react";
import { Expand } from "lucide-react";
import { ProjectImage } from "./ProjectImage";
import { Dialog } from "@/src/components/ui/dialog";
import { GalleryDialog } from "./GalleryDialog";
import type { ProjectGalleryData } from "./projectGalleryData";
import { getSafeImageUrl } from "@/src/lib/imageHelper";
import { isProjectVideo } from "./projectContent";
import { PortfolioVideo } from "@/src/components/ui/creative-ledger/PortfolioVideo";
import type { ProjectLanguage } from "./ProjectPage";

export { ProjectImage, prepareProjectCover } from "./ProjectImage";

export const ProjectGalleryContext = createContext<ProjectGalleryData | null>(null);

export function ProjectGallery({ measuring = false, images: rawImages, title, lang, compact = false, aboveDialog = false, initiallyOpen = false }: {
  images: string[];
  measuring?: boolean;
  title: string;
  lang: ProjectLanguage;
  compact?: boolean;
  aboveDialog?: boolean;
  initiallyOpen?: boolean;
}) {
  const images = rawImages.map(mediaUrl).filter(Boolean);
  const project = useContext(ProjectGalleryContext);
  const [selected, setSelected] = useState<string | null>(initiallyOpen ? images[0] : null);
  const opener = useRef<HTMLButtonElement>(null);
  const id = lang === "id";
  const label = (index: number) => `${title} · ${id ? "Gambar" : "Image"} ${index + 1}`;

  if (measuring) {
    return (
      <div className="grid gap-3 @sm:grid-cols-2 @3xl:grid-cols-3">
        {images.map((_, i) => <div key={i} className="aspect-video only:col-span-full" />)}
      </div>
    );
  }

  const media = project?.media ?? images.map(src => ({ src: getSafeImageUrl(src) }));
  const start = selected ? media.findIndex(item => item.src === getSafeImageUrl(selected.trim())) : -1;
  return (
    <Dialog open={start >= 0} onOpenChange={(open) => { if (!open) setSelected(null); }}>
      <div className="grid gap-3 @sm:grid-cols-2 @3xl:grid-cols-3">
        {(compact ? images.slice(0, 1) : images).map((url, i) => {
          const trigger = {
            "aria-label": `${id ? "Perbesar" : "Enlarge"} ${label(i)}`,
            "aria-haspopup": "dialog" as const,
            onClick: (event: MouseEvent<HTMLButtonElement>) => {
              opener.current = event.currentTarget;
              setSelected(url);
            },
          };
          const preview = isProjectVideo(url)
            ? <PortfolioVideo controls={compact} muted={!compact} preload="metadata" playsInline src={url} aria-label={title} className="size-full object-cover" />
            : <ProjectImage src={url} alt={label(i)} className={media.length === 1 ? "size-full object-contain" : "size-full object-cover"} />;
          const expand = <span className="project-gallery-expand glow-border-control">
            <span aria-hidden="true" className="glow-border-stroke" />
            <Expand size={16} />
          </span>;
          const frame = "relative aspect-video overflow-hidden rounded-lg border bg-muted only:col-span-full";
          return compact ? (
            <div key={i} className={frame}>
              {preview}
              <button type="button" {...trigger} className="project-gallery-trigger" data-video={isProjectVideo(url)}>
                {expand}
              </button>
            </div>
          ) : (
            <button key={i} type="button" {...trigger} className={`${frame} project-gallery-trigger`}>
              {preview}
              {expand}
            </button>
          );
        })}
      </div>
      {start >= 0 && (
        <GalleryDialog project={project} media={media} title={project?.title || title} lang={lang}
          start={start} elevated={compact || aboveDialog}
          restoreFocus={() => opener.current?.focus({ preventScroll: true })} />
      )}
    </Dialog>
  );
}
