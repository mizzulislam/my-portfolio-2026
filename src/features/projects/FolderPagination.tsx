import { startTransition, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { ArrowUpRight } from "lucide-react";
import type { NormalizedProject } from "./usePortfolioProjects";
import type { ProjectLanguage } from "./ProjectPage";
import type { BlockItem } from "./editorBlockTypes";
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
      {project.liveUrl && (
        <a className="file-link" target="_blank" rel="noopener noreferrer" href={project.liveUrl}>
          {id ? "Kunjungi proyek" : "Visit project"}
          <ArrowUpRight size={16} />
        </a>
      )}
    </>
  );
}

type WordToken = { node: Text; start: number; end: number };

function collectWordTokens(root: HTMLElement): WordToken[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const tokens: WordToken[] = [];
  let node = walker.nextNode() as Text | null;
  while (node) {
    const text = node.data;
    const re = /\S+/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      tokens.push({ node, start: m.index, end: m.index + m[0].length });
    }
    node = walker.nextNode() as Text | null;
  }
  return tokens;
}

function serializeRangeWrapper(wrapper: HTMLElement, range: Range): string {
  const clone = wrapper.cloneNode(false) as HTMLElement;
  clone.appendChild(range.cloneContents());
  return clone.textContent?.trim() ? clone.outerHTML : "";
}

function isHeadingEl(el: Element | undefined): boolean {
  return Boolean(el && /^H[1-6]$/.test(el.tagName));
}

function isSplitTextAfterMedia(prev: BlockItem | undefined, next: BlockItem): boolean {
  return Boolean(
    prev?.type === "media" &&
      prev.id.endsWith("--media") &&
      (next.id.endsWith("--split-text--0") || next.id.endsWith("--split-text")),
  );
}

interface MeasureQueueItem {
  chunk: BlockItem;
  height: number;
  el: HTMLElement;
}

