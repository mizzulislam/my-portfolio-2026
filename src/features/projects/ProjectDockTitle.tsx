import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { cn } from "../../lib/utils";

interface HeroTitleMetrics {
  heroFontPx: number;
  dockDx: number;
  dockDy: number;
  dockScale: number;
}

/**
 * Computes responsive headline font size inside viewport edges (clearing Smart Edge Panel)
 * and exact GPU transform deltas from the visible viewport center to `.showcase-title-text`.
 */
function measureHeroTitleMetrics(
  sectionEl: HTMLElement | null,
  stageEl: HTMLElement | null,
  heroTextEl: HTMLElement | null,
  probeEl: HTMLElement | null,
  dockEl: HTMLElement | null,
): HeroTitleMetrics {
  if (!sectionEl || !stageEl || !probeEl || !dockEl) {
    return { heroFontPx: 72, dockDx: -240, dockDy: -220, dockScale: 0.16 };
  }

  const sectionRect = sectionEl.getBoundingClientRect();
  const stageRect = stageEl.getBoundingClientRect();
  const probeRect = probeEl.getBoundingClientRect();
  const dockRect = dockEl.getBoundingClientRect();

  if (sectionRect.width <= 0 || probeRect.width <= 0 || probeRect.height <= 0) {
    return { heroFontPx: 72, dockDx: -240, dockDy: -220, dockScale: 0.16 };
  }

  const edgeGap =
    sectionRect.width < 640
      ? 36
      : Math.round(Math.min(116, Math.max(68, sectionRect.width * 0.08)));
  const availableWidth = Math.max(200, sectionRect.width - edgeGap * 2);
  const availableHeight = Math.max(64, stageRect.height * 0.24);
  const fitRatio = Math.min(
    availableWidth / probeRect.width,
    availableHeight / probeRect.height,
  );
  const heroFontPx = Math.max(24, Math.min(150, Math.floor(100 * fitRatio)));

  // Use actual unscaled DOM width of heroTextEl when synced to heroFontPx; fall back to scaled probe width
  const renderedHeroWidth =
    heroTextEl && heroTextEl.offsetWidth > 0
      ? heroTextEl.offsetWidth
      : probeRect.width * (heroFontPx / 100);
  const stageCenterX = stageRect.left + stageRect.width / 2;
  const stageCenterY = stageRect.top + stageRect.height / 2;
  const dockCenterX = dockRect.left + dockRect.width / 2;
  const dockCenterY = dockRect.top + dockRect.height / 2;

  const dockDx = dockCenterX - stageCenterX;
  const dockDy = dockCenterY - stageCenterY;
  const dockScale =
    dockRect.width > 0 && renderedHeroWidth > 0
      ? Math.max(0.05, Math.min(0.55, dockRect.width / renderedHeroWidth))
      : 0.16;

  return { heroFontPx, dockDx, dockDy, dockScale };
}

/**
 * Shared entrance for both project sections:
 * matches `.showcase-title-text` typography identically, reveals slowly from center outward,
 * holds during initial scroll effort, then scrubs continuously onto `.showcase-title-text` with zero overlap.
 */
