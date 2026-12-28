import { useEffect, useRef, useState } from "react";
import {
  Check, ChevronUp, Circle, CircleDot, Columns2, Copy, Eye, EyeOff, FileText, Frame,
  GalleryHorizontal, Hand, Hexagon, Image, Layers, Lock, Minus, Monitor, MousePointer2,
  MoveUpRight, PanelTop, Pencil, PenTool, Quote, Rows3, Ruler, Scaling, Smartphone,
  Sparkles, Square, Star, Table, Tablet, Trash2, Type, Unlock,
} from "lucide-react";
import { Tooltip } from "@/src/components/ui/Tooltip";
import { Input } from "@/src/components/ui/input";
import { CustomColorPicker } from "./CustomColorPicker";
import type { BlockItem, BlockPreset, BlockStyle, BlockType, ShapeKind } from "./editorBlockTypes";
import { liveSubpageWidth } from "./projectContent";
import type { ViewportPreset } from "./ProjectCanvas";
import { cn } from "@/src/lib/utils";

export type StudioToolMode =
  | "select"
  | "hand"
  | "scale"
  | "pen"
  | "pencil"
  | "draw:rectangle"
  | "draw:line"
  | "draw:arrow"
  | "draw:ellipse"
  | "draw:polygon"
  | "draw:star"
  | "draw:text";

interface StudioBottomDockProps {
  toolMode: StudioToolMode;
  onToolModeChange: (mode: StudioToolMode) => void;
  selected?: BlockItem;
  blocksCount: number;
  documentColors: string[];
  device: ViewportPreset;
  frameWidth: number;
  onFrameWidthPreset: (width: number) => void;
  onDeviceChange: (device: ViewportPreset) => void;
  zoomMode: "fit" | number;
  scale: number;
  onZoomChange: (mode: "fit" | number) => void;
  showRulers: boolean;
  onToggleRulers?: () => void;
  onCompactGaps?: () => void;
  onClearSelection: () => void;
  onAddBlock: (type: BlockType) => void;
  onInsertShape: (kind: ShapeKind) => void;
  onInsertPresetBlock: (preset: BlockPreset) => void;
  onUpdateSelected: (changes: Partial<BlockItem>) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
}

const STROKE_OPTIONS: { id: "none" | NonNullable<BlockStyle["borderStyle"]>; label: string }[] = [
  { id: "none", label: "Kosong" },
  { id: "solid", label: "Garis Utuh" },
  { id: "dashed", label: "Putus-putus" },
  { id: "dotted", label: "Titik" },
  { id: "double", label: "Garis Ganda" },
];

type DockMenu = "move" | "frame" | "shapes" | "pen" | "text" | "cms" | "stroke" | "device" | "zoom" | null;

