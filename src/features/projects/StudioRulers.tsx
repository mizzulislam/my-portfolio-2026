import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Crosshair, Plus, Trash2, X } from "lucide-react";
import { canvasWidth } from "./projectContent";
import type { BlockItem } from "./editorBlockTypes";
import { cn } from "@/src/lib/utils";

export interface StudioGuide {
  id: string;
  orientation: "vertical" | "horizontal";
  pos: number;
}

export const RULER_SIZE = 20;

interface FlushRulerProps {
  scale: number;
  originOffset: number;
  lengthPx: number;
  canvasHeightPx: number;
  selected?: BlockItem;
  guides: StudioGuide[];
  onAddGuide: (guide: Omit<StudioGuide, "id">) => void;
  onUpdateGuide: (id: string, pos: number) => void;
  onRemoveGuide: (id: string) => void;
  artboardRef: React.RefObject<HTMLDivElement | null>;
}

function buildWorldTicks(scale: number, originOffset: number, rulerLengthPx: number) {
  const step = scale < 0.55 ? 100 : 50;
  const minor = scale < 0.55 ? 25 : 10;
  const startWorld = Math.floor(-originOffset / scale / step) * step - step;
  const endWorld = Math.ceil((rulerLengthPx - originOffset) / scale / step) * step + step;
  const ticks: { pos: number; major: boolean; label?: number }[] = [];
  for (let v = startWorld; v <= endWorld; v += minor) {
    const px = originOffset + v * scale;
    if (px < -10 || px > rulerLengthPx + 10) continue;
    const major = v % step === 0;
    ticks.push({ pos: v, major, label: major ? v : undefined });
  }
  return ticks;
}

