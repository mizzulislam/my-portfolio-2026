import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Link } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRight, Copy, LayoutGrid, RotateCcw } from "lucide-react";
import { AnimatePresence, animate, motion, useDragControls, useMotionValue, useReducedMotion } from "motion/react";
import { MOTION_SPRINGS } from "../../lib/motion-tokens";
import { Tooltip } from "../../components/ui/Tooltip";
import { OverlayScrollbar } from "../../components/layout/OverlayScrollbar";
import { SmartEdgePanel } from "../../components/layout/SmartEdgePanel";
import type { NormalizedProject } from "./usePortfolioProjects";
import { ProjectGallery } from "./ProjectGallery";
import { isProjectVideo } from "./projectContent";
import { archiveArt, clipArt, sealArt } from "./archiveArt";

export type Paper = "summary" | "notes" | "cover";

type Props = {
  projects: NormalizedProject[];
  index: number;
  assetNumber: string;
  color: string;
  prevColor: string;
  nextColor: string;
  light: boolean;
  setIsDark?: (dark: boolean) => void;
  lang: "id" | "en";
  setLang?: (lang: "id" | "en") => void;
  isMusicPlaying?: boolean;
  toggleMusic?: () => void;
  contactLabel?: string;
  paper: Paper;
  onChange: (index: number) => void;
  onNavigateContact?: () => void;
  onClose: () => void;
  onRestore: () => void;
};

function Sheet({ kind, desk, order, raise, reset, onDirty, label, children }: {
  kind: Paper;
  desk: RefObject<HTMLDivElement | null>;
  order: Paper[];
  raise: (paper: Paper) => void;
  reset: number;
  onDirty: () => void;
  label: string;
  children: ReactNode;
}) {
  const controls = useDragControls();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const reduced = useReducedMotion();
  const isTop = order.at(-1) === kind;

  useEffect(() => {
    if (reset === 0) return;
    if (reduced) {
      x.jump(0);
      y.jump(0);
      return;
    }
    const options = { ...MOTION_SPRINGS.snappy, restDelta: 0.5, restSpeed: 8 };
    let cancelled = false;
    const horizontal = animate(x, 0, options);
    const vertical = animate(y, 0, options);
    Promise.all([horizontal.finished, vertical.finished]).then(() => {
      if (!cancelled) {
        x.jump(0);
        y.jump(0);
      }
    });
    return () => {
      cancelled = true;
      horizontal.stop();
      vertical.stop();
    };
  }, [x, y, reset, reduced]);

  useEffect(() => {
    const observer = new ResizeObserver(() => { x.jump(0); y.jump(0); });
    if (desk.current) observer.observe(desk.current);
    return () => observer.disconnect();
  }, [desk, x, y]);

  return (
    <motion.div
      data-paper={kind}
      data-top={isTop}
      className="file-sheet"
      role="group"
      tabIndex={0}
      aria-label={label}
      layout
      transition={{ layout: reduced ? { duration: 0 } : MOTION_SPRINGS.smooth }}
      style={{ x, y, zIndex: order.indexOf(kind) + 1 }}
      drag
      dragControls={controls}
      dragListener={false}
      dragConstraints={desk}
      dragElastic={0}
      dragMomentum={false}
      whileDrag={reduced ? undefined : { scale: 1.015 }}
      onFocusCapture={() => raise(kind)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          raise(kind);
        }
      }}
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 3 || Math.abs(info.offset.y) > 3) {
          onDirty();
        }
      }}
      onPointerDown={(event) => {
        raise(kind);
        const target = event.target as HTMLElement;
        if (event.button !== 0 || target.closest("a, button, video")) return;
        // Desktop mouse drag stays enabled while touch/narrow viewports keep vertical scrolling smooth.
        if (event.pointerType === "mouse" && window.innerWidth > 860) {
          controls.start(event);
        }
      }}
    >
      {children}
    </motion.div>
  );
}

const stacked: Paper[] = ["summary", "notes", "cover"];

