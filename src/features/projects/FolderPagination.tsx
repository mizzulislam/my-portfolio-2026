import { startTransition, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { ArrowUpRight } from "lucide-react";
import type { NormalizedProject } from "./usePortfolioProjects";
import type { ProjectLanguage } from "./ProjectPage";
import { BlockRenderer } from "./ProjectBlocks";
import { expandSummaryChunks, paginateSummaryBlocks, type SummaryPage } from "./paginateSummaryBlocks";
import { prepareProjectCover } from "./ProjectGallery";

type FolderInfo = {
  project: NormalizedProject;
  lang: ProjectLanguage;
  assetNumber: string;
};

type Layout = {
  project: NormalizedProject;
  chunks: ReturnType<typeof expandSummaryChunks>;
  pages: SummaryPage[];
  mode: string;
  width: number;
  height: number;
  revision: number;
};

// A CMS refresh or language change produces new normalized projects. Weak keys
// let the old content and its pagination be collected together.
let stackedLayouts = new WeakMap<NormalizedProject, Layout>();

export function clearFolderLayouts() {
  stackedLayouts = new WeakMap();
}

export function SummaryIntro({
  project,
  lang,
}: {
  project: NormalizedProject;
  lang: "id" | "en";
}) {
  const id = lang === "id";
  return (
    <>
      <h3 className="file-sheet-title">{id ? "Ringkasan" : "Overview"}</h3>
      <div className="file-category">{project.category}</div>
      <p className="file-summary-desc">{project.desc || project.title}</p>
      {(project.liveUrl || project.githubUrl) && (
        <a className="file-link" target="_blank" rel="noopener noreferrer" href={project.liveUrl || project.githubUrl}>
          {!project.liveUrl ? "GitHub" : id ? "Kunjungi proyek" : "Visit project"}
          <ArrowUpRight size={16} />
        </a>
      )}
    </>
  );
}

export function useFolderPagination({
  project, assetNumber, lang, desk, spread, isCompactViewport, preparing = false,
}: FolderInfo & {
  desk: RefObject<HTMLDivElement | null>;
  spread: boolean;
  isCompactViewport: boolean;
  preparing?: boolean;
}) {
  const measureStageRef = useRef<HTMLDivElement>(null);
  const measureIntroRef = useRef<HTMLDivElement>(null);
  const measureContGapRef = useRef<HTMLDivElement>(null);
  const measureFooterRef = useRef<HTMLDivElement>(null);
  const measureBlocksRef = useRef<HTMLDivElement>(null);
  const [initial] = useState(() => spread ? undefined : stackedLayouts.get(project));
  const chunks = useMemo(() =>
    initial?.project === project ? initial.chunks : expandSummaryChunks(project),
  [initial, project]);
  const [revision, setRevision] = useState(initial?.revision ?? 0);
  const [measured, setMeasured] = useState<Layout | undefined>(initial);
  const pages = useMemo(() =>
    measured?.chunks === chunks ? measured.pages : paginateSummaryBlocks(project, chunks),
  [chunks, measured, project]);

  const mode = [lang, spread, isCompactViewport, assetNumber].join("-");
  const needsMeasure = chunks.length > 0 && (measured?.chunks !== chunks || measured.mode !== mode || measured.revision !== revision);

  useLayoutEffect(() => {
    if (!needsMeasure) return;
    const deskEl = desk.current;
    const stageEl = measureStageRef.current;
    const introEl = measureIntroRef.current;
    const contEl = measureContGapRef.current;
    const footerWrapEl = measureFooterRef.current;
    const blocksEl = measureBlocksRef.current;
    if (!deskEl || !stageEl || !introEl || !contEl || !footerWrapEl || !blocksEl) return;
    if (deskEl.clientHeight <= 0 || stageEl.clientWidth <= 0) return;

    // The folder is rotating on entry. Measure untransformed layout, never its screen bounds.
    // On phones a tall block can expand the grid. Keep the pagination budget
    // independent of that expansion so revealing a page never renumbers the book.
    const deskHeight = isCompactViewport && !spread
      ? 53 * parseFloat(getComputedStyle(document.documentElement).fontSize)
      : deskEl.clientHeight;
    const page1SheetH = deskHeight * (isCompactViewport ? (spread ? 0.375 : 0.37) : 0.94);
    const contSheetH = deskHeight * (isCompactViewport ? (spread ? 0.56 : 0.37) : 0.94);

    const stageCS = getComputedStyle(stageEl);
    const padV = (parseFloat(stageCS.paddingTop) || 0) + (parseFloat(stageCS.paddingBottom) || 0);
    const footerEl = footerWrapEl.querySelector<HTMLElement>(".file-sheet-footer");
    const footerH = footerEl ? footerEl.offsetHeight : 28;
    const bottomSafetyPx = isCompactViewport ? 12 : 18;

    const introH = introEl.offsetHeight;
    const blocksCS = getComputedStyle(blocksEl);
    const blocksIntroHeaderH =
      (parseFloat(blocksCS.marginTop) || 0) +
      (parseFloat(blocksCS.paddingTop) || 0) +
      (parseFloat(blocksCS.borderTopWidth) || 0);
    const rowGap = parseFloat(blocksCS.rowGap) || 0;

    const contBlocksEl = contEl.querySelector(".file-canvas-blocks");
    const contBlocksCS = contBlocksEl ? getComputedStyle(contBlocksEl) : null;
    const contTopGap = contBlocksCS
      ? (parseFloat(contBlocksCS.marginTop) || 0) +
        (parseFloat(contBlocksCS.paddingTop) || 0) +
        (parseFloat(contBlocksCS.borderTopWidth) || 0)
      : isCompactViewport
        ? 16
        : 36;

    const page1Budget = Math.max(0, Math.floor(page1SheetH - padV - footerH - bottomSafetyPx - introH - blocksIntroHeaderH));
    const contBudget = Math.max(72, Math.floor(contSheetH - padV - footerH - bottomSafetyPx - contTopGap));

    const chunkEls = Array.from(blocksEl.children) as HTMLElement[];
    const built: SummaryPage[] = [{ pageNumber: 1, showIntro: true, blocks: [] }];
    let current = built[0];
    let used = 0;
    let budget = page1Budget;

    const addChunk = (chunk: typeof chunks[number], h: number) => {
      if (current.blocks.length === 0) {
        if ((current.showIntro && budget > 0 && h <= budget) || !current.showIntro) {
          current.blocks.push(chunk);
          used = h;
        } else {
          current = { pageNumber: built.length + 1, showIntro: false, blocks: [chunk] };
          built.push(current);
          used = h;
          budget = contBudget;
        }
        return;
      }

      if (used + rowGap + h <= budget) {
        current.blocks.push(chunk);
        used += rowGap + h;
      } else {
        current = { pageNumber: built.length + 1, showIntro: false, blocks: [chunk] };
        built.push(current);
        used = h;
        budget = contBudget;
      }
    };

    chunks.forEach((chunk, idx) => {
      const el = chunkEls[idx];
      const height = el?.offsetHeight ?? 80;
      if (chunk.type !== "table" || height <= contBudget || chunk.data.rows.length < 2) {
        addChunk(chunk, height);
        return;
      }

      // Repeat the header when the measured rows exceed the available paper height.
      const rowHeights = Array.from(el.querySelectorAll("tbody tr"), row => (row as HTMLElement).offsetHeight);
      const headerHeight = height - rowHeights.reduce((sum, row) => sum + row, 0);
      let start = 0;
      while (start < rowHeights.length) {
        let end = start + 1;
        let partHeight = headerHeight + rowHeights[start];
        while (end < rowHeights.length && partHeight + rowHeights[end] <= contBudget) {
          partHeight += rowHeights[end++];
        }
        addChunk({
          ...chunk,
          id: `${chunk.id}--row-${start}`,
          data: {
            ...chunk.data,
            rows: chunk.data.rows.slice(start, end),
            rowHeights: chunk.data.rowHeights?.slice(start, end),
          },
        }, partHeight);
        start = end;
      }
    });

    const result = {
      project, chunks, mode, revision, pages: built,
      width: deskEl.clientWidth, height: deskEl.clientHeight,
    };
    if (!spread) stackedLayouts.set(project, result);
    setMeasured(result);
  }, [chunks, desk, isCompactViewport, mode, needsMeasure, project, revision, spread]);

  useLayoutEffect(() => {
    if (preparing) return;
    const el = desk.current;
    if (!el) return;
    let width = el.clientWidth;
    let height = el.clientHeight;
    // A cached page must also fit the real dialog, including after a resize
    // that happened while the folder was closed.
    if (initial && !spread && (width !== initial.width || (!isCompactViewport && height !== initial.height))) {
      setRevision(value => value + 1);
    }
    let frame = 0;
    const invalidate = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setRevision((value) => value + 1));
    };
    const observer = new ResizeObserver(() => {
      if (width === el.clientWidth && (height === el.clientHeight || (isCompactViewport && !spread))) return;
      width = el.clientWidth;
      height = el.clientHeight;
      invalidate();
    });
    observer.observe(el);
    document.fonts?.addEventListener("loadingdone", invalidate);
    return () => {
      observer.disconnect();
      document.fonts?.removeEventListener("loadingdone", invalidate);
      cancelAnimationFrame(frame);
    };
  }, [desk, initial, isCompactViewport, preparing, spread]);

  const measurement = needsMeasure ? (
    <div className="file-measure-clip" inert aria-hidden="true">
      <div
        ref={measureStageRef}
        aria-hidden="true"
        className="file-measure-stage"
        data-spread={spread}
      >
        <div ref={measureIntroRef} className="file-summary-intro-measure">
          <SummaryIntro project={project} lang={lang} />
        </div>
        <div ref={measureContGapRef} className="file-summary-inner" data-cont="true">
          <span className="file-code">{assetNumber} / A·2</span>
          <div className="file-canvas-blocks @container" style={{ marginBottom: 0 }}>
            <div style={{ height: 1 }} />
          </div>
        </div>
        <div ref={measureFooterRef} className="file-summary-inner">
          <footer className="file-sheet-footer">
            <span className="file-page-num">9</span>
          </footer>
        </div>
        <div ref={measureBlocksRef} className="file-canvas-blocks @container">
          {chunks.map((chunk, i) => (
            <div key={`${chunk.id}-${i}`} data-chunk-idx={i} className="file-measure-chunk">
              <BlockRenderer block={chunk} lang={lang} inDialog measuring />
            </div>
          ))}
        </div>
      </div>
    </div>
  ) : null;
  return { pages, measurement, ready: !needsMeasure || Boolean(measured) };
}

