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
  const hideTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);
  const visibleRef = useRef(false);
  const canScrollRef = useRef(false);
  const metricsRef = useRef({
    sizePx: 40,
    availableTravel: 1,
    extent: 0,
    viewport: 0,
    trackLength: 0,
  });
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

  const syncTrackState = useCallback(() => {
    const trackEl = trackRef.current;
    if (!trackEl) return;
    const shown = canScrollRef.current && (visibleRef.current || isDraggingRef.current);
    const interactive = canScrollRef.current && (shown || embedded);
    const state = trackEl.dataset;
    if (state.shown !== String(shown)) state.shown = String(shown);
    if (state.interactive !== String(interactive)) state.interactive = String(interactive);
    if (state.dragging !== String(isDraggingRef.current)) state.dragging = String(isDraggingRef.current);
  }, [embedded]);

  const applyThumbFrame = useCallback(() => {
    const trackEl = trackRef.current;
    const thumbEl = thumbRef.current;
    if (!trackEl || !thumbEl) return;

    const { extent, viewport, offset } = getMetrics();
    const trackLength = horizontal ? trackEl.clientWidth : trackEl.clientHeight;
    const overflow = extent - viewport;
    canScrollRef.current = overflow > 1;
    const maxScroll = Math.max(1, overflow);
    const ratio = Math.min(1, Math.max(0, offset / maxScroll));

    const prev = metricsRef.current;
    if (
      trackLength > 0 &&
      (extent !== prev.extent || viewport !== prev.viewport || trackLength !== prev.trackLength)
    ) {
      const sizeRatio = Math.max(0.08, Math.min(0.45, viewport / Math.max(1, extent)));
      const sizePx = Math.max(20, trackLength * sizeRatio);
      const availableTravel = Math.max(1, trackLength - sizePx);
      prev.sizePx = sizePx;
      prev.availableTravel = availableTravel;
      prev.extent = extent;
      prev.viewport = viewport;
      prev.trackLength = trackLength;
      if (horizontal) {
        thumbEl.style.width = `${sizePx.toFixed(1)}px`;
      } else {
        thumbEl.style.height = `${sizePx.toFixed(1)}px`;
      }
    }

    const startPx = ratio * prev.availableTravel;
    thumbEl.style.transform = horizontal
      ? `translate3d(${startPx.toFixed(1)}px, 0, 0)`
      : `translate3d(0, ${startPx.toFixed(1)}px, 0)`;
    syncTrackState();
  }, [getMetrics, horizontal, syncTrackState]);

  const updateThumb = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      applyThumbFrame();
    });
  }, [applyThumbFrame]);

  const scheduleHide = useCallback(() => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      if (!isDraggingRef.current) {
        visibleRef.current = false;
        syncTrackState();
      }
    }, 900);
  }, [syncTrackState]);

  const handleScrollActivity = useCallback(() => {
    visibleRef.current = true;
    updateThumb();
    scheduleHide();
  }, [updateThumb, scheduleHide]);

  useEffect(() => {
    if (isMobile) return;
    applyThumbFrame();
    const el = containerRef?.current;
    const scrollTarget: EventTarget = el ?? window;
    scrollTarget.addEventListener("scroll", handleScrollActivity, { passive: true });
    scrollTarget.addEventListener("wheel", handleScrollActivity, { passive: true });
    window.addEventListener("resize", updateThumb, { passive: true });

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
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      scrollTarget.removeEventListener("scroll", handleScrollActivity);
      scrollTarget.removeEventListener("wheel", handleScrollActivity);
      window.removeEventListener("resize", updateThumb);
      observer?.disconnect();
      endDrag.current?.();
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [applyThumbFrame, containerRef, embedded, handleScrollActivity, isMobile, updateThumb]);

  const handleThumbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    applyThumbFrame();
    const origin = horizontal ? e.clientX : e.clientY;
    const startOffset = getMetrics().offset;
    const availableTravel = Math.max(1, metricsRef.current.availableTravel);

    isDraggingRef.current = true;
    visibleRef.current = true;
    syncTrackState();
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);

    const prevUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = "none";

    const onPointerMove = (moveEvent: PointerEvent) => {
      const { extent, viewport } = getMetrics();
      const maxScroll = Math.max(0, extent - viewport);
      const delta = (horizontal ? moveEvent.clientX : moveEvent.clientY) - origin;
      const target = Math.min(maxScroll, Math.max(0, startOffset + (delta / availableTravel) * maxScroll));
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
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      syncTrackState();
      scheduleHide();
    };

    endDrag.current = onPointerUp;
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
  };

  if (isMobile) return null;

  const color = isDark === undefined ? "bg-slate-900/50 dark:bg-white/65" : isDark ? "bg-white/65" : "bg-slate-900/50";
  return (
    <div
      ref={trackRef}
      data-overlay-scrollbar={isContainer ? "container" : "root"}
      data-axis={axis}
      data-shown="false"
      data-interactive="false"
      aria-hidden="true"
      onMouseEnter={handleScrollActivity}
      className={`${embedded ? "absolute" : "fixed"} ${horizontal ? "bottom-1.5 inset-x-2 h-1.5" : "right-1.5 inset-y-2 w-1.5"} z-[9999] transition-opacity duration-300 max-md:hidden opacity-0 pointer-events-none data-[shown=true]:opacity-100 data-[interactive=true]:pointer-events-auto`}
    >
      <div
        ref={thumbRef}
        onPointerDown={handleThumbPointerDown}
        style={{
          [horizontal ? "left" : "top"]: "0px",
          [horizontal ? "width" : "height"]: "40px",
          transform: "translate3d(0, 0, 0)",
        }}
        className={`absolute ${horizontal ? "inset-y-0" : "inset-x-0"} touch-none rounded-full transition-colors duration-300 cursor-grab active:cursor-grabbing will-change-transform ${color}`}
      />
    </div>
  );
}