function FolderDesk({ project, assetNumber, lang, paper, reset, onDirty }: Pick<Props, "lang" | "paper" | "assetNumber"> & {
  project: NormalizedProject;
  reset: number;
  onDirty: () => void;
}) {
  const desk = useRef<HTMLDivElement>(null);
  const id = lang === "id";
  const [order, setOrder] = useState<Paper[]>(() =>
    paper === "notes" ? ["summary", "cover", "notes"] : stacked,
  );
  const images = [...new Set(project.gallery.filter((url) => !isProjectVideo(url)))];
  if (!images.length && project.image && !isProjectVideo(project.image)) images.push(project.image);
  const raise = (kind: Paper) => setOrder((current) => current.at(-1) === kind ? current : [...current.filter((p) => p !== kind), kind]);
  const lastReset = useRef(reset);
  useEffect(() => {
    if (lastReset.current !== reset) setOrder(stacked);
    lastReset.current = reset;
  }, [reset]);
  const sheet = { desk, order, raise, reset, onDirty };
  const notesTitle = project.details.length ? id ? "Hasil utama" : "Key outcomes" : id ? "Identitas proyek" : "Project record";

  return (
    <div ref={desk} className="file-desk">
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
            <ProjectGallery images={images} title={project.title} lang={lang} compact />
          ) : isProjectVideo(project.image) ? (
            <video controls preload="metadata" playsInline src={project.image} aria-label={project.title} />
          ) : <p>{project.shortTitle}</p>}
          <span className="file-ticket-id">{assetNumber} / C</span>
        </div>
        {clipArt ? <img className="file-clip" src={clipArt} alt="" /> : <svg className="file-clip" viewBox="0 0 32 78" fill="none" aria-hidden="true">
          <path d="M23 28V12C23 -1 4 -1 4 12V60C4 79 30 79 30 60V19C30 8 13 8 13 19V58C13 64 22 64 22 58V22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>}
      </Sheet>
    </div>
  );
}

