import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Link } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRight, Copy, LayoutGrid, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { AnimatePresence, animate, motion, useDragControls, useMotionValue, useReducedMotion } from "motion/react";
import { MOTION_SPRINGS } from "../../lib/motion-tokens";
import { Tooltip } from "../../components/ui/Tooltip";
import { OverlayScrollbar } from "../../components/layout/OverlayScrollbar";
import { SmartEdgePanel } from "../../components/layout/SmartEdgePanel";
import { SubpageFooter } from "../../components/layout/SubpageFooter";
import type { PortfolioMode } from "../../types/portfolioMode";
import type { NormalizedProject } from "./usePortfolioProjects";
import { ProjectGallery, ProjectGalleryContext } from "./ProjectGallery";
import { collectProjectMedia } from "./projectGalleryData";
import { readProjectContent } from "./projectContent";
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
  identityMode?: PortfolioMode;
  isMusicPlaying?: boolean;
  toggleMusic?: () => void;
  instantOpen?: boolean;
  paper: Paper;
  onChange: (index: number) => void;
  onNavigateSection?: (sectionId: string) => void;
  onClose: () => void;
  onRestore: () => void;
};

function Sheet({ id: sheetId, paperKind, desk, order, raise, reset, onDragDirty, stackDepth = 0, locked = false, dragEnabled = true, label, children }: {
  id: SheetId;
  paperKind: Paper;
  desk: RefObject<HTMLDivElement | null>;
  order: SheetId[];
  raise: (sheetId: SheetId) => void;
  reset: number;
  onDragDirty: () => void;
  stackDepth?: number;
  locked?: boolean;
  dragEnabled?: boolean;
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
      drag={!locked && dragEnabled}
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
        if (event.button !== 0 || !dragEnabled) return;
        // Desktop mouse drag stays enabled at 1:1 scale while zoomed/touch viewports pan cleanly.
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
            <div
              key={block.id}
              className="file-measure-chunk"
              data-split-part={block.id.endsWith("--split-text--0") || block.id.endsWith("--split-text") ? "text" : undefined}
            >
              <BlockRenderer block={block} lang={lang} inDialog />
            </div>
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

function FolderDesk({ project, assetNumber, lang, paper, spread, dragEnabled, dragReset, pageReset, onDragDirty, onPageDirty }: Pick<Props, "lang" | "paper" | "assetNumber"> & {
  project: NormalizedProject;
  spread: boolean;
  dragEnabled: boolean;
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
  const { pages, measurement, ready } = useFolderPagination({
    project, assetNumber, lang, desk, spread,
  });
  const [visibleSheets, setVisibleSheets] = useState(3);
  const maxStep = Math.floor(pages.length / 2);

  const [order, setOrder] = useState<SheetId[]>(() => buildDefaultOrder(pages.length, paper));
  const [spreadStep, setSpreadStep] = useState(0);
  const [flip, setFlip] = useState<SpreadFlipState | null>(null);
  const flipSeq = useRef(0);

  const handleDragDirty = useCallback(() => {
    dragDirtyRef.current = true;
    onDragDirty();
  }, [onDragDirty]);

  const gallery = useMemo(() => ({
    title: project.title,
    category: project.category,
    description: project.desc,
    detailId: project.isDbProject ? project.id : undefined,
    liveUrl: project.liveUrl,
    copy: project.copy,
    media: collectProjectMedia(project.image, project.gallery, readProjectContent(project.detailedContent).blocks),
  }), [project]);
  const media = gallery.media;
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
  }, [pages.length, paper]);

  const lastPageReset = useRef(pageReset);
  useEffect(() => {
    if (lastPageReset.current !== pageReset) {
      setSpreadStep(0);
      setFlip(null);
      onPageDirty(false);
    }
    lastPageReset.current = pageReset;
  }, [pageReset, onPageDirty]);

  // Reset scroll offset on every spread or mode switch so newly revealed pages always render from the top edge.
  useEffect(() => {
    if (rightSpreadRef.current) rightSpreadRef.current.scrollTop = 0;
    if (leftSpreadRef.current) leftSpreadRef.current.scrollTop = 0;
  }, [spreadStep, spread]);

  const startSpreadFlip = (nextStep: number) => {
    if (!spread || nextStep < 0 || nextStep > maxStep || nextStep === spreadStep) return;
    onPageDirty(nextStep > 0);
    if (reduced) {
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

  const settledLeftStep = flip ? (flip.dir === "forward" ? flip.fromStep : flip.toStep) : spreadStep;
  const visibleRightStep = flip ? (flip.dir === "forward" ? flip.toStep : flip.fromStep) : spreadStep;

  const spreadLeftPageIndex = settledLeftStep > 0 ? settledLeftStep * 2 - 1 : null;
  const spreadRightPageIndex = visibleRightStep * 2 < pages.length ? visibleRightStep * 2 : null;
  const spreadLeftPage = spreadLeftPageIndex !== null ? pages[spreadLeftPageIndex] : null;
  const spreadRightPage = spreadRightPageIndex !== null ? pages[spreadRightPageIndex] : null;

  const hasTurnedBook = spread && (settledLeftStep > 0 || Boolean(flip));

  const rightBackLeaves = Math.max(0, maxStep - visibleRightStep);
  const rightUnderlays = Math.min(2, rightBackLeaves);
  const leftUnderlays = settledLeftStep > 1 ? Math.min(2, settledLeftStep - 1) : 0;

  const flipFrontPage = flip ? pages[flip.leafStep * 2] : null;
  const flipBackPage = flip ? pages[flip.leafStep * 2 + 1] : null;

  const notesTitle = project.details.length ? project.copy.outcomes : project.copy.record;
  const sharedSheet = { desk, order, raise, dragEnabled, reset: dragReset, onDragDirty: handleDragDirty };

  return (
    <ProjectGalleryContext.Provider value={gallery}>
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
            <h3>{media.length ? project.copy.attachment : project.copy.preview}</h3>
            <span className="file-ticket-id">{media.length > 1 ? `${media.length} ${id ? "MEDIA" : "FILES"}` : `${assetNumber} / C`}</span>
          </div>
          <div className="file-proof-media">
            {media.length ? (
              <ProjectGallery images={[media[0].src]} title={project.title} lang={lang} compact />
            ) : (
              <div className="file-proof-empty">
                <span>{project.category}</span>
                <strong>{project.shortTitle}</strong>
              </div>
            )}
          </div>
        </div>
      </Sheet>

      {spread && (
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
              <span>{project.copy.end}</span>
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
    </div>
    </ProjectGalleryContext.Provider>
  );
}

const VIRTUAL_STAGE_WIDTH = 920;
const MOBILE_DEFAULT_FIT_RATIO = 1;
const DESK_ASPECT = 1.62;
const STAGE_PAD_TOP = 4;
const STAGE_PAD_BOTTOM = 12;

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
  identityMode = "analyst",
  isMusicPlaying,
  toggleMusic,
  instantOpen = false,
  paper,
  onChange,
  onNavigateSection,
  onClose,
  onRestore,
}: Props) {
  const id = lang === "id";
  const reduced = useReducedMotion();
  const readerRef = useRef<HTMLDivElement>(null);
  const [stageViewportEl, setStageViewportEl] = useState<HTMLDivElement | null>(null);
  const skipRestoreRef = useRef(false);
  const [spread, setSpread] = useState(false);
  const [layoutSpread, setLayoutSpread] = useState(false);
  const [dragDirty, setDragDirty] = useState(false);
  const [pageDirty, setPageDirty] = useState(false);
  const [dragReset, setDragReset] = useState(0);
  const [pageReset, setPageReset] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [viewportWidth, setViewportWidth] = useState(0);
  const dirty = dragDirty || pageDirty || zoom !== 1;
  const modeTimerRef = useRef<number | null>(null);
  const lastResetAtRef = useRef(0);

  useLayoutEffect(() => {
    if (!stageViewportEl) return;
    const measure = () => setViewportWidth(stageViewportEl.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stageViewportEl);
    return () => observer.disconnect();
  }, [stageViewportEl]);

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
    setZoom(1);
    if (stageViewportEl) stageViewportEl.scrollLeft = 0;
    setDragDirty(false);
    setPageDirty(false);
  };

  const fallbackWidth = typeof window !== "undefined"
    ? (window.innerWidth > 860
      ? Math.min(Math.round(window.innerWidth * 0.78), 1312)
      : Math.max(300, window.innerWidth - 32))
    : 1120;
  const availableWidth = viewportWidth || fallbackWidth;
  const hasNeighbours = projects.length > 1;
  const fitDesktop = availableWidth >= VIRTUAL_STAGE_WIDTH + (hasNeighbours ? 48 : 0);
  const tabsPx = hasNeighbours
    ? (fitDesktop ? Math.min(55.2, Math.max(42.4, availableWidth * 0.0348)) : 42.4)
    : 0;
  const stageLayoutWidth = fitDesktop
    ? Math.floor(availableWidth - tabsPx)
    : VIRTUAL_STAGE_WIDTH;
  const fitScale = fitDesktop
    ? 1
    : Math.max(0.22, (availableWidth * MOBILE_DEFAULT_FIT_RATIO) / (VIRTUAL_STAGE_WIDTH + tabsPx));
  const zoomSteps = fitScale < 0.72
    ? [0.85, 1, 1.35, 1.75, 2.25, 2.85, 3.4]
    : [0.75, 1, 1.25, 1.5, 1.75, 2];
  const minZoom = zoomSteps[0];
  const maxZoom = zoomSteps[zoomSteps.length - 1];
  const canZoomOut = zoom > minZoom + 0.01;
  const canZoomIn = zoom < maxZoom - 0.01;
  const handleZoomOut = () => {
    const prev = [...zoomSteps].reverse().find((step) => step < zoom - 0.01);
    const nextZoom = prev ?? minZoom;
    setZoom(nextZoom);
    if (nextZoom <= 1 && stageViewportEl) stageViewportEl.scrollLeft = 0;
  };
  const handleZoomIn = () => {
    const next = zoomSteps.find((step) => step > zoom + 0.01);
    if (next !== undefined) setZoom(next);
  };

  const effectiveScale = fitScale * zoom;
  const totalVirtualWidth = stageLayoutWidth + tabsPx;
  const totalVirtualHeight = stageLayoutWidth / DESK_ASPECT;
  const scaledWidth = Math.round(totalVirtualWidth * effectiveScale * 10) / 10;
  const scaledHeight = Math.round(totalVirtualHeight * effectiveScale * 10) / 10;
  const isHorizontallyScrollable = scaledWidth > availableWidth + 2;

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
  const { copy } = project;
  const heading = copy.heading;
  const stackLabel = id ? "Mode tumpuk" : "Stack papers";
  const arrangeLabel = id ? "Rapikan dokumen" : "Arrange papers";
  const zoomOutLabel = id ? "Perkecil tampilan" : "Zoom out";
  const zoomInLabel = id ? "Perbesar tampilan" : "Zoom in";
  const resetLabel = id ? "Atur ulang posisi" : "Reset positions";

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
              contactLabel={copy.contact}
              contactHref="#contact"
              onContactClick={() => {
                skipRestoreRef.current = true;
                onClose();
                if (onNavigateSection) {
                  onNavigateSection("contact");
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
            initial={reduced || instantOpen ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: instantOpen ? 0 : 0.22, ease: "easeOut" }}
          >
            <div className="file-toolbar-wrap">
              <div className="file-toolbar">
                <nav className="file-breadcrumb" aria-label={id ? "Jejak navigasi" : "Breadcrumb"}>
                  <ol>
                    {heading && <li>
                      <a href="#my-projects" onClick={(event) => { event.preventDefault(); onClose(); }}>
                        {heading}
                      </a>
                    </li>}
                    <li aria-current="page">
                      {heading && <span aria-hidden="true">/</span>}
                      {copy.folder} {assetNumber}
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
                        <Copy size={16} />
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
                        <LayoutGrid size={16} />
                      </button>
                    </Tooltip>
                  </div>
                  <div className="file-zoom-box" role="group" aria-label={id ? "Zoom map" : "Folder zoom"}>
                    <Tooltip label={zoomOutLabel} side="bottom">
                      <button
                        type="button"
                        aria-label={zoomOutLabel}
                        disabled={!canZoomOut}
                        onClick={handleZoomOut}
                      >
                        <ZoomOut size={16} />
                      </button>
                    </Tooltip>
                    <Tooltip label={zoomInLabel} side="bottom">
                      <button
                        type="button"
                        aria-label={zoomInLabel}
                        disabled={!canZoomIn}
                        onClick={handleZoomIn}
                      >
                        <ZoomIn size={16} />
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
                        <RotateCcw size={16} />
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
                  {project.liveUrl && copy.badge && <span className="file-badge">{copy.badge}</span>}
                </div>
                <Dialog.Title aria-live="polite">{project.title}</Dialog.Title>
              </div>
              <div className="file-info">
                <Dialog.Description>
                  {spread ? copy.spread : copy.stacked}
                </Dialog.Description>
                <div className="file-info-actions">
                  {project.isDbProject && copy.detail && (
                    <Link className="file-detail glow-border-control" to={`/project/${project.id}`}>
                      <span aria-hidden="true" className="glow-border-stroke" />
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        {copy.detail} <ArrowUpRight size={14} />
                      </span>
                    </Link>
                  )}
                  {project.liveUrl && copy.view && (
                    <a className="file-detail glow-border-control" href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                      <span aria-hidden="true" className="glow-border-stroke" />
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        {copy.view} <ArrowUpRight size={14} />
                      </span>
                    </a>
                  )}
                </div>
              </div>
            </header>

            <div ref={setStageViewportEl} className="file-stage-viewport" data-zoomed={isHorizontallyScrollable}>
              <div
                className="file-stage-sizer"
                style={{
                  width: scaledWidth,
                  height: scaledHeight + STAGE_PAD_TOP + STAGE_PAD_BOTTOM,
                }}
              >
                <div
                  className="file-stage"
                  style={{
                    width: stageLayoutWidth,
                    top: STAGE_PAD_TOP,
                    transform: `scale(${effectiveScale})`,
                    transformOrigin: "top left",
                  }}
                >
                  <AnimatePresence mode="wait" initial={!instantOpen}>
                    <motion.div
                      key={project.id}
                      className="file-folder-frame"
                      data-spread={layoutSpread}
                      initial={reduced || instantOpen ? false : { rotate: 42, y: "58%", scale: 0.86, opacity: 0 }}
                      animate={{ rotate: 0, y: "0%", scale: 1, opacity: 1 }}
                      exit={reduced ? { opacity: 0 } : { y: "22%", rotate: -6, opacity: 0 }}
                      transition={reduced || instantOpen ? { duration: 0 } : MOTION_SPRINGS.gentle}
                    >
                      <FolderDesk
                        project={project}
                        lang={lang}
                        assetNumber={assetNumber}
                        paper={paper}
                        spread={layoutSpread}
                        dragEnabled={Math.abs(effectiveScale - 1) < 0.02}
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
              </div>
            </div>
          </motion.div>
          <SubpageFooter
            className="archive-subpage-footer mt-auto"
            isDark={!light}
            lang={lang}
            identityMode={identityMode}
            onNavigateSection={(sectionId) => {
              skipRestoreRef.current = true;
              onClose();
              if (onNavigateSection) {
                onNavigateSection(sectionId);
              } else {
                window.requestAnimationFrame(() => {
                  if (sectionId === "hero") window.scrollTo({ top: 0, behavior: "smooth" });
                  else document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
                });
              }
              return true;
            }}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