function splitChunkInDom(
  blocksEl: HTMLElement,
  item: MeasureQueueItem,
  availablePx: number,
  tempNodes: HTMLElement[],
): { fit: BlockItem; fitHeight: number; rest: MeasureQueueItem } | null {
  const { chunk, el } = item;

  if (chunk.type === "table") {
    const rows = Array.isArray(chunk.data?.rows) ? (chunk.data.rows as string[][]) : [];
    const trEls = Array.from(el.querySelectorAll<HTMLTableRowElement>("tbody tr"));
    if (rows.length < 2 || trEls.length !== rows.length) return null;
    const rowHeights = trEls.map((tr) => tr.offsetHeight);
    const chromeH = Math.max(0, el.offsetHeight - rowHeights.reduce((sum, r) => sum + r, 0));
    if (availablePx < chromeH + rowHeights[0]) return null;

    let end = 1;
    let fitH = chromeH + rowHeights[0];
    while (end < rowHeights.length && fitH + rowHeights[end] <= availablePx) {
      fitH += rowHeights[end];
      end += 1;
    }
    if (end >= rows.length) return null;

    const restProbe = el.cloneNode(true) as HTMLElement;
    const restTrs = Array.from(restProbe.querySelectorAll("tbody tr"));
    restTrs.slice(0, end).forEach((tr) => tr.remove());
    blocksEl.appendChild(restProbe);
    tempNodes.push(restProbe);

    const baseStyle = chunk.style;
    const fit: BlockItem = {
      ...chunk,
      id: `${chunk.id}--r0`,
      style: baseStyle ? { ...baseStyle, spaceAfter: 0 } : undefined,
      data: {
        ...chunk.data,
        rows: rows.slice(0, end),
        rowHeights: chunk.data.rowHeights?.slice(0, end),
      },
    };
    const restChunk: BlockItem = {
      ...chunk,
      id: `${chunk.id}--r${end}`,
      style: baseStyle ? { ...baseStyle, spaceBefore: 0 } : undefined,
      data: {
        ...chunk.data,
        rows: rows.slice(end),
        rowHeights: chunk.data.rowHeights?.slice(end),
      },
    };
    return { fit, fitHeight: fitH, rest: { chunk: restChunk, height: restProbe.offsetHeight, el: restProbe } };
  }

  const isText = chunk.type === "text";
  const isSingleGrid = chunk.type === "grid" && Array.isArray(chunk.data?.items) && chunk.data.items.length === 1;
  if (!isText && !isSingleGrid) return null;

  const probe = el.cloneNode(true) as HTMLElement;
  blocksEl.appendChild(probe);
  tempNodes.push(probe);

  const caseEl = probe.querySelector<HTMLElement>(".case-study-content");
  if (!caseEl) return null;
  const children = Array.from(caseEl.children) as HTMLElement[];
  if (children.length === 0) return null;

  const buildResult = (prefixBodyHtml: string, suffixBodyHtml: string) => {
    if (!prefixBodyHtml.trim() || !suffixBodyHtml.trim()) return null;

    // Measure exact fitted height by placing prefix HTML in probe.
    caseEl.innerHTML = prefixBodyHtml;
    const fitHeight = probe.offsetHeight;
    if (fitHeight > availablePx) return null;

    const restProbe = el.cloneNode(true) as HTMLElement;
    const restCaseEl = restProbe.querySelector<HTMLElement>(".case-study-content");
    if (!restCaseEl) return null;
    if (isSingleGrid) {
      const gridTitle = restProbe.querySelector<HTMLElement>("h3");
      const gridInnerCard = gridTitle?.parentElement;
      if (gridTitle) gridTitle.remove();
      if (gridInnerCard) {
        gridInnerCard.classList.remove("border-t", "pt-4");
      }
    }
    restCaseEl.innerHTML = suffixBodyHtml;
    blocksEl.appendChild(restProbe);
    tempNodes.push(restProbe);

    const baseStyle = chunk.style;
    if (isText) {
      const fit: BlockItem = {
        ...chunk,
        id: `${chunk.id}--p0`,
        style: baseStyle ? { ...baseStyle, spaceAfter: 0 } : undefined,
        data: { ...chunk.data, html: prefixBodyHtml },
      };
      const restChunk: BlockItem = {
        ...chunk,
        id: `${chunk.id}--p1`,
        style: baseStyle ? { ...baseStyle, spaceBefore: 0 } : undefined,
        data: { ...chunk.data, html: suffixBodyHtml },
      };
      return { fit, fitHeight, rest: { chunk: restChunk, height: restProbe.offsetHeight, el: restProbe } };
    }

    const item0 = chunk.data.items[0];
    const fit: BlockItem = {
      ...chunk,
      id: `${chunk.id}--p0`,
      style: baseStyle ? { ...baseStyle, spaceAfter: 0 } : undefined,
      data: { ...chunk.data, items: [{ ...item0, content: prefixBodyHtml }] },
    };
    const restChunk: BlockItem = {
      ...chunk,
      id: `${chunk.id}--p1`,
      style: baseStyle ? { ...baseStyle, spaceBefore: 0 } : undefined,
      data: { ...chunk.data, items: [{ title: "", content: suffixBodyHtml, continuation: true }] },
    };
    return { fit, fitHeight, rest: { chunk: restChunk, height: restProbe.offsetHeight, el: restProbe } };
  };

  // Single UL/OL list (or heading + UL/OL): split list item by list item.
  const lastChild = children[children.length - 1];
  if (
    (lastChild.tagName === "UL" || lastChild.tagName === "OL") &&
    children.length <= 2 &&
    (children.length === 1 || isHeadingEl(children[0]))
  ) {
    const listEl = lastChild as HTMLUListElement | HTMLOListElement;
    const liNodes = Array.from(listEl.children) as HTMLLIElement[];
    if (liNodes.length >= 2) {
      const savedLis = liNodes.map((li) => li.cloneNode(true) as HTMLLIElement);
      const isOl = listEl.tagName === "OL";
      const startAttr = isOl ? Math.max(1, parseInt(listEl.getAttribute("start") || "1", 10)) : 1;

      let fitCount = 0;
      for (let k = 1; k < savedLis.length; k++) {
        listEl.replaceChildren(...savedLis.slice(0, k).map((li) => li.cloneNode(true)));
        if (probe.offsetHeight <= availablePx) fitCount = k;
        else break;
      }
      if (fitCount >= 1 && fitCount < savedLis.length) {
        listEl.replaceChildren(...savedLis.slice(0, fitCount).map((li) => li.cloneNode(true)));
        const prefixBodyHtml = caseEl.innerHTML;
        const suffixList = listEl.cloneNode(false) as HTMLElement;
        if (isOl) suffixList.setAttribute("start", String(startAttr + fitCount));
        suffixList.replaceChildren(...savedLis.slice(fitCount).map((li) => li.cloneNode(true)));
        return buildResult(prefixBodyHtml, suffixList.outerHTML);
      }
      return null;
    }
  }

  // Walk direct block children to locate overflowing boundary (and split long <p> word-by-word via Range).
  const savedOuters = children.map((c) => c.outerHTML);
  let boundaryIdx = 0;
  for (let i = 0; i < children.length; i++) {
    caseEl.innerHTML = savedOuters.slice(0, i + 1).join("");
    if (probe.offsetHeight > availablePx) {
      boundaryIdx = i;
      break;
    }
    boundaryIdx = i + 1;
  }

  if (boundaryIdx === 0 || boundaryIdx < children.length) {
    const targetIdx = boundaryIdx;
    const beforeHtml = savedOuters.slice(0, targetIdx).join("");
    const afterHtml = savedOuters.slice(targetIdx + 1).join("");

    // Try splitting targetChild word-by-word if it is a <p>.
    caseEl.innerHTML = savedOuters.slice(0, targetIdx + 1).join("");
    const targetEl = caseEl.lastElementChild as HTMLElement | null;
    if (targetEl && targetEl.tagName === "P") {
      const pAttrs = Array.from(targetEl.attributes);
      const originalTargetHtml = targetEl.innerHTML;
      const scratchP = document.createElement("p");
      pAttrs.forEach((a) => scratchP.setAttribute(a.name, a.value));
      scratchP.innerHTML = originalTargetHtml;
      const totalTokens = collectWordTokens(scratchP);
      if (totalTokens.length >= 8) {
        let low = 4;
        let high = totalTokens.length - 3;
        let bestMid = -1;
        while (low <= high) {
          const mid = Math.floor((low + high) / 2);
          const tok = totalTokens[mid - 1];
          if (!tok) break;
          const r = document.createRange();
          r.setStart(scratchP, 0);
          r.setEnd(tok.node, tok.end);
          const candidateHtml = serializeRangeWrapper(scratchP, r);
          caseEl.innerHTML = beforeHtml + candidateHtml;
          if (probe.offsetHeight <= availablePx) {
            bestMid = mid;
            low = mid + 1;
          } else {
            high = mid - 1;
          }
        }
        if (bestMid >= 4 && bestMid <= totalTokens.length - 3) {
          const cutTok = totalTokens[bestMid - 1];
          const nextTok = totalTokens[bestMid];
          if (cutTok && nextTok) {
            const prefixR = document.createRange();
            prefixR.setStart(scratchP, 0);
            prefixR.setEnd(cutTok.node, cutTok.end);
            const suffixR = document.createRange();
            suffixR.setStart(nextTok.node, nextTok.start);
            suffixR.setEnd(scratchP, scratchP.childNodes.length);
            const prefixP = serializeRangeWrapper(scratchP, prefixR);
            const suffixP = serializeRangeWrapper(scratchP, suffixR);
            const res = buildResult(`${beforeHtml}${prefixP}`, `${suffixP}${afterHtml}`);
            if (res) return res;
          }
        }
      }
    }

    // Fallback: split cleanly between child elements if at least 1 non-heading child fits before targetIdx.
    if (targetIdx > 0) {
      let safeCut = targetIdx;
      while (safeCut > 0 && isHeadingEl(children[safeCut - 1])) {
        safeCut -= 1;
      }
      if (safeCut > 0) {
        return buildResult(savedOuters.slice(0, safeCut).join(""), savedOuters.slice(safeCut).join(""));
      }
    }
  }

  return null;
}