export function StudioCornerBox({
  guidesCount,
  canvasHeightPx,
  onAddGuide,
  onClearGuides,
}: {
  guidesCount: number;
  canvasHeightPx: number;
  onAddGuide: (guide: Omit<StudioGuide, "id">) => void;
  onClearGuides: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div
      style={{ width: RULER_SIZE, height: RULER_SIZE }}
      className="relative z-40 shrink-0 border-r border-b border-border/75 bg-card select-none"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Opsi garis bantu (Shift+R)"
        aria-label="Opsi garis bantu"
        aria-expanded={open}
        className="flex size-full cursor-pointer items-center justify-center text-[8px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground tabular-nums"
      >
        {guidesCount > 0 ? <span className="text-rose-500">{guidesCount}</span> : "px"}
      </button>
      {open && (
        <div
          onMouseLeave={() => setOpen(false)}
          className="absolute top-5 left-0 z-50 w-52 space-y-1 rounded-xl border border-border bg-popover p-1.5 text-xs text-popover-foreground shadow-2xl"
        >
          <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Garis Bantu Kanvas
          </p>
          <button
            type="button"
            onClick={() => { onAddGuide({ orientation: "vertical", pos: Math.round(canvasWidth / 2) }); setOpen(false); }}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-accent cursor-pointer"
          >
            <Crosshair size={12} className="text-rose-500" /> Tengah Vertikal ({Math.round(canvasWidth / 2)}px)
          </button>
          <button
            type="button"
            onClick={() => { onAddGuide({ orientation: "horizontal", pos: Math.round(canvasHeightPx / 2) }); setOpen(false); }}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-accent cursor-pointer"
          >
            <Plus size={12} className="text-rose-500" /> Tengah Horizontal ({Math.round(canvasHeightPx / 2)}px)
          </button>
          <button
            type="button"
            onClick={() => {
              onAddGuide({ orientation: "vertical", pos: 24 });
              onAddGuide({ orientation: "vertical", pos: canvasWidth - 24 });
              setOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-accent cursor-pointer"
          >
            <Plus size={12} /> Margin Aman (24px)
          </button>
          {guidesCount > 0 && (
            <button
              type="button"
              onClick={() => { onClearGuides(); setOpen(false); }}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-destructive hover:bg-destructive/10 cursor-pointer"
            >
              <Trash2 size={12} /> Hapus semua ({guidesCount})
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// Flush full-width Horizontal Ruler spanning edge-to-edge under header & between sidebars.
export function HorizontalRuler({
  scale,
  originOffset,
  lengthPx,
  selected,
  guides,
  onAddGuide,
  onUpdateGuide,
  onRemoveGuide,
  artboardRef,
}: Omit<FlushRulerProps, "canvasHeightPx">) {
  const ticks = buildWorldTicks(scale, originOffset, Math.max(400, lengthPx));
  const selPos = selected?.position;
  const [dragPreviewY, setDragPreviewY] = useState<number | null>(null);
  const movedRef = useRef(false);

  const handleRulerPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("[data-guide-handle]")) return;
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;

    const getCoords = (cx: number, cy: number) => {
      const box = artboardRef.current?.getBoundingClientRect();
      if (!box) return { x: 0, y: 0 };
      return {
        x: Math.round(Math.max(0, Math.min(canvasWidth, (cx - box.left) / scale))),
        y: Math.round((cy - box.top) / scale),
      };
    };

    const onMove = (ev: PointerEvent) => {
      if (Math.abs(ev.clientY - startY) > 6) moved = true;
      if (!moved) return;
      const { y } = getCoords(ev.clientX, ev.clientY);
      setDragPreviewY(y >= 0 ? y : null);
    };

    const onUp = (ev: PointerEvent) => {
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerup", onUp);
      target.removeEventListener("pointercancel", onUp);
      const { x, y } = getCoords(ev.clientX, ev.clientY);
      setDragPreviewY(null);
      if (moved) {
        if (y >= 0) onAddGuide({ orientation: "horizontal", pos: y });
      } else if (Math.abs(ev.clientX - startX) < 5) {
        onAddGuide({ orientation: "vertical", pos: x });
      }
    };

    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerup", onUp);
    target.addEventListener("pointercancel", onUp);
  };

  const startHandleDrag = (g: StudioGuide, e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    movedRef.current = false;

    const onMove = (ev: PointerEvent) => {
      const box = artboardRef.current?.getBoundingClientRect();
      if (!box) return;
      movedRef.current = true;
      const nextX = Math.round((ev.clientX - box.left) / scale);
      onUpdateGuide(g.id, Math.max(-20, Math.min(canvasWidth, nextX)));
    };

    const onUp = (ev: PointerEvent) => {
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerup", onUp);
      target.removeEventListener("pointercancel", onUp);
      const box = artboardRef.current?.getBoundingClientRect();
      if (box && movedRef.current && Math.round((ev.clientX - box.left) / scale) < 0) {
        onRemoveGuide(g.id);
      }
    };

    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerup", onUp);
    target.addEventListener("pointercancel", onUp);
  };

  return (
    <div
      role="button"
      tabIndex={-1}
      aria-label="Penggaris horizontal"
      title="Seret ke bawah untuk garis horizontal · Klik untuk garis vertikal"
      onPointerDown={handleRulerPointerDown}
      style={{ height: RULER_SIZE }}
      className="relative flex-1 min-w-0 cursor-ns-resize overflow-hidden border-b border-border/75 bg-card select-none"
    >
      {selPos && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 border-b-2 border-primary bg-primary/15"
          style={{ left: originOffset + selPos.x * scale, width: selPos.w * scale }}
        />
      )}
      {ticks.map((tick) => (
        <div
          key={tick.pos}
          style={{ left: originOffset + tick.pos * scale }}
          className={cn(
            "pointer-events-none absolute bottom-0 w-px",
            tick.major ? "h-2.5 bg-muted-foreground/55" : "h-1 bg-muted-foreground/30",
          )}
        >
          {tick.label !== undefined && (
            <span className="absolute -top-2.5 left-1 text-[8px] leading-none text-muted-foreground/85 tabular-nums">
              {tick.label}
            </span>
          )}
        </div>
      ))}

      {/* Vertical Guide Handle Tabs sitting directly inside Top Ruler */}
      {guides.filter((g) => g.orientation === "vertical").map((g) => (
        <div
          key={g.id}
          data-guide-handle
          role="separator"
          aria-orientation="vertical"
          onPointerDown={(e) => startHandleDrag(g, e)}
          onDoubleClick={(e) => { e.stopPropagation(); onRemoveGuide(g.id); }}
          style={{ left: originOffset + g.pos * scale }}
          className="absolute top-0 z-20 flex h-full -translate-x-1/2 cursor-col-resize items-center gap-0.5 rounded-sm bg-rose-500 px-1 text-[8px] font-semibold text-white shadow tabular-nums"
        >
          <span>{g.pos}</span>
          <button
            type="button"
            aria-label="Hapus garis"
            onClick={(e) => { e.stopPropagation(); onRemoveGuide(g.id); }}
            className="rounded hover:bg-black/25"
          >
            <X size={8} />
          </button>
        </div>
      ))}

      {dragPreviewY !== null && (
        <div className="pointer-events-none fixed inset-x-0 z-50 h-px bg-rose-500" style={{ top: RULER_SIZE + dragPreviewY * scale }}>
          <span className="ml-6 rounded bg-rose-500 px-1 text-[9px] text-white tabular-nums">Y: {dragPreviewY}px</span>
        </div>
      )}
    </div>
  );
}

// Flush full-height Vertical Ruler spanning edge-to-edge along right border of Left Sidebar.
export function VerticalRuler({
  scale,
  originOffset,
  lengthPx,
  canvasHeightPx,
  selected,
  guides,
  onAddGuide,
  onUpdateGuide,
  onRemoveGuide,
  artboardRef,
}: FlushRulerProps) {
  const ticks = buildWorldTicks(scale, originOffset, Math.max(400, lengthPx));
  const selPos = selected?.position;
  const movedRef = useRef(false);

  const handleRulerPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("[data-guide-handle]")) return;
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;

    const getCoords = (cx: number, cy: number) => {
      const box = artboardRef.current?.getBoundingClientRect();
      if (!box) return { x: 0, y: 0 };
      return {
        x: Math.round((cx - box.left) / scale),
        y: Math.round(Math.max(0, Math.min(canvasHeightPx, (cy - box.top) / scale))),
      };
    };

    const onMove = (ev: PointerEvent) => {
      if (Math.abs(ev.clientX - startX) > 6) moved = true;
    };

    const onUp = (ev: PointerEvent) => {
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerup", onUp);
      target.removeEventListener("pointercancel", onUp);
      const { x, y } = getCoords(ev.clientX, ev.clientY);
      if (moved) {
        if (x >= 0 && x <= canvasWidth) onAddGuide({ orientation: "vertical", pos: x });
      } else if (Math.abs(ev.clientY - startY) < 5) {
        onAddGuide({ orientation: "horizontal", pos: y });
      }
    };

    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerup", onUp);
    target.addEventListener("pointercancel", onUp);
  };

  const startHandleDrag = (g: StudioGuide, e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    movedRef.current = false;

    const onMove = (ev: PointerEvent) => {
      const box = artboardRef.current?.getBoundingClientRect();
      if (!box) return;
      movedRef.current = true;
      const nextY = Math.round((ev.clientY - box.top) / scale);
      onUpdateGuide(g.id, Math.max(-20, Math.min(canvasHeightPx + 40, nextY)));
    };

    const onUp = (ev: PointerEvent) => {
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerup", onUp);
      target.removeEventListener("pointercancel", onUp);
      const box = artboardRef.current?.getBoundingClientRect();
      if (box && movedRef.current && Math.round((ev.clientY - box.top) / scale) < 0) {
        onRemoveGuide(g.id);
      }
    };

    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerup", onUp);
    target.addEventListener("pointercancel", onUp);
  };

  return (
    <div
      role="button"
      tabIndex={-1}
      aria-label="Penggaris vertikal"
      title="Seret ke kanan untuk garis vertikal · Klik untuk garis horizontal"
      onPointerDown={handleRulerPointerDown}
      style={{ width: RULER_SIZE }}
      className="relative h-full shrink-0 cursor-ew-resize overflow-hidden border-r border-border/75 bg-card select-none"
    >
      {selPos && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 left-0 border-r-2 border-primary bg-primary/15"
          style={{ top: originOffset + selPos.y * scale, height: selPos.h * scale }}
        />
      )}
      {ticks.map((tick) => (
        <div
          key={tick.pos}
          style={{ top: originOffset + tick.pos * scale }}
          className={cn(
            "pointer-events-none absolute right-0 h-px",
            tick.major ? "w-2.5 bg-muted-foreground/55" : "w-1 bg-muted-foreground/30",
          )}
        >
          {tick.label !== undefined && (
            <span className="absolute top-0.5 right-2.5 origin-top-right -rotate-90 text-[8px] leading-none text-muted-foreground/85 tabular-nums">
              {tick.label}
            </span>
          )}
        </div>
      ))}

      {/* Horizontal Guide Handle Tabs sitting directly inside Left Ruler */}
      {guides.filter((g) => g.orientation === "horizontal").map((g) => (
        <div
          key={g.id}
          data-guide-handle
          role="separator"
          aria-orientation="horizontal"
          onPointerDown={(e) => startHandleDrag(g, e)}
          onDoubleClick={(e) => { e.stopPropagation(); onRemoveGuide(g.id); }}
          style={{ top: originOffset + g.pos * scale }}
          className="absolute left-0 z-20 flex w-full -translate-y-1/2 cursor-row-resize flex-col items-center rounded-sm bg-rose-500 py-0.5 text-[7px] font-semibold text-white shadow tabular-nums"
        >
          <span>{g.pos}</span>
        </div>
      ))}
    </div>
  );
}

// Non-blocking Red Guide Lines spanning across the full scrollable canvas workspace (Figma Image 11).
export function StudioGuidesOverlay({
  guides,
  scale,
  originX,
  originY,
  activeSnap,
}: {
  guides: StudioGuide[];
  scale: number;
  originX: number;
  originY: number;
  activeSnap: { vertical: number[]; horizontal: number[] };
}) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {guides.map((g) => {
        const isV = g.orientation === "vertical";
        return (
          <div
            key={g.id}
            style={
              isV
                ? { left: originX + g.pos * scale, top: 0, bottom: 0 }
                : { top: originY + g.pos * scale, left: 0, right: 0 }
            }
            className={cn(
              "absolute bg-rose-500/80",
              isV ? "w-px" : "h-px",
            )}
          />
        );
      })}

      {activeSnap.vertical.map((x) => (
        <div
          key={`snap-v-${x}`}
          style={{ left: originX + x * scale, top: 0, bottom: 0 }}
          className="absolute w-px bg-primary shadow-[0_0_6px_var(--ring)]"
        />
      ))}
      {activeSnap.horizontal.map((y) => (
        <div
          key={`snap-h-${y}`}
          style={{ top: originY + y * scale, left: 0, right: 0 }}
          className="absolute h-px bg-primary shadow-[0_0_6px_var(--ring)]"
        />
      ))}
    </div>
  );
}
