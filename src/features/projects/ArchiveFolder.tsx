import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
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
import { BlockRenderer } from "./ProjectBlocks";
import type { SummaryPage } from "./paginateSummaryBlocks";
import { SummaryIntro, useFolderPagination } from "./FolderPagination";
import { archiveArt, sealArt } from "./archiveArt";

export { FolderPreparation, clearFolderLayouts } from "./FolderPagination";

export type Paper = "summary" | "notes" | "cover";
type SheetId = "notes" | "cover" | `summary-${number}`;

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

function Sheet({ id: sheetId, paperKind, desk, order, raise, reset, onDragDirty, stackDepth = 0, locked = false, label, children }: {
  id: SheetId;
  paperKind: Paper;
  desk: RefObject<HTMLDivElement | null>;
  order: SheetId[];
  raise: (sheetId: SheetId) => void;
  reset: number;
  onDragDirty: () => void;
  stackDepth?: number;
  locked?: boolean;
  label: string;
  children: ReactNode;
}) {
  const controls = useDragControls();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const reduced = useReducedMotion();
  const idx = order.indexOf(sheetId);
  const isTop = order.at(-1) === sheetId;
  const fanPx = paperKind === "summary" ? Math.min(2, stackDepth) * 3 : 0;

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
      data-paper={paperKind}
      data-top={isTop}
      data-locked={locked}
      className="file-sheet"
      role="group"
      tabIndex={0}
      aria-label={label}
      layout="position"
      layoutDependency={locked}
      transition={{ layout: reduced ? { duration: 0 } : MOTION_SPRINGS.smooth }}
      style={{
        x,
        y,
        zIndex: locked ? (paperKind === "notes" ? 4 : 6) : (idx >= 0 ? idx + 1 : 1) * 2,
        ...(fanPx > 0 ? { marginLeft: fanPx, marginTop: fanPx } : {}),
      }}
      drag={!locked}
      dragControls={controls}
      dragListener={false}
      dragConstraints={desk}
      dragElastic={0}
      dragMomentum={false}
      whileDrag={reduced ? undefined : { scale: 1.015 }}
      onFocusCapture={(event) => {
        if (event.target === event.currentTarget && !locked) raise(sheetId);
      }}
      onKeyDown={(event) => {
        if (!locked && event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
          raise(sheetId);
        }
      }}
      onDragEnd={(_, info) => {
        if (!locked && (Math.abs(info.offset.x) > 3 || Math.abs(info.offset.y) > 3)) {
          onDragDirty();
        }
      }}
      onPointerDown={(event) => {
        if (locked) return;
        const target = event.target as HTMLElement;
        if (target.closest("a, button, video, summary, details")) return;
        raise(sheetId);
        if (event.button !== 0) return;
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

type SpreadFlipState = {
  id: number;
  dir: "forward" | "backward";
  leafStep: number;
  fromStep: number;
  toStep: number;
};

function SummaryPageBody({
  page,
  totalPages,
  project,
  assetNumber,
  lang,
}: {
  page: SummaryPage;
  totalPages: number;
  project: NormalizedProject;
  assetNumber: string;
  lang: "id" | "en";
}) {
  const id = lang === "id";
  const pageCode = page.pageNumber === 1 ? `${assetNumber} / A` : `${assetNumber} / A·${page.pageNumber}`;

  return (
    <div className="file-summary-inner" data-cont={!page.showIntro}>
      <span className="file-code">{pageCode}</span>
      {page.showIntro && <SummaryIntro project={project} lang={lang} />}

      {page.blocks.length > 0 && (
        <div className="file-canvas-blocks @container">
          {page.blocks.map((block) => (
            <BlockRenderer key={block.id} block={block} lang={lang} inDialog />
          ))}
        </div>
      )}

      <footer className="file-sheet-footer">
        <span className="file-page-num" aria-label={id ? `Halaman ${page.pageNumber} dari ${totalPages}` : `Page ${page.pageNumber} of ${totalPages}`}>
          {page.pageNumber}
        </span>
      </footer>
    </div>
  );
}

function EdgeTurnZone({ dir, lang, disabled = false, onTrigger }: { dir: "next" | "prev"; lang: "id" | "en"; disabled?: boolean; onTrigger: () => void }) {
  const id = lang === "id";
  const label = dir === "next"
    ? (id ? "Halaman berikutnya" : "Next page")
    : (id ? "Balik halaman sebelumnya" : "Turn to previous page");

  return (
    <Tooltip
      label={label}
      side={dir === "next" ? "left" : "right"}
      deskTrigger
      triggerClassName={`file-edge-wrap file-edge-wrap-${dir}`}
    >
      <button
        type="button"
        className="file-edge-turn"
        data-dir={dir}
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation();
          onTrigger();
        }}
        aria-label={label}
      />
    </Tooltip>
  );
}

function buildDefaultOrder(pageCount: number, initialPaper: Paper): SheetId[] {
  const whiteStack: SheetId[] = [];
  for (let i = pageCount - 1; i >= 0; i--) {
    whiteStack.push(`summary-${i}`);
  }
  return initialPaper === "notes"
    ? [...whiteStack, "cover", "notes"]
    : [...whiteStack, "notes", "cover"];
}

function FolderDesk({ project, assetNumber, lang, paper, spread, dragReset, pageReset, onDragDirty, onPageDirty }: Pick<Props, "lang" | "paper" | "assetNumber"> & {
  project: NormalizedProject;
  spread: boolean;
  dragReset: number;
  pageReset: number;
  onDragDirty: () => void;
  onPageDirty: (hasTurned: boolean) => void;
}) {
  const desk = useRef<HTMLDivElement>(null);
  const rightSpreadRef = useRef<HTMLDivElement>(null);
  const leftSpreadRef = useRef<HTMLDivElement>(null);
  const dragDirtyRef = useRef(false);

  const id = lang === "id";
  const reduced = useReducedMotion();
  const [isCompactViewport, setIsCompactViewport] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 680px)").matches : false,
  );
  const { pages, measurement, ready } = useFolderPagination({
    project, assetNumber, lang, desk, spread, isCompactViewport,
  });
  const [visibleSheets, setVisibleSheets] = useState(3);
  const maxStep = Math.floor(pages.length / 2);

  const [order, setOrder] = useState<SheetId[]>(() => buildDefaultOrder(pages.length, paper));
  const [spreadStep, setSpreadStep] = useState(0);
  const [mobilePage, setMobilePage] = useState(0);
  const [flip, setFlip] = useState<SpreadFlipState | null>(null);
  const flipSeq = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(max-width: 680px)");
    const update = () => setIsCompactViewport(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);

  const handleDragDirty = useCallback(() => {
    dragDirtyRef.current = true;
    onDragDirty();
  }, [onDragDirty]);

  const images = [...new Set([project.image, ...project.gallery].filter(Boolean))];
  const raise = (sheetId: SheetId) => {
    // Keep the visible fan and the next sheet mounted as each page is lifted.
    if (sheetId.startsWith("summary-")) {
      const index = Number(sheetId.slice("summary-".length));
      setVisibleSheets((count) => Math.max(count, index + 4));
    }
    setOrder((current) => (current.at(-1) === sheetId ? current : [...current.filter((p) => p !== sheetId), sheetId]));
  };

  const lastDragReset = useRef(dragReset);
  useEffect(() => {
    if (lastDragReset.current !== dragReset) {
      dragDirtyRef.current = false;
      setVisibleSheets(3);
      setOrder(buildDefaultOrder(pages.length, paper));
    }
    lastDragReset.current = dragReset;
  }, [dragReset, pages.length, paper]);

  useEffect(() => {
    if (!dragDirtyRef.current) {
      const next = buildDefaultOrder(pages.length, paper);
      setOrder(current => current.length === next.length && next.every((item, i) => item === current[i])
        ? current : next);
    }
    setSpreadStep((step) => Math.min(step, Math.floor(pages.length / 2)));
    setMobilePage((pageIdx) => Math.min(pageIdx, Math.max(0, pages.length - 1)));
  }, [pages.length, paper]);

  const lastPageReset = useRef(pageReset);
  useEffect(() => {
    if (lastPageReset.current !== pageReset) {
      setSpreadStep(0);
      setMobilePage(0);
      setFlip(null);
      onPageDirty(false);
    }
    lastPageReset.current = pageReset;
  }, [pageReset, onPageDirty]);

  // Reset scroll offset on every spread or mode switch so newly revealed pages always render from the top edge.
  useEffect(() => {
    if (rightSpreadRef.current) rightSpreadRef.current.scrollTop = 0;
    if (leftSpreadRef.current) leftSpreadRef.current.scrollTop = 0;
  }, [spreadStep, mobilePage, spread]);

  const startSpreadFlip = (nextStep: number) => {
    if (!spread || nextStep < 0 || nextStep > maxStep || nextStep === spreadStep) return;
    onPageDirty(nextStep > 0);
    if (reduced || isCompactViewport) {
      setSpreadStep(nextStep);
      setFlip(null);
      return;
    }
    const dir = nextStep > spreadStep ? "forward" : "backward";
    const leafStep = dir === "forward" ? spreadStep : nextStep;
    flipSeq.current += 1;
    setFlip({
      id: flipSeq.current,
      dir,
      leafStep,
      fromStep: spreadStep,
      toStep: nextStep,
    });
    setSpreadStep(nextStep);
  };

  const turnMobilePage = (nextPage: number) => {
    if (!spread || nextPage < 0 || nextPage >= pages.length || nextPage === mobilePage) return;
    onPageDirty(nextPage > 0);
    setMobilePage(nextPage);
  };

  const settledLeftStep = flip ? (flip.dir === "forward" ? flip.fromStep : flip.toStep) : spreadStep;
  const visibleRightStep = flip ? (flip.dir === "forward" ? flip.toStep : flip.fromStep) : spreadStep;

  const spreadLeftPageIndex = settledLeftStep > 0 ? settledLeftStep * 2 - 1 : null;
  const spreadRightPageIndex = visibleRightStep * 2 < pages.length ? visibleRightStep * 2 : null;
  const spreadLeftPage = spreadLeftPageIndex !== null ? pages[spreadLeftPageIndex] : null;
  const spreadRightPage = spreadRightPageIndex !== null ? pages[spreadRightPageIndex] : null;

  const mobileRightPage = pages[mobilePage] ?? pages[0];
  const hasTurnedBook = spread && (isCompactViewport ? mobilePage > 0 : settledLeftStep > 0 || Boolean(flip));

  const rightBackLeaves = Math.max(0, maxStep - visibleRightStep);
  const rightUnderlays = Math.min(2, rightBackLeaves);
  const leftUnderlays = settledLeftStep > 1 ? Math.min(2, settledLeftStep - 1) : 0;

  const flipFrontPage = flip ? pages[flip.leafStep * 2] : null;
  const flipBackPage = flip ? pages[flip.leafStep * 2 + 1] : null;

  const notesTitle = project.details.length ? id ? "Hasil utama" : "Key outcomes" : id ? "Identitas proyek" : "Project record";
  const sharedSheet = { desk, order, raise, reset: dragReset, onDragDirty: handleDragDirty };

  return (
    <div ref={desk} className="file-desk" data-has-turned={hasTurnedBook}>
      {measurement}
      {!spread && ready && pages.slice(0, visibleSheets).map((page, idx) => (
        <Sheet
          key={`stack-${page.pageNumber}`}
          {...sharedSheet}
          id={`summary-${idx}`}
          paperKind="summary"
          stackDepth={idx}
          label={id ? `Ringkasan halaman ${page.pageNumber}` : `Overview page ${page.pageNumber}`}
        >
          <SummaryPageBody
            page={page}
            totalPages={pages.length}
            project={project}
            assetNumber={assetNumber}
            lang={lang}
          />
        </Sheet>
      ))}

      <Sheet {...sharedSheet} id="notes" paperKind="notes" locked={spread} label={notesTitle}>
        <span className="file-code">{assetNumber} / B</span>
        <h3 className="file-sheet-title">{notesTitle}</h3>
        <ol>{(project.details.length ? project.details : [project.title, project.category]).map((item, n) => <li key={n}>{item}</li>)}</ol>
        <span aria-hidden="true" className="file-seal">
          {sealArt && <img alt="" className="file-ink" src={sealArt} />}
          <img alt="" src="/assets/creative-ledger/brand/light-mode-logo.svg" />
        </span>
      </Sheet>

      <Sheet {...sharedSheet} id="cover" paperKind="cover" locked={spread} label={id ? "Pratinjau proyek" : "Project preview"}>
        <div className="file-proof-card">
          <div className="file-proof-head">
            <h3>{images.length ? (id ? "Lampiran Galeri" : "Gallery Proof") : id ? "Pratinjau" : "Preview"}</h3>
            <span className="file-ticket-id">{images.length > 1 ? `${images.length} ${id ? "MEDIA" : "FILES"}` : `${assetNumber} / C`}</span>
          </div>
          <div className="file-proof-media">
            {images.length ? (
              <ProjectGallery images={images} title={project.title} lang={lang} compact />
            ) : (
              <div className="file-proof-empty">
                <span>{project.category}</span>
                <strong>{project.shortTitle}</strong>
              </div>
            )}
          </div>
        </div>
      </Sheet>

      {spread && !isCompactViewport && (
        <>
          {Array.from({ length: rightUnderlays }).map((_, idx) => (
            <div
              key={`r-underlay-${idx}`}
              aria-hidden="true"
              className="file-spread-underlay"
              data-side="right"
              data-layer={rightUnderlays - idx}
              style={{ zIndex: 11 }}
            />
          ))}

          {Array.from({ length: leftUnderlays }).map((_, idx) => (
            <div
              key={`l-underlay-${idx}`}
              aria-hidden="true"
              className="file-spread-underlay"
              data-side="left"
              data-layer={leftUnderlays - idx}
              style={{ zIndex: 19 }}
            />
          ))}

          {spreadRightPage ? (
            <div className="file-spread-sheet" data-side="right" style={{ zIndex: 12 }}>
              <div ref={rightSpreadRef} className="file-spread-scroll">
                <SummaryPageBody
                  page={spreadRightPage}
                  totalPages={pages.length}
                  project={project}
                  assetNumber={assetNumber}
                  lang={lang}
                />
              </div>
              {visibleRightStep < maxStep && (
                <EdgeTurnZone dir="next" lang={lang} disabled={Boolean(flip)} onTrigger={() => startSpreadFlip(spreadStep + 1)} />
              )}
            </div>
          ) : (
            <div className="file-spread-endcover" aria-hidden="true" style={{ zIndex: 12 }}>
              <span>{id ? "Akhir ringkasan" : "End of dossier"}</span>
            </div>
          )}

          {spreadLeftPage && (
            <div className="file-spread-sheet" data-side="left" style={{ zIndex: 20 }}>
              <div ref={leftSpreadRef} className="file-spread-scroll">
                <SummaryPageBody
                  page={spreadLeftPage}
                  totalPages={pages.length}
                  project={project}
                  assetNumber={assetNumber}
                  lang={lang}
                />
              </div>
              <EdgeTurnZone dir="prev" lang={lang} disabled={Boolean(flip)} onTrigger={() => startSpreadFlip(spreadStep - 1)} />
            </div>
          )}

          {flip && flipFrontPage && (
            <motion.div
              key={`flip-leaf-${flip.id}`}
              aria-hidden="true"
              className="file-flip-leaf"
              initial={{ rotateY: flip.dir === "forward" ? 0 : -180 }}
              animate={{ rotateY: flip.dir === "forward" ? -180 : 0 }}
              transition={{ duration: 0.58, ease: [0.22, 0.85, 0.34, 1] }}
              onAnimationComplete={() => {
                setFlip((active) => (active && active.id === flip.id ? null : active));
              }}
            >
              <div className="file-flip-face file-flip-front">
                <SummaryPageBody
                  page={flipFrontPage}
                  totalPages={pages.length}
                  project={project}
                  assetNumber={assetNumber}
                  lang={lang}
                />
              </div>
              <div className="file-flip-face file-flip-back">
                {flipBackPage ? (
                  <SummaryPageBody
                    page={flipBackPage}
                    totalPages={pages.length}
                    project={project}
                    assetNumber={assetNumber}
                    lang={lang}
                  />
                ) : (
                  <div className="file-flip-back-blank" />
                )}
              </div>
            </motion.div>
          )}
        </>
      )}

      {spread && isCompactViewport && (
        <div
          className="file-spread-sheet"
          data-side="right"
          data-mobile-spread="true"
          style={{ zIndex: mobilePage > 0 ? 20 : 4 }}
        >
          <div ref={rightSpreadRef} className="file-spread-scroll">
            <SummaryPageBody
              page={mobileRightPage}
              totalPages={pages.length}
              project={project}
              assetNumber={assetNumber}
              lang={lang}
            />
          </div>
          {mobilePage > 0 && (
            <EdgeTurnZone dir="prev" lang={lang} onTrigger={() => turnMobilePage(mobilePage - 1)} />
          )}
          {mobilePage < pages.length - 1 && (
            <EdgeTurnZone dir="next" lang={lang} onTrigger={() => turnMobilePage(mobilePage + 1)} />
          )}
        </div>
      )}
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
  const [dragDirty, setDragDirty] = useState(false);
  const [pageDirty, setPageDirty] = useState(false);
  const [dragReset, setDragReset] = useState(0);
  const [pageReset, setPageReset] = useState(0);
  const dirty = dragDirty || pageDirty;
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

  const triggerDragReset = () => {
    lastResetAtRef.current = performance.now();
    setDragReset((n) => n + 1);
    setDragDirty(false);
  };

  const triggerReset = () => {
    lastResetAtRef.current = performance.now();
    setDragReset((n) => n + 1);
    setPageReset((n) => n + 1);
    setDragDirty(false);
    setPageDirty(false);
  };

  const switchMode = (nextSpread: boolean) => {
    if (modeTimerRef.current) {
      window.clearTimeout(modeTimerRef.current);
      modeTimerRef.current = null;
    }
    setSpread(nextSpread);
    if (!nextSpread) {
      setPageReset((n) => n + 1);
      setPageDirty(false);
    }
    const settleMs = reduced ? 20 : 380;
    if (dragDirty) {
      // Reset dragged offsets first so layout transition never collides with Motion drag projection.
      triggerDragReset();
    }
    const elapsed = performance.now() - lastResetAtRef.current;
    const waitMs = dragDirty ? settleMs : Math.max(0, settleMs - elapsed);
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
    setDragDirty(false);
    setPageDirty(false);
    onChange(targetIndex);
  };
  const project = projects[index];
  const previous = (index + projects.length - 1) % projects.length;
  const next = (index + 1) % projects.length;
  const links = [
    { href: project.liveUrl, label: id ? "Lihat proyek" : "View project", badge: "Live Project" },
    { href: project.githubUrl, label: "GitHub", badge: "Source Code" },
  ].filter(({ href }) => href);
  const heading = id ? "Arsip proyek" : "Project archive";
  const stackLabel = id ? "Mode tumpuk" : "Stack papers";
  const arrangeLabel = id ? "Rapikan dokumen" : "Arrange papers";
  const resetLabel = id ? "Atur ulang posisi" : "Reset positions";
  const effectiveContactLabel = contactLabel ?? (id ? "Rekrut Saya" : "Contact Me");

  return (
    <Dialog.Root defaultOpen onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1000] bg-background/55" />
        <Dialog.Content ref={readerRef} data-lenis-prevent data-glow-theme={light ? "light" : "dark"} style={archiveArt}
          className="project-archive archive-reader"
          onKeyDown={(event) => {
            if (projects.length <= 1 || document.querySelectorAll('[role="dialog"]').length > 1) return;
            const target = event.target as HTMLElement;
            if (target.closest("input, textarea, video")) return;
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              switchProject(previous);
            } else if (event.key === "ArrowRight") {
              event.preventDefault();
              switchProject(next);
            }
          }}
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
              <div className="file-title-group">
                <div className="file-badges">
                  <span className="file-badge">{project.category}</span>
                  {links.map(({ badge }) => <span key={badge} className="file-badge">{badge}</span>)}
                </div>
                <Dialog.Title aria-live="polite">{project.title}</Dialog.Title>
              </div>
              <div className="file-info">
                <Dialog.Description>
                  {spread
                    ? (id ? "Arahkan kursor ke tepi kanan/kiri kertas putih lalu klik untuk membalik halaman." : "Hover and click the right or left paper edge to turn pages.")
                    : (id ? "Seret setiap lembar satu per satu untuk membaca halaman berikutnya, atau pilih mode rapi." : "Drag stacked sheets one by one to read, or switch to arrange view.")}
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
                  {links.map(({ href, label }) => (
                    <a key={label} className="file-detail glow-border-control" href={href} target="_blank" rel="noopener noreferrer">
                      <span aria-hidden="true" className="glow-border-stroke" />
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        {label} <ArrowUpRight size={14} />
                      </span>
                    </a>
                  ))}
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
                    spread={layoutSpread}
                    dragReset={dragReset}
                    pageReset={pageReset}
                    onDragDirty={() => setDragDirty(true)}
                    onPageDirty={setPageDirty}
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
