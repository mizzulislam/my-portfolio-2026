import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, Film, Images, Info, Play, X } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { DialogClose, DialogContent, DialogTitle } from "@/src/components/ui/dialog";
import { ProjectImage } from "./ProjectImage";
import { PortfolioVideo } from "@/src/components/ui/creative-ledger/PortfolioVideo";
import { isProjectVideo } from "./projectContent";
import type { GalleryMedia, ProjectGalleryData } from "./projectGalleryData";
import type { ProjectLanguage } from "./ProjectPage";
import "./projectGallery.css";

type Props = {
  project: ProjectGalleryData | null;
  media: GalleryMedia[];
  title: string;
  lang: ProjectLanguage;
  start: number;
  elevated: boolean;
  restoreFocus: () => void;
};

const glow = <span aria-hidden="true" className="glow-border-stroke" />;
const control = "gallery-control glow-border-control";
const number = (n: number) => String(n).padStart(2, "0");

// Keep a continuous track across the last/first boundary. Only the visible
// media move, without uploading a second set of image textures to a canvas.
function useGalleryTrack(position: number) {
  const track = useRef<HTMLDivElement>(null);
  const last = useRef(position);
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    const delta = position - last.current;
    last.current = position;
    const el = track.current;
    if (!el || !delta || reduced) return;
    const timing = { duration: 560, easing: "cubic-bezier(.33,0,.16,1)" };
    const slide = el.animate([
      { transform: `translateX(${delta * 100}%)` },
      { transform: "translateX(0)" },
    ], timing);
    // Echo the original convex CRT transition, returning to flat edges at rest.
    const curve = Array.from(el.querySelectorAll("figure"), card => card.animate([
      { borderRadius: "0", scale: "1" },
      { borderRadius: "26% / 20%", scale: ".96", offset: .32 },
      { borderRadius: "26% / 20%", scale: ".96", offset: .65 },
      { borderRadius: "0", scale: "1" },
    ], timing));
    return () => {
      slide.cancel();
      curve.forEach(animation => animation.cancel());
    };
  }, [position, reduced]);
  return track;
}

