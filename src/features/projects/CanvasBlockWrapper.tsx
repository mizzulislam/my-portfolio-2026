import { memo, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { EyeOff, Lock } from "lucide-react";
import { cn } from "@/src/lib/utils";
import type { BlockItem } from "./editorBlockTypes";
import { canvasWidth } from "./projectContent";
import type { StudioGuide } from "./StudioRulers";

type Position = NonNullable<BlockItem["position"]>;
export type SnapLines = { vertical: number[]; horizontal: number[] };
type ResizeDir = "move" | "rotate" | "n" | "s" | "e" | "w" | "nw" | "ne" | "sw" | "se";

function makeRotateCursor(deg: number) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='22' height='22' viewBox='0 0 24 24'><g transform='rotate(${deg} 12 12)'><path d='M7 5 C11 2 16 3 18 7' fill='none' stroke='#000' stroke-width='3' stroke-linecap='round'/><path d='M7 5 C11 2 16 3 18 7' fill='none' stroke='#fff' stroke-width='1.6' stroke-linecap='round'/><path d='M4.5 7 L7.5 4 L8.5 8 Z' fill='#fff' stroke='#000' stroke-width='1'/><path d='M20 4.5 L18.5 8.5 L15.5 6.5 Z' fill='#fff' stroke='#000' stroke-width='1'/></g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 11 11, alias`;
}

const ROTATE_CURSORS = {
  nw: makeRotateCursor(-45),
  ne: makeRotateCursor(45),
  se: makeRotateCursor(135),
  sw: makeRotateCursor(225),
} as const;

export function constrainPosition(
  pos: Position,
  containerWidth = canvasWidth,
  minH = 24,
  freeCanvas = false,
): Position {
  const rot = typeof pos.rotation === "number" && Number.isFinite(pos.rotation) ? Math.round(pos.rotation * 10) / 10 : undefined;
  const base: Position = freeCanvas
    ? {
        x: Math.round(pos.x),
        y: Math.round(pos.y),
        w: Math.round(Math.max(24, pos.w)),
        h: Math.round(Math.max(minH, pos.h)),
      }
    : (() => {
        const maxW = Math.max(320, containerWidth);
        const x = Math.round(Math.max(0, Math.min(maxW - 40, pos.x)));
        return {
          x,
          y: Math.round(Math.max(0, pos.y)),
          w: Math.round(Math.max(40, Math.min(maxW - x, pos.w))),
          h: Math.round(Math.max(minH, pos.h)),
        };
      })();
  if (rot !== undefined && rot !== 0) base.rotation = rot;
  return base;
}

function snapBox(
  candidate: Position,
  guides: StudioGuide[],
  snapEnabled: boolean,
  isResize: boolean,
  containerWidth = canvasWidth,
  freeCanvas = false,
  siblingTargets?: SnapLines,
): { pos: Position; snap: SnapLines } {
  if (!snapEnabled) {
    return {
      pos: constrainPosition(candidate, containerWidth, 24, freeCanvas),
      snap: { vertical: [], horizontal: [] },
    };
  }
  const threshold = 6;
  const vTargets = [
    0,
    24,
    Math.round(containerWidth / 2),
    containerWidth - 24,
    containerWidth,
    ...guides.filter((g) => g.orientation === "vertical").map((g) => g.pos),
    ...(siblingTargets?.vertical ?? []),
  ];
  const hTargets = [
    0,
    24,
    ...guides.filter((g) => g.orientation === "horizontal").map((g) => g.pos),
    ...(siblingTargets?.horizontal ?? []),
  ];

  const activeV: number[] = [];
  const activeH: number[] = [];
  let nextX = candidate.x;
  let nextY = candidate.y;
  let nextW = candidate.w;
  let nextH = candidate.h;

  if (!isResize) {
    let bestVDist = threshold + 1;
    let bestVX: number | null = null;
    let snapLineV = 0;

    for (const target of vTargets) {
      const leftDist = Math.abs(candidate.x - target);
      const centerDist = Math.abs(candidate.x + candidate.w / 2 - target);
      const rightDist = Math.abs(candidate.x + candidate.w - target);
      if (leftDist < bestVDist) {
        bestVDist = leftDist;
        bestVX = target;
        snapLineV = target;
      }
      if (centerDist < bestVDist) {
        bestVDist = centerDist;
        bestVX = Math.round(target - candidate.w / 2);
        snapLineV = target;
      }
      if (rightDist < bestVDist) {
        bestVDist = rightDist;
        bestVX = target - candidate.w;
        snapLineV = target;
      }
    }
    if (bestVX !== null) {
      nextX = bestVX;
      activeV.push(snapLineV);
    }

    let bestHDist = threshold + 1;
    let bestHY: number | null = null;
    let snapLineH = 0;
    for (const target of hTargets) {
      const topDist = Math.abs(candidate.y - target);
      const centerDist = Math.abs(candidate.y + candidate.h / 2 - target);
      const bottomDist = Math.abs(candidate.y + candidate.h - target);
      if (topDist < bestHDist) {
        bestHDist = topDist;
        bestHY = target;
        snapLineH = target;
      }
      if (centerDist < bestHDist) {
        bestHDist = centerDist;
        bestHY = Math.round(target - candidate.h / 2);
        snapLineH = target;
      }
      if (bottomDist < bestHDist) {
        bestHDist = bottomDist;
        bestHY = Math.round(target - candidate.h);
        snapLineH = target;
      }
    }
    if (bestHY !== null) {
      nextY = bestHY;
      activeH.push(snapLineH);
    }
  } else {
    for (const target of vTargets) {
      if (Math.abs(candidate.x + candidate.w - target) <= threshold) {
        nextW = Math.max(24, target - candidate.x);
        activeV.push(target);
        break;
      }
    }
    for (const target of hTargets) {
      if (Math.abs(candidate.y + candidate.h - target) <= threshold) {
        nextH = Math.max(24, target - candidate.y);
        activeH.push(target);
        break;
      }
    }
  }

  return {
    pos: constrainPosition({ x: nextX, y: nextY, w: nextW, h: nextH, rotation: candidate.rotation }, containerWidth, 24, freeCanvas),
    snap: { vertical: activeV, horizontal: activeH },
  };
}

type ActiveGesture = {
  mode: ResizeDir;
  x: number;
  y: number;
  lastX: number;
  lastY: number;
  moved: boolean;
  pos: Position;
  centerX?: number;
  centerY?: number;
  startAngleDeg?: number;
};

export const CanvasBlockWrapper = memo(function CanvasBlockWrapper({
  block,
  label,
  layerOrder,
  maxWidth = canvasWidth,
  selected,
  multiSelected = false,
  multiDragOffset = null,
  hoveredFromLayer = false,
  isEditing = false,
  scaleMode = false,
  onSelect,
  onStartEdit,
  onPosition,
  onAutoHeight,
  onMultiDragPreview,
  onMultiDragCommit,
  onHoverBlock,
  onContextMenuBlock,
  scale,
  flow,
  guides = [],
  siblingTargets,
  snapEnabled = true,
  onSnapChange,
  autoCompactHeight = false,
  children,
}: {
  block: BlockItem;
  label: string;
  layerOrder: number;
  maxWidth?: number;
  selected: boolean;
  multiSelected?: boolean;
  multiDragOffset?: { dx: number; dy: number } | null;
  hoveredFromLayer?: boolean;
  isEditing?: boolean;
  scaleMode?: boolean;
  onSelect: (additive?: boolean) => void;
  onStartEdit?: () => void;
  onPosition: (position: Position) => void;
  onAutoHeight?: (naturalH: number) => void;
  onMultiDragPreview?: (offset: { dx: number; dy: number } | null) => void;
  onMultiDragCommit?: (dx: number, dy: number) => void;
  onHoverBlock?: (blockId: string | null) => void;
  onContextMenuBlock?: (e: MouseEvent<HTMLDivElement>) => void;
  scale: number;
  flow: boolean;
  guides?: StudioGuide[];
  siblingTargets?: SnapLines;
  snapEnabled?: boolean;
  onSnapChange?: (snap: SnapLines) => void;
  autoCompactHeight?: boolean;
  children: ReactNode;
}) {
  const pos = block.position!;
  const locked = Boolean(block.isLocked);
  const rootRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<ActiveGesture | null>(null);
  const livePosRef = useRef<Position | null>(null);
  const rafRef = useRef<number | null>(null);
  const pendingMoveRef = useRef<{ clientX: number; clientY: number; shiftKey: boolean } | null>(null);

  const [dragging, setDragging] = useState(false);
  const [livePos, setLivePos] = useState<Position | null>(null);

  const activePos = livePos ?? pos;

  // Cleanup pending rAF on unmount
  useEffect(() => () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
  }, []);

  // Measure natural content height so Frame blocks match live DOM height cleanly without clipping or bloat
  useEffect(() => {
    if (flow || block.type === "shape" || (!autoCompactHeight && block.type === "divider") || !onAutoHeight || livePos) return;
    const el = innerRef.current;
    if (!el) return;
    const checkHeight = () => {
      const h = Math.ceil(el.scrollHeight);
      if (autoCompactHeight ? Math.abs(h - pos.h) > 3 : h > pos.h + 3) {
        onAutoHeight(h);
      }
    };
    const raf = requestAnimationFrame(checkHeight);
    const observer = new ResizeObserver(checkHeight);
    observer.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [flow, block.type, pos.w, pos.h, onAutoHeight, children, livePos, autoCompactHeight]);

  function computeAdjusted(
    start: ActiveGesture,
    clientX: number,
    clientY: number,
    shiftKey: boolean,
  ): { next: Position; snap: SnapLines } {
    if (start.mode === "rotate") {
      const cx = start.centerX ?? 0;
      const cy = start.centerY ?? 0;
      const angleNow = (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
      const baseRot = start.pos.rotation ?? 0;
      let deg = baseRot + (angleNow - (start.startAngleDeg ?? angleNow));
      while (deg > 180) deg -= 360;
      while (deg < -180) deg += 360;
      const finalDeg = shiftKey ? Math.round(deg / 15) * 15 : Math.round(deg * 10) / 10;
      return {
        next: { ...start.pos, rotation: finalDeg === 0 ? undefined : finalDeg },
        snap: { vertical: [], horizontal: [] },
      };
    }

    const dx = (clientX - start.x) / scale;
    const dy = (clientY - start.y) / scale;
    let { x, y, w, h } = start.pos;

    if (start.mode === "move") {
      x = start.pos.x + dx;
      y = start.pos.y + dy;
    } else {
      const hasE = start.mode === "e" || start.mode === "ne" || start.mode === "se";
      const hasW = start.mode === "w" || start.mode === "nw" || start.mode === "sw";
      const hasS = start.mode === "s" || start.mode === "se" || start.mode === "sw";
      const hasN = start.mode === "n" || start.mode === "nw" || start.mode === "ne";

      if (hasE) w = Math.max(24, start.pos.w + dx);
      if (hasW) {
        const nextW = Math.max(24, start.pos.w - dx);
        x = start.pos.x + (start.pos.w - nextW);
        w = nextW;
      }
      if (hasS) h = Math.max(24, start.pos.h + dy);
      if (hasN) {
        const nextH = Math.max(24, start.pos.h - dy);
        y = start.pos.y + (start.pos.h - nextH);
        h = nextH;
      }

      if ((shiftKey || scaleMode) && (hasE || hasW) && (hasS || hasN) && start.pos.w > 0 && start.pos.h > 0) {
        const ratio = start.pos.h / start.pos.w;
        h = Math.max(24, Math.round(w * ratio));
        if (hasN) y = start.pos.y + (start.pos.h - h);
      }
    }

    const allowFreeCanvas = start.mode === "move" || block.container === "canvas";
    const { pos: snapped, snap } = snapBox(
      { x, y, w, h, rotation: start.pos.rotation },
      guides,
      snapEnabled,
      start.mode !== "move",
      maxWidth,
      allowFreeCanvas,
      siblingTargets,
    );
    return { next: snapped, snap };
  }

  function flushGestureCommit() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const g = gesture.current;
    gesture.current = null;
    pendingMoveRef.current = null;
    setDragging(false);

    if (multiSelected && g?.moved && g.mode === "move" && onMultiDragCommit) {
      const dx = Math.round((g.lastX - g.x) / scale);
      const dy = Math.round((g.lastY - g.y) / scale);
      onMultiDragPreview?.(null);
      if (dx !== 0 || dy !== 0) onMultiDragCommit(dx, dy);
    } else if (livePosRef.current && g?.moved) {
      onPosition(livePosRef.current);
    }
    livePosRef.current = null;
    setLivePos(null);
    onSnapChange?.({ vertical: [], horizontal: [] });
  }

  function scheduleGestureFrame() {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const g = gesture.current;
      const p = pendingMoveRef.current;
      if (!g || !p) return;

      if (multiSelected && g.mode === "move" && onMultiDragPreview) {
        const dx = Math.round((p.clientX - g.x) / scale);
        const dy = Math.round((p.clientY - g.y) / scale);
        g.lastX = p.clientX;
        g.lastY = p.clientY;
        onMultiDragPreview({ dx, dy });
        return;
      }

      const { next, snap } = computeAdjusted(g, p.clientX, p.clientY, p.shiftKey);
      livePosRef.current = next;
      setLivePos(next);
      onSnapChange?.(snap);
    });
  }

  function handle(mode: Exclude<ResizeDir, "move" | "rotate">, ariaAction: string) {
    return {
      "aria-label": `${ariaAction} ${label}`,
      title: locked ? "Elemen terkunci" : `${ariaAction} · Seret untuk ubah ukuran`,
      onPointerDown(event: PointerEvent<HTMLButtonElement>) {
        if (locked || event.button !== 0 || !event.isPrimary) return;
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
        gesture.current = {
          mode,
          x: event.clientX,
          y: event.clientY,
          lastX: event.clientX,
          lastY: event.clientY,
          moved: false,
          pos,
        };
        setDragging(true);
      },
      onPointerMove(event: PointerEvent<HTMLButtonElement>) {
        const start = gesture.current;
        if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
        start.moved = true;
        pendingMoveRef.current = { clientX: event.clientX, clientY: event.clientY, shiftKey: event.shiftKey };
        scheduleGestureFrame();
      },
      onPointerUp(event: PointerEvent<HTMLButtonElement>) {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
        flushGestureCommit();
      },
      onLostPointerCapture() {
        flushGestureCommit();
      },
      onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
        if (locked) return;
        const step = event.shiftKey ? 10 : 1;
        const delta: Record<string, [number, number]> = {
          ArrowLeft: [-step, 0],
          ArrowRight: [step, 0],
          ArrowUp: [0, -step],
          ArrowDown: [0, step],
        };
        if (!delta[event.key]) return;
        event.preventDefault();
        const [dx, dy] = delta[event.key];
        const fake: ActiveGesture = { mode, x: 0, y: 0, lastX: 0, lastY: 0, moved: true, pos };
        const { next } = computeAdjusted(fake, dx * scale, dy * scale, event.shiftKey);
        onPosition(next);
      },
    };
  }

  function rotateHandle(corner: "nw" | "ne" | "sw" | "se") {
    return {
      "aria-label": `Putar sudut ${corner.toUpperCase()} ${label}`,
      title: locked ? "Elemen terkunci" : "Seret untuk memutar · Tahan Shift = kelipatan 15°",
      style: { cursor: ROTATE_CURSORS[corner] },
      onPointerDown(event: PointerEvent<HTMLButtonElement>) {
        if (locked || event.button !== 0 || !event.isPrimary) return;
        event.stopPropagation();
        const rect = rootRef.current?.getBoundingClientRect();
        if (!rect) return;
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const startAngleDeg = (Math.atan2(event.clientY - centerY, event.clientX - centerX) * 180) / Math.PI;
        event.currentTarget.setPointerCapture(event.pointerId);
        gesture.current = {
          mode: "rotate",
          x: event.clientX,
          y: event.clientY,
          lastX: event.clientX,
          lastY: event.clientY,
          moved: false,
          pos,
          centerX,
          centerY,
          startAngleDeg,
        };
        setDragging(true);
      },
      onPointerMove(event: PointerEvent<HTMLButtonElement>) {
        const start = gesture.current;
        if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 2) {
          start.moved = true;
        }
        pendingMoveRef.current = { clientX: event.clientX, clientY: event.clientY, shiftKey: event.shiftKey };
        scheduleGestureFrame();
      },
      onPointerUp(event: PointerEvent<HTMLButtonElement>) {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
        flushGestureCommit();
      },
      onLostPointerCapture() {
        flushGestureCommit();
      },
    };
  }

  // Whole-block direct 60fps pointer drag to move
  const onBodyPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (flow || locked || isEditing || event.button !== 0 || !event.isPrimary) return;
    const additive = event.shiftKey || event.ctrlKey || event.metaKey;
    event.stopPropagation();
    if (!selected) {
      onSelect(additive);
    } else if (additive) {
      onSelect(true);
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = {
      mode: "move",
      x: event.clientX,
      y: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      moved: false,
      pos,
    };
  };

  const onBodyPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = gesture.current;
    if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const rawDx = event.clientX - start.x;
    const rawDy = event.clientY - start.y;
    if (!start.moved && Math.hypot(rawDx, rawDy) < 3) return;
    start.moved = true;
    start.lastX = event.clientX;
    start.lastY = event.clientY;
    setDragging(true);
    pendingMoveRef.current = { clientX: event.clientX, clientY: event.clientY, shiftKey: event.shiftKey };
    scheduleGestureFrame();
  };

  const onBodyPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (gesture.current) {
      flushGestureCommit();
    }
  };

  const cornerCls =
    "absolute z-20 size-2.5 touch-none rounded-[1.5px] border-[1.5px] border-[#0d99ff] bg-white shadow-xs transition-transform hover:scale-125";
  const rotDeg = activePos.rotation ?? 0;
  const multiDx = multiSelected && multiDragOffset ? multiDragOffset.dx : 0;
  const multiDy = multiSelected && multiDragOffset ? multiDragOffset.dy : 0;
  const isRotating = dragging && gesture.current?.mode === "rotate";

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={label}
      tabIndex={0}
      data-project-block={block.id}
      onFocus={() => { if (!selected) onSelect(false); }}
      onPointerEnter={() => onHoverBlock?.(block.id)}
      onPointerLeave={() => onHoverBlock?.(null)}
      onPointerDown={onBodyPointerDown}
      onPointerMove={onBodyPointerMove}
      onPointerUp={onBodyPointerUp}
      onPointerCancel={onBodyPointerUp}
      onContextMenu={(e) => {
        if (!selected) onSelect(false);
        onContextMenuBlock?.(e);
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (!selected) onSelect(event.shiftKey || event.ctrlKey || event.metaKey);
      }}
      onDoubleClick={(event) => {
        event.stopPropagation();
        if (!locked) onStartEdit?.();
      }}
      className={cn(
        "pointer-events-auto scroll-mt-48 text-foreground focus-visible:outline-none will-change-transform",
        flow ? "relative" : "absolute",
        !flow && !locked && !isEditing && (dragging ? "cursor-grabbing" : "cursor-default"),
        !selected && (hoveredFromLayer ? "ring-[1.5px] ring-[#0d99ff]" : "hover:ring-[1px] hover:ring-[#0d99ff]/75"),
        selected && (locked ? "ring-[1.5px] ring-amber-500" : "ring-[1.5px] ring-[#0d99ff]"),
      )}
      style={{
        ...(flow
          ? block.type === "shape"
            ? { height: activePos.h }
            : undefined
          : {
              left: activePos.x,
              top: activePos.y,
              width: activePos.w,
              minHeight: activePos.h,
              height: block.type === "shape" || block.type === "divider" ? activePos.h : undefined,
              transform:
                multiDx !== 0 || multiDy !== 0 || rotDeg !== 0
                  ? `translate3d(${multiDx}px, ${multiDy}px, 0)${rotDeg !== 0 ? ` rotate(${rotDeg}deg)` : ""}`
                  : undefined,
              transformOrigin: "center center",
            }),
        zIndex: dragging ? 90 : layerOrder + 1,
      }}
    >
      <div className="pointer-events-none absolute top-1 right-1 z-10 flex items-center gap-1">
        {locked && (
          <span className="flex items-center gap-1 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-500 backdrop-blur-xs">
            <Lock size={11} /> Terkunci
          </span>
        )}
        {block.isHidden && (
          <span className="flex items-center gap-1 rounded-md bg-status-warning-bg px-2 py-0.5 text-[10px] text-status-warning-fg">
            <EyeOff size={12} /> Tersembunyi
          </span>
        )}
      </div>

      {/* Content renders p-0 so layout matches live web (/project/:id) 1:1 without inset shrink */}
      <div
        ref={innerRef}
        className={cn(
          "@container min-w-0 text-left [overflow-wrap:anywhere]",
          block.type === "shape"
            ? "h-full w-full overflow-visible"
            : block.type === "divider"
              ? "py-0 flow-root overflow-visible"
              : "p-0 flow-root overflow-visible",
          block.isHidden && "opacity-45",
        )}
      >
        {children}
      </div>

      {/* Clean Figma Blue Selection Box: Edge rails + Corner resize nodes + Outer-corner rotation zones */}
      {selected && !flow && !locked && !multiSelected && (
        <>
          <button type="button" {...handle("n", "Ubah tinggi atas")} className="absolute -top-1 inset-x-2 z-20 h-2 touch-none cursor-ns-resize bg-transparent" />
          <button type="button" {...handle("s", "Ubah tinggi bawah")} className="absolute -bottom-1 inset-x-2 z-20 h-2 touch-none cursor-ns-resize bg-transparent" />
          <button type="button" {...handle("w", "Ubah lebar kiri")} className="absolute -left-1 inset-y-2 z-20 w-2 touch-none cursor-ew-resize bg-transparent" />
          <button type="button" {...handle("e", "Ubah lebar kanan")} className="absolute -right-1 inset-y-2 z-20 w-2 touch-none cursor-ew-resize bg-transparent" />

          {/* Outer-corner Rotate hit targets sitting outside the square resize nodes */}
          <button type="button" {...rotateHandle("nw")} className="absolute -top-4 -left-4 z-10 size-4 touch-none bg-transparent" />
          <button type="button" {...rotateHandle("ne")} className="absolute -top-4 -right-4 z-10 size-4 touch-none bg-transparent" />
          <button type="button" {...rotateHandle("sw")} className="absolute -bottom-4 -left-4 z-10 size-4 touch-none bg-transparent" />
          <button type="button" {...rotateHandle("se")} className="absolute -bottom-4 -right-4 z-10 size-4 touch-none bg-transparent" />

          <button type="button" {...handle("nw", "Ubah ukuran sudut kiri atas")} className={cn(cornerCls, "-top-[5px] -left-[5px] cursor-nw-resize")} />
          <button type="button" {...handle("ne", "Ubah ukuran sudut kanan atas")} className={cn(cornerCls, "-top-[5px] -right-[5px] cursor-ne-resize")} />
          <button type="button" {...handle("sw", "Ubah ukuran sudut kiri bawah")} className={cn(cornerCls, "-bottom-[5px] -left-[5px] cursor-sw-resize")} />
          <button type="button" {...handle("se", "Ubah ukuran sudut kanan bawah")} className={cn(cornerCls, "-bottom-[5px] -right-[5px] cursor-se-resize")} />

          <div className="pointer-events-none absolute -bottom-6 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded bg-[#0d99ff] px-1.5 py-0.5 text-[10px] font-medium text-white shadow tabular-nums">
            {isRotating
              ? `${rotDeg}°`
              : rotDeg !== 0
                ? `${activePos.w} × ${activePos.h} · ${rotDeg}°`
                : `${activePos.w} × ${activePos.h}`}
          </div>
        </>
      )}
    </div>
  );
});