export function ArchiveFolder({
  projects,
  index,
  assetNumber,
  color,
  prevColor,
  nextColor,
  light,
  setIsDark,
  lang,
  setLang,
  isMusicPlaying = false,
  toggleMusic,
  contactLabel,
  paper,
  onChange,
  onNavigateContact,
  onClose,
  onRestore,
}: Props) {
  const id = lang === "id";
  const reduced = useReducedMotion();
  const readerRef = useRef<HTMLDivElement>(null);
  const skipRestoreRef = useRef(false);
  const [spread, setSpread] = useState(false);
  const [layoutSpread, setLayoutSpread] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [reset, setReset] = useState(0);
  const modeTimerRef = useRef<number | null>(null);
  const lastResetAtRef = useRef(0);

  useEffect(() => {
    document.body.classList.add("archive-reader-open");
    return () => {
      document.body.classList.remove("archive-reader-open");
    };
  }, []);

  useEffect(() => () => {
    if (modeTimerRef.current) window.clearTimeout(modeTimerRef.current);
  }, []);

  const triggerReset = () => {
    lastResetAtRef.current = performance.now();
    setReset((n) => n + 1);
    setDirty(false);
  };

  const switchMode = (nextSpread: boolean) => {
    if (modeTimerRef.current) {
      window.clearTimeout(modeTimerRef.current);
      modeTimerRef.current = null;
    }
    setSpread(nextSpread);
    const settleMs = reduced ? 20 : 380;
    if (dirty) {
      // Reset dragged offsets first so layout transition never collides with Motion drag projection.
      triggerReset();
    }
    const elapsed = performance.now() - lastResetAtRef.current;
    const waitMs = dirty ? settleMs : Math.max(0, settleMs - elapsed);
    if (waitMs <= 0) {
      setLayoutSpread(nextSpread);
      return;
    }
    modeTimerRef.current = window.setTimeout(() => {
      modeTimerRef.current = null;
      setLayoutSpread(nextSpread);
    }, waitMs);
  };

  const switchProject = (targetIndex: number) => {
    if (modeTimerRef.current) {
      window.clearTimeout(modeTimerRef.current);
      modeTimerRef.current = null;
    }
    setLayoutSpread(spread);
    setDirty(false);
    onChange(targetIndex);
  };
  const project = projects[index];
  const previous = (index + projects.length - 1) % projects.length;
  const next = (index + 1) % projects.length;
  const hasExternalLink = Boolean(project.link && project.link !== "#");
  const heading = id ? "Arsip proyek" : "Project archive";
  const stackLabel = id ? "Mode tumpuk" : "Stack papers";
  const arrangeLabel = id ? "Rapikan dokumen" : "Arrange papers";
  const resetLabel = id ? "Atur ulang posisi" : "Reset positions";
  const effectiveContactLabel = contactLabel ?? (id ? "Rekrut Saya" : "Contact Me");

  return (
    <Dialog.Root defaultOpen onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1000] bg-background/55 backdrop-blur-xs data-[state=open]:animate-in data-[state=open]:fade-in-0 duration-200" />
        <Dialog.Content ref={readerRef} data-lenis-prevent data-glow-theme={light ? "light" : "dark"} style={archiveArt}
          className="project-archive archive-reader"
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            if (skipRestoreRef.current) {
              skipRestoreRef.current = false;
              return;
            }
            onRestore();
          }}>
          <OverlayScrollbar isDark={!light} containerRef={readerRef} />
          {setIsDark && setLang && toggleMusic && (
            <SmartEdgePanel
              className="z-30"
              isDark={light}
              setIsDark={setIsDark}
              lang={lang}
              setLang={setLang}
              toggleMusic={toggleMusic}
              isMusicPlaying={isMusicPlaying}
              contactLabel={effectiveContactLabel}
              contactHref="#contact"
              onContactClick={() => {
                skipRestoreRef.current = true;
                onClose();
                if (onNavigateContact) {
                  onNavigateContact();
                } else {
                  window.requestAnimationFrame(() => {
                    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
                  });
                }
              }}
            />
          )}
          <motion.div
            className="file-content"
            data-folder={color}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            <div className="file-toolbar-wrap">
              <div className="file-toolbar">
                <nav className="file-breadcrumb" aria-label={id ? "Jejak navigasi" : "Breadcrumb"}>
                  <ol>
                    <li>
                      <a href="#my-projects" onClick={(event) => { event.preventDefault(); onClose(); }}>
                        {heading}
                      </a>
                    </li>
                    <li aria-current="page">
                      <span aria-hidden="true">/</span>
                      {id ? "Map" : "Folder"} {assetNumber}
                    </li>
                  </ol>
                </nav>
                <div className="file-tools">
                  <div className="file-mode-switch" role="group" aria-label={id ? "Tata letak kertas" : "Paper layout"}>
                    <Tooltip label={stackLabel} side="bottom">
                      <button
                        type="button"
                        aria-label={stackLabel}
                        aria-pressed={!spread}
                        data-active={!spread}
                        onClick={() => switchMode(false)}
                      >
                        <Copy size={15} />
                      </button>
                    </Tooltip>
                    <Tooltip label={arrangeLabel} side="bottom">
                      <button
                        type="button"
                        aria-label={arrangeLabel}
                        aria-pressed={spread}
                        data-active={spread}
                        onClick={() => switchMode(true)}
                      >
                        <LayoutGrid size={15} />
                      </button>
                    </Tooltip>
                  </div>
                  <div className="file-reset-box">
                    <Tooltip label={resetLabel} side="bottom">
                      <button
                        type="button"
                        aria-label={resetLabel}
                        disabled={!dirty}
                        onClick={triggerReset}
                      >
                        <RotateCcw size={15} />
                      </button>
                    </Tooltip>
                  </div>
                </div>
              </div>
            </div>

            <header className="file-heading">
              <Dialog.Title aria-live="polite">{project.shortTitle}</Dialog.Title>
              <div className="file-info">
                <Dialog.Description>
                  {id ? "Klik atau geser tiap lembar untuk membaca, atau pilih mode rapi." : "Drag papers or switch between stack and arranged view."}
                </Dialog.Description>
                <div className="file-info-actions">
                  {project.isDbProject && (
                    <Link className="file-detail glow-border-control" to={`/project/${project.id}`}>
                      <span aria-hidden="true" className="glow-border-stroke" />
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        {id ? "Detail proyek" : "Project details"} <ArrowUpRight size={14} />
                      </span>
                    </Link>
                  )}
                  {hasExternalLink && (
                    <a className="file-detail glow-border-control" href={project.link} target="_blank" rel="noopener noreferrer">
                      <span aria-hidden="true" className="glow-border-stroke" />
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        {id ? "Lihat proyek" : "View project"} <ArrowUpRight size={14} />
                      </span>
                    </a>
                  )}
                </div>
              </div>
            </header>

            <div className="file-stage">
              <AnimatePresence mode="wait" initial>
                <motion.div
                  key={project.id}
                  className="file-folder-frame"
                  data-spread={layoutSpread}
                  initial={reduced ? false : { rotate: 42, y: "58%", scale: 0.86, opacity: 0 }}
                  animate={{ rotate: 0, y: "0%", scale: 1, opacity: 1 }}
                  exit={reduced ? { opacity: 0 } : { y: "22%", rotate: -6, opacity: 0 }}
                  transition={reduced ? { duration: 0 } : MOTION_SPRINGS.gentle}
                >
                  <FolderDesk
                    project={project}
                    lang={lang}
                    assetNumber={assetNumber}
                    paper={paper}
                    reset={reset}
                    onDirty={() => setDirty(true)}
                  />
                  {projects.length > 1 && (
                    <nav aria-label={id ? "Pindah proyek" : "Switch project"} className="file-neighbours">
                      <button
                        type="button"
                        data-folder={prevColor}
                        onClick={() => switchProject(previous)}
                        aria-label={id ? `Proyek sebelumnya: ${projects[previous].shortTitle}` : `Previous project: ${projects[previous].shortTitle}`}
                      >
                        <span>{projects[previous].shortTitle}</span>
                      </button>
                      <span
                        data-folder={color}
                        aria-current="true"
                        className="file-neighbour-current"
                      >
                        <span>{project.shortTitle}</span>
                      </span>
                      <button
                        type="button"
                        data-folder={nextColor}
                        onClick={() => switchProject(next)}
                        aria-label={id ? `Proyek berikutnya: ${projects[next].shortTitle}` : `Next project: ${projects[next].shortTitle}`}
                      >
                        <span>{projects[next].shortTitle}</span>
                      </button>
                    </nav>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
