import type { BlockItem } from "./editorBlockTypes";
import { readProjectContent } from "./projectContent";
import type { NormalizedProject } from "./usePortfolioProjects";

export interface SummaryPage {
  pageNumber: number;
  showIntro: boolean;
  blocks: BlockItem[];
}

const PAGE_CAPACITY = 0.94;
const SPARSE_PAGE_THRESHOLD = 0.62;

function stripHtmlText(html = "") {
  return html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim();
}

function countWords(text: string) {
  return text ? text.split(/\s+/).filter(Boolean).length : 0;
}

function isHeadingTag(tagName: string) {
  return /^H[1-6]$/.test(tagName);
}

function styleSpacingCost(block: BlockItem) {
  const s = block.style;
  if (!s) return 0;
  const extraPx = Math.max(0, s.spaceBefore ?? 0) + Math.max(0, s.spaceAfter ?? 0) + Math.max(0, (s.padding ?? 0) * 1.4);
  const lineBoost = s.lineHeight && s.lineHeight > 1.5 ? (s.lineHeight - 1.45) * 0.09 : 0;
  return extraPx / 520 + lineBoost;
}

function splitLongParagraphHtml(html: string): string[] {
  if (typeof DOMParser === "undefined") return [html];
  const doc = new DOMParser().parseFromString(html, "text/html");
  const root = doc.body.firstElementChild;
  if (!root || root.tagName.toUpperCase() !== "P") return [html];
  const plain = stripHtmlText(html);
  if (countWords(plain) < 45) return [html];

  const sentences = plain.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g);
  if (!sentences || sentences.length < 2) return [html];

  const chunks: string[] = [];
  let bucket = "";
  for (const s of sentences) {
    if (bucket.trim() && (countWords(bucket) >= 26 || countWords(bucket) + countWords(s) > 32)) {
      chunks.push(`<p>${bucket.trim()}</p>`);
      bucket = s;
    } else {
      bucket += s;
    }
  }
  if (bucket.trim()) chunks.push(`<p>${bucket.trim()}</p>`);
  return chunks.length > 1 ? chunks : [html];
}