export function useFolderPagination({
  project, assetNumber, lang, desk, spread, preparing = false,
}: FolderInfo & {
  desk: RefObject<HTMLDivElement | null>;
  spread: boolean;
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

  const mode = [lang, spread, assetNumber].join("-");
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

    // The folder scales and rotates on entry; always paginate against its untransformed PC paper dimensions.
    const deskHeight = deskEl.clientHeight;
    const page1SheetH = deskHeight * 0.94;
    const contSheetH = deskHeight * 0.94;

    const stageCS = getComputedStyle(stageEl);
    const padV = (parseFloat(stageCS.paddingTop) || 0) + (parseFloat(stageCS.paddingBottom) || 0);
    const footerEl = footerWrapEl.querySelector<HTMLElement>(".file-sheet-footer");
    const footerH = footerEl ? footerEl.offsetHeight : 24;
    const bottomSafetyPx = 6;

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
      : 28;

    const page1Budget = Math.max(0, Math.floor(page1SheetH - padV - footerH - bottomSafetyPx - introH - blocksIntroHeaderH));
    const contBudget = Math.max(72, Math.floor(contSheetH - padV - footerH - bottomSafetyPx - contTopGap));

    const chunkEls = Array.from(blocksEl.children) as HTMLElement[];
    const queue: MeasureQueueItem[] = chunks.map((chunk, idx) => ({
      chunk,
      height: chunkEls[idx]?.offsetHeight ?? 80,
      el: chunkEls[idx],
    }));

    const built: SummaryPage[] = [{ pageNumber: 1, showIntro: true, blocks: [] }];
    const tempNodes: HTMLElement[] = [];

    try {
      let current = built[0];
      let used = 0;
      let budget = page1Budget;

      let safetyGuard = 0;
      while (queue.length > 0 && safetyGuard++ < 400) {
        const item = queue.shift()!;
        const isFirstOnPage = current.blocks.length === 0;
        const prevChunk = current.blocks[current.blocks.length - 1];
        const gap = isFirstOnPage
          ? 0
          : isSplitTextAfterMedia(prevChunk, item.chunk)
            ? Math.max(0, rowGap - 4)
            : rowGap;
        const available = budget - used - gap;

        if (available > 0 && item.height <= available) {
          current.blocks.push(item.chunk);
          used += gap + item.height;
          continue;
        }

        const split = available > 28 && item.el
          ? splitChunkInDom(blocksEl, item, available, tempNodes)
          : null;
        if (split) {
          current.blocks.push(split.fit);
          used += gap + split.fitHeight;
          current = { pageNumber: built.length + 1, showIntro: false, blocks: [] };
          built.push(current);
          used = 0;
          budget = contBudget;
          queue.unshift(split.rest);
          continue;
        }

        if (isFirstOnPage && !current.showIntro) {
          // Oversized atomic block on an already-blank continuation page: force placement to ensure forward progress.
          current.blocks.push(item.chunk);
          used = item.height;
          continue;
        }

        // Start a fresh page and re-evaluate this item cleanly against contBudget.
        current = { pageNumber: built.length + 1, showIntro: false, blocks: [] };
        built.push(current);
        used = 0;
        budget = contBudget;
        queue.unshift(item);
      }
    } finally {
      tempNodes.forEach((node) => node.remove());
    }

    const result = {
      project, chunks, mode, revision, pages: built,
      width: deskEl.clientWidth, height: deskEl.clientHeight,
    };
    if (!spread) stackedLayouts.set(project, result);
    setMeasured(result);
  }, [chunks, desk, mode, needsMeasure, project, revision, spread]);

  useLayoutEffect(() => {
    if (preparing) return;
    const el = desk.current;
    if (!el) return;
    let width = el.clientWidth;
    let height = el.clientHeight;
    // A cached page must also fit the real dialog, including after a resize
    // that happened while the folder was closed.
    if (initial && !spread && (width !== initial.width || height !== initial.height)) {
      setRevision(value => value + 1);
    }
    let frame = 0;
    const invalidate = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setRevision((value) => value + 1));
    };
    const observer = new ResizeObserver(() => {
      if (width === el.clientWidth && height === el.clientHeight) return;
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
  }, [desk, initial, preparing, spread]);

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
            <div
              key={`${chunk.id}-${i}`}
              data-chunk-idx={i}
              data-split-part={chunk.id.endsWith("--split-text--0") || chunk.id.endsWith("--split-text") ? "text" : undefined}
              className="file-measure-chunk"
            >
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