function HeroTitleIntro({
  title,
  isSectionLight,
  phase,
  heroFontPx,
  stageRef,
  heroTextRef,
  smoothDock,
  dockDxMV,
  dockDyMV,
  dockScaleMV,
}: {
  title: string;
  isSectionLight: boolean;
  phase: "hidden" | "center" | "docked";
  heroFontPx: number;
  stageRef: React.RefObject<HTMLDivElement | null>;
  heroTextRef: React.RefObject<HTMLSpanElement | null>;
  smoothDock: MotionValue<number>;
  dockDxMV: MotionValue<number>;
  dockDyMV: MotionValue<number>;
  dockScaleMV: MotionValue<number>;
}) {
  const chars = useMemo(() => Array.from(title), [title]);
  const centerIndex = (chars.length - 1) / 2;
  const isCenter = phase === "center";
  const isDocked = phase === "docked";
  const isActive = isCenter || isDocked;

  const x = useTransform(() => smoothDock.get() * dockDxMV.get());
  const y = useTransform(() => smoothDock.get() * dockDyMV.get());
  const scale = useTransform(
    () => 1 + (dockScaleMV.get() - 1) * smoothDock.get(),
  );

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-dvh z-30 flex items-center justify-center overflow-hidden"
    >
      <motion.div
        style={{
          fontSize: `${heroFontPx}px`,
          x,
          y,
          scale,
          opacity: isCenter ? 1 : 0,
        }}
        className="relative flex items-center justify-center whitespace-nowrap font-sans font-semibold uppercase leading-[1.4286] tracking-[0.22em] select-none will-change-transform"
      >
        {/* Subtle wireframe echo settling slowly into crisp solid font-semibold strokes */}
        <motion.span
          initial={false}
          animate={{
            opacity: isCenter ? [0, 0.36, 0] : 0,
            scale: isCenter ? [1.05, 1.015, 1] : 1,
            letterSpacing: isCenter ? ["0.34em", "0.24em", "0.22em"] : "0.22em",
          }}
          transition={{
            duration: 1.4,
            times: [0, 0.38, 1],
            ease: [0.16, 1, 0.3, 1],
          }}
          style={{
            WebkitTextStroke: isSectionLight
              ? "1.25px rgba(37, 99, 235, 0.38)"
              : "1.25px rgba(148, 163, 184, 0.42)",
          }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center text-transparent"
        >
          {title}
        </motion.span>

        {/* Per-glyph radial center-out alternating vertical aperture reveal (unhurried timing) */}
        <span ref={heroTextRef} className="relative inline-flex items-baseline">
          {chars.map((char, index) => {
            if (char === " ") {
              return (
                <span key={`sp-${index}`} className="inline-block whitespace-pre">
                  {" "}
                </span>
              );
            }
            const distFromCenter = Math.abs(index - centerIndex);
            const fromBottom = index % 2 === 0;
            const staggerDelay = isCenter ? 0.1 + distFromCenter * 0.068 : 0;

            return (
              <span
                key={`ch-${index}-${char}`}
                className="relative inline-block overflow-hidden py-[0.08em] -my-[0.08em]"
              >
                <motion.span
                  initial={false}
                  animate={{
                    y: isActive ? "0%" : fromBottom ? "112%" : "-112%",
                    skewY: isActive ? 0 : fromBottom ? 6 : -6,
                    scaleY: isActive ? 1 : 1.15,
                    opacity: isActive ? 1 : 0,
                  }}
                  transition={{
                    duration: isCenter ? 1.05 : 0.25,
                    delay: staggerDelay,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={cn(
                    "inline-block will-change-transform",
                    isSectionLight ? "text-slate-900/85" : "text-white/85",
                  )}
                >
                  {char}
                </motion.span>
              </span>
            );
          })}
        </span>
      </motion.div>
    </div>
  );
}

export function ProjectDockTitle({ sectionRef, sectionTitleText, isSectionLight, heroPhase, smoothDock, showHeroOverlay, showDockedTitle }: {
  sectionRef: React.RefObject<HTMLElement | null>;
  sectionTitleText: string;
  isSectionLight: boolean;
  heroPhase: "hidden" | "center" | "docked";
  smoothDock: MotionValue<number>;
  showHeroOverlay: boolean;
  showDockedTitle: boolean;
}) {
  const heroStageRef = useRef<HTMLDivElement>(null);
  const heroTextRef = useRef<HTMLSpanElement>(null);
  const heroProbeRef = useRef<HTMLSpanElement>(null);
  const dockTargetRef = useRef<HTMLSpanElement>(null);
  const dockDxMV = useMotionValue(-240);
  const dockDyMV = useMotionValue(-220);
  const dockScaleMV = useMotionValue(0.16);
  const [heroFontPx, setHeroFontPx] = useState<number>(72);
  useLayoutEffect(() => {
    const updateMetrics = () => {
      const m = measureHeroTitleMetrics(
        sectionRef.current,
        heroStageRef.current,
        heroTextRef.current,
        heroProbeRef.current,
        dockTargetRef.current,
      );
      setHeroFontPx(m.heroFontPx);
      dockDxMV.set(m.dockDx);
      dockDyMV.set(m.dockDy);
      dockScaleMV.set(m.dockScale);
    };

    updateMetrics();

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateMetrics);
      if (sectionRef.current) observer.observe(sectionRef.current);
      if (heroStageRef.current) observer.observe(heroStageRef.current);
      if (heroTextRef.current) observer.observe(heroTextRef.current);
      if (dockTargetRef.current) observer.observe(dockTargetRef.current);
      if (heroProbeRef.current) observer.observe(heroProbeRef.current);
    }

    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) updateMetrics();
    });

    window.addEventListener("resize", updateMetrics);
    return () => {
      cancelled = true;
      observer?.disconnect();
      window.removeEventListener("resize", updateMetrics);
    };
  }, [sectionRef, sectionTitleText, showHeroOverlay, heroFontPx, dockDxMV, dockDyMV, dockScaleMV]);

  return (
    <>
      {/* Hidden 100px typography probe matching .showcase-title-text font & weight */}
      <span
        ref={heroProbeRef}
        aria-hidden="true"
        style={{ fontSize: "100px" }}
        className="pointer-events-none fixed left-0 top-0 -z-50 invisible whitespace-nowrap font-sans font-semibold uppercase leading-[1.4286] tracking-[0.22em] select-none"
      >
        {sectionTitleText}
      </span>

      {/* Step 1 -> Step 2: Scroll-scrubbed center-to-eyebrow typography transition */}
      {showHeroOverlay && (
        <HeroTitleIntro
          title={sectionTitleText}
          isSectionLight={isSectionLight}
          phase={heroPhase}
          heroFontPx={heroFontPx}
          stageRef={heroStageRef}
          heroTextRef={heroTextRef}
          smoothDock={smoothDock}
          dockDxMV={dockDxMV}
          dockDyMV={dockDyMV}
          dockScaleMV={dockScaleMV}
        />
      )}

      {/* Step 2+: Instant swap on identical coordinates when dock lands; fades in if intro was skipped */}
      <div className="showcase-title-position overflow-hidden">
        <span
          ref={dockTargetRef}
          className={cn(
            "showcase-title-text",
            isSectionLight ? "text-slate-900/85" : "text-white/85",
          )}
        >
          <motion.span
            initial={false}
            animate={{
              opacity: showDockedTitle ? 1 : 0,
            }}
            transition={{
              duration: heroPhase === "docked" ? 0 : 0.25,
              ease: "easeOut",
            }}
            className="inline-block will-change-transform"
          >
            {sectionTitleText}
          </motion.span>
        </span>
      </div>
    </>
  );
}