function expandBlock(block: BlockItem): BlockItem[] {
  if (block.type === "grid" && Array.isArray(block.data?.items) && block.data.items.length > 1) {
    const items = block.data.items;
    return items.map((item: unknown, idx: number) => ({
      ...block,
      id: `${block.id}--grid-${idx}`,
      style: block.style
        ? {
            ...block.style,
            spaceBefore: idx === 0 ? block.style.spaceBefore : 0,
            spaceAfter: idx === items.length - 1 ? block.style.spaceAfter : 0,
          }
        : undefined,
      data: { ...block.data, items: [item] },
    }));
  }

  if (block.type === "table" && Array.isArray(block.data?.rows) && block.data.rows.length > 4) {
    const rows = block.data.rows as string[][];
    const chunks: BlockItem[] = [];
    for (let i = 0; i < rows.length; i += 4) {
      chunks.push({
        ...block,
        id: `${block.id}--tbl-${i}`,
        style: block.style
          ? {
              ...block.style,
              spaceBefore: i === 0 ? block.style.spaceBefore : 0,
              spaceAfter: i + 4 >= rows.length ? block.style.spaceAfter : 0,
            }
          : undefined,
        data: { ...block.data, rows: rows.slice(i, i + 4), rowHeights: block.data.rowHeights?.slice(i, i + 4) },
      });
    }
    return chunks;
  }

  if (block.type === "accordion" && Array.isArray(block.data?.items) && block.data.items.length > 3) {
    const items = block.data.items;
    const chunks: BlockItem[] = [];
    for (let i = 0; i < items.length; i += 2) {
      chunks.push({
        ...block,
        id: `${block.id}--acc-${i}`,
        style: block.style
          ? {
              ...block.style,
              spaceBefore: i === 0 ? block.style.spaceBefore : 0,
              spaceAfter: i + 2 >= items.length ? block.style.spaceAfter : 0,
            }
          : undefined,
        data: { ...block.data, items: items.slice(i, i + 2) },
      });
    }
    return chunks;
  }

  if (block.type === "split-banner") {
    const splitChunks: BlockItem[] = [];
    const hasMedia = Boolean(block.data?.mediaUrl);
    const titleHtml = block.data?.title ? `<h3>${String(block.data.title)}</h3>` : "";
    const contentHtml = String(block.data?.content || "").trim();
    const combinedHtml = `${titleHtml}${contentHtml}`;
    if (hasMedia && combinedHtml) {
      splitChunks.push({
        ...block,
        id: `${block.id}--media`,
        type: "media",
        style: block.style ? { ...block.style, spaceAfter: 0 } : undefined,
        data: {
          url: block.data.mediaUrl,
          mediaType: block.data.mediaType,
          aspectRatio: block.data.aspectRatio,
          objectFit: block.data.objectFit,
        },
      });
      const textExpanded = expandBlock({
        ...block,
        id: `${block.id}--text`,
        type: "text",
        style: block.style ? { ...block.style, spaceBefore: 0 } : undefined,
        data: { html: combinedHtml },
      });
      return [...splitChunks, ...textExpanded];
    }
    return [block];
  }

  if (block.type !== "text") return [block];
  const rawHtml = String(block.data?.html || "").trim();
  if (!rawHtml) return [];
  if (typeof DOMParser === "undefined") return [block];

  const doc = new DOMParser().parseFromString(rawHtml, "text/html");
  const children = Array.from(doc.body.children);
  if (children.length === 0) return [block];

  const rawChunks: string[] = [];
  for (const el of children) {
    const tag = el.tagName.toUpperCase();
    if ((tag === "UL" || tag === "OL") && el.children.length > 5) {
      const items = Array.from(el.children);
      for (let i = 0; i < items.length; i += 4) {
        const clone = el.cloneNode(false) as HTMLElement;
        if (tag === "OL" && i > 0) clone.setAttribute("start", String(i + 1));
        for (const item of items.slice(i, i + 4)) clone.appendChild(item.cloneNode(true));
        rawChunks.push(clone.outerHTML);
      }
      continue;
    }
    const text = stripHtmlText(el.outerHTML);
    if (!text && !el.querySelector("img, hr, table, video")) continue;
    for (const part of splitLongParagraphHtml(el.outerHTML)) {
      rawChunks.push(part);
    }
  }

  if (rawChunks.length <= 1) return [block];

  const merged: string[] = [];
  for (let i = 0; i < rawChunks.length; i++) {
    const current = rawChunks[i];
    const match = current.match(/^<([a-zA-Z0-9]+)/);
    const tag = match ? match[1].toUpperCase() : "";
    if (isHeadingTag(tag) && i + 1 < rawChunks.length && countWords(stripHtmlText(rawChunks[i + 1])) <= 36) {
      merged.push(`${current}${rawChunks[i + 1]}`);
      i += 1;
    } else {
      merged.push(current);
    }
  }

  return merged.map((html, idx) => ({
    ...block,
    id: `${block.id}--${idx}`,
    style: block.style
      ? {
          ...block.style,
          spaceBefore: idx === 0 ? block.style.spaceBefore : 0,
          spaceAfter: idx === merged.length - 1 ? block.style.spaceAfter : 0,
        }
      : undefined,
    data: { ...block.data, html },
  }));
}

export function expandSummaryChunks(project: NormalizedProject): BlockItem[] {
  const { blocks } = readProjectContent(project.detailedContent || "");
  const visible = blocks.filter(({ isHidden, type, data }) => {
    if (isHidden) return false;
    if (type === "media") return Boolean(data?.url);
    if (type === "carousel") return Boolean(data?.images?.length);
    return true;
  });

  const ordered = [...visible].sort(
    (a, b) =>
      (a.position?.y ?? Number.MAX_SAFE_INTEGER) - (b.position?.y ?? Number.MAX_SAFE_INTEGER) ||
      (a.position?.x ?? 0) - (b.position?.x ?? 0),
  );

  return ordered.flatMap(expandBlock);
}