export function GalleryDialog({ project, media, title, lang, start, elevated, restoreFocus }: Props) {
  const id = lang === "id";
  const [position, setPosition] = useState(start);
  const [showInfo, setShowInfo] = useState(false);
  const track = useGalleryTrack(position);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const count = media.length;
  const multiple = count > 1;
  const wrap = (n: number) => ((n % count) + count) % count;
  const active = wrap(position);
  const current = media[active];
  const video = isProjectVideo(current.src);
  const description = current.caption || project?.description;
  const live = project?.liveUrl?.trim();
  const detailLabel = project?.copy?.detail ?? (id ? "Detail proyek" : "Project details");
  const liveLabel = project?.copy?.view ?? (id ? "Lihat proyek" : "View project");
  const prevLabel = id ? "Media sebelumnya" : "Previous media";
  const nextLabel = id ? "Media berikutnya" : "Next media";
  const label = (i: number) => media[i].caption || `${title} · Media ${i + 1}`;
  const move = (step: number) => setPosition(n => n + step);
  const endSwipe = (event: PointerEvent) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.2) move(dx < 0 ? 1 : -1);
  };

  // The old five shortcuts now point to media in this project, with no
  // repeated shortcuts for short galleries.
  const slots = Math.min(count, 5);
  const shortcuts = Array.from({ length: slots }, (_, i) =>
    count === 2 ? i - active : i - Math.floor((slots - 1) / 2));

  return (
    <DialogContent lang={lang} data-lenis-prevent data-multiple={multiple}
      aria-describedby={undefined}
      onCloseAutoFocus={event => { event.preventDefault(); restoreFocus(); }}
      overlayClassName={elevated ? "z-[1010]" : undefined}
      className={`project-gallery gap-0 overflow-hidden bg-card p-0 text-card-foreground sm:p-0 ${elevated ? "z-[1011]" : ""}`}
      onPointerDown={event => event.stopPropagation()}
      onKeyDown={event => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.stopPropagation();
        if (!multiple || event.target instanceof HTMLVideoElement || event.altKey || event.metaKey || event.ctrlKey) return;
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }}>
      <header className="gallery-header">
        <div className="min-w-0 flex-1">
          <p className="gallery-category">{project?.category || (id ? "Galeri proyek" : "Project gallery")}</p>
          <DialogTitle className="gallery-title">{title}</DialogTitle>
        </div>
        {(project?.description || media.some(item => item.caption)) && (
          <button type="button" className={control} aria-label={id ? "Informasi proyek" : "Project information"}
            aria-pressed={showInfo} disabled={!description} onClick={() => setShowInfo(v => !v)}>
            {glow}<Info />
          </button>
        )}
        <DialogClose className={control} aria-label={id ? "Tutup galeri" : "Close gallery"}>
          {glow}<X />
        </DialogClose>
      </header>
      <div className="gallery-stage" role="group" aria-label={id ? "Galeri proyek" : "Project gallery"}
        onPointerDown={event => {
          if (!multiple || !event.isPrimary || event.button !== 0 || (event.target as Element).closest("video, button")) return;
          swipe.current = { x: event.clientX, y: event.clientY };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerCancel={() => { swipe.current = null; }}
        onPointerUp={endSwipe}>
        <div ref={track} className="gallery-track">
          {(multiple ? [-2, -1, 0, 1, 2] : [0]).map(offset => {
            const index = wrap(position + offset);
            const { src } = media[index];
            const center = offset === 0;
            return (
              <div className="gallery-slide" key={position + offset} aria-hidden={!center}
                data-side={offset < 0 ? "left" : offset > 0 ? "right" : "center"}
                style={{ transform: `translateX(${offset * 100}%)` }}>
                <figure className={center ? "gallery-main" : "gallery-preview"} data-info={center && showInfo}>
                  {isProjectVideo(src) ? (
                    <PortfolioVideo key={center ? "player" : "preview"} controls={center} muted={!center} playsInline
                      active={center}
                      preload="metadata" src={src} aria-label={label(index)} />
                  ) : (
                    <ProjectImage priority={center} src={src} alt={center ? label(index) : ""} className="gallery-photo" />
                  )}
                  {center && description && (
                    <figcaption className="gallery-caption">
                      <p>{description}</p>
                    </figcaption>
                  )}
                </figure>
                {Math.abs(offset) === 1 && (
                  <button type="button" className="gallery-peek" tabIndex={-1} aria-label={offset < 0 ? prevLabel : nextLabel}
                    onPointerDown={event => event.preventDefault()} onClick={() => move(offset)} />
                )}
              </div>
            );
          })}
        </div>
      </div>
      <footer className="gallery-footer">
        <div className="gallery-count" role="status" aria-atomic="true">
          {video ? <Film aria-hidden="true" /> : <Images aria-hidden="true" />}
          <span className="sr-only">Media </span>
          <strong>{number(active + 1)}</strong> / {number(count)}
        </div>
        {multiple && (
          <nav className="gallery-nav" aria-label={id ? "Navigasi galeri" : "Gallery navigation"}>
            <button type="button" className={control} onClick={() => move(-1)} aria-label={prevLabel}>
              {glow}<ArrowLeft />
            </button>
            {shortcuts.map(offset => {
              const i = wrap(position + offset);
              const item = media[i];
              return (
                <button key={i} type="button" className="gallery-thumb glow-border-control"
                  data-distant={Math.abs(offset) > 1} aria-label={label(i)} aria-current={i === active ? "true" : undefined}
                  onClick={() => move(offset)}>
                  {glow}
                  {isProjectVideo(item.src) ? <Play size={16} /> : <ProjectImage src={item.src} alt="" />}
                </button>
              );
            })}
            <button type="button" className={control} onClick={() => move(1)} aria-label={nextLabel}>
              {glow}<ArrowRight />
            </button>
          </nav>
        )}
        <div className="gallery-actions">
          {project?.detailId && detailLabel && (
            <Link to={`/project/${project.detailId}`} className={control}>
              {glow}{detailLabel}<ArrowUpRight />
            </Link>
          )}
          {live && live !== "#" && liveLabel && (
            <a className={control} href={live} target="_blank" rel="noopener noreferrer">
              {glow}{liveLabel}<ArrowUpRight />
            </a>
          )}
        </div>
      </footer>
    </DialogContent>
  );
}
