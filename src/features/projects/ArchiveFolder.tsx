import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Link } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Copy, GripHorizontal, LayoutGrid, RotateCcw } from "lucide-react";
import { AnimatePresence, animate, motion, useDragControls, useMotionValue, useReducedMotion } from "motion/react";
import { MOTION_DURATIONS, MOTION_SPRINGS } from "../../lib/motion-tokens";
import type { NormalizedProject } from "./usePortfolioProjects";
import { ProjectGallery } from "./ProjectGallery";
import { isProjectVideo } from "./projectContent";
import { archiveArt, clipArt, sealArt } from "./archiveArt";

export type Paper = "summary" | "notes" | "cover";

type Props = {
  projects: NormalizedProject[];
  index: number;
  assetNumber: string;
  total: string;
  color: string;
  light: boolean;
  lang: "id" | "en";
  paper: Paper;
  onChange: (index: number) => void;
  onClose: () => void;
  onRestore: () => void;
};

function Sheet({ kind, desk, order, raise, reset, label, children }: {
  kind: Paper;
  desk: RefObject<HTMLDivElement | null>;
  order: Paper[];
  raise: (paper: Paper) => void;
  reset: number;
  label: string;
  children: ReactNode;
}) {
  const controls = useDragControls();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    const options = reduced ? { duration: 0 } : MOTION_SPRINGS.smooth;
    const horizontal = animate(x, 0, options);
    const vertical = animate(y, 0, options);
    return () => { horizontal.stop(); vertical.stop(); };
  }, [x, y, reset, reduced]);

  useEffect(() => {
    const observer = new ResizeObserver(() => { x.jump(0); y.jump(0); });
    if (desk.current) observer.observe(desk.current);
    return () => observer.disconnect();
  }, [desk, x, y]);

  return (
    <motion.div data-paper={kind} className="file-sheet" role="group" aria-label={label}
      style={{ x, y, zIndex: order.indexOf(kind) + 1 }}
      drag dragControls={controls} dragListener={false} dragConstraints={desk}
      dragElastic={0} dragMomentum={false} whileDrag={{ cursor: "grabbing", scale: reduced ? 1 : 1.015 }}
      onFocusCapture={() => raise(kind)}
      onPointerDown={(event) => {
        raise(kind);
        const target = event.target as HTMLElement;
        if (event.button !== 0 || target.closest("a, button:not(.file-grip), video")) return;
        if (event.pointerType === "mouse" || target.closest(".file-grip")) controls.start(event);
      }}>
      <button type="button" className="file-grip" onClick={() => raise(kind)}
        aria-label={label} aria-pressed={order.at(-1) === kind}>
        <GripHorizontal aria-hidden="true" size={18} />
      </button>
      {children}
    </motion.div>
  );
}

const stacked: Paper[] = ["summary", "notes", "cover"];

