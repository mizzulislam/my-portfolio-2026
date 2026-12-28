import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  AlignCenter, AlignEndVertical, AlignHorizontalJustifyCenter, AlignJustify,
  AlignLeft, AlignRight, AlignStartVertical, AlignVerticalJustifyCenter,
  ArrowDown, ArrowUp, ChevronDown, Clock, Copy, Crop, Droplet, Eye, EyeOff, FlipHorizontal2,
  FlipVertical2, Folder, Grid, Group, Layers, Lock, Magnet, Minus, Play, Plus,
  RotateCcw, RotateCw, Rows3, Ruler, Square, Trash2, Ungroup, Unlock, ZoomIn, ZoomOut,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Tooltip } from "@/src/components/ui/Tooltip";
import { ImageUpload } from "@/src/components/admin/AdminSharedUI";
import { MediaEditorDialog } from "@/src/components/admin/MediaEditorDialog";
import { PortfolioVideo } from "@/src/components/ui/creative-ledger/PortfolioVideo";
import type { BlockItem, BlockStyle, ShapeKind } from "./editorBlockTypes";
import { blockLabel } from "./ProjectCanvas";
import {
  canvasWidth,
  liveSubpageWidth,
  type FrameConfig,
  type LayoutGuideConfig,
  type LayoutGuidePreset,
  type SpecsLayout,
} from "./projectContent";
import { constrainPosition } from "./CanvasBlockWrapper";
import { CustomColorPicker } from "./CustomColorPicker";
import { ProjectImage } from "./ProjectGallery";
import { isVideoMediaUrl } from "@/src/lib/mediaTypes";
import { parseMediaList } from "@/src/lib/mediaCarousel";
const RichTextToolbar = lazy(() => import("@/src/components/admin/RichTextEditor")
  .then(module => ({ default: module.RichTextToolbar })));
import { useStudioRichText } from "./RichTextContext";
import { StudioSelect } from "./StudioSelect";
import { cn } from "@/src/lib/utils";

type Position = NonNullable<BlockItem["position"]>;

function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-1">
      <p className="text-[11px] font-semibold tracking-tight text-foreground">{children}</p>
      {right}
    </div>
  );
}

function Coordinate({
  label,
  value,
  min = 0,
  max,
  suffix,
  commit,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  suffix?: string;
  commit: (v: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <label className="flex h-7 items-center gap-1 rounded-md border border-transparent bg-muted/55 px-2 text-[11px] transition-colors hover:border-border/80 focus-within:border-primary focus-within:bg-background tabular-nums">
      <span className="shrink-0 text-[10px] font-medium text-muted-foreground">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step={1}
        aria-label={label}
        value={draft ?? value}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        onBlur={() => {
          if (draft !== null && draft !== "" && Number.isFinite(Number(draft))) {
            let next = Math.round(Number(draft));
            if (typeof min === "number") next = Math.max(min, next);
            if (typeof max === "number") next = Math.min(max, next);
            commit(next);
          }
          setDraft(null);
        }}
        className="w-full min-w-0 bg-transparent text-right text-[11px] font-medium text-foreground outline-none tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      {suffix && <span className="shrink-0 text-[10px] text-muted-foreground">{suffix}</span>}
    </label>
  );
}

function ColorSwatchRow({
  label,
  value,
  fallback,
  documentColors,
  onChange,
}: {
  label: string;
  value?: string;
  fallback: string;
  documentColors?: string[];
  onChange: (val: string | undefined) => void;
}) {
  return (
    <div className="flex items-center gap-1.5 tabular-nums">
      <CustomColorPicker
        variant="compact"
        value={value || fallback}
        ariaLabel={label}
        documentColors={documentColors}
        onChange={(hex) => onChange(hex)}
        onClear={() => onChange(undefined)}
      />
      <div className="flex h-7 min-w-0 flex-1 items-center justify-between gap-1 rounded-md bg-muted/55 px-2 focus-within:ring-1 focus-within:ring-primary">
        <span className="shrink-0 text-[10px] text-muted-foreground">{label}</span>
        <input
          type="text"
          aria-label={label}
          placeholder="Bawaan"
          value={value || ""}
          onChange={(e) => onChange(e.target.value || undefined)}
          className="w-full min-w-0 bg-transparent text-right text-[11px] font-medium text-foreground outline-none"
        />
      </div>
      {value && (
        <Tooltip label={`Hapus warna ${label}`} side="left">
          <button
            type="button"
            onClick={() => onChange(undefined)}
            aria-label={`Hapus warna ${label}`}
            className="grid size-6 shrink-0 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <Minus size={11} />
          </button>
        </Tooltip>
      )}
    </div>
  );
}

const LAYOUT_GUIDE_OPTIONS: { value: LayoutGuidePreset; label: string }[] = [
  { value: "grid-10", label: "Grid 10px" },
  { value: "col-2", label: "Kolom 2" },
  { value: "col-3", label: "Kolom 3" },
  { value: "col-12", label: "12-Col Web" },
  { value: "none", label: "Nonaktif" },
];

const BLEND_MODE_OPTIONS: { value: NonNullable<BlockStyle["blendMode"]>; label: string }[] = [
  { value: "normal", label: "Normal" },
  { value: "darken", label: "Darken" },
  { value: "multiply", label: "Multiply" },
  { value: "screen", label: "Screen" },
  { value: "overlay", label: "Overlay" },
  { value: "lighten", label: "Lighten" },
];

const STROKE_STYLE_CHOICES: { value: "none" | NonNullable<BlockStyle["borderStyle"]>; label: string }[] = [
  { value: "solid", label: "Solid" },
  { value: "dashed", label: "Dashed" },
  { value: "dotted", label: "Dotted" },
  { value: "double", label: "Double" },
  { value: "none", label: "Kosong" },
];

const STROKE_SIDES_CHOICES: { value: NonNullable<BlockStyle["borderSides"]>; label: string }[] = [
  { value: "all", label: "Semua Sisi" },
  { value: "top", label: "Atas Saja" },
  { value: "bottom", label: "Bawah Saja" },
  { value: "left", label: "Kiri Saja" },
  { value: "right", label: "Kanan Saja" },
];

export function StudioRightHeader({
  zoomMode,
  scale,
  onZoomChange,
  onPreview,
}: {
  contextLabel?: string;
  zoomMode: "fit" | number;
  scale: number;
  onZoomChange: (mode: "fit" | number) => void;
  onPreview: () => void;
}) {
  const [zoomMenuOpen, setZoomMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!zoomMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setZoomMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [zoomMenuOpen]);

  const zoomPercent = Math.round(scale * 100);
  const stepZoom = (delta: number) => {
    const base = typeof zoomMode === "number" ? zoomMode : scale;
    const next = Math.max(0.25, Math.min(2.5, Math.round((base + delta) * 100) / 100));
    onZoomChange(next);
  };

  return (
    <div className="mb-3 flex h-8 shrink-0 items-center justify-between gap-1 border-b border-border/70 pb-2 text-xs tabular-nums">
      <div className="flex min-w-0 items-center gap-1.5">
        <span className="rounded-md bg-muted/80 px-2 py-0.5 text-[11px] font-semibold text-foreground">
          Desain
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {/* Figma-style Compact Zoom In / Level / Zoom Out Controls */}
        <div ref={menuRef} className="relative flex items-center rounded-md border border-border/65 bg-muted/40">
          <Tooltip label="Perkecil tampilan (Ctrl+-)" side="bottom">
            <button
              type="button"
              aria-label="Perkecil zoom"
              onClick={() => stepZoom(-0.1)}
              className="grid size-6 place-items-center rounded-l-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <ZoomOut size={11} />
            </button>
          </Tooltip>
          <button
            type="button"
            aria-label="Pilih skala zoom"
            aria-expanded={zoomMenuOpen}
            onClick={() => setZoomMenuOpen((v) => !v)}
            className="flex h-6 items-center gap-0.5 px-1.5 text-[11px] font-medium text-foreground hover:bg-muted/80 cursor-pointer"
          >
            <span>{zoomPercent}%</span>
            <ChevronDown size={10} className="opacity-65" />
          </button>
          <Tooltip label="Perbesar tampilan (Ctrl++)" side="bottom">
            <button
              type="button"
              aria-label="Perbesar zoom"
              onClick={() => stepZoom(0.1)}
              className="grid size-6 place-items-center rounded-r-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <ZoomIn size={11} />
            </button>
          </Tooltip>

          {zoomMenuOpen && (
            <div className="absolute top-7 right-0 z-50 w-40 space-y-0.5 rounded-xl border border-border bg-popover p-1.5 text-xs shadow-2xl">
              <button
                type="button"
                onClick={() => { onZoomChange("fit"); setZoomMenuOpen(false); }}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-2 py-1.5 hover:bg-accent cursor-pointer",
                  zoomMode === "fit" && "bg-primary/15 font-semibold text-primary",
                )}
              >
                <span>Pas Layar</span>
                <span className="text-[10px] opacity-65">Ctrl+0</span>
              </button>
              {[0.5, 0.75, 1, 1.25, 1.5].map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => { onZoomChange(z); setZoomMenuOpen(false); }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg px-2 py-1.5 hover:bg-accent cursor-pointer",
                    zoomMode === z && "bg-primary/15 font-semibold text-primary",
                  )}
                >
                  <span>{Math.round(z * 100)}%</span>
                  {z === 1 && <span className="text-[10px] opacity-65">Shift+2</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Play Button -> Opens Figma Prototype View in a New Tab */}
        <Tooltip label="Buka Pratinjau Prototipe di Tab Baru" side="bottom">
          <button
            type="button"
            aria-label="Buka Pratinjau di Tab Baru"
            onClick={onPreview}
            className="grid size-7 place-items-center rounded-md border border-border/70 bg-muted/50 text-foreground transition-colors hover:border-primary/50 hover:bg-primary hover:text-primary-foreground cursor-pointer"
          >
            <Play size={12} className="fill-current translate-x-[0.5px]" />
          </button>
        </Tooltip>
      </div>
    </div>
  );
}

