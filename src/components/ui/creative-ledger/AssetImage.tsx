import React, { useState, useEffect, useRef, useMemo } from "react";
import { useReducedMotion } from "motion/react";
import { sectionPreloadEnabled, useSectionPreload } from "../../../hooks/useSectionPreload";
import { useSectionActivity } from "../../../hooks/useSectionActivity";
import { landingImage } from "../../../lib/landingMedia";
import { getSafeImageUrl } from "../../../lib/imageHelper";
import { isVideoMediaUrl } from "../../../lib/mediaTypes";
import { parseMediaList } from "../../../lib/mediaCarousel";
import {
  getMediaPresentationStyle,
  parseMediaPresentation,
  resolveVideoClipDurationMs,
} from "../../../lib/mediaFragments";
import { PortfolioVideo } from "./PortfolioVideo";
import { cn } from "@/src/lib/utils";

interface AssetImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  fallback?: React.ReactNode;
  defer?: boolean;
  original?: boolean;
  intervalMs?: number;
}

const OBJECT_FIT_TOKENS = new Set(["object-contain", "object-cover", "object-fill", "object-none", "object-scale-down"]);

function extractMediaFitClasses(className?: string) {
  if (!className) return "object-cover";
  const tokens = className.split(/\s+/).filter(Boolean);
  const fit = tokens.filter(
    (token) =>
      OBJECT_FIT_TOKENS.has(token) ||
      /^object-(?:center|top|bottom|left|right|left-top|left-bottom|right-top|right-bottom|\[.+\])$/.test(token),
  );
  const hasFit = fit.some((token) => OBJECT_FIT_TOKENS.has(token));
  return cn(!hasFit && "object-cover", fit.join(" "));
}

function SectionVideo({
  src,
  alt = "",
  defer = false,
  paused = false,
  className,
  style,
  id,
  width,
  height,
  title,
  onError,
}: {
  src: string;
  alt?: string;
  defer?: boolean;
  paused?: boolean;
  className?: string;
  style?: React.CSSProperties;
  id?: string;
  width?: number | string;
  height?: number | string;
  title?: string;
  onError?: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const near = useSectionPreload(videoRef);
  const active = useSectionActivity(videoRef);
  const reduced = useReducedMotion();
  const ready = !defer || near;
  const shouldPlay = ready && !reduced && !paused && (!defer || active);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !ready) return;
    video.muted = true;
    video.defaultMuted = true;
    if (shouldPlay) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [ready, shouldPlay, src]);

  return (
    <PortfolioVideo
      ref={videoRef}
      key={src}
      id={id}
      title={title}
      width={width}
      height={height}
      style={style}
      src={ready ? src : undefined}
      active={shouldPlay}
      autoPlay={shouldPlay}
      loop
      muted
      playsInline
      preload={ready ? "auto" : "none"}
      onCanPlay={(event) => {
        if (!shouldPlay) return;
        event.currentTarget.muted = true;
        event.currentTarget.play().catch(() => {});
      }}
      onError={onError}
      aria-hidden={alt ? undefined : true}
      aria-label={alt || undefined}
      className={cn("pointer-events-none", className)}
    />
  );
}

