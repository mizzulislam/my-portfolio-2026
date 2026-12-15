import React, { useEffect, useState, useRef, useCallback } from "react";
import { useLenis } from "lenis/react";

export function OverlayScrollbar({
  isDark,
  containerRef,
}: {
  isDark: boolean;
  containerRef?: React.RefObject<HTMLElement | null>;
}) {
  const [visible, setVisible] = useState(false);
  const [canScroll, setCanScroll] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [thumbStyle, setThumbStyle] = useState({ topPct: 0, heightPct: 15 });
  const hideTimerRef = useRef<number | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);
  const lenis = useLenis();
  const isContainer = Boolean(containerRef);

  const getMetrics = useCallback(() => {
    const el = containerRef?.current;
    if (el) {
      return {
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        scrollTop: el.scrollTop,
      };
    }
    return {
      scrollHeight: document.documentElement.scrollHeight,
      clientHeight: window.innerHeight,
      scrollTop: window.scrollY,
    };
  }, [containerRef]);

  const updateThumb = useCallback(() => {
    const { scrollHeight, clientHeight, scrollTop } = getMetrics();
    const overflow = scrollHeight - clientHeight;
    setCanScroll(overflow > 1);
    const maxScroll = Math.max(1, overflow);
    const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));
    const heightPct = Math.max(8, Math.min(45, (clientHeight / Math.max(1, scrollHeight)) * 100));
    const topPct = ratio * (100 - heightPct);
    setThumbStyle({ topPct, heightPct });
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
    updateThumb();
    const el = containerRef?.current;
    const scrollTarget: EventTarget = el ?? window;
    scrollTarget.addEventListener("scroll", handleScrollActivity, { passive: true });
    scrollTarget.addEventListener("wheel", handleScrollActivity, { passive: true });
    window.addEventListener("resize", updateThumb);

    let observer: ResizeObserver | undefined;
    if (el) {
      observer = new ResizeObserver(updateThumb);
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
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [containerRef, handleScrollActivity, updateThumb]);

  const handleThumbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const trackEl = trackRef.current;
    if (!trackEl) return;

    const startY = e.clientY;
    const startScrollY = getMetrics().scrollTop;
    const trackHeight = trackEl.clientHeight;
    const thumbHeightPx = (thumbStyle.heightPct / 100) * trackHeight;
    const availableTravel = Math.max(1, trackHeight - thumbHeightPx);

    isDraggingRef.current = true;
    setIsDragging(true);
    setVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);

    const prevUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = "none";

    const onPointerMove = (moveEvent: PointerEvent) => {
      const { scrollHeight, clientHeight } = getMetrics();
      const maxScroll = Math.max(1, scrollHeight - clientHeight);
      const deltaY = moveEvent.clientY - startY;
      const targetScrollY = Math.min(
        maxScroll,
        Math.max(0, startScrollY + (deltaY / availableTravel) * maxScroll),
      );

      const el = containerRef?.current;
      if (el) {
        el.scrollTop = targetScrollY;
      } else if (lenis) {
        lenis.scrollTo(targetScrollY, { immediate: true });
      } else {
        window.scrollTo(0, targetScrollY);
      }
      updateThumb();
    };

    const onPointerUp = () => {
      isDraggingRef.current = false;
      setIsDragging(false);
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      scheduleHide();
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
  };

  return (
    <div
      ref={trackRef}
      data-overlay-scrollbar={isContainer ? "container" : "root"}
      onMouseEnter={handleScrollActivity}
      className={`fixed right-1.5 top-2 bottom-2 w-1.5 z-[9999] transition-opacity duration-300 ${
        canScroll && (visible || isDragging) ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      }`}
    >
      <div
        onPointerDown={handleThumbPointerDown}
        style={{
          top: `${thumbStyle.topPct.toFixed(2)}%`,
          height: `${thumbStyle.heightPct.toFixed(2)}%`,
        }}
        className={`absolute left-0 right-0 rounded-full transition-colors duration-300 cursor-grab active:cursor-grabbing ${
          isDark ? "bg-white/65" : "bg-slate-900/50"
        }`}
      />
    </div>
  );
}