function FolderDesk({ project, assetNumber, total, lang, paper, spread, reset }: Pick<Props, "lang" | "paper" | "assetNumber" | "total"> & {
  project: NormalizedProject; spread: boolean; reset: number;
}) {
  const desk = useRef<HTMLDivElement>(null);
  const id = lang === "id";
  const [order, setOrder] = useState<Paper[]>(paper === "notes" ? ["summary", "cover", "notes"] : stacked);
  const reduced = useReducedMotion();
  const images = [...new Set(project.gallery.filter((url) => !isProjectVideo(url)))];
  if (!images.length && project.image && !isProjectVideo(project.image)) images.push(project.image);
  const raise = (kind: Paper) => setOrder((current) => current.at(-1) === kind ? current : [...current.filter((p) => p !== kind), kind]);
  const lastReset = useRef(reset);
  useEffect(() => {
    if (lastReset.current !== reset) setOrder(stacked);
    lastReset.current = reset;
  }, [reset]);
  const sheet = { desk, order, raise, reset };
  const notesTitle = project.details.length ? id ? "Hasil utama" : "Key outcomes" : id ? "Identitas proyek" : "Project record";

  return (
    <motion.div ref={desk} className="file-desk" data-spread={spread}
      initial={reduced ? false : { rotate: 57, y: "78%", scale: 0.8, opacity: 0 }}
      animate={{ rotate: 0, y: "0%", scale: 1, opacity: 1 }}
      exit={reduced ? { opacity: 0 } : { y: "24%", rotate: -8, opacity: 0 }}
      transition={reduced ? { duration: 0 } : MOTION_SPRINGS.gentle}>
      <div className="file-emboss" aria-hidden="true">
        <img alt="" src="/assets/creative-ledger/brand/dark-mode-logo.svg" />
        <span>{assetNumber} / {total}</span>
      </div>
      <Sheet {...sheet} kind="summary" label={id ? "Ringkasan proyek" : "Project summary"}>
        <span className="file-code">{assetNumber} / A</span>
        <h3>{id ? "Ringkasan" : "Overview"}</h3>
        <div className="file-category">{project.category}</div>
        <p>{project.desc || project.title}</p>
        {project.link && project.link !== "#" && (
          <a className="file-link" target="_blank" rel="noopener noreferrer" href={project.link}>
            {project.link.includes("github.com/") ? "GitHub" : id ? "Kunjungi proyek" : "Visit project"}<ArrowUpRight size={16} />
          </a>
        )}
        <span aria-hidden="true" className="file-seal">
          {sealArt && <img alt="" className="file-ink" src={sealArt} />}
          <img alt="" src="/assets/creative-ledger/brand/light-mode-logo.svg" />
        </span>
      </Sheet>
      <Sheet {...sheet} kind="notes" label={notesTitle}>
        <span className="file-code">{assetNumber} / B</span>
        <h3>{notesTitle}</h3>
        <ol>{(project.details.length ? project.details : [project.title, project.category]).map((item, n) => <li key={n}>{item}</li>)}</ol>
      </Sheet>
      <Sheet {...sheet} kind="cover" label={id ? "Pratinjau proyek" : "Project preview"}>
        <div className="file-ticket">
          <h3>{images.length ? id ? "Galeri" : "Gallery" : id ? "Proyek" : "Project"}</h3>
          {images.length ? (
            <ProjectGallery images={images} title={project.title} lang={lang} compact initiallyOpen={paper === "cover"} />
          ) : isProjectVideo(project.image) ? (
            <video controls preload="metadata" playsInline src={project.image} aria-label={project.title} />
          ) : <p>{project.shortTitle}</p>}
          <span className="file-ticket-id">{assetNumber} / C</span>
        </div>
        {clipArt ? <img className="file-clip" src={clipArt} alt="" /> : <svg className="file-clip" viewBox="0 0 32 78" fill="none" aria-hidden="true">
          <path d="M23 28V12C23 -1 4 -1 4 12V60C4 79 30 79 30 60V19C30 8 13 8 13 19V58C13 64 22 64 22 58V22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>}
      </Sheet>
    </motion.div>
  );
}

export function ArchiveFolder({ projects, index, assetNumber, total, color, light, lang, paper, onChange, onClose, onRestore }: Props) {
  const id = lang === "id";
  const [spread, setSpread] = useState(false);
  const [reset, setReset] = useState(0);
  const project = projects[index];
  const previous = (index + projects.length - 1) % projects.length;
  const next = (index + 1) % projects.length;
  const heading = id ? "Arsip proyek" : "Project archive";
  const arrangeLabel = spread ? (id ? "Tumpuk dokumen" : "Stack papers") : (id ? "Rapikan dokumen" : "Arrange papers");
  const resetLabel = id ? "Atur ulang posisi" : "Reset positions";
  return (
    <Dialog.Root defaultOpen onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1000] bg-background/40" />
        <Dialog.Content data-lenis-prevent data-glow-theme={light ? "light" : "dark"} style={archiveArt}
          className="project-archive archive-reader" onCloseAutoFocus={(e) => { e.preventDefault(); onRestore(); }}>
          <div className="file-content" data-folder={color}>
            <div className="file-toolbar">
              <nav className="file-breadcrumb" aria-label={id ? "Jejak navigasi" : "Breadcrumb"}>
                <ol>
                  <li>
                    <a href="#my-projects" onClick={(event) => { event.preventDefault(); onClose(); }}>
                      <ArrowLeft size={14} aria-hidden="true" />{heading}
                    </a>
                  </li>
                  <li aria-current="page">
                    <span aria-hidden="true">/</span>
                    {id ? "Map" : "Folder"} {assetNumber}
                  </li>
                </ol>
              </nav>
              <div className="file-tools">
                <button type="button" aria-label={resetLabel} title={resetLabel}
                  onClick={() => setReset((n) => n + 1)}><RotateCcw size={16} /></button>
                <button type="button" aria-label={arrangeLabel} title={arrangeLabel}
                  onClick={() => { setSpread(!spread); setReset((n) => n + 1); }}>
                  {spread ? <Copy size={16} /> : <LayoutGrid size={16} />}
                </button>
              </div>
            </div>
            <header className="file-heading">
              <Dialog.Title aria-live="polite">{project.shortTitle}</Dialog.Title>
              <div className="file-info">
                <Dialog.Description>
                  {id ? "Geser dokumen atau atur susunannya." : "Drag or arrange the papers."}
                </Dialog.Description>
                {project.isDbProject ? (
                  <Link className="file-detail" to={`/project/${project.id}`}>
                    {id ? "Detail proyek" : "Project details"} <ArrowUpRight size={14} />
                  </Link>
                ) : project.link && project.link !== "#" ? (
                  <a className="file-detail" href={project.link} target="_blank" rel="noopener noreferrer">
                    {id ? "Kunjungi proyek" : "Visit project"} <ArrowUpRight size={14} />
                  </a>
                ) : null}
              </div>
            </header>
            <div className="file-stage">
              <AnimatePresence mode="wait" initial>
                <FolderDesk key={project.id} project={project} lang={lang} assetNumber={assetNumber} total={total} paper={paper}
                  spread={spread} reset={reset} />
              </AnimatePresence>
              {projects.length > 1 && (
                <nav aria-label={id ? "Pindah proyek" : "Switch project"} className="file-neighbours">
                  <button onClick={() => onChange(previous)} aria-label={id ? "Proyek sebelumnya" : "Previous project"}>
                    <ChevronLeft size={16} /><span>{projects[previous].shortTitle}</span>
                  </button>
                  <button onClick={() => onChange(next)} aria-label={id ? "Proyek berikutnya" : "Next project"}>
                    <span>{projects[next].shortTitle}</span><ChevronRight size={16} />
                  </button>
                </nav>
              )}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
