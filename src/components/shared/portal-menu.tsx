import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/src/lib/utils";

interface PortalMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  anchorRef: React.RefObject<HTMLElement | null>;
  align?: "start" | "end";
  minWidth?: number;
  matchAnchorWidth?: boolean;
  maxHeight?: number;
  className?: string;
  children: React.ReactNode;
}

/**
 * Menu popover berbasis React Portal (`fixed`) dengan smart viewport clamping,
 * upward flip otomatis, penutupan via `pointerdown` luar, dan `Esc` dengan
 * `stopImmediatePropagation` agar tidak menutup modal induk.
 */
export function PortalMenu({
  open,
  onOpenChange,
  anchorRef,
  align = "start",
  minWidth = 200,
  matchAnchorWidth = true,
  maxHeight = 280,
  className,
  children,
}: PortalMenuProps) {
  const menuRef = React.useRef<HTMLDivElement>(null);
  const [coords, setCoords] = React.useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const updatePosition = React.useCallback(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 8;

    const width = Math.min(matchAnchorWidth ? Math.max(rect.width, minWidth) : minWidth, vw - margin * 2);
    const spaceBelow = vh - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const estimatedHeight = menuRef.current?.offsetHeight || Math.min(maxHeight, 240);
    const openUpward = spaceBelow < (matchAnchorWidth ? Math.min(maxHeight, 200) : estimatedHeight) && spaceAbove > spaceBelow;
    let top = openUpward
      ? Math.max(margin, rect.top - estimatedHeight - 6)
      : Math.min(vh - estimatedHeight - margin, rect.bottom + 6);

    if (top < margin) top = margin;

    let left = align === "end" ? rect.right - width : rect.left;
    left = Math.max(margin, Math.min(left, vw - width - margin));

    setCoords({ top, left, width });
  }, [anchorRef, align, minWidth, maxHeight, matchAnchorWidth]);

  React.useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, updatePosition]);

  React.useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        menuRef.current?.contains(target) ||
        anchorRef.current?.contains(target)
      ) {
        return;
      }
      onOpenChange(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onOpenChange(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [open, onOpenChange, anchorRef]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={menuRef}
      data-portal-menu
      style={{
        position: "fixed",
        top: coords?.top ?? -9999,
        left: coords?.left ?? -9999,
        minWidth: coords?.width ?? minWidth,
        maxHeight: `min(${maxHeight}px, calc(100dvh - 16px))`,
      }}
      className={cn(
        "z-[99999] overflow-y-auto rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-2xl custom-scrollbar",
        className,
      )}
    >
      {children}
    </div>,
    document.body,
  );
}