const isExternalMediaUrl = (url?: string | null) => Boolean(url && /^(?:https?:)?\/\//i.test(url));

function CarouselSlide({
  src,
  alt,
  isActive,
  ready,
  original,
  mediaClassName,
  loading,
  onFailed,
}: {
  src: string;
  alt: string;
  isActive: boolean;
  ready: boolean;
  original: boolean;
  mediaClassName: string;
  loading?: "eager" | "lazy";
  onFailed: () => void;
}) {
  const [retryOriginal, setRetryOriginal] = useState(false);
  const safeSrc = getSafeImageUrl(src);
  const resolved = original || retryOriginal ? safeSrc : landingImage(safeSrc);
  const presentation = parseMediaPresentation(resolved);
  const slideImgStyle = getMediaPresentationStyle(resolved);

  useEffect(() => {
    setRetryOriginal(false);
  }, [src]);

  if (isVideoMediaUrl(safeSrc)) {
    return (
      <div
        aria-hidden={!isActive || !alt ? true : undefined}
        className={cn(
          "col-start-1 row-start-1 min-h-0 min-w-0 h-full w-full transition-opacity duration-700 ease-in-out motion-reduce:transition-none",
          isActive ? "opacity-100 z-[1]" : "opacity-0 z-0 pointer-events-none",
        )}
      >
        <SectionVideo
          src={safeSrc}
          alt={isActive ? alt : ""}
          defer={!ready}
          paused={!isActive}
          className={cn("h-full w-full", mediaClassName)}
          onError={onFailed}
        />
      </div>
    );
  }

  return (
    <img
      src={ready ? presentation.cleanUrl : undefined}
      alt={isActive ? alt : ""}
      aria-hidden={!isActive || !alt ? true : undefined}
      decoding="async"
      loading={loading}
      referrerPolicy={isExternalMediaUrl(presentation.cleanUrl) ? "no-referrer" : undefined}
      style={slideImgStyle}
      onError={() => {
        if (resolved === safeSrc) onFailed();
        else setRetryOriginal(true);
      }}
      className={cn(
        "col-start-1 row-start-1 min-h-0 min-w-0 h-full w-full transition-opacity duration-700 ease-in-out motion-reduce:transition-none",
        mediaClassName,
        isActive ? "opacity-100 z-[1]" : "opacity-0 z-0 pointer-events-none",
      )}
    />
  );
}

function MediaCarousel({
  items,
  alt = "",
  fallback = null,
  defer = false,
  original = false,
  intervalMs = 3500,
  className,
  style,
  id,
  title,
  loading,
}: {
  items: string[];
  alt?: string;
  fallback?: React.ReactNode;
  defer?: boolean;
  original?: boolean;
  intervalMs?: number;
  className?: string;
  style?: React.CSSProperties;
  id?: string;
  title?: string;
  loading?: "eager" | "lazy";
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const near = useSectionPreload(containerRef);
  const active = useSectionActivity(containerRef);
  const reduced = useReducedMotion();
  const ready = !defer || near;
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setFailedUrls([]);
    setIndex(0);
  }, [items]);

  const visibleItems = useMemo(
    () => items.filter((item) => !failedUrls.includes(item)),
    [items, failedUrls],
  );
  const activeIndex = visibleItems.length ? index % visibleItems.length : 0;
  const activeSlideSrc = visibleItems[activeIndex] ?? "";
  const activeSlideDelayMs = isVideoMediaUrl(activeSlideSrc)
    ? (resolveVideoClipDurationMs(activeSlideSrc) ?? intervalMs)
    : intervalMs;

  useEffect(() => {
    if (!ready || !active || reduced || visibleItems.length < 2) return;
    const timer = window.setTimeout(() => {
      setIndex((prev) => (prev + 1) % visibleItems.length);
    }, activeSlideDelayMs);
    return () => window.clearTimeout(timer);
  }, [ready, active, reduced, visibleItems.length, activeIndex, activeSlideDelayMs]);

  if (!visibleItems.length) {
    return <>{fallback}</>;
  }

  const mediaClassName = extractMediaFitClasses(className);
  const hasPosition = /\b(?:relative|absolute|fixed|sticky)\b/.test(className ?? "");

  return (
    <div
      ref={containerRef}
      id={id}
      title={title}
      style={style}
      aria-roledescription={alt ? "carousel" : undefined}
      aria-hidden={alt ? undefined : true}
      className={cn("grid isolate z-0 overflow-hidden", !hasPosition && "relative", className)}
    >
      {visibleItems.map((slideSrc, slideIndex) => (
        <CarouselSlide
          key={`${slideSrc}-${slideIndex}`}
          src={slideSrc}
          alt={alt}
          isActive={slideIndex === activeIndex}
          ready={ready}
          original={original}
          mediaClassName={mediaClassName}
          loading={sectionPreloadEnabled ? "eager" : loading}
          onFailed={() =>
            setFailedUrls((prev) => (prev.includes(slideSrc) ? prev : [...prev, slideSrc]))
          }
        />
      ))}
    </div>
  );
}

