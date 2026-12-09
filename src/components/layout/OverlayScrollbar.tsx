import React, { useEffect, useState, useRef, useCallback } from "react";
import { useLenis } from "lenis/react";

export function OverlayScrollbar({ isDark }: { isDark: boolean }) {
  const [visible, setVisible] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [thumbStyle, setThumbStyle] = useState({ topPct: 0, heightPct: 15 });
  const hideTimerRef = useRef<number | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);
  const lenis = useLenis();

  const updateThumb = useCallback(() => {
    const doc = document.documentElement;
    const scrollHeight = doc.scrollHeight;
    const clientHeight = window.innerHeight;
    const maxScroll = Math.max(1, scrollHeight - clientHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    const heightPct = Math.max(8, Math.min(45, (clientHeight / scrollHeight) * 100));
    const topPct = ratio * (100 - heightPct);
    setThumbStyle({ topPct, heightPct });
  }, []);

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
    window.addEventListener("scroll", handleScrollActivity, { passive: true });
    window.addEventListener("wheel", handleScrollActivity, { passive: true });
    window.addEventListener("resize", updateThumb);

    return () => {
      window.removeEventListener("scroll", handleScrollActivity);
      window.removeEventListener("wheel", handleScrollActivity);
      window.removeEventListener("resize", updateThumb);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [handleScrollActivity, updateThumb]);

  const handleThumbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const trackEl = trackRef.current;
    if (!trackEl) return;

    const startY = e.clientY;
    const startScrollY = window.scrollY;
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
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const deltaY = moveEvent.clientY - startY;
      const targetScrollY = Math.min(
        maxScroll,
        Math.max(0, startScrollY + (deltaY / availableTravel) * maxScroll),
      );

      if (lenis) {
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
      data-overlay-scrollbar
      onMouseEnter={handleScrollActivity}
      className={`fixed right-1.5 top-2 bottom-2 w-1.5 z-[9999] transition-opacity duration-300 ${
        visible || isDragging ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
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