function estimateBlockWeight(block: BlockItem): number {
  const { type, data } = block;
  const extra = styleSpacingCost(block);
  switch (type) {
    case "divider":
      return 0.035 + extra;
    case "media": {
      const ratio = data?.aspectRatio === "square" ? 0.42 : data?.aspectRatio === "4/3" ? 0.39 : 0.35;
      return Math.min(0.88, ratio + (data?.caption ? 0.05 : 0) + extra);
    }
    case "carousel":
      return Math.min(0.88, 0.38 + extra);
    case "split-banner": {
      const bodyWords = countWords(`${data?.title || ""} ${stripHtmlText(data?.content || "")}`);
      return Math.min(0.88, Math.max(0.32, 0.25 + bodyWords / 235 + extra));
    }
    case "table": {
      const rowCount = Array.isArray(data?.rows) ? data.rows.length : 1;
      return Math.min(0.9, 0.14 + rowCount * 0.095 + extra);
    }
    case "grid": {
      const items: { title?: string; content?: string }[] = Array.isArray(data?.items) ? data.items : [];
      const totalItemsWeight = items.reduce(
        (sum, it) => sum + 0.085 + countWords(`${it.title || ""} ${stripHtmlText(it.content || "")}`) / 210,
        0,
      );
      return Math.min(0.9, 0.04 + totalItemsWeight + extra);
    }
    case "accordion": {
      const items: { title?: string; content?: string }[] = Array.isArray(data?.items) ? data.items : [];
      const rowCost = items.reduce((sum, it) => sum + 0.085 + countWords(stripHtmlText(it.content || "")) / 260, 0);
      return Math.min(0.9, 0.06 + rowCost + extra);
    }
    case "text":
    default: {
      const html = String(data?.html || "");
      const words = countWords(stripHtmlText(html));
      const headings = (html.match(/<h[1-6]\b/gi) || []).length;
      const listItems = (html.match(/<li\b/gi) || []).length;
      const blockquotes = (html.match(/<blockquote\b/gi) || []).length;
      const sizeBoost = block.style?.fontSize === "xl" ? 1.2 : block.style?.fontSize === "lg" ? 1.1 : 1;
      const weight = (0.04 + words / 215 + headings * 0.045 + listItems * 0.02 + blockquotes * 0.032) * sizeBoost + extra;
      return Math.min(0.92, Math.max(0.055, weight));
    }
  }
}

function pageWeight(page: SummaryPage, introWeight: number): number {
  const base = page.showIntro ? introWeight : 0;
  return page.blocks.reduce((sum, blk) => sum + estimateBlockWeight(blk), base);
}

/**
 * Fallback heuristic pagination used before exact DOM measurements arrive in the browser.
 */
export function paginateSummaryBlocks(project: NormalizedProject, preExpanded?: BlockItem[]): SummaryPage[] {
  const chunks = preExpanded ?? expandSummaryChunks(project);

  const descWords = countWords(project.desc || project.title);
  const linkCost = project.liveUrl ? 0.07 : 0;
  const introWeight = Math.min(0.60, 0.25 + Math.min(0.28, descWords * 0.0045) + linkCost);

  const pages: SummaryPage[] = [{ pageNumber: 1, showIntro: true, blocks: [] }];
  if (chunks.length === 0) return pages;

  let currentPage = pages[0];
  let usedWeight = introWeight;

  for (const chunk of chunks) {
    const chunkWeight = estimateBlockWeight(chunk);
    const hasContentOnPage = currentPage.showIntro || currentPage.blocks.length > 0;
    if (hasContentOnPage && usedWeight + chunkWeight > PAGE_CAPACITY) {
      currentPage = {
        pageNumber: pages.length + 1,
        showIntro: false,
        blocks: [chunk],
      };
      pages.push(currentPage);
      usedWeight = chunkWeight;
    } else {
      currentPage.blocks.push(chunk);
      usedWeight += chunkWeight;
    }
  }

  for (let i = 0; i < pages.length - 1; i++) {
    const fill = pageWeight(pages[i], introWeight);
    const nextBlocks = pages[i + 1].blocks;
    if (fill < SPARSE_PAGE_THRESHOLD && nextBlocks.length > 0) {
      const candidate = nextBlocks[0];
      const candidateWeight = estimateBlockWeight(candidate);
      if (fill + candidateWeight <= 0.96) {
        pages[i].blocks.push(nextBlocks.shift()!);
        if (nextBlocks.length === 0) {
          pages.splice(i + 1, 1);
          i -= 1;
        }
      }
    }
  }

  return pages.map((p, idx) => ({ ...p, pageNumber: idx + 1 }));
}