export function SectionImage({ src, srcSet, alt, loading, className, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) {
  const ref = React.useRef<HTMLImageElement>(null);
  const ready = useSectionPreload(ref);
  const list = parseMediaList(src);
  if (list.length > 1) {
    return (
      <MediaCarousel
        items={list}
        alt={alt}
        defer
        className={className}
        style={props.style}
        id={props.id}
        title={props.title}
        loading={loading}
      />
    );
  }
  const singleSrc = list[0] ?? src;
  if (isVideoMediaUrl(singleSrc)) {
    return (
      <SectionVideo
        src={singleSrc ?? ""}
        alt={alt}
        defer
        className={className}
        style={props.style}
        id={props.id}
        width={props.width}
        height={props.height}
        title={props.title}
      />
    );
  }
  const presentation = parseMediaPresentation(singleSrc);
  const mergedStyle = getMediaPresentationStyle(singleSrc, props.style);
  return (
    <img
      ref={ref}
      alt={ready ? alt : ""}
      src={ready ? presentation.cleanUrl : undefined}
      srcSet={ready ? srcSet : undefined}
      decoding="async"
      loading={sectionPreloadEnabled ? "eager" : loading}
      referrerPolicy={isExternalMediaUrl(presentation.cleanUrl) ? "no-referrer" : undefined}
      className={className}
      {...props}
      style={mergedStyle}
    />
  );
}

/**
 * Renders an asset (image, video, or looping carousel) from local bundles or remote URLs
 * with a graceful fallback if the media file is unavailable.
 */
export function AssetImage({
  src,
  alt = "",
  fallback = null,
  defer = false,
  original = false,
  intervalMs = 3500,
  className,
  onError,
  ...props
}: AssetImageProps) {
  const [failed, setFailed] = useState(false);
  const [retryOriginal, setRetryOriginal] = useState(false);
  const items = useMemo(() => parseMediaList(src), [src]);
  const singleSrc = items[0] ?? "";

  useEffect(() => {
    setFailed(false);
    setRetryOriginal(false);
  }, [src]);

  if (!items.length) {
    return <>{fallback}</>;
  }

  if (items.length > 1) {
    return (
      <MediaCarousel
        items={items}
        alt={alt}
        fallback={fallback}
        defer={defer}
        original={original}
        intervalMs={intervalMs}
        className={className}
        style={props.style}
        id={props.id}
        title={props.title}
        loading={props.loading}
      />
    );
  }

  if (failed) {
    return <>{fallback}</>;
  }

  if (isVideoMediaUrl(singleSrc)) {
    return (
      <SectionVideo
        src={singleSrc}
        alt={alt}
        defer={defer}
        className={className}
        style={props.style}
        id={props.id}
        width={props.width}
        height={props.height}
        title={props.title}
        onError={() => setFailed(true)}
      />
    );
  }

  const Image = defer ? SectionImage : "img";
  const resolved = original || retryOriginal || props.srcSet ? singleSrc : landingImage(singleSrc);
  const presentation = parseMediaPresentation(resolved);
  const mergedStyle = getMediaPresentationStyle(resolved, props.style);
  const imgProps = Image === "img"
    ? { ...props, src: presentation.cleanUrl, style: mergedStyle }
    : { ...props, src: resolved, style: props.style };
  return (
    <Image
      decoding="async"
      alt={alt}
      referrerPolicy={isExternalMediaUrl(presentation.cleanUrl) ? "no-referrer" : undefined}
      onError={(event) => {
        onError?.(event);
        if (resolved === singleSrc) setFailed(true);
        else setRetryOriginal(true);
      }}
      className={cn(className)}
      {...imgProps}
    />
  );
}
