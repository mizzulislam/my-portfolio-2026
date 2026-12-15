import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "../../lib/utils";

type Side = "top" | "bottom" | "left" | "right";

interface TooltipProps {
  label: React.ReactNode;
  children: React.ReactNode;
  side?: Side;
  /** Gap between trigger and tooltip, in px */
  offset?: number;
  /** Delay before showing, in ms */
  delay?: number;
  className?: string;
  triggerClassName?: string;
  /** The desk uses its own touch hint, while mouse and keyboard keep this tooltip. */
  deskTrigger?: boolean;
}

const MOTION_OFFSET: Record<Side, { x: number; y: number }> = {
  top: { x: 0, y: 4 },
  bottom: { x: 0, y: -4 },
  left: { x: 4, y: 0 },
  right: { x: -4, y: 0 },
};

const VIEWPORT_PAD = 8;
let closeActiveTooltip: (() => void) | null = null;

/**
 * Minimal, elegant custom tooltip that replaces the native browser `title`.
 * Rendered in a portal with fixed positioning and viewport-edge clamping so it
 * never clips off-screen or inside `overflow-hidden` parents.
 */
export function Tooltip({
  label,
  children,
  side = "bottom",
  offset = 10,
  delay = 120,
  className,
  triggerClassName,
  deskTrigger = false,
}: TooltipProps) {
  const id = useId();
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const hideRef = useRef<() => void>(() => {});
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; ready: boolean }>({
    top: 0,
    left: 0,
    ready: false,
  });

  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    const tipEl = tooltipRef.current;
    if (!triggerEl) return;

    const r = triggerEl.getBoundingClientRect();
    const tipW = tipEl?.offsetWidth ?? 0;
    const tipH = tipEl?.offsetHeight ?? 0;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let top = 0;
    let left = 0;

    if (side === "top" || side === "bottom") {
      // Horizontal: start centered, then align-right / align-left if clipped
      left = r.left + r.width / 2 - tipW / 2;
      if (tipW > 0) {
        if (left + tipW > vw - VIEWPORT_PAD) {
          left = Math.min(r.right - tipW, vw - VIEWPORT_PAD - tipW);
        }
        if (left < VIEWPORT_PAD) {
          left = Math.max(r.left, VIEWPORT_PAD);
        }
        left = Math.max(VIEWPORT_PAD, Math.min(left, vw - VIEWPORT_PAD - tipW));
      }

      if (side === "bottom") {
        top = r.bottom + offset;
        if (tipH > 0 && top + tipH > vh - VIEWPORT_PAD) {
          top = Math.max(VIEWPORT_PAD, r.top - offset - tipH);
        }
      } else {
        top = r.top - offset - tipH;
        if (tipH > 0 && top < VIEWPORT_PAD) {
          top = Math.min(vh - VIEWPORT_PAD - tipH, r.bottom + offset);
        }
      }
    } else {
      // Vertical: center on trigger, then clamp within viewport
      top = r.top + r.height / 2 - tipH / 2;
      if (tipH > 0) {
        top = Math.max(VIEWPORT_PAD, Math.min(top, vh - VIEWPORT_PAD - tipH));
      }

      if (side === "right") {
        left = r.right + offset;
        if (tipW > 0 && left + tipW > vw - VIEWPORT_PAD) {
          left = Math.max(VIEWPORT_PAD, r.left - offset - tipW);
        }
      } else {
        left = r.left - offset - tipW;
        if (tipW > 0 && left < VIEWPORT_PAD) {
          left = Math.min(vw - VIEWPORT_PAD - tipW, r.right + offset);
        }
      }
    }

    setPos({ top, left, ready: tipEl !== null });
  }, [side, offset]);

  const hide = useCallback(() => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setOpen(false);
    setPos((prev) => (prev.ready ? { ...prev, ready: false } : prev));
    if (closeActiveTooltip === hideRef.current) closeActiveTooltip = null;
  }, []);

  hideRef.current = hide;

  const show = () => {
    if (!label) return;
    if (closeActiveTooltip && closeActiveTooltip !== hideRef.current) {
      closeActiveTooltip();
    }
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      if (closeActiveTooltip && closeActiveTooltip !== hideRef.current) {
        closeActiveTooltip();
      }
      closeActiveTooltip = hideRef.current;
      setOpen(true);
    }, delay);
  };

  useEffect(() => {
    if (!open) return;
    const onMove = () => updatePosition();
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [open, updatePosition]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, label, updatePosition]);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (closeActiveTooltip === hideRef.current) closeActiveTooltip = null;
    },
    [],
  );

  const from = MOTION_OFFSET[side];

  return (
    <>
      <span
        ref={triggerRef}
        className={cn("inline-flex", triggerClassName)}
        aria-describedby={open && label ? id : undefined}
        onMouseEnter={deskTrigger ? undefined : show}
        onPointerEnter={deskTrigger ? (event) => {
          if (event.pointerType === "mouse") show();
        } : undefined}
        onMouseLeave={hide}
        onPointerDown={hide}
        onFocus={(event) => {
          if (event.target.matches(":focus-visible")) show();
        }}
        onBlur={hide}
        onClick={hide}
      >
        {children}
      </span>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && label && (
              <div
                ref={tooltipRef}
                className="pointer-events-none fixed z-[10000]"
                style={{
                  top: pos.top,
                  left: pos.left,
                  visibility: pos.ready ? "visible" : "hidden",
                }}
              >
                <motion.div
                  id={id}
                  role="tooltip"
                  initial={{ opacity: 0, x: from.x, y: from.y, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: from.x, y: from.y, scale: 0.96 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    "relative max-w-[calc(100vw-1rem)] whitespace-normal [overflow-wrap:anywhere] rounded-md px-2.5 py-1.5",
                    "text-[10.5px] font-medium tracking-[0.03em] leading-none",
                    "bg-foreground/95 text-background backdrop-blur-md",
                    "ring-1 ring-foreground/10",
                    "shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]",
                    className,
                  )}
                >
                  {label}
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
