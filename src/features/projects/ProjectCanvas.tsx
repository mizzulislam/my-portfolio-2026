import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import {
  ArrowDown, ArrowDownToLine, ArrowUp, ArrowUpToLine, ChevronDown, Columns2, Copy,
  Eye, EyeOff, FileText, FlipHorizontal2, FlipVertical2, GalleryHorizontal, Group,
  Hash, Image, Languages, Layers, Lock, Minus, PanelTop, Plus, RotateCcw, RotateCw,
  Square, Table, Trash2, Ungroup, Unlock, type LucideIcon,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Textarea } from "@/src/components/ui/textarea";
import { Tooltip } from "@/src/components/ui/Tooltip";

import { useStudioRichText } from "./RichTextContext";
import { cn } from "@/src/lib/utils";
import { toast } from "sonner";
import type { TranslateLang } from "@/src/lib/translate";
import { BlockRenderer, resolveBlockStyleCss } from "./ProjectBlocks";
import { CanvasBlockWrapper, type SnapLines } from "./CanvasBlockWrapper";
import { StudioBottomDock, type StudioToolMode } from "./StudioBottomDock";
import {
  HorizontalRuler, RULER_SIZE, StudioCornerBox, StudioGuidesOverlay, VerticalRuler, type StudioGuide,
} from "./StudioRulers";
import {
  canvasWidth, livePageGutterBottom, livePageGutterTop, livePageGutterX, liveSubpageWidth, type FrameConfig,
} from "./projectContent";
import type { BlockItem, BlockPreset, BlockStyle, BlockType, ShapeKind } from "./editorBlockTypes";
import type { ProjectLanguage } from "./ProjectPage";

export const elementTypes: { type: BlockType; label: string; icon: LucideIcon }[] = [
  { type: "text", label: "Teks", icon: FileText },
  { type: "media", label: "Foto atau video", icon: Image },
  { type: "grid", label: "Kolom", icon: Columns2 },
  { type: "split-banner", label: "Teks dan media", icon: PanelTop },
  { type: "table", label: "Tabel", icon: Table },
  { type: "accordion", label: "Tanya jawab", icon: Layers },
  { type: "carousel", label: "Galeri", icon: GalleryHorizontal },
  { type: "divider", label: "Garis pemisah", icon: Minus },
  { type: "shape", label: "Bentuk Vektor", icon: Square },
];

export function blockLabel(block: BlockItem) {
  if (block.type === "shape") {
    const map: Record<string, string> = {
      rectangle: "Rectangle",
      line: "Line",
      arrow: "Arrow",
      ellipse: "Ellipse",
      polygon: "Polygon",
      star: "Star",
      pen: "Pen Path",
      pencil: "Pencil Stroke",
    };
    return map[block.data?.kind || "rectangle"] || "Bentuk";
  }
  return elementTypes.find(({ type }) => type === block.type)?.label ?? "Elemen";
}

type UpdateBlock = (id: string, changes: Partial<BlockItem>) => void;
export type ViewportPreset = "desktop" | "tablet" | "mobile";

const RichTextEditor = lazy(() => import("@/src/components/admin/RichTextEditor"));

function BlockFields({ block, update, lang }: { block: BlockItem; update: UpdateBlock; lang: ProjectLanguage }) {
  const { data, type } = block;
  const change = (changes: Record<string, unknown>) => update(block.id, { data: { ...data, ...changes } });
  switch (type) {
    case "text":
      return <Suspense fallback={<div aria-busy="true" style={{ minHeight: 80 }} />}><RichTextEditor blockId={block.id} value={data.html || ""} onChange={(html) => change({ html })} minHeight={80} /></Suspense>;
    case "table":
      return (
        <table className="w-full text-sm">
          <thead><tr>{data.headers.map((header: string, i: number) => (
            <th className="min-w-32 p-1" key={i}>
              <Input aria-label={`Judul kolom ${i + 1}`} value={header}
                onChange={(e) => change({ headers: data.headers.map((v: string, j: number) => i === j ? e.target.value : v) })} />
            </th>
          ))}</tr></thead>
          <tbody>{data.rows.map((row: string[], i: number) => (
            <tr key={i}>{row.map((cell, j) => (
              <td key={j} className="p-1">
                <Input aria-label={`Baris ${i + 1}, kolom ${j + 1}`} value={cell}
                  onChange={(e) => change({ rows: data.rows.map((r: string[], n: number) =>
                    n === i ? r.map((v, m) => m === j ? e.target.value : v) : r) })} />
              </td>
            ))}</tr>
          ))}</tbody>
        </table>
      );
    case "grid":
    case "accordion": {
      const grid = type === "grid";
      const editItem = (index: number, key: string, value: string) => change({
        items: data.items.map((item: object, i: number) => i === index ? { ...item, [key]: value } : item),
      });
      return (
        <div className={cn("grid gap-3", grid && "@lg:grid-cols-2", grid && data.columns === 3 && "@2xl:grid-cols-3")}>
          {data.items.map((item: { title: string; content: string }, i: number) => (
            <div key={i} className="space-y-2">
              <Input aria-label={`${grid ? "Judul" : "Pertanyaan"} ${i + 1}`} className="font-semibold" value={item.title} onChange={(e) => editItem(i, "title", e.target.value)} />
              <Textarea aria-label={`${grid ? "Isi" : "Jawaban"} ${i + 1}`} rows={3} value={item.content} onChange={(e) => editItem(i, "content", e.target.value)} />
            </div>
          ))}
        </div>
      );
    }
    case "split-banner":
      return (
        <div className="grid items-start gap-4 @lg:grid-cols-2">
          <div className={data.layout === "right" ? "@lg:order-last" : ""}>
            {data.mediaUrl ? (
              <BlockRenderer
                block={{
                  ...block,
                  type: "media",
                  data: {
                    url: data.mediaUrl,
                    mediaType: data.mediaType,
                    aspectRatio: data.aspectRatio,
                    objectFit: data.objectFit,
                  },
                }}
                lang={lang}
              />
            ) : (
              <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Pilih media di Panel Kanan</p>
            )}
          </div>
          <div className="min-w-0 space-y-2">
            <Input
              aria-label="Judul sorotan"
              className="h-auto border-transparent bg-transparent px-1 py-0.5 font-display text-2xl font-bold tracking-tight focus-visible:border-primary/40 focus-visible:bg-muted/30"
              value={data.title}
              onChange={(e) => change({ title: e.target.value })}
            />
            <Suspense fallback={<div aria-busy="true" style={{ minHeight: 64 }} />}><RichTextEditor blockId={block.id} value={data.content || ""} onChange={(html) => change({ content: html })} minHeight={64} /></Suspense>
          </div>
        </div>
      );
    default:
      return <BlockRenderer block={block} lang={lang} />;
  }
}