function LayoutGuideSection({
  layoutGuide,
  onChange,
}: {
  layoutGuide?: LayoutGuideConfig;
  onChange: (next: LayoutGuideConfig) => void;
}) {
  const preset: LayoutGuidePreset = layoutGuide?.preset ?? "none";
  const enabled = Boolean(layoutGuide?.enabled && preset !== "none");

  const activateDefault = () => {
    onChange({ enabled: true, preset: preset === "none" ? "grid-10" : preset });
  };

  return (
    <div className="space-y-2 border-b border-border/60 pb-3">
      <SectionTitle
        right={
          <Tooltip label={preset === "none" ? "Tambah Layout guide" : "Hapus Layout guide"} side="left">
            <button
              type="button"
              aria-label={preset === "none" ? "Tambah Layout guide" : "Hapus Layout guide"}
              onClick={() => {
                if (preset === "none") activateDefault();
                else onChange({ enabled: false, preset: "none" });
              }}
              className="grid size-5 place-items-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
            >
              {preset === "none" ? <Plus size={12} /> : <Minus size={12} />}
            </button>
          </Tooltip>
        }
      >
        Layout guide
      </SectionTitle>

      {preset !== "none" && (
        <div className="flex items-center gap-1.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-md bg-rose-500/12 text-rose-400">
            <Grid size={12} />
          </span>
          <div className="min-w-0 flex-1">
            <StudioSelect
              ariaLabel="Preset Layout guide"
              value={preset}
              onChange={(val) => {
                const nextPreset = val as LayoutGuidePreset;
                onChange({ enabled: nextPreset !== "none", preset: nextPreset });
              }}
              options={LAYOUT_GUIDE_OPTIONS}
            />
          </div>
          <Tooltip label={enabled ? "Sembunyikan guide" : "Tampilkan guide"} side="top">
            <button
              type="button"
              aria-label={enabled ? "Sembunyikan Layout guide" : "Tampilkan Layout guide"}
              onClick={() => onChange({ enabled: !enabled, preset })}
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-md transition-colors cursor-pointer",
                enabled ? "bg-muted text-foreground hover:bg-muted/80" : "text-muted-foreground/60 hover:bg-muted hover:text-foreground",
              )}
            >
              {enabled ? <Eye size={12} /> : <EyeOff size={12} />}
            </button>
          </Tooltip>
        </div>
      )}
    </div>
  );
}

/**
 * Shared Figma Sections: Tampilan (Visibility + Blend Mode + Opacity + Radius),
 * Isi, Garis Tepi (Style + Width + Side Selector), and Efek (Drop / Inner / Blur).
 */
