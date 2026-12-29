import React, { useEffect, useImperativeHandle, useMemo, useRef } from "react";
import { parseMediaPresentation } from "@/src/lib/mediaFragments";

export interface PortfolioVideoProps
  extends Omit<React.VideoHTMLAttributes<HTMLVideoElement>, "src"> {
  src?: string | null;
  active?: boolean;
}

/**
 * HTML5 video wrapper honoring `#t=start,end` clip windows and `#pos`/`#zoom`
 * presentation metadata while keeping seamless trimmed looping across browsers.
 */
export const PortfolioVideo = React.forwardRef<HTMLVideoElement, PortfolioVideoProps>(
  function PortfolioVideo(
    {
      src,
      active = true,
      loop = false,
      style,
      onLoadedMetadata,
      onTimeUpdate,
      onSeeked,
      ...rest
    },
    forwardedRef,
  ) {
    const innerRef = useRef<HTMLVideoElement>(null);
    useImperativeHandle(forwardedRef, () => innerRef.current as HTMLVideoElement);

    const presentation = useMemo(() => parseMediaPresentation(src), [src]);
    const cleanSrc = src ? presentation.cleanUrl : undefined;
    const startSec = presentation.videoStart;
    const endSec = presentation.videoEnd;
    const hasTrim = startSec !== undefined || endSec !== undefined;

    const mergedStyle = useMemo<React.CSSProperties | undefined>(() => {
      if (!presentation.hasPosition && !presentation.hasZoom) return style;
      const next: React.CSSProperties = { ...style };
      if (presentation.hasPosition && presentation.objectPosition) {
        next.objectPosition = presentation.objectPosition;
      }
      if (presentation.hasZoom) {
        next.transformOrigin = style?.transformOrigin ?? `${presentation.posX}% ${presentation.posY}%`;
        const scaleExpr = `scale(${presentation.zoom})`;
        next.transform = style?.transform ? `${style.transform} ${scaleExpr}` : scaleExpr;
      }
      return next;
    }, [presentation, style]);

    const getBounds = (video: HTMLVideoElement) => {
      const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : Infinity;
      const start = Math.min(Math.max(0, startSec ?? 0), Math.max(0, duration - 0.1));
      const end =
        endSec !== undefined
          ? Math.min(duration, Math.max(start + 0.1, endSec))
          : duration;
      return { start, end, duration };
    };

    useEffect(() => {
      const video = innerRef.current;
      if (!video || !cleanSrc || !hasTrim) return;

      let rafId = 0;
      const enforceBounds = () => {
        const { start, end } = getBounds(video);
        if (video.currentTime < start - 0.08) {
          video.currentTime = start;
        } else if (Number.isFinite(end) && video.currentTime >= end - 0.04) {
          if (loop && active) {
            video.currentTime = start;
            if (video.paused) void video.play().catch(() => {});
          } else {
            video.pause();
            video.currentTime = start;
          }
        }
      };

      if (video.readyState >= 1) {
        enforceBounds();
      }

      if (!active || !loop || endSec === undefined) return;

      // Keep frame-accurate trim checks only while the clip is playing.
      const schedule = () => {
        if (!rafId && !video.paused) rafId = window.requestAnimationFrame(tick);
      };
      const tick = () => {
        rafId = 0;
        if (video.paused) return;
        enforceBounds();
        schedule();
      };
      video.addEventListener("play", schedule);
      schedule();

      return () => {
        video.removeEventListener("play", schedule);
        if (rafId) window.cancelAnimationFrame(rafId);
      };
    }, [cleanSrc, hasTrim, startSec, endSec, loop, active]);

    return (
      <video
        ref={innerRef}
        src={cleanSrc}
        loop={loop && endSec === undefined && !(startSec !== undefined && startSec > 0)}
        style={mergedStyle}
        onLoadedMetadata={(event) => {
          const video = event.currentTarget;
          if (hasTrim) {
            const { start } = getBounds(video);
            if (Math.abs(video.currentTime - start) > 0.08) {
              video.currentTime = start;
            }
          }
          onLoadedMetadata?.(event);
        }}
        onTimeUpdate={(event) => {
          const video = event.currentTarget;
          if (hasTrim) {
            const { start, end } = getBounds(video);
            if (video.currentTime < start - 0.1) {
              video.currentTime = start;
            } else if (Number.isFinite(end) && video.currentTime >= end - 0.04) {
              if (loop && active) {
                video.currentTime = start;
                if (video.paused) void video.play().catch(() => {});
              } else {
                video.pause();
                video.currentTime = start;
              }
            }
          }
          onTimeUpdate?.(event);
        }}
        onSeeked={(event) => {
          const video = event.currentTarget;
          if (hasTrim && rest.autoPlay && !video.paused) {
            const { start, end } = getBounds(video);
            if (video.currentTime < start - 0.1 || (Number.isFinite(end) && video.currentTime > end + 0.05)) {
              video.currentTime = start;
            }
          }
          onSeeked?.(event);
        }}
        {...rest}
      />
    );
  },
);