export function ProjectCanvas({
  blocks,
  selectedIds,
  selectIds,
  frameSelected,
  onSelectFrame,
  frameConfig,
  onUpdateFrame,
  update,
  onAutoBlockHeight,
  onMoveSelectedDelta,
  addBlock,
  insertShape,
  insertPresetBlock,
  duplicate,
  remove,
  onCompactGaps,
  openLeftAssets,
  openProperties,
  lang,
  onLanguageChange,
  onTranslate,
  onReset,
  toolMode = "select",
  onToolModeChange,
  isSaving = false,
  zoomMode,
  onZoomChange,
  onScaleChange,
  documentColors = [],
  showRulers = false,
  onToggleRulers,
  guides = [],
  onAddGuide,
  onUpdateGuide,
  onRemoveGuide,
  onClearGuides,
  snapEnabled = true,
  rulerToast = null,
  hoveredBlockId = null,
  onHoverBlock,
  onMoveLayer,
  onGroupSelection,
  onUngroupSelection,
  onViewportYChange,
  autoCompactHeight = false,
}: {
  blocks: BlockItem[];
  selectedIds: string[];
  selectIds: (ids: string[]) => void;
  frameSelected: boolean;
  onSelectFrame: (val: boolean) => void;
  frameConfig: FrameConfig;
  onUpdateFrame: (patch: Partial<FrameConfig>) => void;
  update: UpdateBlock;
  onAutoBlockHeight?: (id: string, naturalH: number) => void;
  onMoveSelectedDelta: (dx: number, dy: number) => void;
  addBlock: (type: BlockType) => void;
  insertShape: (
    kind: ShapeKind,
    customPath?: { viewBox?: string; pathData?: string; x: number; y: number; w: number; h: number; container?: "frame" | "canvas" },
  ) => void;
  insertPresetBlock: (preset: BlockPreset) => void;
  duplicate: (id?: string) => void;
  remove: (id?: string) => void;
  onCompactGaps?: () => void;
  openLeftAssets: () => void;
  openProperties: () => void;
  lang: ProjectLanguage;
  onLanguageChange: (lang: TranslateLang) => void;
  onTranslate: (from: TranslateLang, to: TranslateLang) => Promise<void>;
  onReset: () => void;
  toolMode?: StudioToolMode;
  onToolModeChange?: (mode: StudioToolMode) => void;
  isSaving?: boolean;
  zoomMode: "fit" | number;
  onZoomChange: (mode: "fit" | number) => void;
  onScaleChange?: (scale: number) => void;
  documentColors?: string[];
  showRulers?: boolean;
  onToggleRulers?: () => void;
  guides?: StudioGuide[];
  onAddGuide?: (guide: Omit<StudioGuide, "id">) => void;
  onUpdateGuide?: (id: string, pos: number) => void;
  onRemoveGuide?: (id: string) => void;
  onClearGuides?: () => void;
  snapEnabled?: boolean;
  rulerToast?: string | null;
  hoveredBlockId?: string | null;
  onHoverBlock?: (blockId: string | null) => void;
  onMoveLayer?: (id: string, dir: "up" | "down" | "front" | "back") => void;
  onGroupSelection?: () => void;
  onUngroupSelection?: (groupId?: string) => void;
  onViewportYChange?: (frameY: number) => void;
  autoCompactHeight?: boolean;
}) {
  const { setFocusedBlock } = useStudioRichText();
  const stageRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const artboardRef = useRef<HTMLDivElement>(null);
  const contentOriginRef = useRef<HTMLDivElement>(null);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const frameDragRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const panDragRef = useRef<{ x: number; y: number; left: number; top: number; panX: number } | null>(null);
  const boxDragRef = useRef<{ kind: "marquee" | "draw"; startX: number; startY: number; moved: boolean } | null>(null);
  const drawPtsRef = useRef<[number, number][]>([]);

  const [paneSize, setPaneSize] = useState({ width: canvasWidth, height: 600 });
  const [origin, setOrigin] = useState({ x: 32, y: 32 });
  const [device, setDevice] = useState<ViewportPreset>("desktop");
  const [activeSnap, setActiveSnap] = useState<SnapLines>({ vertical: [], horizontal: [] });
  const [multiDragOffset, setMultiDragOffset] = useState<{ dx: number; dy: number } | null>(null);
  const [marqueeBox, setMarqueeBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [drawShapeBox, setDrawShapeBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [ctxMenu, setCtxMenu] = useState<{ block: BlockItem; x: number; y: number } | null>(null);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [panX, setPanX] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [drawPts, setDrawPts] = useState<[number, number][]>([]);
  const [cursorPt, setCursorPt] = useState<[number, number] | null>(null);

  const isHandActive = toolMode === "hand" || spaceHeld;
  const isDrawActive = toolMode === "pen" || toolMode === "pencil";
  const isShapeDrawTool = toolMode.startsWith("draw:");

  const selected = selectedIds.length === 1 ? blocks.find((b) => b.id === selectedIds[0]) : undefined;
  const frameBlocks = useMemo(() => blocks.filter((b) => b.container !== "canvas"), [blocks]);
  const canvasBlocks = useMemo(() => blocks.filter((b) => b.container === "canvas"), [blocks]);
  const activeFrameWidth = frameConfig.w || canvasWidth;
  const minContentHeight = Math.max(480, ...frameBlocks.map(({ position }) => (position?.y ?? 0) + (position?.h ?? 0) + 12));
  const frameHeight = Math.max(minContentHeight, frameConfig.h ?? minContentHeight);

  const effectiveWidth = device === "mobile" ? 375 : device === "tablet" ? 540 : paneSize.width;
  const flow = device !== "desktop" || (zoomMode === "fit" && paneSize.width < 560);
  const pageGutterX = flow ? 0 : livePageGutterX;
  const pageGutterTop = flow ? 0 : livePageGutterTop;
  const pageGutterBottom = flow ? 0 : livePageGutterBottom;
  const artboardWidth = flow ? activeFrameWidth : activeFrameWidth + pageGutterX * 2;
  const artboardHeight = flow ? frameHeight : frameHeight + pageGutterTop + pageGutterBottom;
  const fitScale = Math.min(1, Math.max(0.35, (paneSize.width - 104) / artboardWidth));
  const scale = zoomMode === "fit" ? fitScale : zoomMode;

  const extraLeft = useMemo(
    () => (flow ? 0 : Math.max(0, ...canvasBlocks.map((b) => -(b.position?.x ?? 0) - pageGutterX + 48))),
    [flow, canvasBlocks, pageGutterX],
  );
  const extraRight = useMemo(
    () => (flow ? 0 : Math.max(0, ...canvasBlocks.map((b) => (b.position?.x ?? 0) + (b.position?.w ?? 0) - (activeFrameWidth + pageGutterX) + 48))),
    [flow, canvasBlocks, activeFrameWidth, pageGutterX],
  );
  const extraTop = useMemo(
    () => (flow ? 0 : Math.max(0, ...canvasBlocks.map((b) => -(b.position?.y ?? 0) - pageGutterTop + 48))),
    [flow, canvasBlocks, pageGutterTop],
  );
  const extraBottom = useMemo(
    () => (flow ? 0 : Math.max(0, ...canvasBlocks.map((b) => (b.position?.y ?? 0) + (b.position?.h ?? 0) - (frameHeight + pageGutterBottom) + 48))),
    [flow, canvasBlocks, frameHeight, pageGutterBottom],
  );

  const totalWorkspaceW = (artboardWidth + extraLeft + extraRight) * scale;
  const needsHorizontalScroll = !flow && totalWorkspaceW > Math.max(0, paneSize.width - 80);
  const hasBlocks = blocks.length > 0;

  const siblingTargets = useMemo<SnapLines>(() => {
    const selSet = new Set(selectedIds);
    const v: number[] = [];
    const h: number[] = [];
    for (const b of blocks) {
      if (selSet.has(b.id) || !b.position) continue;
      v.push(b.position.x, Math.round(b.position.x + b.position.w / 2), b.position.x + b.position.w);
      h.push(b.position.y, Math.round(b.position.y + b.position.h / 2), b.position.y + b.position.h);
    }
    return { vertical: v, horizontal: h };
  }, [blocks, selectedIds]);

  const computeViewportCenterY = useCallback(() => {
    const vp = viewportRef.current;
    const originEl = contentOriginRef.current ?? artboardRef.current;
    if (!vp || !originEl) return 120;
    const vpRect = vp.getBoundingClientRect();
    const originRect = originEl.getBoundingClientRect();
    const centerClientY = vpRect.top + vpRect.height * 0.42;
    return Math.max(24, Math.round((centerClientY - originRect.top) / scale));
  }, [scale]);

  useEffect(() => {
    onViewportYChange?.(computeViewportCenterY());
  });

  useEffect(() => {
    if (!ctxMenu) return;
    const close = () => setCtxMenu(null);
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", close);
    };
  }, [ctxMenu]);

  useEffect(() => {
    onScaleChange?.(scale);
  }, [scale, onScaleChange]);

  const frameCss = useMemo(() => resolveBlockStyleCss(frameConfig.style), [frameConfig.style]);

  // Combined bounding box when >= 2 blocks (or a Group) are selected
  const groupBounds = useMemo(() => {
    if (selectedIds.length < 2) return null;
    const picked = blocks.filter((b) => selectedIds.includes(b.id) && b.position);
    if (picked.length < 2) return null;
    const minX = Math.min(...picked.map((b) => b.position!.x));
    const minY = Math.min(...picked.map((b) => b.position!.y));
    const maxX = Math.max(...picked.map((b) => b.position!.x + b.position!.w));
    const maxY = Math.max(...picked.map((b) => b.position!.y + b.position!.h));
    return { x: minX - 4, y: minY - 4, w: maxX - minX + 8, h: maxY - minY + 8 };
  }, [blocks, selectedIds]);

  const ordered = flow ? [...blocks].sort((a, b) => a.position!.y - b.position!.y || a.position!.x - b.position!.x) : blocks;

  useEffect(() => {
    if (!langMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) setLangMenuOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLangMenuOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [langMenuOpen]);

  const runTranslate = async (from: TranslateLang, to: TranslateLang) => {
    if (translating) return;
    setTranslating(true);
    setLangMenuOpen(false);
    onLanguageChange(to);
    try {
      await onTranslate(from, to);
      toast.success(`Teks diterjemahkan (${from.toUpperCase()} → ${to.toUpperCase()}).`);
    } catch {
      toast.error("Gagal menerjemahkan teks.");
    } finally {
      setTranslating(false);
    }
  };

  const clearSelection = useCallback(() => {
    setFocusedBlock(null);
    setEditingId(null);
    selectIds([]);
    onSelectFrame(false);
  }, [setFocusedBlock, selectIds, onSelectFrame]);

  useEffect(() => {
    if (selectedIds.length !== 1 || !selectedIds.includes(editingId || "")) {
      setEditingId(null);
    }
  }, [selectedIds, editingId]);

  // Re-center horizontal pan offset when switching zoom modes or entering horizontal overflow
  useEffect(() => {
    setPanX(0);
    const vp = viewportRef.current;
    if (!vp) return;
    const maxScrollX = vp.scrollWidth - vp.clientWidth;
    if (maxScrollX > 0) vp.scrollLeft = Math.round(maxScrollX / 2);
  }, [paneSize.width, activeFrameWidth, zoomMode, needsHorizontalScroll]);

  // Non-passive Wheel Handler: Ctrl+Scroll (Zoom In/Out) & Shift+Scroll (Horizontal Left/Right Pan)
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const step = e.deltaY < 0 ? 0.1 : -0.1;
        const base = typeof zoomMode === "number" ? zoomMode : scale;
        const next = Math.max(0.25, Math.min(2.5, Math.round((base + step) * 100) / 100));
        onZoomChange(next);
        return;
      }
      if (e.shiftKey) {
        e.preventDefault();
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        if (needsHorizontalScroll) {
          vp.scrollLeft += delta;
        } else {
          setPanX((p) => Math.max(-360, Math.min(360, p - delta)));
        }
      }
    };
    vp.addEventListener("wheel", onWheel, { passive: false });
    return () => vp.removeEventListener("wheel", onWheel);
  }, [zoomMode, scale, needsHorizontalScroll, onZoomChange]);

  const syncOrigin = useCallback(() => {
    const vp = viewportRef.current;
    const originEl = contentOriginRef.current ?? artboardRef.current;
    if (!vp || !originEl) return;
    const vpRect = vp.getBoundingClientRect();
    const originRect = originEl.getBoundingClientRect();
    setOrigin({
      x: originRect.left - vpRect.left,
      y: originRect.top - vpRect.top,
    });
  }, []);

  useLayoutEffect(() => {
    const node = viewportRef.current;
    if (!node) return;
    const updateSize = () => {
      setPaneSize({ width: node.clientWidth, height: node.clientHeight });
      syncOrigin();
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasBlocks, showRulers, zoomMode, device, activeFrameWidth, syncOrigin]);

  useLayoutEffect(() => {
    syncOrigin();
  }, [scale, blocks.length, frameHeight, frameConfig.x, frameConfig.y, panX, syncOrigin]);

  const toFrameCoords = useCallback(
    (clientX: number, clientY: number): [number, number] | null => {
      const originEl = contentOriginRef.current ?? artboardRef.current;
      if (!originEl) return null;
      const rect = originEl.getBoundingClientRect();
      const x = Math.round((clientX - rect.left) / scale);
      const y = Math.round((clientY - rect.top) / scale);
      return [x, y];
    },
    [scale],
  );

  const commitDrawnPath = useCallback(
    (pts: [number, number][], kind: "pen" | "pencil") => {
      if (pts.length < 2) return;
      const xs = pts.map(([x]) => x);
      const ys = pts.map(([, y]) => y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      const maxX = Math.max(...xs);
      const maxY = Math.max(...ys);
      const w = Math.max(40, Math.round(maxX - minX));
      const h = Math.max(40, Math.round(maxY - minY));
      const pathData = pts
        .map(([px, py], i) => `${i === 0 ? "M" : "L"}${Math.round(px - minX)},${Math.round(py - minY)}`)
        .join(" ");
      const cx = minX + w / 2;
      const cy = minY + h / 2;
      const insideFrame =
        cx >= -pageGutterX &&
        cx <= activeFrameWidth + pageGutterX &&
        cy >= -pageGutterTop &&
        cy <= frameHeight + pageGutterBottom;
      insertShape(kind, {
        viewBox: `0 0 ${w} ${h}`,
        pathData,
        x: Math.round(minX),
        y: Math.round(minY),
        w,
        h,
        container: insideFrame ? "frame" : "canvas",
      });
      setDrawPts([]);
      drawPtsRef.current = [];
      setCursorPt(null);
      onToolModeChange?.("select");
    },
    [activeFrameWidth, frameHeight, pageGutterX, pageGutterTop, pageGutterBottom, insertShape, onToolModeChange],
  );

  // Keyboard support for Finishing (`Enter`) or Cancelling (`Escape`) active Pen path
  useEffect(() => {
    if (!isDrawActive) {
      setDrawPts([]);
      drawPtsRef.current = [];
      setCursorPt(null);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && toolMode === "pen" && drawPtsRef.current.length >= 2) {
        e.preventDefault();
        commitDrawnPath(drawPtsRef.current, "pen");
      } else if (e.key === "Escape") {
        setDrawPts([]);
        drawPtsRef.current = [];
        setCursorPt(null);
        onToolModeChange?.("select");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isDrawActive, toolMode, commitDrawnPath, onToolModeChange]);

  useEffect(() => {
    const isTyping = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      if (!el) return false;
      const tag = el.tagName?.toLowerCase();
      return tag === "input" || tag === "textarea" || tag === "select" || el.isContentEditable;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && !e.repeat && !isTyping(e.target)) {
        e.preventDefault();
        setSpaceHeld(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpaceHeld(false);
    };
    const onBlur = () => {
      setSpaceHeld(false);
      setIsPanning(false);
      panDragRef.current = null;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  const startFrameResize = (mode: "e" | "w" | "s" | "se" | "ne" | "sw" | "nw") => ({
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      if (frameConfig.isLocked || event.button !== 0 || !event.isPrimary) return;
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      selectIds([]);
      onSelectFrame(true);
      frameDragRef.current = { x: event.clientX, y: event.clientY, w: activeFrameWidth, h: frameHeight };
    },
    onPointerMove(event: PointerEvent<HTMLButtonElement>) {
      const start = frameDragRef.current;
      if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
      const dx = Math.round((event.clientX - start.x) / scale);
      const dy = Math.round((event.clientY - start.y) / scale);
      const nextPatch: Partial<FrameConfig> = {};
      if (mode === "e" || mode === "se" || mode === "ne") {
        nextPatch.w = Math.max(320, Math.min(1440, start.w + dx));
      } else if (mode === "w" || mode === "sw" || mode === "nw") {
        nextPatch.w = Math.max(320, Math.min(1440, start.w - dx));
      }
      if (mode === "s" || mode === "se" || mode === "sw") {
        nextPatch.h = Math.max(minContentHeight, start.h + dy);
      }
      onUpdateFrame(nextPatch);
    },
    onLostPointerCapture() {
      frameDragRef.current = null;
    },
  });

  const handleViewportPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const vp = viewportRef.current;
    if (!vp) return;
    if (isHandActive) {
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      panDragRef.current = { x: e.clientX, y: e.clientY, left: vp.scrollLeft, top: vp.scrollTop, panX };
      setIsPanning(true);
      return;
    }
    if (flow) return;
    if (isShapeDrawTool) {
      const pt = toFrameCoords(e.clientX, e.clientY);
      if (!pt) return;
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      boxDragRef.current = { kind: "draw", startX: pt[0], startY: pt[1], moved: false };
      setDrawShapeBox({ x: pt[0], y: pt[1], w: 0, h: 0 });
      return;
    }
    if (toolMode === "select") {
      const pt = toFrameCoords(e.clientX, e.clientY);
      if (!pt) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      boxDragRef.current = { kind: "marquee", startX: pt[0], startY: pt[1], moved: false };
    }
  };

  const handleViewportPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const vp = viewportRef.current;
    if (!vp || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const pan = panDragRef.current;
    if (pan) {
      if (needsHorizontalScroll) {
        vp.scrollLeft = pan.left - (e.clientX - pan.x);
      } else {
        setPanX(Math.max(-360, Math.min(360, pan.panX + (e.clientX - pan.x))));
      }
      vp.scrollTop = pan.top - (e.clientY - pan.y);
      return;
    }
    const box = boxDragRef.current;
    if (box) {
      const pt = toFrameCoords(e.clientX, e.clientY);
      if (!pt) return;
      const dx = pt[0] - box.startX;
      const dy = pt[1] - box.startY;
      if (!box.moved && Math.hypot(dx, dy) < 5) return;
      box.moved = true;
      const nextBox = {
        x: Math.min(box.startX, pt[0]),
        y: Math.min(box.startY, pt[1]),
        w: Math.abs(dx),
        h: Math.abs(dy),
      };
      if (box.kind === "draw") {
        setDrawShapeBox(nextBox);
      } else {
        setMarqueeBox(nextBox);
        onSelectFrame(false);
        const hits = blocks
          .filter((b) => {
            if (b.isLocked || !b.position) return false;
            const p = b.position;
            return (
              p.x < nextBox.x + nextBox.w &&
              p.x + p.w > nextBox.x &&
              p.y < nextBox.y + nextBox.h &&
              p.y + p.h > nextBox.y
            );
          })
          .map((b) => b.id);
        selectIds(hits);
      }
    }
  };

  const handleViewportPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (panDragRef.current) {
      panDragRef.current = null;
      setIsPanning(false);
    }
    const box = boxDragRef.current;
    if (box) {
      const pt = toFrameCoords(e.clientX, e.clientY);
      if (box.kind === "draw" && isShapeDrawTool) {
        const subTool = toolMode.slice(5);
        const cx = pt ? Math.round((box.startX + pt[0]) / 2) : box.startX;
        const cy = pt ? Math.round((box.startY + pt[1]) / 2) : box.startY;
        const insideFrame =
          cx >= -pageGutterX &&
          cx <= activeFrameWidth + pageGutterX &&
          cy >= -pageGutterTop &&
          cy <= frameHeight + pageGutterBottom;
        const container: "frame" | "canvas" = insideFrame ? "frame" : "canvas";
        if (subTool === "text") {
          onToolModeChange?.("select");
          addBlock("text");
        } else {
          const kind = subTool as ShapeKind;
          if (box.moved && pt) {
            const bx = Math.min(box.startX, pt[0]);
            const by = Math.min(box.startY, pt[1]);
            const bw = Math.max(36, Math.abs(pt[0] - box.startX));
            const bh = Math.max(36, Math.abs(pt[1] - box.startY));
            insertShape(kind, { x: bx, y: by, w: bw, h: bh, container });
          } else {
            const dw = kind === "line" || kind === "arrow" ? 280 : kind === "rectangle" ? 240 : 140;
            const dh = kind === "line" || kind === "arrow" ? 44 : 140;
            insertShape(kind, {
              x: Math.round(box.startX - dw / 2),
              y: Math.round(box.startY - dh / 2),
              w: dw,
              h: dh,
              container,
            });
          }
          onToolModeChange?.("select");
        }
        setDrawShapeBox(null);
      } else if (box.kind === "marquee" && !box.moved) {
        clearSelection();
      }
      setMarqueeBox(null);
      boxDragRef.current = null;
    }
  };

  const handleDeviceChange = (preset: ViewportPreset) => {
    setDevice(preset);
    if (preset === "mobile") onUpdateFrame({ w: 375 });
    else if (preset === "tablet") onUpdateFrame({ w: 540 });
    else onUpdateFrame({ w: liveSubpageWidth });
  };

  const renderBlockNode = (block: BlockItem) => {
    const zOrder = blocks.findIndex((b) => b.id === block.id);
    const emptyMedia = (block.type === "media" && !block.data.url) || (block.type === "carousel" && !block.data.images?.length);
    const isSel = selectedIds.includes(block.id);
    const isBlockEditing = isSel && selectedIds.length === 1 && editingId === block.id;
    return (
      <CanvasBlockWrapper
        key={`${lang}-${block.id}`}
        label={`${blockLabel(block)} ${zOrder + 1}`}
        layerOrder={zOrder >= 0 ? zOrder : 0}
        maxWidth={activeFrameWidth}
        block={block}
        selected={isSel}
        multiSelected={selectedIds.length > 1 && isSel}
        hoveredFromLayer={hoveredBlockId === block.id}
        onHoverBlock={onHoverBlock}
        isEditing={isBlockEditing}
        scaleMode={toolMode === "scale"}
        onSelect={(additive) => {
          onSelectFrame(false);
          if (additive) {
            setEditingId(null);
            selectIds(isSel ? selectedIds.filter((id) => id !== block.id) : [...selectedIds, block.id]);
          } else {
            if (selectedIds[0] !== block.id) setEditingId(null);
            selectIds([block.id]);
          }
        }}
        onStartEdit={() => setEditingId(block.id)}
        onContextMenuBlock={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setCtxMenu({ block, x: e.clientX, y: e.clientY });
        }}
        scale={scale}
        flow={flow}
        guides={guides}
        siblingTargets={siblingTargets}
        snapEnabled={snapEnabled}
        onSnapChange={setActiveSnap}
        onPosition={(position) => update(block.id, { position })}
        onAutoHeight={(naturalH) => onAutoBlockHeight?.(block.id, naturalH)}
        autoCompactHeight={autoCompactHeight && block.container !== "canvas"}
        multiDragOffset={multiDragOffset}
        onMultiDragPreview={setMultiDragOffset}
        onMultiDragCommit={onMoveSelectedDelta}
      >
        {emptyMedia ? (
          <button
            type="button"
            onClick={openProperties}
            className="grid h-full min-h-24 w-full cursor-pointer place-items-center rounded-lg border border-dashed p-4 text-sm text-muted-foreground hover:bg-muted"
          >
            Tambah media di Panel Kanan
          </button>
        ) : isBlockEditing ? (
          <BlockFields block={block} update={update} lang={lang} />
        ) : (
          <div className={cn(!isBlockEditing && "pointer-events-none", block.type === "shape" && "h-full w-full")}>
            <BlockRenderer block={block} lang={lang} inEditor />
          </div>
        )}
      </CanvasBlockWrapper>
    );
  };

  return (
    <section
      ref={stageRef}
      className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-[#eceef2] dark:bg-[#1e1e1e]"
      aria-label="Ruang kerja kanvas Figma"
      onClick={clearSelection}
    >
      {/* Row 1: Flush Wall-to-Wall Top Horizontal Ruler */}
      {showRulers && !flow && onAddGuide && onClearGuides && onUpdateGuide && onRemoveGuide && (
        <div className="flex shrink-0" style={{ height: RULER_SIZE }}>
          <StudioCornerBox
            guidesCount={guides.length}
            canvasHeightPx={frameHeight}
            onAddGuide={onAddGuide}
            onClearGuides={onClearGuides}
          />
          <HorizontalRuler
            scale={scale}
            originOffset={origin.x}
            lengthPx={paneSize.width}
            selected={selected}
            guides={guides}
            onAddGuide={onAddGuide}
            onUpdateGuide={onUpdateGuide}
            onRemoveGuide={onRemoveGuide}
            artboardRef={contentOriginRef}
          />
        </div>
      )}

      {/* Row 2: Flush Left Vertical Ruler + Solid Clean Scrollable Canvas */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {showRulers && !flow && onAddGuide && onUpdateGuide && onRemoveGuide && (
          <VerticalRuler
            scale={scale}
            originOffset={origin.y}
            lengthPx={paneSize.height}
            canvasHeightPx={frameHeight}
            selected={selected}
            guides={guides}
            onAddGuide={onAddGuide}
            onUpdateGuide={onUpdateGuide}
            onRemoveGuide={onRemoveGuide}
            artboardRef={contentOriginRef}
          />
        )}

        <div className="relative flex-1 min-w-0 min-h-0">
          {!flow && isShapeDrawTool && (
            <div
              onPointerDown={handleViewportPointerDown}
              onPointerMove={handleViewportPointerMove}
              onPointerUp={handleViewportPointerUp}
              onPointerCancel={handleViewportPointerUp}
              className="absolute inset-0 z-30 cursor-crosshair select-none"
            />
          )}
          <div
            ref={viewportRef}
            tabIndex={0}
            role="region"
            aria-label="Area kerja kanvas"
            onScroll={syncOrigin}
            onPointerDown={handleViewportPointerDown}
            onPointerMove={handleViewportPointerMove}
            onPointerUp={handleViewportPointerUp}
            onPointerCancel={handleViewportPointerUp}
            className={cn(
              "admin-scrollbar h-full w-full overflow-y-auto px-10 pt-6 pb-24",
              needsHorizontalScroll ? "overflow-x-auto" : "overflow-x-hidden",
              isHandActive
                ? isPanning
                  ? "cursor-grabbing select-none"
                  : "cursor-grab select-none"
                : isShapeDrawTool
                  ? "cursor-crosshair select-none"
                  : undefined,
            )}
          >
            {/* Workspace wrapper expanding only when outside-Frame elements exist + supporting Frame X/Y & Shift+Scroll pan */}
            <div
              className="mx-auto flex w-max min-w-full justify-center"
              style={{
                paddingLeft: extraLeft * scale,
                paddingRight: extraRight * scale,
                paddingTop: extraTop * scale,
                paddingBottom: extraBottom * scale,
                transform: !flow && (frameConfig.x || frameConfig.y || (!needsHorizontalScroll && panX))
                  ? `translate(${frameConfig.x * scale + (needsHorizontalScroll ? 0 : panX)}px, ${frameConfig.y * scale}px)`
                  : undefined,
              }}
            >
              <div>
              {/* Figma Top Frame Bar (Click label to select & adjust Frame; Right side: Language + Reset + Preview) */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="mx-auto mb-1.5 flex items-center justify-between gap-2 select-none"
                style={
                  flow
                    ? { width: Math.min(effectiveWidth, Math.max(300, paneSize.width - 32)) }
                    : { width: Math.max(320, artboardWidth * scale) }
                }
              >
                <button
                  type="button"
                  onClick={() => {
                    selectIds([]);
                    onSelectFrame(true);
                  }}
                  title="Klik untuk atur ukuran, warna, & posisi Frame (F)"
                  className={cn(
                    "studio-frame-label flex min-w-0 items-center gap-1.5 rounded px-1 py-0.5 text-[11px] font-medium transition-colors cursor-pointer",
                    frameSelected ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Hash size={12} className="shrink-0 text-primary" />
                  <span className="truncate">Frame Detail Proyek</span>
                  <span className="text-[10px] opacity-65 tabular-nums">
                    {flow ? `${activeFrameWidth}px` : `${artboardWidth}px · konten ${activeFrameWidth}px`}
                  </span>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  {/* Bahasa & Terjemahan Dropdown Icon */}
                  <div ref={langMenuRef} className="relative">
                    <Tooltip label="Bahasa & Terjemahan Otomatis" side="bottom">
                      <button
                        type="button"
                        aria-label="Bahasa dan Terjemahan Frame"
                        aria-expanded={langMenuOpen}
                        onClick={() => setLangMenuOpen((v) => !v)}
                        className={cn(
                          "inline-flex h-6 items-center gap-1 rounded-md border border-border/70 bg-card/85 px-1.5 text-[11px] font-medium text-foreground shadow-2xs transition-colors hover:border-primary/50 hover:bg-card cursor-pointer",
                          langMenuOpen && "border-primary bg-card",
                        )}
                      >
                        <Languages size={12} className="text-primary" />
                        <span className="text-[10px] uppercase">{lang}</span>
                        <ChevronDown size={10} className="opacity-65" />
                      </button>
                    </Tooltip>

                    {langMenuOpen && (
                      <div className="absolute top-7 right-0 z-50 w-52 space-y-2.5 rounded-xl border border-border bg-popover p-2.5 text-xs text-popover-foreground shadow-2xl">
                        <div className="space-y-1">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Bahasa Editor
                          </p>
                          <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted/60 p-0.5">
                            {(["id", "en"] as const).map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => { onLanguageChange(opt); setLangMenuOpen(false); }}
                                className={cn(
                                  "h-6 rounded-md text-[11px] font-semibold uppercase transition-colors cursor-pointer",
                                  lang === opt ? "bg-primary text-primary-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground",
                                )}
                              >
                                {opt === "id" ? "Indonesia" : "English"}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1 border-t border-border/70 pt-2">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Terjemahkan Otomatis
                          </p>
                          <div className="grid grid-cols-2 gap-1">
                            <button
                              type="button"
                              disabled={isSaving || translating}
                              onClick={() => void runTranslate("en", "id")}
                              className="flex h-7 items-center justify-center gap-1 rounded-md border border-border/70 hover:bg-accent cursor-pointer disabled:opacity-40"
                            >
                              <Languages size={11} /> EN → ID
                            </button>
                            <button
                              type="button"
                              disabled={isSaving || translating}
                              onClick={() => void runTranslate("id", "en")}
                              className="flex h-7 items-center justify-center gap-1 rounded-md border border-border/70 hover:bg-accent cursor-pointer disabled:opacity-40"
                            >
                              <Languages size={11} /> ID → EN
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Reset Icon */}
                  <Tooltip label="Reset ke versi tersimpan" side="bottom">
                    <button
                      type="button"
                      aria-label="Reset ke versi tersimpan"
                      disabled={isSaving}
                      onClick={onReset}
                      className="grid size-6 place-items-center rounded-md border border-border/70 bg-card/85 text-amber-500 shadow-2xs transition-colors hover:border-amber-500/50 hover:bg-amber-500/10 cursor-pointer disabled:opacity-40"
                    >
                      <RotateCcw size={12} />
                    </button>
                  </Tooltip>
                </div>
              </div>

              {blocks.length === 0 ? (
                <div className="mx-auto grid min-h-[360px] max-w-2xl place-items-center rounded-xl border border-dashed border-border bg-card px-6 text-center shadow-sm">
                  <div>
                    <Layers className="mx-auto mb-3 size-8 text-primary" />
                    <h3 className="text-sm font-semibold">Frame detail proyek masih kosong</h3>
                    <p className="mt-1 mb-4 text-xs text-muted-foreground">
                      Sisipkan blok dari dock bawah atau sidebar kiri.
                    </p>
                    <Button size="sm" onClick={(e) => { e.stopPropagation(); openLeftAssets(); }}>
                      <Plus size={14} /> Tambah elemen pertama
                    </Button>
                  </div>
                </div>
              ) : (
                <div
                  className="mx-auto flex justify-center"
                  style={flow ? { width: Math.min(effectiveWidth, paneSize.width - 32) } : { width: artboardWidth * scale }}
                >
                  <div
                    ref={artboardRef}
                    onClick={(e) => {
                      e.stopPropagation();
                      selectIds([]);
                      onSelectFrame(true);
                    }}
                    className={cn(
                      "relative bg-background shadow-[0_18px_50px_rgba(0,0,0,0.2)] dark:shadow-[0_22px_60px_rgba(0,0,0,0.6)]",
                      frameSelected
                        ? frameConfig.isLocked
                          ? "ring-2 ring-amber-500"
                          : "ring-[1.5px] ring-primary"
                        : "ring-1 ring-border/65",
                      frameConfig.isHidden && "opacity-45",
                      !flow && "overflow-visible",
                    )}
                    style={{
                      ...(flow ? { width: "100%" } : { width: artboardWidth * scale, height: artboardHeight * scale }),
                      ...frameCss,
                      borderRadius: frameConfig.style?.borderRadius ? `${frameConfig.style.borderRadius}px` : undefined,
                      boxShadow: frameCss?.boxShadow,
                    }}
                  >
                    {/* Frame Lock / Hidden Badges */}
                    <div className="pointer-events-none absolute top-2 right-2 z-20 flex items-center gap-1">
                      {frameConfig.isLocked && (
                        <span className="flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-500 backdrop-blur-xs">
                          <Lock size={10} /> Frame Terkunci
                        </span>
                      )}
                      {frameConfig.isHidden && (
                        <span className="flex items-center gap-1 rounded bg-status-warning-bg px-1.5 py-0.5 text-[10px] text-status-warning-fg">
                          <EyeOff size={10} /> Disembunyikan
                        </span>
                      )}
                    </div>

                    {/* Scaled Content Grid Box anchored at live px-14 (56px) horizontal + 40px top page margins */}
                    <div
                      ref={contentOriginRef}
                      className={cn(
                        flow ? "flex flex-col gap-5 px-6 py-4" : "absolute origin-top-left",
                        (isHandActive || isShapeDrawTool) && "pointer-events-none",
                      )}
                      style={
                        flow
                          ? undefined
                          : {
                              left: pageGutterX * scale,
                              top: pageGutterTop * scale,
                              width: activeFrameWidth,
                              height: frameHeight,
                              transform: `scale(${scale})`,
                            }
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        selectIds([]);
                        onSelectFrame(true);
                      }}
                    >
                      {/* Live Subpage Top Section Eyebrow Header for 1:1 WYSIWYG context */}
                      {frameBlocks.length > 0 && (flow || (frameBlocks[0]?.position?.y ?? 0) >= 36) && (
                        <h2
                          className="showcase-title-text pointer-events-none text-foreground select-none"
                          style={
                            flow
                              ? { marginBottom: 4 }
                              : {
                                  position: "absolute",
                                  left: frameBlocks[0]?.position?.x ?? 24,
                                  top: Math.max(0, (frameBlocks[0]?.position?.y ?? 44) - 44),
                                }
                          }
                        >
                          {lang === "id" ? "Detail proyek" : "Project details"}
                        </h2>
                      )}
                      {/* Non-blocking Figma Layout Guide Overlay */}
                      {!flow && frameConfig.layoutGuide?.enabled && frameConfig.layoutGuide.preset !== "none" && (
                        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
                          {frameConfig.layoutGuide.preset === "grid-10" && (
                            <div
                              className="h-full w-full"
                              style={{
                                backgroundImage:
                                  "repeating-linear-gradient(to right, rgba(244,63,94,0.18) 0 1px, transparent 1px 10px), repeating-linear-gradient(to bottom, rgba(244,63,94,0.18) 0 1px, transparent 1px 10px)",
                              }}
                            />
                          )}
                          {(frameConfig.layoutGuide.preset === "col-2" ||
                            frameConfig.layoutGuide.preset === "col-3" ||
                            frameConfig.layoutGuide.preset === "col-12") && (
                            <div
                              className={cn(
                                "grid h-full w-full px-8",
                                frameConfig.layoutGuide.preset === "col-2" && "grid-cols-2 gap-6",
                                frameConfig.layoutGuide.preset === "col-3" && "grid-cols-3 gap-5",
                                frameConfig.layoutGuide.preset === "col-12" && "grid-cols-12 gap-3 px-6",
                              )}
                            >
                              {Array.from({
                                length:
                                  frameConfig.layoutGuide.preset === "col-2"
                                    ? 2
                                    : frameConfig.layoutGuide.preset === "col-3"
                                      ? 3
                                      : 12,
                              }).map((_, i) => (
                                <div key={i} className="h-full border-x border-rose-500/15 bg-rose-500/[0.065]" />
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Combined Group / Multi-Select Outline */}
                      {!flow && groupBounds && (
                        <div
                          className="pointer-events-none absolute z-30 rounded border border-dashed border-primary bg-primary/5"
                          style={{
                            left: groupBounds.x + (multiDragOffset?.dx ?? 0),
                            top: groupBounds.y + (multiDragOffset?.dy ?? 0),
                            width: groupBounds.w,
                            height: groupBounds.h,
                          }}
                        />
                      )}

                      {(flow ? frameBlocks : (ordered as BlockItem[]).filter((b) => b.container !== "canvas")).map(renderBlockNode)}
                    </div>

                    {/* Outside-Frame Free Workspace Layer (shares 0,0 content origin so coordinates align cleanly outside Artboard) */}
                    {!flow && (
                      <div
                        className="pointer-events-none absolute z-30 origin-top-left"
                        style={{
                          left: pageGutterX * scale,
                          top: pageGutterTop * scale,
                          width: activeFrameWidth,
                          height: frameHeight,
                          transform: `scale(${scale})`,
                        }}
                      >
                        {canvasBlocks.map(renderBlockNode)}

                        {/* Sibling & Frame Red Smart Alignment Lines */}
                        {activeSnap.vertical.map((xPos, i) => (
                          <div
                            key={`sv-${i}-${xPos}`}
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-[1000px] -bottom-[1000px] z-50 w-px bg-[#ff4f5e]"
                            style={{ left: xPos }}
                          />
                        ))}
                        {activeSnap.horizontal.map((yPos, i) => (
                          <div
                            key={`sh-${i}-${yPos}`}
                            aria-hidden="true"
                            className="pointer-events-none absolute -right-[1000px] -left-[1000px] z-50 h-px bg-[#ff4f5e]"
                            style={{ top: yPos }}
                          />
                        ))}

                        {/* Marquee Rectangular Selection Overlay */}
                        {marqueeBox && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute z-50 border border-[#0d99ff] bg-[#0d99ff]/12"
                            style={{ left: marqueeBox.x, top: marqueeBox.y, width: marqueeBox.w, height: marqueeBox.h }}
                          />
                        )}

                        {/* Shape Crosshair Drag-to-Create Preview Box */}
                        {drawShapeBox && drawShapeBox.w > 2 && drawShapeBox.h > 2 && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute z-50 border-[1.5px] border-[#0d99ff] bg-[#0d99ff]/12"
                            style={{ left: drawShapeBox.x, top: drawShapeBox.y, width: drawShapeBox.w, height: drawShapeBox.h }}
                          >
                            <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[#0d99ff] px-1.5 py-0.5 text-[10px] font-medium text-white shadow tabular-nums">
                              {Math.round(drawShapeBox.w)} × {Math.round(drawShapeBox.h)}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Pen (P) & Pencil (Shift+P) Interactive Drawing Surface on Full Workspace */}
                    {!flow && isDrawActive && (
                      <div
                        onPointerDown={(e) => {
                          if (e.button !== 0) return;
                          e.stopPropagation();
                          const pt = toFrameCoords(e.clientX, e.clientY);
                          if (!pt) return;
                          if (toolMode === "pencil") {
                            e.currentTarget.setPointerCapture(e.pointerId);
                            drawPtsRef.current = [pt];
                            setDrawPts([pt]);
                          } else {
                            const next = [...drawPtsRef.current, pt];
                            drawPtsRef.current = next;
                            setDrawPts(next);
                            setCursorPt(pt);
                          }
                        }}
                        onPointerMove={(e) => {
                          const pt = toFrameCoords(e.clientX, e.clientY);
                          if (!pt) return;
                          if (toolMode === "pencil" && e.currentTarget.hasPointerCapture(e.pointerId)) {
                            const last = drawPtsRef.current[drawPtsRef.current.length - 1];
                            if (!last || Math.hypot(pt[0] - last[0], pt[1] - last[1]) >= 4) {
                              drawPtsRef.current = [...drawPtsRef.current, pt];
                              setDrawPts(drawPtsRef.current);
                            }
                          } else if (toolMode === "pen" && drawPtsRef.current.length > 0) {
                            setCursorPt(pt);
                          }
                        }}
                        onPointerUp={(e) => {
                          if (toolMode === "pencil" && e.currentTarget.hasPointerCapture(e.pointerId)) {
                            e.currentTarget.releasePointerCapture(e.pointerId);
                            commitDrawnPath(drawPtsRef.current, "pencil");
                          }
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          if (toolMode === "pen" && drawPtsRef.current.length >= 2) {
                            commitDrawnPath(drawPtsRef.current, "pen");
                          }
                        }}
                        className="fixed inset-0 z-40 cursor-crosshair"
                      >
                        <div
                          className="pointer-events-none origin-top-left"
                          style={{
                            position: "fixed",
                            left: (contentOriginRef.current ?? artboardRef.current)?.getBoundingClientRect().left ?? 0,
                            top: (contentOriginRef.current ?? artboardRef.current)?.getBoundingClientRect().top ?? 0,
                            width: activeFrameWidth,
                            height: frameHeight,
                            transform: `scale(${scale})`,
                          }}
                        >
                          <svg className="h-full w-full overflow-visible pointer-events-none" viewBox={`0 0 ${activeFrameWidth} ${frameHeight}`}>
                            {drawPts.length >= 2 && (
                              <polyline
                                points={drawPts.map(([x, y]) => `${x},${y}`).join(" ")}
                                fill="none"
                                stroke="#0d99ff"
                                strokeWidth={2.5}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            )}
                            {toolMode === "pen" && drawPts.length >= 1 && cursorPt && (
                              <line
                                x1={drawPts[drawPts.length - 1][0]}
                                y1={drawPts[drawPts.length - 1][1]}
                                x2={cursorPt[0]}
                                y2={cursorPt[1]}
                                stroke="#0d99ff"
                                strokeWidth={1.5}
                                strokeDasharray="4 4"
                              />
                            )}
                            {toolMode === "pen" && drawPts.map(([x, y], i) => (
                              <circle key={i} cx={x} cy={y} r={4} fill="white" stroke="#0d99ff" strokeWidth={1.5} />
                            ))}
                          </svg>
                        </div>
                        <div className="pointer-events-none fixed top-14 left-1/2 -translate-x-1/2 rounded-full bg-zinc-900/90 px-3 py-1 text-[11px] font-medium text-white shadow">
                          {toolMode === "pencil"
                            ? "Seret di mana saja pada kanvas untuk menggambar bebas · Esc untuk batal"
                            : "Klik titik untuk membuat garis Pen · Klik ganda / Enter selesai · Esc batal"}
                        </div>
                      </div>
                    )}

                    {/* Floating Banner When Crosshair Shape Tool is Active */}
                    {!flow && isShapeDrawTool && (
                      <div className="pointer-events-none fixed top-14 left-1/2 z-40 -translate-x-1/2 rounded-full bg-zinc-900/90 px-3 py-1 text-[11px] font-medium text-white shadow">
                        Klik atau seret di kanvas (dalam maupun luar Frame) · Esc untuk batal
                      </div>
                    )}

                    {/* Full-edge & Corner Interactive Resize Handles on Main Frame */}
                    {!flow && !frameConfig.isLocked && (
                      <>
                        {/* Full-height left & right edge grab strips — usable from ANY scroll position */}
                        <button
                          type="button"
                          aria-label="Ubah lebar Frame dari sisi kiri"
                          title="Seret sisi kiri untuk ubah lebar Frame"
                          {...startFrameResize("w")}
                          className="group/edge absolute inset-y-2 -left-1.5 z-30 flex w-3 touch-none cursor-ew-resize items-center justify-center"
                        >
                          <span
                            className={cn(
                              "sticky top-1/2 h-10 w-1 rounded-full transition-colors",
                              frameSelected
                                ? "bg-primary shadow-sm"
                                : "bg-transparent group-hover/edge:bg-primary/70",
                            )}
                          />
                        </button>
                        <button
                          type="button"
                          aria-label="Ubah lebar Frame dari sisi kanan"
                          title="Seret sisi kanan untuk ubah lebar Frame"
                          {...startFrameResize("e")}
                          className="group/edge absolute inset-y-2 -right-1.5 z-30 flex w-3 touch-none cursor-ew-resize items-center justify-center"
                        >
                          <span
                            className={cn(
                              "sticky top-1/2 h-10 w-1 rounded-full transition-colors",
                              frameSelected
                                ? "bg-primary shadow-sm"
                                : "bg-transparent group-hover/edge:bg-primary/70",
                            )}
                          />
                        </button>

                        {frameSelected && (
                          <>
                            <button
                              type="button"
                              aria-label="Ubah tinggi Frame"
                              title="Seret sisi bawah untuk ubah tinggi Frame"
                              {...startFrameResize("s")}
                              className="group/edge absolute inset-x-2 -bottom-1.5 z-30 flex h-3 touch-none cursor-ns-resize items-center justify-center"
                            >
                              <span className="h-1 w-12 rounded-full bg-primary shadow-sm" />
                            </button>

                            {/* 4 Figma-style square corner resize nodes */}
                            <button
                              type="button"
                              aria-label="Ubah lebar dari sudut kiri atas"
                              {...startFrameResize("nw")}
                              className="absolute -top-1.5 -left-1.5 z-30 size-3 touch-none cursor-nw-resize rounded-[2px] border border-primary bg-background shadow hover:bg-primary"
                            />
                            <button
                              type="button"
                              aria-label="Ubah lebar dari sudut kanan atas"
                              {...startFrameResize("ne")}
                              className="absolute -top-1.5 -right-1.5 z-30 size-3 touch-none cursor-ne-resize rounded-[2px] border border-primary bg-background shadow hover:bg-primary"
                            />
                            <button
                              type="button"
                              aria-label="Ubah ukuran dari sudut kiri bawah"
                              {...startFrameResize("sw")}
                              className="absolute -bottom-1.5 -left-1.5 z-30 size-3 touch-none cursor-sw-resize rounded-[2px] border border-primary bg-background shadow hover:bg-primary"
                            />
                            <button
                              type="button"
                              aria-label="Ubah ukuran dari sudut kanan bawah"
                              {...startFrameResize("se")}
                              className="absolute -bottom-1.5 -right-1.5 z-30 size-3 touch-none cursor-se-resize rounded-[2px] border border-primary bg-background shadow hover:bg-primary"
                            />

                            {/* Sticky top-visible Frame Dimension Badge + Bottom pill */}
                            <div className="pointer-events-none absolute -bottom-7 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded bg-[#0d99ff] px-2 py-0.5 text-[10px] font-medium text-white shadow tabular-nums">
                              {artboardWidth} × {artboardHeight} · konten {activeFrameWidth}px
                            </div>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
              </div>
            </div>
          </div>

          {showRulers && !flow && (
            <StudioGuidesOverlay
              guides={guides}
              scale={scale}
              originX={origin.x}
              originY={origin.y}
              activeSnap={activeSnap}
            />
          )}
        </div>
      </div>

      {rulerToast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute bottom-16 left-1/2 z-40 -translate-x-1/2 rounded-full bg-zinc-900/95 px-3.5 py-1.5 text-xs font-medium text-white shadow-xl"
        >
          {rulerToast}
        </div>
      )}

      <StudioBottomDock
        toolMode={toolMode}
        onToolModeChange={(mode) => onToolModeChange?.(mode)}
        selected={selected}
        blocksCount={blocks.length}
        documentColors={documentColors}
        device={device}
        frameWidth={activeFrameWidth}
        onFrameWidthPreset={(w) => onUpdateFrame({ w })}
        onDeviceChange={handleDeviceChange}
        zoomMode={zoomMode}
        scale={scale}
        onZoomChange={onZoomChange}
        showRulers={showRulers}
        onToggleRulers={onToggleRulers}
        onCompactGaps={onCompactGaps}
        onClearSelection={clearSelection}
        onAddBlock={addBlock}
        onInsertShape={insertShape}
        onInsertPresetBlock={insertPresetBlock}
        onUpdateSelected={(changes) => selected && update(selected.id, changes)}
        onDuplicateSelected={() => { if (selectedIds.length > 0) duplicate(); }}
        onDeleteSelected={() => { if (selectedIds.length > 0) remove(); }}
      />

      {/* Figma Right-Click Context Menu on Canvas Element */}
      {ctxMenu && (
        <div
          style={{ position: "fixed", left: ctxMenu.x, top: ctxMenu.y }}
          onMouseDown={(e) => e.stopPropagation()}
          className="z-[9999] w-60 space-y-0.5 rounded-xl border border-border bg-popover p-1.5 text-xs text-popover-foreground shadow-2xl select-none"
        >
          <button
            type="button"
            onClick={() => {
              const b = ctxMenu.block;
              update(b.id, { container: b.container === "canvas" ? "frame" : "canvas" });
              setCtxMenu(null);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
          >
            <Layers size={12} />
            {ctxMenu.block.container === "canvas" ? "Masukkan ke dalam Frame" : "Pindahkan ke Luar Frame"}
          </button>
          <button
            type="button"
            onClick={() => {
              const pos = ctxMenu.block.position;
              if (pos) {
                let next = ((pos.rotation ?? 0) + 90) % 360;
                if (next > 180) next -= 360;
                update(ctxMenu.block.id, { position: { ...pos, rotation: next === 0 ? undefined : next } });
              }
              setCtxMenu(null);
            }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
          >
            <span className="flex items-center gap-2"><RotateCw size={12} /> Putar 90°</span>
          </button>
          <button
            type="button"
            onClick={() => {
              update(ctxMenu.block.id, { style: { ...ctxMenu.block.style, flipX: !ctxMenu.block.style?.flipX || undefined } });
              setCtxMenu(null);
            }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
          >
            <span className="flex items-center gap-2"><FlipHorizontal2 size={12} /> Flip Horizontal</span>
            <kbd className="text-[10px] opacity-60">Shift+H</kbd>
          </button>
          <button
            type="button"
            onClick={() => {
              update(ctxMenu.block.id, { style: { ...ctxMenu.block.style, flipY: !ctxMenu.block.style?.flipY || undefined } });
              setCtxMenu(null);
            }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
          >
            <span className="flex items-center gap-2"><FlipVertical2 size={12} /> Flip Vertikal</span>
            <kbd className="text-[10px] opacity-60">Shift+V</kbd>
          </button>
          <div className="my-1 h-px bg-border/70" />
          {onMoveLayer && (
            <>
              <button
                type="button"
                onClick={() => { onMoveLayer(ctxMenu.block.id, "front"); setCtxMenu(null); }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
              >
                <span className="flex items-center gap-2"><ArrowUpToLine size={12} /> Bawa ke Depan</span>
                <kbd className="text-[10px] opacity-60">Ctrl+Shift+]</kbd>
              </button>
              <button
                type="button"
                onClick={() => { onMoveLayer(ctxMenu.block.id, "up"); setCtxMenu(null); }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
              >
                <span className="flex items-center gap-2"><ArrowUp size={12} /> Majukan</span>
                <kbd className="text-[10px] opacity-60">Ctrl+]</kbd>
              </button>
              <button
                type="button"
                onClick={() => { onMoveLayer(ctxMenu.block.id, "down"); setCtxMenu(null); }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
              >
                <span className="flex items-center gap-2"><ArrowDown size={12} /> Mundurkan</span>
                <kbd className="text-[10px] opacity-60">Ctrl+[</kbd>
              </button>
              <button
                type="button"
                onClick={() => { onMoveLayer(ctxMenu.block.id, "back"); setCtxMenu(null); }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
              >
                <span className="flex items-center gap-2"><ArrowDownToLine size={12} /> Kirim ke Belakang</span>
                <kbd className="text-[10px] opacity-60">Ctrl+Shift+[</kbd>
              </button>
              <div className="my-1 h-px bg-border/70" />
            </>
          )}
          {selectedIds.length >= 2 && onGroupSelection && (
            <button
              type="button"
              onClick={() => { onGroupSelection(); setCtxMenu(null); }}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
            >
              <span className="flex items-center gap-2"><Group size={12} /> Kelompokkan</span>
              <kbd className="text-[10px] opacity-60">Ctrl+G</kbd>
            </button>
          )}
          {ctxMenu.block.groupId && onUngroupSelection && (
            <button
              type="button"
              onClick={() => { onUngroupSelection(ctxMenu.block.groupId); setCtxMenu(null); }}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
            >
              <span className="flex items-center gap-2"><Ungroup size={12} /> Pisahkan Grup</span>
              <kbd className="text-[10px] opacity-60">Ctrl+Shift+G</kbd>
            </button>
          )}
          <button
            type="button"
            onClick={() => { duplicate(ctxMenu.block.id); setCtxMenu(null); }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
          >
            <span className="flex items-center gap-2"><Copy size={12} /> Duplikat</span>
            <kbd className="text-[10px] opacity-60">Ctrl+D</kbd>
          </button>
          <button
            type="button"
            onClick={() => { update(ctxMenu.block.id, { isLocked: !ctxMenu.block.isLocked }); setCtxMenu(null); }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {ctxMenu.block.isLocked ? <Unlock size={12} /> : <Lock size={12} />}
              {ctxMenu.block.isLocked ? "Buka Kunci" : "Kunci"}
            </span>
            <kbd className="text-[10px] opacity-60">Ctrl+Shift+L</kbd>
          </button>
          <button
            type="button"
            onClick={() => { update(ctxMenu.block.id, { isHidden: !ctxMenu.block.isHidden }); setCtxMenu(null); }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {ctxMenu.block.isHidden ? <Eye size={12} /> : <EyeOff size={12} />}
              {ctxMenu.block.isHidden ? "Tampilkan" : "Sembunyikan"}
            </span>
            <kbd className="text-[10px] opacity-60">Ctrl+Shift+H</kbd>
          </button>
          <div className="my-1 h-px bg-border/70" />
          <button
            type="button"
            onClick={() => { remove(ctxMenu.block.id); setCtxMenu(null); }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-status-danger-fg hover:bg-status-danger-bg cursor-pointer"
          >
            <span className="flex items-center gap-2"><Trash2 size={12} /> Hapus</span>
            <kbd className="text-[10px] opacity-60">Del</kbd>
          </button>
        </div>
      )}
    </section>
  );
}