// Figma UI3 anchored bottom floating dock with Move/Hand/Scale, Frame/Section, Shapes (Rect/Line/Arrow/Ellipse/Polygon/Star), Pen/Pencil, Text, CMS Structures, & Dark Shadow Halo.
export function StudioBottomDock({
  toolMode,
  onToolModeChange,
  selected,
  blocksCount,
  documentColors,
  device,
  frameWidth,
  onFrameWidthPreset,
  onDeviceChange,
  zoomMode,
  scale,
  onZoomChange,
  showRulers,
  onToggleRulers,
  onCompactGaps,
  onClearSelection,
  onAddBlock,
  onInsertShape,
  onInsertPresetBlock,
  onUpdateSelected,
  onDuplicateSelected,
  onDeleteSelected,
}: StudioBottomDockProps) {
  const [openMenu, setOpenMenu] = useState<DockMenu>(null);
  const [lastShape, setLastShape] = useState<Exclude<ShapeKind, "pen" | "pencil">>("rectangle");
  const dockRef = useRef<HTMLDivElement>(null);
  const activeDrawShape = toolMode.startsWith("draw:") && toolMode !== "draw:text" ? toolMode.slice(5) : null;
  const ShapePreviewIcon =
    lastShape === "line"
      ? Minus
      : lastShape === "arrow"
        ? MoveUpRight
        : lastShape === "ellipse"
          ? Circle
          : lastShape === "polygon"
            ? Hexagon
            : lastShape === "star"
              ? Star
              : Square;

  useEffect(() => {
    if (!openMenu) return;
    const onOutside = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [openMenu]);

  const style = selected?.style ?? {};
  const changeStyle = (patch: Partial<BlockStyle>) => {
    if (!selected) return;
    const next = { ...style, ...patch };
    const cleaned = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined && v !== "")) as BlockStyle;
    onUpdateSelected({ style: Object.keys(cleaned).length > 0 ? cleaned : undefined });
  };

  const activeStroke: "none" | NonNullable<BlockStyle["borderStyle"]> =
    (style.borderWidth ?? 0) > 0 || style.borderColor ? style.borderStyle || "solid" : "none";

  const zoomPercent = Math.round(scale * 100);
  const DeviceIcon = device === "mobile" ? Smartphone : device === "tablet" ? Tablet : Monitor;

  return (
    <div
      ref={dockRef}
      onClick={(e) => e.stopPropagation()}
      role="toolbar"
      aria-label="Toolbar bawah Studio Figma"
      className="studio-dock pointer-events-auto absolute bottom-3.5 left-1/2 z-40 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-1 rounded-2xl border border-border/80 bg-card/98 px-2 py-1.5 text-foreground shadow-[0_18px_48px_rgba(0,0,0,0.88),0_6px_18px_rgba(0,0,0,0.72),0_0_0_1px_rgba(0,0,0,0.55)] ring-1 ring-white/15 backdrop-blur-md select-none tabular-nums"
    >
      <div className="studio-tools contents">
      {/* Category 1: Figma UI3 Primary Tool Group (Move/Hand/Scale, Frame, Shapes, Pen/Pencil, Text, CMS Blocks) */}
      <div className="flex items-center gap-0.5">
        {/* Move (V) / Hand (H) / Scale (K) Tool Group */}
        <div className="relative flex items-center">
          <Tooltip
            label={
              toolMode === "hand"
                ? "Hand tool — geser kanvas (H / Spasi)"
                : toolMode === "scale"
                  ? "Scale — ubah ukuran proporsional (K)"
                  : "Move / Pilih (V)"
            }
            side="top"
          >
            <button
              type="button"
              aria-label={toolMode === "hand" ? "Hand tool" : toolMode === "scale" ? "Scale tool" : "Move tool"}
              onClick={() => {
                setOpenMenu(null);
                if (toolMode === "hand" || toolMode === "scale") onToolModeChange("select");
                else onClearSelection();
              }}
              className={cn(
                "grid size-8 place-items-center rounded-l-xl transition-colors cursor-pointer",
                toolMode === "hand" || toolMode === "scale" || (toolMode === "select" && !selected)
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {toolMode === "hand" ? <Hand size={15} /> : toolMode === "scale" ? <Scaling size={15} /> : <MousePointer2 size={15} />}
            </button>
          </Tooltip>
          <button
            type="button"
            aria-label="Pilih Move, Hand tool, atau Scale"
            aria-expanded={openMenu === "move"}
            onClick={() => setOpenMenu((m) => (m === "move" ? null : "move"))}
            className="grid h-8 w-4 place-items-center rounded-r-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <ChevronUp size={10} className="opacity-70" />
          </button>
          {openMenu === "move" && (
            <div className="absolute bottom-11 left-0 w-44 space-y-0.5 rounded-xl border border-border bg-popover p-1.5 text-xs shadow-2xl">
              <button
                type="button"
                onClick={() => { onToolModeChange("select"); setOpenMenu(null); }}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left hover:bg-accent cursor-pointer",
                  toolMode === "select" && "bg-primary/15 font-semibold text-primary",
                )}
              >
                <span className="flex items-center gap-2"><MousePointer2 size={13} /> Move</span>
                <kbd className="text-[10px] opacity-65">V</kbd>
              </button>
              <button
                type="button"
                onClick={() => { onToolModeChange("hand"); setOpenMenu(null); }}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left hover:bg-accent cursor-pointer",
                  toolMode === "hand" && "bg-primary/15 font-semibold text-primary",
                )}
              >
                <span className="flex items-center gap-2"><Hand size={13} /> Hand tool</span>
                <kbd className="text-[10px] opacity-65">H</kbd>
              </button>
              <button
                type="button"
                onClick={() => { onToolModeChange("scale"); setOpenMenu(null); }}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left hover:bg-accent cursor-pointer",
                  toolMode === "scale" && "bg-primary/15 font-semibold text-primary",
                )}
              >
                <span className="flex items-center gap-2"><Scaling size={13} /> Scale</span>
                <kbd className="text-[10px] opacity-65">K</kbd>
              </button>
            </div>
          )}
        </div>

        {/* Figma Frame & Section Menu (F) */}
        <div className="relative">
          <Tooltip label="Alat Frame, Section & Ukuran Layar (F)" side="top">
            <button
              type="button"
              aria-label="Alat Frame dan Section"
              aria-expanded={openMenu === "frame"}
              onClick={() => setOpenMenu((m) => (m === "frame" ? null : "frame"))}
              className={cn(
                "flex h-8 items-center gap-0.5 rounded-xl px-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer",
                openMenu === "frame" && "bg-primary/15 text-primary",
              )}
            >
              <Frame size={15} />
              <ChevronUp size={10} className="opacity-65" />
            </button>
          </Tooltip>
          {openMenu === "frame" && (
            <div className="absolute bottom-11 left-0 w-60 space-y-1 rounded-xl border border-border bg-popover p-1.5 text-xs shadow-2xl">
              <div className="px-2 pt-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Kontainer & Section
              </div>
              <button
                type="button"
                onClick={() => {
                  onInsertPresetBlock({
                    type: "text",
                    w: Math.min(720, Math.max(320, frameWidth - 64)),
                    h: 180,
                    style: { borderColor: "#cbd5e1", borderWidth: 1, borderStyle: "dashed", borderRadius: 12, padding: 20 },
                    data: { html: "<p></p>" },
                  });
                  setOpenMenu(null);
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
              >
                <span className="flex items-center gap-2"><Frame size={13} className="text-primary" /> Frame Kartu</span>
                <kbd className="text-[10px] opacity-60">F</kbd>
              </button>
              <button
                type="button"
                onClick={() => {
                  onInsertPresetBlock({
                    type: "text",
                    w: Math.max(320, frameWidth - 64),
                    h: 220,
                    style: { backgroundColor: "#0f172a", textColor: "#f8fafc", borderColor: "#334155", borderWidth: 1, borderStyle: "solid", borderRadius: 14, padding: 24 },
                    data: { html: "<h2>Judul Section</h2><p>Kelompokkan sorotan studi kasus dalam satu blok section.</p>" },
                  });
                  setOpenMenu(null);
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
              >
                <span className="flex items-center gap-2"><Layers size={13} className="text-primary" /> Section</span>
                <kbd className="text-[10px] opacity-60">Shift+S</kbd>
              </button>
              <button
                type="button"
                onClick={() => {
                  onInsertPresetBlock({
                    type: "grid",
                    w: Math.min(880, Math.max(320, frameWidth - 64)),
                    h: 200,
                    style: { borderColor: "#e2e8f0", borderWidth: 1, borderStyle: "solid", borderRadius: 12, padding: 16 },
                    data: {
                      columns: 2,
                      items: [
                        { title: "Bingkai Kiri", content: "Isi konten kolom kiri..." },
                        { title: "Bingkai Kanan", content: "Isi konten kolom kanan..." },
                      ],
                    },
                  });
                  setOpenMenu(null);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
              >
                <Columns2 size={13} className="text-primary" /> Frame 2 Kolom
              </button>
              <div className="my-1 h-px bg-border" />
              <div className="px-2 pt-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Preset Ukuran Frame
              </div>
              {([
                { id: "live", label: "Sub-Halaman Live", size: `${liveSubpageWidth}px`, w: liveSubpageWidth, dev: "desktop" as ViewportPreset, icon: Monitor },
                { id: "desktop", label: "Desktop Standar", size: "800px", w: 800, dev: "desktop" as ViewportPreset, icon: Monitor },
                { id: "tablet", label: "Tablet", size: "540px", w: 540, dev: "tablet" as ViewportPreset, icon: Tablet },
                { id: "mobile", label: "Mobile", size: "375px", w: 375, dev: "mobile" as ViewportPreset, icon: Smartphone },
              ] as const).map((preset) => {
                const Icon = preset.icon;
                const active = device === preset.dev && (preset.dev !== "desktop" || frameWidth === preset.w);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onDeviceChange(preset.dev);
                      if (preset.dev === "desktop") onFrameWidthPreset(preset.w);
                      setOpenMenu(null);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer",
                      active && "bg-primary/15 font-medium text-primary",
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <Icon size={13} /> {preset.label}
                    </span>
                    <span className="text-[10px] text-muted-foreground">{preset.size}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Figma Shape Tools Split Button (Click icon = Canvas Crosshair Draw; Chevron = Quick Drop Beside Frame) */}
        <div className="relative flex items-center">
          <Tooltip label="Seret di kanvas untuk menggambar bentuk (R)" side="top">
            <button
              type="button"
              aria-label="Gambar Bentuk di Kanvas"
              onClick={() => {
                setOpenMenu(null);
                const nextMode = `draw:${lastShape}` as StudioToolMode;
                onToolModeChange(toolMode === nextMode ? "select" : nextMode);
              }}
              className={cn(
                "grid size-8 place-items-center rounded-l-xl transition-colors cursor-pointer",
                activeDrawShape
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <ShapePreviewIcon size={14} />
            </button>
          </Tooltip>
          <button
            type="button"
            aria-label="Alat Bentuk"
            aria-expanded={openMenu === "shapes"}
            onClick={() => setOpenMenu((m) => (m === "shapes" ? null : "shapes"))}
            className={cn(
              "grid h-8 w-4 place-items-center rounded-r-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer",
              openMenu === "shapes" && "bg-muted text-foreground",
            )}
          >
            <ChevronUp size={10} className="opacity-70" />
          </button>
          {openMenu === "shapes" && (
            <div className="absolute bottom-11 left-0 w-56 space-y-0.5 rounded-xl border border-border bg-popover p-1.5 text-xs shadow-2xl">
              <div className="px-2 pt-0.5 pb-1 text-[10px] font-medium text-muted-foreground">
                Klik untuk taruh di samping Frame
              </div>
              <button type="button" onClick={() => { setLastShape("rectangle"); onInsertShape("rectangle"); setOpenMenu(null); }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
                <span className="flex items-center gap-2"><Square size={13} className="text-primary" /> Rectangle</span>
                <kbd className="text-[10px] opacity-60">R</kbd>
              </button>
              <button type="button" onClick={() => { setLastShape("line"); onInsertShape("line"); setOpenMenu(null); }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
                <span className="flex items-center gap-2"><Minus size={13} className="text-primary" /> Line</span>
                <kbd className="text-[10px] opacity-60">L</kbd>
              </button>
              <button type="button" onClick={() => { setLastShape("arrow"); onInsertShape("arrow"); setOpenMenu(null); }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
                <span className="flex items-center gap-2"><MoveUpRight size={13} className="text-primary" /> Arrow</span>
                <kbd className="text-[10px] opacity-60">Shift+L</kbd>
              </button>
              <button type="button" onClick={() => { setLastShape("ellipse"); onInsertShape("ellipse"); setOpenMenu(null); }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
                <span className="flex items-center gap-2"><Circle size={13} className="text-primary" /> Ellipse</span>
                <kbd className="text-[10px] opacity-60">O</kbd>
              </button>
              <button type="button" onClick={() => { setLastShape("polygon"); onInsertShape("polygon"); setOpenMenu(null); }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
                <Hexagon size={13} className="text-primary" /> Polygon
              </button>
              <button type="button" onClick={() => { setLastShape("star"); onInsertShape("star"); setOpenMenu(null); }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
                <Star size={13} className="text-primary" /> Star
              </button>
              <div className="my-1 h-px bg-border" />
              <button type="button" onClick={() => { onAddBlock("media"); setOpenMenu(null); }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
                <span className="flex items-center gap-2"><Image size={13} className="text-primary" /> Image / video…</span>
                <kbd className="text-[10px] opacity-60">Ctrl+Shift+K</kbd>
              </button>
            </div>
          )}
        </div>

        {/* Figma Pen (P) & Pencil (Shift+P) Menu */}
        <div className="relative flex items-center">
          <Tooltip label={toolMode === "pencil" ? "Pencil — gambar bebas (Shift+P)" : "Pen — gambar garis vektor (P)"} side="top">
            <button
              type="button"
              aria-label="Pen dan Pencil tool"
              onClick={() => {
                setOpenMenu(null);
                onToolModeChange(toolMode === "pen" ? "select" : "pen");
              }}
              className={cn(
                "grid size-8 place-items-center rounded-l-xl transition-colors cursor-pointer",
                toolMode === "pen" || toolMode === "pencil"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {toolMode === "pencil" ? <Pencil size={14} /> : <PenTool size={14} />}
            </button>
          </Tooltip>
          <button
            type="button"
            aria-label="Pilih Pen atau Pencil"
            aria-expanded={openMenu === "pen"}
            onClick={() => setOpenMenu((m) => (m === "pen" ? null : "pen"))}
            className="grid h-8 w-4 place-items-center rounded-r-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <ChevronUp size={10} className="opacity-70" />
          </button>
          {openMenu === "pen" && (
            <div className="absolute bottom-11 left-0 w-44 space-y-0.5 rounded-xl border border-border bg-popover p-1.5 text-xs shadow-2xl">
              <button
                type="button"
                onClick={() => { onToolModeChange("pen"); setOpenMenu(null); }}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer",
                  toolMode === "pen" && "bg-primary/15 font-semibold text-primary",
                )}
              >
                <span className="flex items-center gap-2"><PenTool size={13} /> Pen</span>
                <kbd className="text-[10px] opacity-65">P</kbd>
              </button>
              <button
                type="button"
                onClick={() => { onToolModeChange("pencil"); setOpenMenu(null); }}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer",
                  toolMode === "pencil" && "bg-primary/15 font-semibold text-primary",
                )}
              >
                <span className="flex items-center gap-2"><Pencil size={13} /> Pencil</span>
                <kbd className="text-[10px] opacity-65">Shift+P</kbd>
              </button>
            </div>
          )}
        </div>

        {/* Insert Text Menu (T) */}
        <div className="relative">
          <Tooltip label="Sisipkan Teks & Kutipan (T)" side="top">
            <button
              type="button"
              aria-label="Sisipkan Teks"
              aria-expanded={openMenu === "text"}
              onClick={() => setOpenMenu((m) => (m === "text" ? null : "text"))}
              className={cn(
                "flex h-8 items-center gap-0.5 rounded-xl px-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer",
                openMenu === "text" && "bg-muted text-foreground",
              )}
            >
              <Type size={15} />
              <ChevronUp size={10} className="opacity-65" />
            </button>
          </Tooltip>
          {openMenu === "text" && (
            <div className="absolute bottom-11 left-0 w-52 space-y-0.5 rounded-xl border border-border bg-popover p-1.5 text-xs shadow-2xl">
              <button type="button" onClick={() => { onAddBlock("text"); setOpenMenu(null); }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-accent cursor-pointer">
                <span className="flex items-center gap-2"><FileText size={13} className="text-primary" /> Teks Paragraf</span>
                <kbd className="text-[10px] opacity-60">T</kbd>
              </button>
              <button type="button" onClick={() => {
                onInsertPresetBlock({ type: "text", w: Math.min(720, Math.max(320, frameWidth - 64)), h: 140, data: { html: "<h2>Judul Bagian Baru</h2><p>Ringkas narasi proyek Anda dengan jelas.</p>" } });
                setOpenMenu(null);
              }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-accent cursor-pointer">
                <Type size={13} className="text-primary" /> Heading + Paragraf
              </button>
              <button type="button" onClick={() => {
                onInsertPresetBlock({
                  type: "text", w: Math.min(720, Math.max(320, frameWidth - 64)), h: 130,
                  style: { backgroundColor: "#1e293b", textColor: "#f8fafc", padding: 18, borderRadius: 12 },
                  data: { html: '<blockquote>"Pernyataan sorotan utama atau kutipan pengguna."</blockquote>' },
                });
                setOpenMenu(null);
              }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-accent cursor-pointer">
                <Quote size={13} className="text-primary" /> Kartu Kutipan
              </button>
            </div>
          )}
        </div>

        {/* Insert CMS Struktur & Media Menu */}
        <div className="relative">
          <Tooltip label="Sisipkan Komponen CMS & Galeri" side="top">
            <button
              type="button"
              aria-label="Komponen CMS"
              aria-expanded={openMenu === "cms"}
              onClick={() => setOpenMenu((m) => (m === "cms" ? null : "cms"))}
              className={cn(
                "flex h-8 items-center gap-0.5 rounded-xl px-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer",
                openMenu === "cms" && "bg-muted text-foreground",
              )}
            >
              <Columns2 size={14} />
              <ChevronUp size={10} className="opacity-65" />
            </button>
          </Tooltip>
          {openMenu === "cms" && (
            <div className="absolute bottom-11 left-0 w-56 space-y-0.5 rounded-xl border border-border bg-popover p-1.5 text-xs shadow-2xl">
              <button type="button" onClick={() => { onAddBlock("grid"); setOpenMenu(null); }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
                <Columns2 size={13} className="text-primary" /> Kolom Fitur
              </button>
              <button type="button" onClick={() => { onAddBlock("split-banner"); setOpenMenu(null); }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
                <PanelTop size={13} className="text-primary" /> Teks dan Media
              </button>
              <button type="button" onClick={() => { onAddBlock("table"); setOpenMenu(null); }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
                <Table size={13} className="text-primary" /> Tabel Data
              </button>
              <button type="button" onClick={() => { onAddBlock("accordion"); setOpenMenu(null); }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
                <Layers size={13} className="text-primary" /> Tanya Jawab (FAQ)
              </button>
              <button type="button" onClick={() => { onAddBlock("carousel"); setOpenMenu(null); }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
                <GalleryHorizontal size={13} className="text-primary" /> Galeri Foto
              </button>
              <button type="button" onClick={() => { onAddBlock("divider"); setOpenMenu(null); }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
                <Minus size={13} className="text-primary" /> Garis Pemisah
              </button>
              <button type="button" onClick={() => {
                onInsertPresetBlock({
                  type: "grid", w: Math.min(820, Math.max(320, frameWidth - 64)), h: 220,
                  data: { columns: 3, items: [{ title: "99.9%", content: "Ketersediaan sistem." }, { title: "3x Cepat", content: "Alur kerja terotomasi." }, { title: "Modular", content: "Mudah diperluas." }] },
                });
                setOpenMenu(null);
              }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
                <Sparkles size={13} className="text-primary" /> Metrik 3 Kolom
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Category 2: Selected Block Quick Actions (Canva + Figma blend) */}
      {selected && (
        <>
          <div className="mx-0.5 h-5 w-px bg-border/80" />
          <div className="flex items-center gap-0.5">
            <div onPointerDown={() => setOpenMenu(null)} className="grid size-8 place-items-center">
              <CustomColorPicker
                variant="compact"
                ariaLabel="Warna isi elemen"
                value={style.backgroundColor || "transparent"}
                documentColors={documentColors}
                onChange={(val) => changeStyle({ backgroundColor: val })}
                onClear={style.backgroundColor ? () => changeStyle({ backgroundColor: undefined }) : undefined}
              />
            </div>

            <div className="relative">
              <Tooltip label="Garis tepi & ketebalan" side="top">
                <button
                  type="button"
                  aria-label="Garis tepi & ketebalan"
                  aria-expanded={openMenu === "stroke"}
                  onClick={() => setOpenMenu((m) => (m === "stroke" ? null : "stroke"))}
                  className={cn(
                    "grid size-8 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer",
                    openMenu === "stroke" && "bg-muted text-foreground",
                  )}
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <line x1="2" y1="3.5" x2="14" y2="3.5" />
                    <line x1="2" y1="8" x2="14" y2="8" strokeDasharray="3 2" />
                    <line x1="2" y1="12.5" x2="14" y2="12.5" strokeWidth="2.4" />
                  </svg>
                </button>
              </Tooltip>
              {openMenu === "stroke" && (
                <div className="absolute bottom-11 left-1/2 w-60 -translate-x-1/2 space-y-3 rounded-xl border border-border bg-popover p-3 text-xs shadow-2xl">
                  <div className="grid grid-cols-5 gap-1">
                    {STROKE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        title={opt.label}
                        onClick={() => {
                          if (opt.id === "none") changeStyle({ borderWidth: 0, borderColor: undefined, borderStyle: undefined });
                          else changeStyle({ borderStyle: opt.id, borderWidth: style.borderWidth || 2, borderColor: style.borderColor || "#3b82f6" });
                        }}
                        className={cn(
                          "grid h-8 place-items-center rounded-lg border bg-background cursor-pointer",
                          activeStroke === opt.id ? "border-primary ring-2 ring-primary/25" : "border-border hover:bg-muted",
                        )}
                      >
                        {opt.id === "none" ? <CircleDot size={12} className="text-muted-foreground" /> : <span className="w-5 border-t-2 border-foreground" style={{ borderTopStyle: opt.id }} />}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>Ketebalan</span>
                      <Input type="number" min={0} max={12} value={style.borderWidth ?? 0}
                        onChange={(e) => {
                          const val = Math.max(0, Math.min(12, Number(e.target.value) || 0));
                          changeStyle({ borderWidth: val, borderStyle: val > 0 ? style.borderStyle || "solid" : undefined });
                        }}
                        className="h-6 w-12 px-1 text-right text-xs tabular-nums" />
                    </div>
                    <div
                      role="slider"
                      tabIndex={0}
                      aria-label="Ketebalan garis tepi"
                      aria-valuemin={0}
                      aria-valuemax={12}
                      aria-valuenow={style.borderWidth ?? 0}
                      onPointerDown={(e) => {
                        const bar = e.currentTarget;
                        const updateFromPointer = (clientX: number) => {
                          const rect = bar.getBoundingClientRect();
                          const pct = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
                          const val = Math.round(pct * 12);
                          changeStyle({ borderWidth: val, borderStyle: val > 0 ? style.borderStyle || "solid" : undefined });
                        };
                        updateFromPointer(e.clientX);
                        const onMove = (mv: PointerEvent) => updateFromPointer(mv.clientX);
                        const onUp = () => {
                          window.removeEventListener("pointermove", onMove);
                          window.removeEventListener("pointerup", onUp);
                        };
                        window.addEventListener("pointermove", onMove);
                        window.addEventListener("pointerup", onUp);
                      }}
                      onKeyDown={(e) => {
                        const cur = style.borderWidth ?? 0;
                        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                          const next = Math.min(12, cur + 1);
                          changeStyle({ borderWidth: next, borderStyle: next > 0 ? style.borderStyle || "solid" : undefined });
                        } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                          const next = Math.max(0, cur - 1);
                          changeStyle({ borderWidth: next, borderStyle: next > 0 ? style.borderStyle || "solid" : undefined });
                        }
                      }}
                      className="relative flex h-5 w-full cursor-pointer items-center touch-none select-none"
                    >
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${((style.borderWidth ?? 0) / 12) * 100}%` }}
                        />
                      </div>
                      <div
                        className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary bg-background shadow-sm"
                        style={{ left: `${((style.borderWidth ?? 0) / 12) * 100}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      {[0, 1, 2, 4, 8].map((px) => (
                        <button
                          key={px}
                          type="button"
                          onClick={() => changeStyle({ borderWidth: px, borderStyle: px > 0 ? style.borderStyle || "solid" : undefined })}
                          className={cn(
                            "flex-1 rounded py-0.5 text-[10px] transition-colors cursor-pointer",
                            (style.borderWidth ?? 0) === px ? "bg-primary/15 font-semibold text-primary" : "bg-muted/60 text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {px}px
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-border/70 pt-2">
                    <span className="text-muted-foreground">Warna garis</span>
                    <CustomColorPicker variant="compact" ariaLabel="Warna garis" value={style.borderColor || "#3b82f6"} documentColors={documentColors}
                      onChange={(val) => changeStyle({ borderColor: val, borderWidth: style.borderWidth || 1, borderStyle: style.borderStyle || "solid" })} />
                  </div>
                </div>
              )}
            </div>

            <Tooltip label={selected.isLocked ? "Buka kunci" : "Kunci posisi"} side="top">
              <button
                type="button"
                aria-label={selected.isLocked ? "Buka kunci posisi" : "Kunci posisi"}
                onClick={() => onUpdateSelected({ isLocked: !selected.isLocked })}
                className={cn("grid size-8 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer", selected.isLocked && "text-amber-500")}
              >
                {selected.isLocked ? <Lock size={14} /> : <Unlock size={14} />}
              </button>
            </Tooltip>
            <Tooltip label={selected.isHidden ? "Tampilkan" : "Sembunyikan"} side="top">
              <button
                type="button"
                aria-label={selected.isHidden ? "Tampilkan elemen" : "Sembunyikan elemen"}
                onClick={() => onUpdateSelected({ isHidden: !selected.isHidden })}
                className={cn("hidden size-8 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground sm:grid cursor-pointer", selected.isHidden && "text-amber-500")}
              >
                {selected.isHidden ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </Tooltip>
            <Tooltip label="Duplikat (Ctrl+D)" side="top">
              <button type="button" aria-label="Duplikat elemen" onClick={onDuplicateSelected} className="grid size-8 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer">
                <Copy size={14} />
              </button>
            </Tooltip>
            <Tooltip label="Hapus (Del)" side="top">
              <button type="button" aria-label="Hapus elemen" onClick={onDeleteSelected} className="grid size-8 place-items-center rounded-xl text-status-danger-fg hover:bg-status-danger-bg cursor-pointer">
                <Trash2 size={14} />
              </button>
            </Tooltip>
          </div>
        </>
      )}

      <div className="mx-0.5 h-5 w-px bg-border/80" />

      {/* Category 3: Canvas View, Rulers & Zoom (Figma Bottom Right Controls) */}
      <div className="flex items-center gap-0.5">
        {blocksCount > 0 && onCompactGaps && (
          <Tooltip label="Rapikan spasi vertikal" side="top">
            <button type="button" aria-label="Rapikan spasi vertikal" onClick={onCompactGaps} className="hidden size-8 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground sm:grid cursor-pointer">
              <Rows3 size={14} />
            </button>
          </Tooltip>
        )}

        {onToggleRulers && (
          <Tooltip label="Penggaris & Garis Bantu (Shift+R)" side="top">
            <button
              type="button"
              aria-label="Penggaris & Garis Bantu"
              aria-pressed={showRulers}
              onClick={onToggleRulers}
              className={cn(
                "grid size-8 place-items-center rounded-xl transition-colors cursor-pointer",
                showRulers ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Ruler size={14} />
            </button>
          </Tooltip>
        )}

        {/* Viewport Device Menu */}
        <div className="relative">
          <Tooltip label="Pratinjau ukuran layar" side="top">
            <button
              type="button"
              aria-label="Pratinjau ukuran layar"
              aria-expanded={openMenu === "device"}
              onClick={() => setOpenMenu((m) => (m === "device" ? null : "device"))}
              className={cn(
                "flex h-8 items-center gap-0.5 rounded-xl px-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer",
                device !== "desktop" && "bg-primary/15 text-primary",
              )}
            >
              <DeviceIcon size={14} />
              <ChevronUp size={10} className="opacity-65" />
            </button>
          </Tooltip>
          {openMenu === "device" && (
            <div className="absolute right-0 bottom-11 w-48 space-y-0.5 rounded-xl border border-border bg-popover p-1.5 text-xs shadow-2xl">
              {([
                ["desktop", Monitor, `Desktop (${frameWidth}px)`],
                ["tablet", Tablet, "Tablet (540px)"],
                ["mobile", Smartphone, "Mobile (375px)"],
              ] as const).map(([key, Icon, lbl]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => { onDeviceChange(key); setOpenMenu(null); }}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-accent cursor-pointer",
                    device === key && "bg-accent font-semibold text-accent-foreground",
                  )}
                >
                  <span className="flex items-center gap-2"><Icon size={13} /> {lbl}</span>
                  {device === key && <Check size={12} className="text-primary" />}
                </button>
              ))}
            </div>
          )}
        </div>

      </div>
      </div>
      {/* Zoom stays outside the scrolling tool strip so its menu can open upwards. */}
      {device === "desktop" && (
          <div className="studio-zoom relative -ml-0.5">
            <Tooltip label="Skala zoom kanvas" side="top">
              <button
                type="button"
                aria-label={`Zoom ${zoomPercent}%`}
                aria-expanded={openMenu === "zoom"}
                onClick={() => setOpenMenu((m) => (m === "zoom" ? null : "zoom"))}
                className="flex h-8 min-w-12 items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-medium text-foreground hover:bg-muted cursor-pointer tabular-nums"
              >
                <span>{zoomPercent}%</span>
                <ChevronUp size={10} className="opacity-60" />
              </button>
            </Tooltip>
            {openMenu === "zoom" && (
              <div className="absolute right-0 bottom-11 w-36 space-y-0.5 rounded-xl border border-border bg-popover p-1.5 text-xs shadow-2xl">
                <button type="button" onClick={() => { onZoomChange("fit"); setOpenMenu(null); }}
                  className={cn("flex w-full items-center justify-between rounded-lg px-2 py-1.5 hover:bg-accent cursor-pointer", zoomMode === "fit" && "bg-accent font-semibold")}>
                  <span>Pas Layar</span>
                  <span className="text-[10px] opacity-65">Fit</span>
                </button>
                {[0.5, 0.75, 1, 1.25, 1.5].map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => { onZoomChange(z); setOpenMenu(null); }}
                    className={cn("flex w-full items-center justify-between rounded-lg px-2 py-1.5 hover:bg-accent cursor-pointer", zoomMode === z && "bg-accent font-semibold")}
                  >
                    <span>{Math.round(z * 100)}%</span>
                  </button>
                ))}
              </div>
            )}
          </div>
      )}
    </div>
  );
}