function SharedStyleSections({
  style,
  isHidden,
  onToggleHidden,
  documentColors,
  defaultBg,
  defaultText,
  onChangeStyle,
}: {
  style: BlockStyle;
  isHidden?: boolean;
  onToggleHidden?: () => void;
  documentColors?: string[];
  defaultBg: string;
  defaultText: string;
  onChangeStyle: (patch: Partial<BlockStyle>) => void;
}) {
  const [blendOpen, setBlendOpen] = useState(false);
  const [sidesOpen, setSidesOpen] = useState(false);
  const activeStroke: "none" | NonNullable<BlockStyle["borderStyle"]> =
    (style.borderWidth ?? 0) > 0 || style.borderColor ? style.borderStyle || "solid" : "none";
  const hasEffects = Boolean(style.shadow && style.shadow !== "none");

  return (
    <>
      {/* 1. Tampilan (Appearance — Images 8 & 9) */}
      <div className="space-y-2 border-b border-border/60 pb-3">
        <SectionTitle
          right={
            <div className="flex items-center gap-0.5">
              {onToggleHidden && (
                <Tooltip label={isHidden ? "Tampilkan" : "Sembunyikan"} side="top">
                  <button
                    type="button"
                    aria-label={isHidden ? "Tampilkan elemen" : "Sembunyikan elemen"}
                    onClick={onToggleHidden}
                    className={cn(
                      "grid size-5 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer",
                      isHidden && "text-amber-500",
                    )}
                  >
                    {isHidden ? <EyeOff size={12} /> : <Eye size={12} />}
                  </button>
                </Tooltip>
              )}
              <div className="relative">
                <Tooltip label="Mode Blending" side="top">
                  <button
                    type="button"
                    aria-label="Mode blending"
                    onClick={() => setBlendOpen((v) => !v)}
                    className={cn(
                      "grid size-5 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer",
                      style.blendMode && style.blendMode !== "normal" && "bg-primary/15 text-primary",
                    )}
                  >
                    <Droplet size={12} />
                  </button>
                </Tooltip>
                {blendOpen && (
                  <div className="absolute top-6 right-0 z-50 w-36 space-y-0.5 rounded-xl border border-border bg-popover p-1 text-xs shadow-2xl">
                    {BLEND_MODE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          onChangeStyle({ blendMode: opt.value === "normal" ? undefined : opt.value });
                          setBlendOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center rounded-lg px-2 py-1 text-left text-[11px] hover:bg-accent cursor-pointer",
                          (style.blendMode || "normal") === opt.value && "bg-primary text-primary-foreground font-medium",
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          }
        >
          Tampilan
        </SectionTitle>

        <div className="grid grid-cols-2 gap-1.5">
          <Coordinate
            label="Opasitas"
            min={10}
            max={100}
            suffix="%"
            value={style.opacity ?? 100}
            commit={(val) => onChangeStyle({ opacity: val === 100 ? undefined : val })}
          />
          <Coordinate
            label="Sudut"
            min={0}
            max={48}
            suffix="px"
            value={style.borderRadius ?? 0}
            commit={(val) => onChangeStyle({ borderRadius: val > 0 ? val : undefined })}
          />
        </div>
      </div>

      {/* 2. Isi (Fill & Text Colors — Image 10) */}
      <div className="space-y-2 border-b border-border/60 pb-3">
        <SectionTitle
          right={
            !style.backgroundColor ? (
              <Tooltip label="Tambah warna latar" side="left">
                <button
                  type="button"
                  aria-label="Tambah warna latar"
                  onClick={() => onChangeStyle({ backgroundColor: defaultBg })}
                  className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <Plus size={12} />
                </button>
              </Tooltip>
            ) : undefined
          }
        >
          Isi
        </SectionTitle>
        <ColorSwatchRow label="Latar" value={style.backgroundColor} fallback={defaultBg} documentColors={documentColors} onChange={(v) => onChangeStyle({ backgroundColor: v })} />
        <ColorSwatchRow label="Teks" value={style.textColor} fallback={defaultText} documentColors={documentColors} onChange={(v) => onChangeStyle({ textColor: v })} />
        <ColorSwatchRow label="Aksen" value={style.accentColor} fallback="#2563eb" documentColors={documentColors} onChange={(v) => onChangeStyle({ accentColor: v })} />
      </div>

      {/* 3. Garis Tepi (Stroke — Images 11, 12, 13) */}
      <div className="space-y-2 border-b border-border/60 pb-3">
        <SectionTitle
          right={
            <Tooltip label={activeStroke === "none" ? "Tambah garis tepi" : "Hapus garis tepi"} side="left">
              <button
                type="button"
                aria-label={activeStroke === "none" ? "Tambah garis tepi" : "Hapus garis tepi"}
                onClick={() => {
                  if (activeStroke === "none") {
                    onChangeStyle({ borderStyle: "solid", borderWidth: 1, borderColor: "#3b82f6" });
                  } else {
                    onChangeStyle({ borderStyle: undefined, borderWidth: 0, borderColor: undefined, borderSides: undefined });
                  }
                }}
                className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                {activeStroke === "none" ? <Plus size={12} /> : <Minus size={12} />}
              </button>
            </Tooltip>
          }
        >
          Garis Tepi
        </SectionTitle>

        {activeStroke !== "none" && (
          <>
            <ColorSwatchRow
              label="Garis"
              value={style.borderColor}
              fallback="#3b82f6"
              documentColors={documentColors}
              onChange={(v) => onChangeStyle({ borderColor: v, borderWidth: v ? style.borderWidth || 1 : style.borderWidth })}
            />
            <div className="grid grid-cols-[1fr_54px_28px] gap-1 items-center">
              <StudioSelect
                ariaLabel="Gaya garis tepi"
                value={activeStroke}
                onChange={(val) => {
                  if (val === "none") {
                    onChangeStyle({ borderWidth: 0, borderColor: undefined, borderStyle: undefined });
                  } else {
                    onChangeStyle({ borderStyle: val as BlockStyle["borderStyle"], borderWidth: style.borderWidth || 1, borderColor: style.borderColor || "#3b82f6" });
                  }
                }}
                options={STROKE_STYLE_CHOICES}
              />
              <Coordinate
                label="T"
                min={0}
                max={12}
                value={style.borderWidth ?? 1}
                commit={(w) => onChangeStyle({ borderWidth: w, borderStyle: w > 0 ? style.borderStyle || "solid" : undefined })}
              />
              <div className="relative">
                <Tooltip label="Sisi garis tepi" side="top">
                  <button
                    type="button"
                    aria-label="Pilih sisi garis tepi"
                    onClick={() => setSidesOpen((v) => !v)}
                    className={cn(
                      "grid h-7 w-7 place-items-center rounded-md border border-border/70 bg-muted/55 text-muted-foreground hover:text-foreground cursor-pointer",
                      style.borderSides && style.borderSides !== "all" && "border-primary/60 text-primary",
                    )}
                  >
                    <Square size={12} />
                  </button>
                </Tooltip>
                {sidesOpen && (
                  <div className="absolute top-8 right-0 z-50 w-32 space-y-0.5 rounded-xl border border-border bg-popover p-1 text-xs shadow-2xl">
                    {STROKE_SIDES_CHOICES.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          onChangeStyle({ borderSides: opt.value === "all" ? undefined : opt.value });
                          setSidesOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center rounded-lg px-2 py-1 text-left text-[11px] hover:bg-accent cursor-pointer",
                          (style.borderSides || "all") === opt.value && "bg-primary text-primary-foreground font-medium",
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* 4. Efek (Effects — Image 14) */}
      <div className="space-y-2 border-b border-border/60 pb-3">
        <SectionTitle
          right={
            <Tooltip label={hasEffects ? "Hapus efek" : "Tambah efek bayangan"} side="left">
              <button
                type="button"
                aria-label={hasEffects ? "Hapus efek" : "Tambah efek"}
                onClick={() => {
                  if (hasEffects) onChangeStyle({ shadow: "none", effectType: undefined });
                  else onChangeStyle({ shadow: "md", effectType: "drop" });
                }}
                className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                {hasEffects ? <Minus size={12} /> : <Plus size={12} />}
              </button>
            </Tooltip>
          }
        >
          Efek
        </SectionTitle>

        {hasEffects && (
          <div className="space-y-1.5">
            <StudioSelect
              ariaLabel="Jenis efek"
              value={style.effectType || "drop"}
              onChange={(val) => onChangeStyle({ effectType: val as BlockStyle["effectType"] })}
              options={[
                { value: "drop", label: "Drop shadow" },
                { value: "inner", label: "Inner shadow" },
                { value: "blur", label: "Layer blur" },
              ]}
            />
            <div className="grid grid-cols-3 gap-1 rounded-md bg-muted/50 p-0.5">
              {([
                ["sm", "Halus"],
                ["md", "Sedang"],
                ["lg", "Tebal"],
              ] as const).map(([lvl, lbl]) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onChangeStyle({ shadow: lvl })}
                  className={cn(
                    "h-6 rounded text-[11px] font-medium transition-colors cursor-pointer",
                    style.shadow === lvl ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export function PageInspector({
  blockCount,
  specsLayout,
  onSpecsLayoutChange,
  layoutGuide,
  onLayoutGuideChange,
  showRulers,
  onToggleRulers,
  snapEnabled,
  onToggleSnap,
  onCompactGaps,
  onOpenTemplates,
}: {
  blockCount: number;
  specsLayout: SpecsLayout;
  onSpecsLayoutChange: (layout: SpecsLayout) => void;
  layoutGuide?: LayoutGuideConfig;
  onLayoutGuideChange: (next: LayoutGuideConfig) => void;
  showRulers: boolean;
  onToggleRulers: () => void;
  snapEnabled: boolean;
  onToggleSnap: () => void;
  onCompactGaps: () => void;
  onOpenTemplates: () => void;
}) {
  return (
    <div className="space-y-3.5 text-xs tabular-nums">
      <div className="flex items-center justify-between border-b border-border/60 pb-2">
        <span className="text-[11px] font-semibold">Kanvas Halaman</span>
        <span className="text-[11px] text-muted-foreground">{blockCount} blok</span>
      </div>

      {/* Presisi & Penggaris */}
      <div className="space-y-1.5 border-b border-border/60 pb-3">
        <SectionTitle>Presisi & Penggaris</SectionTitle>
        <button
          type="button"
          onClick={onToggleRulers}
          className={cn(
            "flex h-7 w-full items-center justify-between rounded-md px-2 text-left transition-colors cursor-pointer",
            showRulers ? "bg-primary/12 text-primary font-medium" : "hover:bg-muted/60 text-foreground",
          )}
        >
          <span className="flex items-center gap-2"><Ruler size={13} /> Penggaris</span>
          <span className="text-[10px] opacity-65">Shift+R</span>
        </button>
        <button
          type="button"
          onClick={onToggleSnap}
          className={cn(
            "flex h-7 w-full items-center justify-between rounded-md px-2 text-left transition-colors cursor-pointer",
            snapEnabled ? "bg-primary/12 text-primary font-medium" : "hover:bg-muted/60 text-foreground",
          )}
        >
          <span className="flex items-center gap-2"><Magnet size={13} /> Snap Garis Bantu</span>
          <span className="text-[10px] opacity-75">{snapEnabled ? "Aktif" : "Mati"}</span>
        </button>
      </div>

      {/* Layout Guide */}
      <LayoutGuideSection layoutGuide={layoutGuide} onChange={onLayoutGuideChange} />

      {/* Kartu Hasil Utama */}
      <div className="space-y-2 border-b border-border/60 pb-3">
        <SectionTitle>Kartu Hasil Utama</SectionTitle>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted/50 p-0.5">
          {(["left", "right", "hidden"] as const).map((layout) => (
            <button
              key={layout}
              type="button"
              onClick={() => onSpecsLayoutChange(layout)}
              className={cn(
                "h-6 rounded-md text-[11px] font-medium transition-colors cursor-pointer",
                specsLayout === layout ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {{ left: "Kiri", right: "Kanan", hidden: "Sembunyi" }[layout]}
            </button>
          ))}
        </div>
      </div>

      {/* Aksi Halaman */}
      <div className="space-y-1">
        {blockCount > 0 && (
          <button type="button" onClick={onCompactGaps}
            className="flex h-7 w-full items-center justify-between rounded-md px-2 text-left hover:bg-muted/60 cursor-pointer">
            <span className="flex items-center gap-2"><Rows3 size={13} className="text-muted-foreground" /> Rapikan spasi vertikal</span>
            <span className="text-[10px] opacity-65">Shift+A</span>
          </button>
        )}
        <button type="button" onClick={onOpenTemplates}
          className="flex h-7 w-full items-center gap-2 rounded-md px-2 text-left text-primary hover:bg-primary/10 cursor-pointer">
          <Plus size={13} /> Terapkan templat halaman…
        </button>
      </div>
    </div>
  );
}

export function FrameProperties({
  frame,
  minHeight,
  blockCount,
  specsLayout,
  onSpecsLayoutChange,
  documentColors = [],
  onUpdateFrame,
  onCompactGaps,
}: {
  frame: FrameConfig;
  minHeight: number;
  blockCount: number;
  specsLayout: SpecsLayout;
  onSpecsLayoutChange: (layout: SpecsLayout) => void;
  documentColors?: string[];
  onUpdateFrame: (patch: Partial<FrameConfig>) => void;
  onCompactGaps: () => void;
}) {
  const style = frame.style ?? {};
  const changeStyle = (patch: Partial<BlockStyle>) => {
    const next = { ...style, ...patch };
    const cleaned = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined && v !== "")) as BlockStyle;
    onUpdateFrame({ style: Object.keys(cleaned).length > 0 ? cleaned : undefined });
  };
  const frameW = frame.w || canvasWidth;
  const frameH = Math.max(minHeight, frame.h ?? minHeight);

  return (
    <div className="space-y-3 text-xs tabular-nums">
      <div className="flex items-center justify-between border-b border-border/60 pb-2">
        <span className="text-[11px] font-semibold text-foreground">Frame Detail Proyek</span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            className={cn("grid size-6 place-items-center rounded hover:bg-muted cursor-pointer", frame.isLocked && "text-amber-500")}
            title={frame.isLocked ? "Buka kunci Frame" : "Kunci Frame"}
            onClick={() => onUpdateFrame({ isLocked: !frame.isLocked })}
          >
            {frame.isLocked ? <Lock size={12} /> : <Unlock size={12} />}
          </button>
          <button
            type="button"
            className={cn("grid size-6 place-items-center rounded hover:bg-muted cursor-pointer", frame.isHidden && "text-amber-500")}
            title={frame.isHidden ? "Tampilkan Frame" : "Sembunyikan Frame"}
            onClick={() => onUpdateFrame({ isHidden: !frame.isHidden })}
          >
            {frame.isHidden ? <EyeOff size={12} /> : <Eye size={12} />}
          </button>
        </div>
      </div>

      {/* Posisi */}
      <div className="space-y-1.5 border-b border-border/60 pb-3">
        <SectionTitle
          right={
            (frame.x !== 0 || frame.y !== 0) ? (
              <button type="button" onClick={() => onUpdateFrame({ x: 0, y: 0 })} className="text-[10px] text-primary hover:underline cursor-pointer">
                Pusatkan
              </button>
            ) : undefined
          }
        >
          Posisi
        </SectionTitle>
        <div className="grid grid-cols-2 gap-1.5">
          <Coordinate label="X" min={-1200} max={1200} value={frame.x} commit={(x) => onUpdateFrame({ x })} />
          <Coordinate label="Y" min={-1200} max={1200} value={frame.y} commit={(y) => onUpdateFrame({ y })} />
        </div>
      </div>

      {/* Tata Letak (Layout) */}
      <div className="space-y-2 border-b border-border/60 pb-3">
        <SectionTitle>Tata Letak</SectionTitle>
        <div className="grid grid-cols-2 gap-1.5">
          <Coordinate label="W" min={320} max={1440} value={frameW} commit={(w) => onUpdateFrame({ w })} />
          <Coordinate label="H" min={minHeight} value={frameH} commit={(h) => onUpdateFrame({ h })} />
        </div>
        <div className="grid grid-cols-4 gap-1 text-[10px] text-muted-foreground">
          {([
            ["375", 375],
            ["540", 540],
            ["800", 800],
            ["1168", liveSubpageWidth],
          ] as const).map(([lbl, w]) => (
            <button
              key={lbl}
              type="button"
              onClick={() => onUpdateFrame({ w })}
              className={cn(
                "rounded py-1 font-medium cursor-pointer transition-colors",
                frameW === w ? "bg-primary/15 text-primary font-semibold" : "bg-muted/45 hover:bg-muted hover:text-foreground",
              )}
            >
              {lbl}
            </button>
          ))}
        </div>
        <Coordinate label="Padding" min={0} max={96} suffix="px" value={style.padding ?? 0} commit={(v) => changeStyle({ padding: v > 0 ? v : undefined })} />
      </div>

      {/* Shared Appearance / Fill / Stroke / Effects */}
      <SharedStyleSections
        style={style}
        isHidden={frame.isHidden}
        onToggleHidden={() => onUpdateFrame({ isHidden: !frame.isHidden })}
        documentColors={documentColors}
        defaultBg="#0f172a"
        defaultText="#f8fafc"
        onChangeStyle={changeStyle}
      />

      {/* Layout Guide */}
      <LayoutGuideSection layoutGuide={frame.layoutGuide} onChange={(next) => onUpdateFrame({ layoutGuide: next })} />

      {/* Kartu Hasil Utama & Auto-Layout */}
      <div className="space-y-2">
        <SectionTitle>Kartu Hasil Utama</SectionTitle>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted/50 p-0.5">
          {(["left", "right", "hidden"] as const).map((layout) => (
            <button
              key={layout}
              type="button"
              onClick={() => onSpecsLayoutChange(layout)}
              className={cn(
                "h-6 rounded-md text-[11px] font-medium transition-colors cursor-pointer",
                specsLayout === layout ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {{ left: "Kiri", right: "Kanan", hidden: "Sembunyi" }[layout]}
            </button>
          ))}
        </div>
        {blockCount > 0 && (
          <button type="button" onClick={onCompactGaps}
            className="flex h-7 w-full items-center justify-between rounded-md bg-muted/50 px-2 text-left hover:bg-muted cursor-pointer">
            <span className="flex items-center gap-1.5"><Rows3 size={12} className="text-primary" /> Rapikan spasi vertikal</span>
            <span className="text-[10px] opacity-65">Shift+A</span>
          </button>
        )}
        {frame.style && (
          <button type="button" onClick={() => onUpdateFrame({ style: undefined })}
            className="flex h-7 w-full items-center justify-center gap-1.5 rounded-md text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer">
            <RotateCcw size={11} /> Reset gaya Frame
          </button>
        )}
      </div>
    </div>
  );
}

export function GroupProperties({
  items,
  frameWidth = canvasWidth,
  documentColors = [],
  onUpdateAll,
  onAlignAll,
  onGroup,
  onUngroup,
  onDuplicate,
  onDelete,
}: {
  items: BlockItem[];
  frameWidth?: number;
  documentColors?: string[];
  onUpdateAll: (changes: Partial<BlockItem>) => void;
  onAlignAll: (axis: "left" | "center" | "right" | "top" | "bottom") => void;
  onGroup: () => void;
  onUngroup: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const allGrouped = items.every((b) => b.groupId && b.groupId === items[0].groupId);
  const groupName = allGrouped ? items[0].groupName || "Grup Elemen" : `${items.length} Elemen Dipilih`;
  const [nameDraft, setNameDraft] = useState(groupName);
  useEffect(() => {
    setNameDraft(groupName);
  }, [groupName]);
  const sampleStyle = items[0]?.style ?? {};

  const applyBatchStyle = (patch: Partial<BlockStyle>) => {
    onUpdateAll({ style: { ...sampleStyle, ...patch } });
  };

  return (
    <div className="space-y-3 text-xs tabular-nums">
      <div className="flex items-center justify-between border-b border-border/60 pb-2 gap-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <Folder size={13} className="shrink-0 text-primary" />
          {allGrouped ? (
            <input
              type="text"
              aria-label="Nama grup"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={() => {
                const next = nameDraft.trim();
                if (next) onUpdateAll({ groupName: next });
              }}
              onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
              className="w-full min-w-0 bg-transparent text-[11px] font-semibold outline-none focus:rounded focus:bg-muted/60 focus:px-1"
            />
          ) : (
            <span className="truncate text-[11px] font-semibold">{groupName}</span>
          )}
        </div>
        <span className="shrink-0 text-[11px] text-muted-foreground">{items.length}×</span>
      </div>

      {/* Grup & Aksi */}
      <div className="grid grid-cols-2 gap-1.5 border-b border-border/60 pb-3">
        {!allGrouped ? (
          <Button size="sm" variant="default" className="h-7 gap-1 text-[11px] col-span-2" onClick={onGroup}>
            <Group size={12} /> Buat Grup (Ctrl+G)
          </Button>
        ) : (
          <Button size="sm" variant="outline" className="h-7 gap-1 text-[11px] col-span-2" onClick={onUngroup}>
            <Ungroup size={12} /> Pisahkan Grup (Ctrl+Shift+G)
          </Button>
        )}
        <Button size="sm" variant="ghost" className="h-7 gap-1 text-[11px]" onClick={onDuplicate}>
          <Copy size={12} /> Duplikat
        </Button>
        <Button size="sm" variant="ghost" className="h-7 gap-1 text-[11px] text-status-danger-fg" onClick={onDelete}>
          <Trash2 size={12} /> Hapus
        </Button>
      </div>

      {/* Perataan terhadap Frame */}
      <div className="space-y-1.5 border-b border-border/60 pb-3">
        <SectionTitle>Posisi & Perataan ({frameWidth}px)</SectionTitle>
        <div className="flex items-center justify-between gap-0.5 text-muted-foreground">
          <button type="button" title="Rata Kiri (Alt+A)" onClick={() => onAlignAll("left")} className="grid size-7 place-items-center rounded-md hover:bg-muted hover:text-foreground cursor-pointer"><AlignStartVertical size={13} /></button>
          <button type="button" title="Tengah Horizontal (Alt+H)" onClick={() => onAlignAll("center")} className="grid size-7 place-items-center rounded-md hover:bg-muted hover:text-foreground cursor-pointer"><AlignHorizontalJustifyCenter size={13} /></button>
          <button type="button" title="Rata Kanan (Alt+D)" onClick={() => onAlignAll("right")} className="grid size-7 place-items-center rounded-md hover:bg-muted hover:text-foreground cursor-pointer"><AlignEndVertical size={13} /></button>
          <button type="button" title="Atas (Alt+W)" onClick={() => onAlignAll("top")} className="grid size-7 place-items-center rounded-md hover:bg-muted hover:text-foreground cursor-pointer"><ArrowUp size={13} /></button>
          <button type="button" title="Bawah (Alt+S)" onClick={() => onAlignAll("bottom")} className="grid size-7 place-items-center rounded-md hover:bg-muted hover:text-foreground cursor-pointer"><ArrowDown size={13} /></button>
        </div>
      </div>

      {/* Isi Serempak */}
      <div className="space-y-2">
        <SectionTitle>Gaya Serempak</SectionTitle>
        <ColorSwatchRow label="Latar" value={sampleStyle.backgroundColor} fallback="#ffffff" documentColors={documentColors} onChange={(v) => applyBatchStyle({ backgroundColor: v })} />
        <ColorSwatchRow label="Teks" value={sampleStyle.textColor} fallback="#0f172a" documentColors={documentColors} onChange={(v) => applyBatchStyle({ textColor: v })} />
      </div>
    </div>
  );
}

const SHAPE_KIND_OPTIONS: { value: ShapeKind; label: string }[] = [
  { value: "rectangle", label: "Persegi (Rectangle)" },
  { value: "line", label: "Garis (Line)" },
  { value: "arrow", label: "Panah (Arrow)" },
  { value: "ellipse", label: "Lingkaran / Oval" },
  { value: "polygon", label: "Segi Lima (Polygon)" },
  { value: "star", label: "Bintang (Star)" },
];

export function BlockProperties({
  block,
  update,
  documentColors = [],
  onMoveLayer,
  maxCanvasHeight = 600,
  frameWidth = canvasWidth,
}: {
  block: BlockItem;
  update: (changes: Partial<BlockItem>) => void;
  documentColors?: string[];
  onMoveLayer?: (dir: "up" | "down") => void;
  maxCanvasHeight?: number;
  frameWidth?: number;
}) {
  const { getEditorForBlock } = useStudioRichText();
  const { type, data } = block;
  const pos = block.position!;
  const freeCanvas = block.container === "canvas";
  const style = block.style ?? {};
  const richTextEditor = (type === "text" || type === "split-banner") ? getEditorForBlock(block.id) : null;
  const change = (patch: Record<string, unknown>) => update({ data: { ...data, ...patch } });
  const changeStyle = (patch: Partial<BlockStyle>) => {
    const next = { ...style, ...patch };
    const cleaned = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined && v !== "")) as BlockStyle;
    update({ style: Object.keys(cleaned).length > 0 ? cleaned : undefined });
  };
  const mediaKey = type === "media" ? "url" : "mediaUrl";
  const image = !data.mediaType || data.mediaType === "image";
  const [carouselEditor, setCarouselEditor] = useState<{ index: number; url: string; kind: "image" | "video" } | null>(null);

  return (
    <div className="space-y-3 text-xs tabular-nums">
      {/* Header Elemen */}
      <div className="flex items-center justify-between gap-1 border-b border-border/60 pb-2">
        <span className="flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-foreground">
          <Layers size={12} className="shrink-0 text-primary" />
          <span className="truncate">{blockLabel(block)}</span>
        </span>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            title={freeCanvas ? "Pindahkan ke dalam Frame" : "Keluarkan ke Kanvas Bebas (Luar Frame)"}
            onClick={() => update({ container: freeCanvas ? "frame" : "canvas" })}
            className={cn(
              "rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors cursor-pointer",
              freeCanvas
                ? "bg-amber-500/15 text-amber-400 hover:bg-amber-500/25"
                : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {freeCanvas ? "Luar Frame" : "Di Frame"}
          </button>
          <button
            type="button"
            className={cn("grid size-6 place-items-center rounded hover:bg-muted cursor-pointer", block.isLocked && "text-amber-500")}
            title={block.isLocked ? "Buka kunci" : "Kunci posisi"}
            onClick={() => update({ isLocked: !block.isLocked })}
          >
            {block.isLocked ? <Lock size={12} /> : <Unlock size={12} />}
          </button>
          <button
            type="button"
            className={cn("grid size-6 place-items-center rounded hover:bg-muted cursor-pointer", block.isHidden && "text-amber-500")}
            title={block.isHidden ? "Tampilkan" : "Sembunyikan"}
            onClick={() => update({ isHidden: !block.isHidden })}
          >
            {block.isHidden ? <EyeOff size={12} /> : <Eye size={12} />}
          </button>
        </div>
      </div>

      {/* Category 1: Posisi (Figma Position — Image 5) */}
      <div className="space-y-2 border-b border-border/60 pb-3">
        <SectionTitle
          right={
            onMoveLayer && (
              <div className="flex items-center gap-0.5 text-muted-foreground">
                <Tooltip label="Majukan lapisan (Ctrl+])" side="top">
                  <button type="button" onClick={() => onMoveLayer("up")} className="grid size-5 place-items-center rounded hover:bg-muted hover:text-foreground cursor-pointer">
                    <ArrowUp size={11} />
                  </button>
                </Tooltip>
                <Tooltip label="Mundurkan lapisan (Ctrl+[)" side="top">
                  <button type="button" onClick={() => onMoveLayer("down")} className="grid size-5 place-items-center rounded hover:bg-muted hover:text-foreground cursor-pointer">
                    <ArrowDown size={11} />
                  </button>
                </Tooltip>
              </div>
            )
          }
        >
          Posisi
        </SectionTitle>

        <div className="flex items-center justify-between gap-0.5 rounded-md bg-muted/40 p-0.5 text-muted-foreground">
          <button type="button" title="Rata Kiri (Alt+A)" onClick={() => update({ position: constrainPosition({ ...pos, x: 0 }, frameWidth, 24, freeCanvas) })}
            className="grid h-6 flex-1 place-items-center rounded hover:bg-card hover:text-foreground cursor-pointer"><AlignStartVertical size={12} /></button>
          <button type="button" title="Tengah Horizontal (Alt+H)" onClick={() => update({ position: constrainPosition({ ...pos, x: Math.round((frameWidth - pos.w) / 2) }, frameWidth, 24, freeCanvas) })}
            className="grid h-6 flex-1 place-items-center rounded hover:bg-card hover:text-foreground cursor-pointer"><AlignHorizontalJustifyCenter size={12} /></button>
          <button type="button" title="Rata Kanan (Alt+D)" onClick={() => update({ position: constrainPosition({ ...pos, x: frameWidth - pos.w }, frameWidth, 24, freeCanvas) })}
            className="grid h-6 flex-1 place-items-center rounded hover:bg-card hover:text-foreground cursor-pointer"><AlignEndVertical size={12} /></button>
          <button type="button" title="Atas (Alt+W)" onClick={() => update({ position: constrainPosition({ ...pos, y: 24 }, frameWidth, 24, freeCanvas) })}
            className="grid h-6 flex-1 place-items-center rounded hover:bg-card hover:text-foreground cursor-pointer"><ArrowUp size={12} /></button>
          <button type="button" title="Tengah Vertikal (Alt+V)" onClick={() => update({ position: constrainPosition({ ...pos, y: Math.max(24, Math.round((maxCanvasHeight - pos.h) / 2)) }, frameWidth, 24, freeCanvas) })}
            className="grid h-6 flex-1 place-items-center rounded hover:bg-card hover:text-foreground cursor-pointer"><AlignVerticalJustifyCenter size={12} /></button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <Coordinate
            label="X"
            min={freeCanvas ? -5000 : 0}
            value={pos.x}
            commit={(val) => update({ position: constrainPosition({ ...pos, x: freeCanvas ? val : Math.min(frameWidth - pos.w, val) }, frameWidth, 24, freeCanvas) })}
          />
          <Coordinate
            label="Y"
            min={freeCanvas ? -5000 : 0}
            value={pos.y}
            commit={(val) => update({ position: constrainPosition({ ...pos, y: val }, frameWidth, 24, freeCanvas) })}
          />
        </div>

        {/* Figma Rotation + Rotate 90° + Flip Horizontal / Vertical */}
        <div className="flex items-center gap-1.5">
          <div className="min-w-0 flex-1">
            <Coordinate
              label="Sudut"
              min={-180}
              max={180}
              suffix="°"
              value={Math.round(pos.rotation ?? 0)}
              commit={(val) => update({ position: { ...pos, rotation: val === 0 ? undefined : val } })}
            />
          </div>
          <div className="flex shrink-0 items-center rounded-md bg-muted/55 p-0.5 text-muted-foreground">
            <Tooltip label="Putar +90°" side="top">
              <button
                type="button"
                aria-label="Putar 90 derajat"
                onClick={() => {
                  let next = ((pos.rotation ?? 0) + 90) % 360;
                  if (next > 180) next -= 360;
                  update({ position: { ...pos, rotation: next === 0 ? undefined : next } });
                }}
                className="grid size-6 place-items-center rounded hover:bg-card hover:text-foreground cursor-pointer"
              >
                <RotateCw size={12} />
              </button>
            </Tooltip>
            <Tooltip label="Flip Horizontal (Shift+H)" side="top">
              <button
                type="button"
                aria-label="Flip Horizontal"
                onClick={() => changeStyle({ flipX: !style.flipX || undefined })}
                className={cn(
                  "grid size-6 place-items-center rounded hover:bg-card hover:text-foreground cursor-pointer",
                  style.flipX && "bg-primary/15 text-primary",
                )}
              >
                <FlipHorizontal2 size={12} />
              </button>
            </Tooltip>
            <Tooltip label="Flip Vertikal (Shift+V)" side="top">
              <button
                type="button"
                aria-label="Flip Vertikal"
                onClick={() => changeStyle({ flipY: !style.flipY || undefined })}
                className={cn(
                  "grid size-6 place-items-center rounded hover:bg-card hover:text-foreground cursor-pointer",
                  style.flipY && "bg-primary/15 text-primary",
                )}
              >
                <FlipVertical2 size={12} />
              </button>
            </Tooltip>
          </div>
        </div>
      </div>

      {/* Category 2: Tata Letak / Ukuran & Spasi (Images 6 & 7) */}
      <div className="space-y-2 border-b border-border/60 pb-3">
        <SectionTitle>Tata Letak</SectionTitle>
        <div className="grid grid-cols-2 gap-1.5">
          <Coordinate label="W" min={24} value={pos.w} commit={(val) => update({ position: constrainPosition({ ...pos, w: val }, frameWidth, 24, freeCanvas) })} />
          <Coordinate label="H" min={24} value={pos.h} commit={(val) => update({ position: constrainPosition({ ...pos, h: val }, frameWidth, 24, freeCanvas) })} />
        </div>
        <div className="grid grid-cols-4 gap-1 text-[10px] text-muted-foreground">
          {([
            ["1/3", Math.round(frameWidth * 0.31)],
            ["1/2", Math.round(frameWidth * 0.47)],
            ["Standar", Math.min(frameWidth, 700)],
            ["Penuh", frameWidth],
          ] as const).map(([lbl, w]) => (
            <button
              key={lbl}
              type="button"
              onClick={() => update({ position: constrainPosition({ ...pos, w, x: w >= frameWidth - 60 ? 0 : pos.x }, frameWidth, 24, freeCanvas) })}
              className={cn(
                "rounded py-1 font-medium cursor-pointer transition-colors",
                Math.abs(pos.w - w) <= 6 ? "bg-primary/15 text-primary font-semibold" : "bg-muted/45 hover:bg-muted hover:text-foreground",
              )}
            >
              {lbl}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-1">
          <Coordinate label="Bef" min={-32} max={120} value={style.spaceBefore ?? 0} commit={(v) => changeStyle({ spaceBefore: v })} />
          <Coordinate label="Aft" min={-32} max={120} value={style.spaceAfter ?? 0} commit={(v) => changeStyle({ spaceAfter: v })} />
          <Coordinate label="Pad" min={0} max={96} value={style.padding ?? 0} commit={(v) => changeStyle({ padding: v })} />
        </div>
      </div>

      {/* Category 3: Tipografi (Rich Text aktif atau Blok Standar — Image 15) */}
      {richTextEditor ? (
        <Suspense fallback={null}><RichTextToolbar editor={richTextEditor} variant="inspector" documentColors={documentColors} /></Suspense>
      ) : (
        type !== "divider" && type !== "shape" && (
          <div className="space-y-2 border-b border-border/60 pb-3">
            <SectionTitle>Tipografi</SectionTitle>
            <div className="grid grid-cols-2 gap-1.5">
              <StudioSelect
                ariaLabel="Jenis font"
                value={style.fontFamily || "inherit"}
                onChange={(val) => changeStyle({ fontFamily: val as BlockStyle["fontFamily"] })}
                options={[
                  { value: "inherit", label: "Font: Default" },
                  { value: "sans", label: "Plus Jakarta" },
                  { value: "display", label: "Display" },
                  { value: "serif", label: "Serif" },
                  { value: "mono", label: "Mono" },
                ]}
              />
              <StudioSelect
                ariaLabel="Ukuran font"
                value={style.fontSize || "inherit"}
                onChange={(val) => changeStyle({ fontSize: val as BlockStyle["fontSize"] })}
                options={[
                  { value: "inherit", label: "Size: Auto" },
                  { value: "xs", label: "XS" },
                  { value: "sm", label: "SM" },
                  { value: "base", label: "Base" },
                  { value: "lg", label: "LG" },
                  { value: "xl", label: "XL" },
                ]}
              />
            </div>
            <div className="grid grid-cols-[1fr_1.4fr] gap-1.5">
              <StudioSelect
                ariaLabel="Tinggi baris"
                value={style.lineHeight !== undefined ? String(style.lineHeight) : ""}
                onChange={(val) => changeStyle({ lineHeight: val ? Number(val) : undefined })}
                options={[
                  { value: "", label: "Line: Auto" },
                  { value: "1.2", label: "1.2" },
                  { value: "1.35", label: "1.35" },
                  { value: "1.5", label: "1.5" },
                  { value: "1.75", label: "1.75" },
                ]}
              />
              <div className="grid grid-cols-4 gap-0.5 rounded-md bg-muted/50 p-0.5" role="group" aria-label="Perataan teks">
                {([
                  ["left", AlignLeft, "Kiri"],
                  ["center", AlignCenter, "Tengah"],
                  ["right", AlignRight, "Kanan"],
                  ["justify", AlignJustify, "Rata"],
                ] as const).map(([align, Icon, title]) => (
                  <button
                    key={align}
                    type="button"
                    title={title}
                    onClick={() => changeStyle({ textAlign: style.textAlign === align ? undefined : align })}
                    className={cn(
                      "grid h-6 place-items-center rounded transition-colors cursor-pointer",
                      style.textAlign === align ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Icon size={12} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )
      )}

      {/* Categories 4–7: Tampilan, Isi, Garis Tepi, Efek */}
      <SharedStyleSections
        style={style}
        isHidden={block.isHidden}
        onToggleHidden={() => update({ isHidden: !block.isHidden })}
        documentColors={documentColors}
        defaultBg="#ffffff"
        defaultText="#0f172a"
        onChangeStyle={changeStyle}
      />

      {/* Category 8: Konten Blok (Contextual CMS Controls) */}
      {type === "shape" && (
        <div className="space-y-2 border-b border-border/60 pb-3">
          <SectionTitle>Bentuk Vektor</SectionTitle>
          {data.kind !== "pen" && data.kind !== "pencil" && (
            <StudioSelect
              ariaLabel="Jenis bentuk"
              value={data.kind || "rectangle"}
              onChange={(val) => change({ kind: val })}
              options={SHAPE_KIND_OPTIONS}
            />
          )}
          <ColorSwatchRow label="Isi" value={data.fill} fallback="#3b82f629" documentColors={documentColors} onChange={(c) => change({ fill: c || "transparent" })} />
          <ColorSwatchRow label="Garis" value={data.stroke} fallback="#3b82f6" documentColors={documentColors} onChange={(c) => change({ stroke: c || "#3b82f6" })} />
          <div className="grid grid-cols-2 gap-1.5">
            <Coordinate label="Tebal" min={0} max={16} suffix="px" value={Number(data.strokeWidth ?? 2)} commit={(v) => change({ strokeWidth: v })} />
            {data.kind === "rectangle" && (
              <Coordinate label="Sudut" min={0} max={64} suffix="px" value={Number(data.radius ?? 8)} commit={(v) => change({ radius: v })} />
            )}
          </div>
          {data.kind === "rectangle" && (
            <Input
              placeholder="Label opsional di tengah…"
              aria-label="Label bentuk"
              value={data.label || ""}
              onChange={(e) => change({ label: e.target.value })}
              className="h-7 text-[11px]"
            />
          )}
        </div>
      )}

      {type === "divider" && (
        <div className="space-y-2">
          <SectionTitle>Garis Pemisah</SectionTitle>
          <StudioSelect
            ariaLabel="Gaya garis pemisah"
            value={data.style || "line"}
            onChange={(val) => change({ style: val })}
            options={[
              { value: "line", label: "Utuh" },
              { value: "dashed", label: "Putus-putus" },
              { value: "double", label: "Ganda" },
              { value: "dots", label: "Titik" },
            ]}
          />
          <ColorSwatchRow label="Warna" value={data.color} fallback="#e2e8f0" documentColors={documentColors} onChange={(c) => change({ color: c || "#e2e8f0" })} />
        </div>
      )}

      {(type === "media" || type === "split-banner") && (
        <div className="space-y-2">
          <SectionTitle>Konten Media</SectionTitle>
          {type === "split-banner" && (
            <div className="grid grid-cols-2 gap-1 rounded-md bg-muted/50 p-0.5">
              {["left", "right"].map((layout) => (
                <button key={layout} type="button" onClick={() => change({ layout })}
                  className={cn("h-6 rounded text-[11px] font-medium cursor-pointer", data.layout === layout ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground")}>
                  Media {layout === "left" ? "Kiri" : "Kanan"}
                </button>
              ))}
            </div>
          )}
          <StudioSelect
            ariaLabel="Tipe media"
            value={data.mediaType || "image"}
            onChange={(val) => change({ mediaType: val })}
            options={[
              { value: "image", label: "Gambar" },
              { value: "video", label: "Video" },
              ...(type === "media" ? [{ value: "audio", label: "Audio" }] : []),
            ]}
          />
          <Input type="url" placeholder="https://…" aria-label="Alamat media" value={data[mediaKey] || ""} onChange={(e) => change({ [mediaKey]: e.target.value })} className="h-7 text-[11px]" />
          {data.mediaType !== "audio" && (
            <ImageUpload
              label="Unggah Foto / Video"
              enableCarousel={type === "media"}
              value={data[mediaKey] || ""}
              onChange={(url) =>
                change({
                  [mediaKey]: url,
                  ...(url ? { mediaType: isVideoMediaUrl(url) && parseMediaList(url).length <= 1 ? "video" : "image" } : {}),
                })
              }
            />
          )}
          {data.mediaType !== "audio" && (
            <div className="grid grid-cols-2 gap-1">
              <StudioSelect
                ariaLabel="Rasio aspek"
                value={data.aspectRatio || "auto"}
                onChange={(val) => change({ aspectRatio: val })}
                options={[
                  { value: "auto", label: "Rasio: Auto" },
                  { value: "16/9", label: "16:9" },
                  { value: "4/3", label: "4:3" },
                  { value: "square", label: "1:1" },
                ]}
              />
              <StudioSelect
                ariaLabel="Kesesuaian media"
                value={data.objectFit || "cover"}
                onChange={(val) => change({ objectFit: val })}
                options={[
                  { value: "cover", label: "Cover" },
                  { value: "contain", label: "Contain" },
                ]}
              />
            </div>
          )}
          {type === "media" && <Input placeholder="Keterangan gambar…" aria-label="Keterangan" value={data.caption || ""} onChange={(e) => change({ caption: e.target.value })} className="h-7 text-[11px]" />}
        </div>
      )}

      {type === "table" && (
        <div className="space-y-2">
          <SectionTitle>Struktur Tabel</SectionTitle>
          <div className="grid grid-cols-2 gap-1">
            <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => change({ rows: [...data.rows, Array(data.headers.length).fill("")] })}><Plus size={12} /> Baris</Button>
            <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => change({ headers: [...data.headers, "Kolom"], rows: data.rows.map((r: string[]) => [...r, ""]) })}><Plus size={12} /> Kolom</Button>
            <Button size="sm" variant="ghost" className="h-7 text-[11px] text-status-danger-fg" disabled={data.rows.length < 2} onClick={() => change({ rows: data.rows.slice(0, -1) })}><Trash2 size={12} /> Baris</Button>
            <Button size="sm" variant="ghost" className="h-7 text-[11px] text-status-danger-fg" disabled={data.headers.length < 2} onClick={() => change({ headers: data.headers.slice(0, -1), rows: data.rows.map((r: string[]) => r.slice(0, -1)) })}><Trash2 size={12} /> Kolom</Button>
          </div>
          <ColorSwatchRow label="Header" value={data.headerBg} fallback="#e2e8f0" documentColors={documentColors} onChange={(v) => change({ headerBg: v || "" })} />
        </div>
      )}

      {type === "grid" && (
        <div className="space-y-2">
          <SectionTitle>Tata Letak Kolom</SectionTitle>
          <div className="grid grid-cols-2 gap-1 rounded-md bg-muted/50 p-0.5">
            {[2, 3].map((columns) => (
              <button key={columns} type="button" onClick={() => change({ columns })}
                className={cn("h-6 rounded text-[11px] font-medium cursor-pointer", data.columns === columns ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground")}>
                {columns} Kolom
              </button>
            ))}
          </div>
        </div>
      )}

      {(type === "grid" || type === "accordion") && (
        <Button size="sm" variant="outline" className="h-7 w-full text-[11px]" onClick={() => change({
          items: [...data.items, { title: type === "grid" ? "Judul baru" : "Pertanyaan baru", content: "" }],
        })}><Plus size={12} /> {type === "grid" ? "Tambah poin" : "Tambah pertanyaan"}</Button>
      )}

      {type === "carousel" && (
        <div className="space-y-2">
          <SectionTitle>Galeri Media</SectionTitle>
          <ImageUpload
            value=""
            resetKey={data.images?.length}
            label="Unggah media galeri"
            onChange={() => {}}
            onUploadMultiple={(urls) => {
              if (urls.length) change({ images: [...(data.images || []), ...urls] });
            }}
          />
          <div className="grid grid-cols-2 gap-1.5">
            {(data.images ?? []).map((url: string, index: number) => (
              <div key={index} className="relative aspect-video overflow-hidden rounded-md bg-muted">
                {isVideoMediaUrl(url) ? (
                  <PortfolioVideo muted preload="metadata" playsInline src={url} className="size-full object-cover" />
                ) : (
                  <ProjectImage src={url} alt={`Gambar ${index + 1}`} />
                )}
                <div className="absolute top-1 right-1 flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={isVideoMediaUrl(url) ? `Atur durasi media ${index + 1}` : `Crop atau geser gambar ${index + 1}`}
                    onClick={() => setCarouselEditor({ index, url, kind: isVideoMediaUrl(url) ? "video" : "image" })}
                    className="grid size-5 place-items-center rounded bg-black/70 text-white hover:bg-primary cursor-pointer"
                  >
                    {isVideoMediaUrl(url) ? <Clock size={11} /> : <Crop size={11} />}
                  </button>
                  <button type="button" onClick={() => change({ images: data.images.filter((_: string, i: number) => i !== index) })}
                    className="grid size-5 place-items-center rounded bg-black/70 text-white hover:bg-rose-600 cursor-pointer">
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <MediaEditorDialog
            open={carouselEditor !== null}
            onOpenChange={(open) => { if (!open) setCarouselEditor(null); }}
            kind={carouselEditor?.kind ?? "image"}
            mediaUrl={carouselEditor?.url}
            label={`Galeri Item ${(carouselEditor?.index ?? 0) + 1}`}
            onApplyUrl={(nextUrl) => {
              if (!carouselEditor) return;
              change({
                images: (data.images ?? []).map((item: string, idx: number) =>
                  idx === carouselEditor.index ? nextUrl : item,
                ),
              });
            }}
          />
        </div>
      )}

      {block.style && (
        <button type="button" onClick={() => update({ style: undefined })}
          className="flex h-7 w-full items-center justify-center gap-1.5 rounded-md text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer">
          <RotateCcw size={11} /> Reset gaya elemen
        </button>
      )}
    </div>
  );
}