// Use the same container queries and page geometry as the reader, without
// creating a dialog, media player, focus trap or draggable sheets.
function PrepareLayout(props: FolderInfo) {
  const desk = useRef<HTMLDivElement>(null);
  const { measurement } = useFolderPagination({
    ...props, desk, preparing: true, spread: false,
    isCompactViewport: window.matchMedia("(max-width: 680px)").matches,
  });
  if (!measurement) return null;
  return (
    <div className="file-preparation" inert aria-hidden="true">
      <div className="file-stage">
        <div className="file-folder-frame" data-spread="false">
          <div ref={desk} className="file-desk">{measurement}</div>
        </div>
      </div>
    </div>
  );
}

export function FolderPreparation({ targeted, ...info }: FolderInfo & { targeted: boolean }) {
  const { project } = info;
  const [pending, setPending] = useState<NormalizedProject>();
  useEffect(() => {
    let idle: number | undefined;
    const prepare = () => {
      if (document.hidden) return;
      prepareProjectCover(project.image || project.gallery[0]);
      if (project.detailedContent && !stackedLayouts.has(project)) {
        startTransition(() => setPending(project));
      }
    };
    const delay = window.setTimeout(() => {
      if (window.requestIdleCallback) idle = window.requestIdleCallback(prepare);
      else prepare();
    }, targeted ? 140 : 550);
    return () => {
      window.clearTimeout(delay);
      if (idle !== undefined) window.cancelIdleCallback(idle);
    };
  }, [project, targeted]);
  return pending === project ? <PrepareLayout key={project.id} {...info} /> : null;
}
