import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "../../lib/utils";
import type { DeskObjectPreview } from "@/src/features/desk-tour/useDeskObjectPreview";

export const deskTouchGlow = "drop-shadow-[0_0_9px_rgba(96,165,250,0.55)]";

export function DeskTouchHint({ preview, lang }: {
  preview: NonNullable<DeskObjectPreview["preview"]>;
  lang: "id" | "en";
}) {
  const hintRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    const hint = hintRef.current;
    if (!hint) return;
    const update = () => {
      if (!preview.anchor.isConnected) {
        setPosition(null);
        return;
      }
      const anchor = preview.anchor.getBoundingClientRect();
      const paddingX = 26;
      const paddingY = 8;
      const width = document.documentElement.clientWidth;
      const height = window.innerHeight;
      const left = Math.max(paddingX, Math.min(anchor.left + (anchor.width - hint.offsetWidth) / 2, width - paddingX - hint.offsetWidth));
      const above = anchor.top - hint.offsetHeight - paddingY;
      const top = Math.max(paddingY, Math.min(above >= paddingY ? above : anchor.bottom + paddingY, height - hint.offsetHeight - paddingY));
      setPosition({ left, top });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(hint);
    observer.observe(preview.anchor);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [preview]);

  return createPortal(
    <div
      ref={hintRef}
      role="tooltip"
      className="pointer-events-none fixed z-[150] max-w-[calc(100vw_-_52px)] rounded-xl border border-border bg-popover px-3 py-2 text-center text-xs leading-snug text-popover-foreground shadow-lg"
      style={{ left: position?.left, top: position?.top, visibility: position ? "visible" : "hidden" }}
    >
      <span className="block font-semibold">{preview.label}</span>
      <span className="text-muted-foreground">{lang === "id" ? "Ketuk lagi" : "Tap again"}</span>
    </div>,
    document.body,
  );
}

export function DeskDialogClose({ label, onClick, className }: {
  label: string;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      data-desk-dialog-close
      aria-label={label}
      onClick={onClick}
      className={cn(
        "absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-50 inline-flex size-11 items-center justify-center rounded-full border border-border bg-popover text-popover-foreground shadow-sm transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    >
      <X aria-hidden="true" className="size-4" />
    </button>
  );
}
