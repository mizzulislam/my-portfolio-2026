import React, { useEffect, useState, useRef, useCallback } from "react";
import { useLenis } from "lenis/react";

export function OverlayScrollbar({
  isDark,
  containerRef,
  axis = "y",
  embedded = false,
}: {
  isDark?: boolean;
  axis?: "x" | "y";
  embedded?: boolean;
  containerRef?: React.RefObject<HTMLElement | null>;
}) {
  const horizontal = axis === "x" && Boolean(containerRef);
  const [visible, setVisible] = useState(false);
  const [canScroll, setCanScroll] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [thumbStyle, setThumbStyle] = useState({ startPct: 0, sizePct: 15 });
  const hideTimerRef = useRef<number | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);
  const endDrag = useRef<(() => void) | null>(null);
  const lenis = useLenis();
  const isContainer = Boolean(containerRef);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 767px)").matches : false,
  );

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsMobile(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const getMetrics = useCallback(() => {
    const el = containerRef?.current;
    if (el && horizontal) {
      return { extent: el.scrollWidth, viewport: el.clientWidth, offset: el.scrollLeft };
    }
    return {
      extent: el?.scrollHeight ?? document.documentElement.scrollHeight,
      viewport: el?.clientHeight ?? window.innerHeight,
      offset: el?.scrollTop ?? window.scrollY,
    };
  }, [containerRef, horizontal]);

  const updateThumb = useCallback(() => {
    const { extent, viewport, offset } = getMetrics();
    const overflow = extent - viewport;
    setCanScroll(overflow > 1);
    const maxScroll = Math.max(1, overflow);
    const ratio = Math.min(1, Math.max(0, offset / maxScroll));
    const sizePct = Math.max(8, Math.min(45, (viewport / Math.max(1, extent)) * 100));
    const startPct = ratio * (100 - sizePct);
    setThumbStyle({ startPct, sizePct });
  }, [getMetrics]);

  const scheduleHide = useCallback(() => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      if (!isDraggingRef.current) {
        setVisible(false);
      }
    }, 900);
  }, []);

  const handleScrollActivity = useCallback(() => {
    updateThumb();
    setVisible(true);
    scheduleHide();
  }, [updateThumb, scheduleHide]);

  useEffect(() => {
    if (isMobile) return;
    updateThumb();
    const el = containerRef?.current;
    const scrollTarget: EventTarget = el ?? window;
    scrollTarget.addEventListener("scroll", handleScrollActivity, { passive: true });
    scrollTarget.addEventListener("wheel", handleScrollActivity, { passive: true });
    window.addEventListener("resize", updateThumb);

    let observer: ResizeObserver | undefined;
    if (el) {
      observer = new ResizeObserver(embedded ? handleScrollActivity : updateThumb);
      observer.observe(el);
      Array.from(el.children).forEach((child) => {
        if (!child.hasAttribute("data-overlay-scrollbar")) {
          observer?.observe(child);
        }
      });
    }

    return () => {
      scrollTarget.removeEventListener("scroll", handleScrollActivity);
      scrollTarget.removeEventListener("wheel", handleScrollActivity);
      window.removeEventListener("resize", updateThumb);
      observer?.disconnect();
      endDrag.current?.();
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [containerRef, embedded, handleScrollActivity, isMobile, updateThumb]);

  const handleThumbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const trackEl = trackRef.current;
    if (!trackEl) return;

    const origin = horizontal ? e.clientX : e.clientY;
    const startOffset = getMetrics().offset;
    const trackLength = horizontal ? trackEl.clientWidth : trackEl.clientHeight;
    const availableTravel = Math.max(1, trackLength * (1 - thumbStyle.sizePct / 100));

    isDraggingRef.current = true;
    setIsDragging(true);
    setVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);

    const prevUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = "none";

    const onPointerMove = (moveEvent: PointerEvent) => {
      const { extent, viewport } = getMetrics();
      const maxScroll = Math.max(0, extent - viewport);
      const delta = (horizontal ? moveEvent.clientX : moveEvent.clientY) - origin;
      const target = Math.min(maxScroll, Math.max(0, startOffset + delta / availableTravel * maxScroll));
      const el = containerRef?.current;
      if (el) {
        if (horizontal) el.scrollLeft = target;
        else el.scrollTop = target;
      } else if (lenis) {
        lenis.scrollTo(target, { immediate: true });
      } else {
        window.scrollTo(0, target);
      }
      updateThumb();
    };

    const onPointerUp = () => {
      endDrag.current = null;
      isDraggingRef.current = false;
      setIsDragging(false);
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      scheduleHide();
    };

    endDrag.current = onPointerUp;
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
  };

  if (isMobile) return null;

  const color = isDark === undefined ? "bg-slate-900/50 dark:bg-white/65" : isDark ? "bg-white/65" : "bg-slate-900/50";
  const shown = canScroll && (visible || isDragging);
  return (
    <div
      ref={trackRef}
      data-overlay-scrollbar={isContainer ? "container" : "root"}
      data-axis={axis}
      aria-hidden="true"
      onMouseEnter={handleScrollActivity}
      className={`${embedded ? "absolute" : "fixed"} ${horizontal ? "bottom-1.5 inset-x-2 h-1.5" : "right-1.5 inset-y-2 w-1.5"} z-[9999] transition-opacity duration-300 max-md:hidden ${
        shown ? "opacity-100" : "opacity-0"
      } ${shown || (embedded && canScroll) ? "pointer-events-auto" : "pointer-events-none"}`}
    >
      <div
        onPointerDown={handleThumbPointerDown}
        style={{
          [horizontal ? "left" : "top"]: `${thumbStyle.startPct.toFixed(2)}%`,
          [horizontal ? "width" : "height"]: `${thumbStyle.sizePct.toFixed(2)}%`,
        }}
        className={`absolute ${horizontal ? "inset-y-0" : "inset-x-0"} touch-none rounded-full transition-colors duration-300 cursor-grab active:cursor-grabbing ${color}`}
      />
    </div>
  );
}
