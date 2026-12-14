import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { EyeOff, GripVertical, Scaling } from "lucide-react";
import { cn } from "@/src/lib/utils";
import type { BlockItem } from "./editorBlockTypes";
import { canvasWidth } from "./projectContent";

type Position = NonNullable<BlockItem["position"]>;

export function constrainPosition(pos: Position): Position {
  const x = Math.round(Math.max(0, Math.min(canvasWidth - 150, pos.x)));
  return {
    x,
    y: Math.round(Math.max(0, pos.y)),
    w: Math.round(Math.max(150, Math.min(canvasWidth - x, pos.w))),
    h: Math.round(Math.max(40, pos.h)),
  };
}

export function CanvasBlockWrapper({ block, label, selected, onSelect, onPosition, scale, flow, children }: {
  block: BlockItem;
  label: string;
  selected: boolean;
  onSelect: () => void;
  onPosition: (position: Position) => void;
  scale: number;
  flow: boolean;
  children: ReactNode;
}) {
  const pos = block.position!;
  const gesture = useRef<{ x: number; y: number; pos: Position } | null>(null);

  function adjust(origin: Position, dx: number, dy: number, resize: boolean) {
    onPosition(constrainPosition(resize
      ? { ...origin, w: origin.w + dx, h: origin.h + dy }
      : { ...origin, x: Math.min(canvasWidth - origin.w, origin.x + dx), y: origin.y + dy }));
  }

  function handle(resize: boolean) {
    const action = resize ? "Ubah ukuran" : "Pindahkan";
    return {
      "aria-label": `${action} ${label} dengan tombol panah`,
      title: `${action} · Seret atau gunakan tombol panah`,
      onPointerDown(event: PointerEvent<HTMLButtonElement>) {
        if (event.button !== 0 || !event.isPrimary) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        gesture.current = { x: event.clientX, y: event.clientY, pos };
      },
      onPointerMove(event: PointerEvent<HTMLButtonElement>) {
        const start = gesture.current;
        if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
        adjust(start.pos, (event.clientX - start.x) / scale, (event.clientY - start.y) / scale, resize);
      },
      onLostPointerCapture() { gesture.current = null; },
      onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
        const step = event.shiftKey ? 10 : 1;
        const delta: Record<string, number[]> = {
          ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
        };
        if (!delta[event.key]) return;
        event.preventDefault();
        const [dx, dy] = delta[event.key];
        adjust(pos, dx, dy, resize);
      },
    };
  }

  return (
    <div
      role="group" aria-label={label} tabIndex={0} data-project-block={block.id}
      onFocus={onSelect}
      onClick={(event) => { event.stopPropagation(); onSelect(); }}
      className={cn("scroll-mt-48 rounded-lg bg-card text-card-foreground ring-1 ring-border hover:ring-ring focus-visible:outline-2 focus-visible:outline-ring",
        flow ? "relative" : "absolute", selected && "z-10 ring-2 ring-primary")}
      style={flow ? undefined : { left: pos.x, top: pos.y, width: pos.w, height: pos.h }}
    >
      {block.isHidden && (
        <span className="absolute top-1 right-1 z-10 flex items-center gap-1 rounded-md bg-status-warning-bg px-2 py-1 text-xs text-status-warning-fg">
          <EyeOff size={14} /> Tersembunyi
        </span>
      )}
      <div className={cn("@container min-w-0 overflow-auto rounded-lg text-left [overflow-wrap:anywhere]",
        !flow && "h-full", block.isHidden && "opacity-60", block.type !== "text" && "p-3", block.type === "divider" && "py-0")}>
        {children}
      </div>
      {selected && !flow && (
        <>
          <button type="button" {...handle(false)}
            style={{ top: Math.max(-16, -pos.y), left: Math.max(-12, -pos.x) }}
            className="absolute z-20 grid size-8 touch-none cursor-move place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <GripVertical size={18} />
          </button>
          <button type="button" {...handle(true)}
            style={{ right: Math.max(-12, pos.x + pos.w - canvasWidth) }}
            className="absolute -bottom-3 z-20 grid size-7 touch-none cursor-se-resize place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Scaling size={16} />
          </button>
        </>
      )}
    </div>
  );
}
