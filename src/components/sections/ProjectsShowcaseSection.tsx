import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ExternalLink } from "lucide-react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useLenis } from "lenis/react";
import { projectsApi } from "../../lib/api/projects";
import { getSafeImageUrl } from "../../lib/imageHelper";
import {
  CrtCarouselRenderer,
  type CrtCardDraw,
} from "../../lib/crtCarouselGl";
import { cn } from "../../lib/utils";
import { lockPageScroll } from "../../lib/pageScrollLock";
import type { Project, Translation } from "../../types";

interface ProjectsShowcaseSectionProps {
  isDark: boolean;
  t: Translation;
  lang: "en" | "id";
  skipIntro?: boolean;
}

interface NormalizedProject {
  id: string;
  title: string;
  shortTitle: string;
  category: string;
  desc: string;
  details: string[];
  image: string;
  link: string;
  isDbProject: boolean;
}

// Steps while Section 6 is frozen fullscreen:
// 0: Completely blank canvas matching transition surface seamlessly (no shadow, no title yet)
// 1: Monumental center-center kinetic intro of "PROYEK SAYA" sized cleanly in viewport
// 2: Giant headline shrinks & docks smoothly into top-left section title position
// 3: Filter category tabs appear
// 4: Main featured 4:3 project card appears
// 5: Left & right neighbor 4:3 peek cards glide inward (skipped on <1024px)
// 6 (MAX_STEP): Next downward scroll releases freeze toward Section 7
const MAX_STEP = 6;

// Scroll hold before shrink starts (gives generous dwell time at center) + scroll distance to dock top-left
const DOCK_HOLD_SCROLL = 1300;
const DOCK_SCRUB_SCROLL = 350;
const TOTAL_DOCK_EFFORT = DOCK_HOLD_SCROLL + DOCK_SCRUB_SCROLL;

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

const REST_OFFSETS = [-2, -1, 0, 1, 2] as const;

function isVideoMediaUrl(url: string): boolean {
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url);
}

interface CarouselLayout {
  stageW: number;
  stageH: number;
  cardW: number;
  cardH: number;
  gap: number;
  slotStride: number;
}

/**
 * Computes wide equal-height showcase boxes & clean whitespace gaps:
 * ~58% viewport width on desktop with generous editorial presence and equal-height
 * neighbor boxes bleeding symmetrically off left/right edges.
 */
function computeCarouselLayout(stageW: number, stageH: number): CarouselLayout {
  const safeW = Math.max(320, Math.round(stageW || 1280));
  const safeH = Math.max(240, Math.round(stageH || 520));
  const isCompact = safeW < 768;
  const maxCardH = Math.max(190, safeH - (isCompact ? 10 : 12));
  const rawW = Math.round(safeW * (isCompact ? 0.84 : 0.58));
  const targetRatioH = Math.round(rawW * (isCompact ? 0.7 : 0.66));
  const cardH = Math.min(maxCardH, targetRatioH);
  const cardW = Math.max(250, Math.min(rawW, Math.round(cardH * 1.72)));
  const visiblePeek = isCompact
    ? Math.max(16, Math.round(safeW * 0.05))
    : Math.round(safeW * 0.11);
  const gap = Math.round(
    Math.max(isCompact ? 10 : 32, (safeW - cardW) / 2 - visiblePeek),
  );
  return {
    stageW: safeW,
    stageH: safeH,
    cardW,
    cardH,
    gap,
    slotStride: cardW + gap,
  };
}

/**
 * Resting rounded-none DOM project card (clean media-only default state with overlays
 * revealed strictly on hover, native image & video support, zero heavy SVG filters).
 */
function ShowcaseProjectCard({
  project,
  offset,
  visible,
  widthPx,
  heightPx,
  leftPx,
  lang,
  isSectionLight,
  broken,
  onVideoRef,
  onImageError,
  onClick,
}: {
  project: NormalizedProject;
  offset: number;
  visible: boolean;
  widthPx: number;
  heightPx: number;
  leftPx: number;
  lang: "en" | "id";
  isSectionLight: boolean;
  broken: boolean;
  onVideoRef: (projectId: string, el: HTMLVideoElement | null) => void;
  onImageError: () => void;
  onClick: () => void;
}) {
  const isCenter = offset === 0;
  const isInteractive = visible && Math.abs(offset) <= 1;
  const hiddenX = offset === 0 ? 0 : offset < 0 ? -28 : 28;
  const hiddenY = offset === 0 ? 28 : 0;
  const isVideo = Boolean(project.image && isVideoMediaUrl(project.image));
  const hasExternalLink = Boolean(project.link && project.link !== "#");
  const actionLabel =
    offset < 0
      ? lang === "id"
        ? `Pilih proyek sebelumnya: ${project.title}`
        : `Select previous project: ${project.title}`
      : offset > 0
        ? lang === "id"
          ? `Pilih proyek berikutnya: ${project.title}`
          : `Select next project: ${project.title}`
        : lang === "id"
          ? `Buka detail proyek ${project.title}`
          : `Open details for ${project.title}`;

  return (
    <div
      style={{
        width: widthPx,
        height: heightPx,
        transform: `translate3d(${leftPx}px, 0, 0)`,
        contain: "layout style paint",
      }}
      aria-hidden={!isInteractive}
      className={cn(
        "absolute left-0 top-0 will-change-transform",
        !isInteractive && "pointer-events-none",
      )}
    >
      <motion.div
        initial={false}
        animate={{
          opacity: visible ? 1 : 0,
          x: visible ? 0 : hiddenX,
          y: visible ? 0 : hiddenY,
          scale: visible ? 1 : isCenter ? 0.96 : 1,
        }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="h-full w-full"
      >
        <div
          className={cn(
            "group relative block h-full w-full overflow-hidden rounded-none text-left opacity-100",
            !project.image || broken
              ? isSectionLight
                ? "bg-slate-200"
                : "bg-slate-900"
              : "bg-transparent",
            !isInteractive && "pointer-events-none",
          )}
        >
          <button
            type="button"
            tabIndex={isInteractive ? 0 : -1}
            disabled={!isInteractive}
            onClick={onClick}
            aria-label={actionLabel}
            className="relative z-0 block h-full w-full cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
          >
            <div className="relative h-full w-full">
              {project.image && !broken ? (
                isVideo ? (
                  <video
                    ref={(el) => onVideoRef(project.id, el)}
                    src={project.image}
                    autoPlay
                    muted
                    loop
                    playsInline
                    crossOrigin="anonymous"
                    onError={onImageError}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                ) : (
                  <img
                    src={project.image}
                    alt={project.title}
                    draggable={false}
                    decoding="sync"
                    loading="eager"
                    onError={onImageError}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                )
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 p-6 sm:p-8 text-center">
                  <span className="font-display text-xl sm:text-2xl font-bold text-white/80">
                    {project.title}
                  </span>
                </div>
              )}
            </div>

            {isCenter && (
              <>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-1/3 z-10 bg-gradient-to-b from-black/75 via-black/35 to-transparent opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100 group-focus-within:opacity-100"
                />

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 z-10 bg-gradient-to-t from-black/85 via-black/35 to-transparent opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100 group-focus-within:opacity-100"
                />

                <div className="pointer-events-none absolute inset-x-5 bottom-5 sm:inset-x-8 sm:bottom-7 z-20 flex items-end justify-between gap-4 opacity-0 translate-y-2 transition-all duration-300 ease-out group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0">
                  <div className="min-w-0">
                    <span className="block truncate text-[10px] sm:text-xs font-medium uppercase tracking-[0.2em] text-blue-300/90">
                      {project.category}
                    </span>
                    <h3 className="mt-1 line-clamp-2 font-display text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-white drop-shadow-sm">
                      {project.title}
                    </h3>
                  </div>
                </div>
              </>
            )}
          </button>

          {/* Hover-only top-right action buttons with Section 2 conic glow hover */}
          {isCenter && (project.isDbProject || hasExternalLink) && (
            <div className="pointer-events-none absolute top-5 right-5 sm:top-7 sm:right-8 z-30 flex flex-wrap items-center justify-end gap-2 sm:gap-2.5 opacity-0 -translate-y-1 transition-all duration-300 ease-out group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0">
              {project.isDbProject && (
                <Link
                  to={`/project/${project.id}`}
                  data-glow-theme="dark"
                  className="glow-border-control group/btn pointer-events-auto relative inline-flex items-center gap-2 rounded-full border border-white/75 bg-transparent px-4 py-2 text-[11px] sm:text-xs font-medium italic text-white focus:outline-none"
                >
                  <span aria-hidden="true" className="glow-border-stroke" />
                  <span className="relative z-10">
                    {lang === "id" ? "Detail Proyek" : "Project Details"}
                  </span>
                  <ArrowRight className="relative z-10 size-3.5 not-italic transition-transform duration-300 group-hover/btn:translate-x-0.5" />
                </Link>
              )}

              {hasExternalLink && (
                <a
                  href={project.link}
                  target="_blank"
                  rel="noreferrer"
                  data-glow-theme="dark"
                  aria-label={
                    lang === "id"
                      ? `Buka tautan proyek ${project.title}`
                      : `Open project link for ${project.title}`
                  }
                  className="glow-border-control group/btn pointer-events-auto relative inline-flex items-center gap-2 rounded-full border border-white/75 bg-transparent px-4 py-2 text-[11px] sm:text-xs font-medium italic text-white focus:outline-none"
                >
                  <span aria-hidden="true" className="glow-border-stroke" />
                  <span className="relative z-10">
                    {lang === "id" ? "Lihat Proyek" : "View Project"}
                  </span>
                  <ExternalLink className="relative z-10 size-3.5 not-italic transition-transform duration-300 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                </a>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

/**
 * Architectural centerpiece entrance for Section 6:
 * matches `.showcase-title-text` typography identically, reveals slowly from center outward,
 * holds during initial scroll effort, then scrubs continuously onto `.showcase-title-text` with zero overlap.
 */
function Section6HeroTitleIntro({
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

export function ProjectsShowcaseSection({
  isDark,
  t,
  lang,
  skipIntro = false,
}: ProjectsShowcaseSectionProps) {
  const navigate = useNavigate();
  const lenis = useLenis();
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const heroStageRef = useRef<HTMLDivElement>(null);
  const heroTextRef = useRef<HTMLSpanElement>(null);
  const heroProbeRef = useRef<HTMLSpanElement>(null);
  const dockTargetRef = useRef<HTMLSpanElement>(null);
  const hadCenterIntroRef = useRef<boolean>(false);
  const dockEffortRef = useRef<number>(0);
  const dockMV = useMotionValue(0);
  const smoothDock = useSpring(dockMV, {
    stiffness: 185,
    damping: 28,
    mass: 0.85,
    restDelta: 0.0005,
    restSpeed: 0.005,
  });
  const dockDxMV = useMotionValue(-240);
  const dockDyMV = useMotionValue(-220);
  const dockScaleMV = useMotionValue(0.16);
  const [heroFontPx, setHeroFontPx] = useState<number>(72);
  const [step, setStep] = useState<number>(() =>
    skipIntro ? MAX_STEP : 0,
  );
  const [isFrozen, setIsFrozen] = useState(false);
  const snapYRef = useRef<number | null>(null);
  const scrollAccumRef = useRef<number>(0);
  const lastStepTimeRef = useRef<number>(0);
  const touchStartYRef = useRef<number | null>(null);
  const scrollUpCooldownUntilRef = useRef<number>(0);
  const [projectsFromDB, setProjectsFromDB] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [virtualIndex, setVirtualIndex] = useState<number>(0);
  const [emphasizedVirtual, setEmphasizedVirtual] = useState<number>(0);
  const [fallbackSpan, setFallbackSpan] = useState<number>(0);
  const [glCommitTick, setGlCommitTick] = useState<number>(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const stageRef = useRef<HTMLDivElement>(null);
  const glCanvasRef = useRef<HTMLCanvasElement>(null);
  const domTrackRef = useRef<HTMLDivElement>(null);
  const glRendererRef = useRef<CrtCarouselRenderer | null>(null);
  const [carouselLayout, setCarouselLayout] = useState<CarouselLayout>(() =>
    computeCarouselLayout(
      typeof window !== "undefined" ? window.innerWidth : 1280,
      typeof window !== "undefined" ? window.innerHeight * 0.72 : 520,
    ),
  );
  const carouselLayoutRef = useRef<CarouselLayout>(carouselLayout);
  carouselLayoutRef.current = carouselLayout;
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const trackX = useMotionValue(0);
  const fallbackAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const pendingCanvasHideRef = useRef<boolean>(false);
  const handoffTokenRef = useRef<number>(0);
  const glAnimRef = useRef<{
    rafId: number | null;
    active: boolean;
    phase: "idle" | "bulge" | "slide" | "flatten" | "handoff";
    phaseStart: number;
    baseVirtual: number;
    targetVirtual: number;
    delta: number;
    startWarp: number;
    currentWarp: number;
    currentTrackX: number;
    slideDurationMs: number;
    handoffReady: boolean;
  }>({
    rafId: null,
    active: false,
    phase: "idle",
    phaseStart: 0,
    baseVirtual: 0,
    targetVirtual: 0,
    delta: 0,
    startWarp: 0,
    currentWarp: 0,
    currentTrackX: 0,
    slideDurationMs: 520,
    handoffReady: false,
  });
  // Inverted section surface polarity: white background in dark mode, dark background in light mode
  const isSectionLight = isDark;

  const advanceStep = useCallback(
    (delta = 999) => {
      const now = Date.now();
      const threshold = step === MAX_STEP - 1 ? 180 : 120;
      const cooldown = 220;

      scrollAccumRef.current += delta;
      if (scrollAccumRef.current < threshold) return;
      if (now - lastStepTimeRef.current < cooldown) return;

      scrollAccumRef.current = 0;
      lastStepTimeRef.current = now;
      setStep((prev) => {
        if (prev >= MAX_STEP) return prev;
        return prev + 1;
      });
    },
    [step],
  );

  // Reveal Section 6 immediately when navigated directly via #my-projects anchor/CTA
  useEffect(() => {
    const handleAnchorJump = () => {
      if (window.location.hash === "#my-projects") {
        setStep(MAX_STEP);
        setIsFrozen(false);
      }
    };
    handleAnchorJump();
    window.addEventListener("hashchange", handleAnchorJump);
    return () => window.removeEventListener("hashchange", handleAnchorJump);
  }, []);

  // Engage scroll freeze once Section 6 rises to top: 0 over Section 5b
  useEffect(() => {
    if (skipIntro || prefersReducedMotion) {
      setStep(MAX_STEP);
      setIsFrozen(false);
      return;
    }
    if (step >= MAX_STEP) {
      setIsFrozen(false);
      return;
    }

    const checkFreezeEngage = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();

      if (Date.now() < scrollUpCooldownUntilRef.current && rect.top > -40) {
        return;
      }

      // Already scrolled cleanly past Section 6 (e.g. deep scroll restoration or anchor jump)
      if (!isFrozen && rect.top < -120) {
        setStep(MAX_STEP);
        setIsFrozen(false);
        return;
      }

      if (rect.top <= 2 && rect.top >= -120) {
        const snapY = Math.round(window.scrollY + rect.top);
        snapYRef.current = snapY;
        if (Math.abs(window.scrollY - snapY) > 1) {
          if (lenis) {
            lenis.scrollTo(snapY, { immediate: true, force: true });
          }
          window.scrollTo(0, snapY);
        }
        setIsFrozen(true);
      } else if (rect.top > 40) {
        snapYRef.current = null;
        setIsFrozen(false);
      }
    };

    checkFreezeEngage();
    window.addEventListener("scroll", checkFreezeEngage, { passive: true });
    return () => {
      window.removeEventListener("scroll", checkFreezeEngage);
    };
  }, [step, isFrozen, lenis, skipIntro, prefersReducedMotion]);

  // Lock page scroll while frozen at Section 6 until all elements finish revealing (step === MAX_STEP)
  useEffect(() => {
    if (skipIntro || prefersReducedMotion || !isFrozen || step >= MAX_STEP) return;

    const el = sectionRef.current;
    const snapY =
      snapYRef.current ?? (el ? Math.round(window.scrollY + el.getBoundingClientRect().top) : window.scrollY);
    if (Math.abs(window.scrollY - snapY) > 1) {
      if (lenis) {
        lenis.scrollTo(snapY, { immediate: true, force: true });
      }
      window.scrollTo(0, snapY);
    }

    const releaseScroll = lockPageScroll();

    const unlockAndScrollUp = (upAmount: number) => {
      scrollUpCooldownUntilRef.current = Date.now() + 750;
      snapYRef.current = null;
      setIsFrozen(false);
      releaseScroll();
      const target = Math.max(0, snapY - Math.max(80, upAmount));
      if (lenis) {
        lenis.scrollTo(target, { duration: 0.7 });
      } else {
        window.scrollTo({ top: target, behavior: "smooth" });
      }
    };

    const scrubHeroDock = (deltaPx: number) => {
      if (dockEffortRef.current >= TOTAL_DOCK_EFFORT && deltaPx > 0) return;
      const nextEffort = Math.min(
        TOTAL_DOCK_EFFORT,
        Math.max(0, dockEffortRef.current + deltaPx),
      );
      dockEffortRef.current = nextEffort;
      const progress = Math.max(
        0,
        (nextEffort - DOCK_HOLD_SCROLL) / DOCK_SCRUB_SCROLL,
      );
      dockMV.set(progress);
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (step === 1) {
        if (e.deltaY > 0 || dockEffortRef.current > 1) {
          scrubHeroDock(e.deltaY);
          return;
        }
      }
      if (e.deltaY > 0) {
        advanceStep(e.deltaY);
      } else if (e.deltaY < -12) {
        unlockAndScrollUp(Math.abs(e.deltaY));
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) {
        touchStartYRef.current = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (touchStartYRef.current === null || !e.touches[0]) return;
      const diff = touchStartYRef.current - e.touches[0].clientY;
      if (step === 1 && Math.abs(diff) > 1) {
        touchStartYRef.current = e.touches[0].clientY;
        if (diff > 0 || dockEffortRef.current > 1) {
          scrubHeroDock(diff * 1.6);
          return;
        }
        if (diff < -18) {
          unlockAndScrollUp(Math.abs(diff) * 2);
        }
        return;
      }
      if (diff > 2) {
        touchStartYRef.current = e.touches[0].clientY;
        advanceStep(diff * 2.2);
      } else if (diff < -18) {
        touchStartYRef.current = e.touches[0].clientY;
        unlockAndScrollUp(Math.abs(diff) * 2);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        if (step === 1) {
          scrubHeroDock(e.key === "ArrowDown" ? 120 : 240);
          return;
        }
        advanceStep(999);
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        if (step === 1 && dockEffortRef.current > 1) {
          scrubHeroDock(e.key === "ArrowUp" ? -120 : -240);
          return;
        }
        unlockAndScrollUp(180);
      }
    };

    const handleHashChange = () => {
      setStep(MAX_STEP);
      setIsFrozen(false);
    };

    window.addEventListener("wheel", handleWheel, {
      passive: false,
      capture: true,
    });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, {
      passive: false,
      capture: true,
    });
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("hashchange", handleHashChange);

    return () => {
      releaseScroll();
      window.removeEventListener("wheel", handleWheel, { capture: true });
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove, {
        capture: true,
      });
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, [
    isFrozen,
    step,
    advanceStep,
    lenis,
    skipIntro,
    prefersReducedMotion,
    dockMV,
  ]);

  useEffect(() => {
    let mounted = true;
    const fetchProjects = async () => {
      try {
        const data = await projectsApi.getAll();

        if (mounted && data.length > 0) {
          setProjectsFromDB(data);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchProjects();
    return () => {
      mounted = false;
    };
  }, []);

  const allProjects: NormalizedProject[] = useMemo(() => {
    if (projectsFromDB.length > 0) {
      return projectsFromDB.map((p, idx) => {
        const fullTitle = lang === "id" && p.title_id ? p.title_id : p.title;
        const shortTitle =
          (lang === "id"
            ? p.short_title_id?.trim() || p.short_title?.trim()
            : p.short_title?.trim()) || fullTitle;

        return {
          id: String(p.id ?? `db-proj-${idx}`),
          title: fullTitle,
          shortTitle,
          category:
            lang === "id" && p.category_id
              ? p.category_id
              : p.category || (lang === "id" ? "Proyek" : "Project"),
          desc: lang === "id" && p.desc_id ? p.desc_id : p.description || "",
          details:
            lang === "id" && Array.isArray(p.tags_id) && p.tags_id.length > 0
              ? p.tags_id.filter((tag: string) => tag.trim() !== "")
              : Array.isArray(p.tags)
                ? p.tags.filter((tag: string) => tag.trim() !== "")
                : [],
          image: getSafeImageUrl(p.image_url) || "",
          link: p.live_url || p.github_url || "#",
          isDbProject: true,
        };
      });
    }

    return (t.projectsData || []).map((p, idx) => ({
      id: `static-proj-${idx}`,
      title: p.title,
      shortTitle: p.shortTitle || p.title,
      category: p.category || (lang === "id" ? "Proyek" : "Project"),
      desc: p.desc || "",
      details: p.details || [],
      image: p.image || "",
      link: p.link || "#",
      isDbProject: false,
    }));
  }, [projectsFromDB, t.projectsData, lang]);

  const projectCount = allProjects.length;
  const allProjectsRef = useRef<NormalizedProject[]>(allProjects);
  allProjectsRef.current = allProjects;
  const showPeekCardsRef = useRef<boolean>(false);
  const activeProject =
    projectCount > 0
      ? allProjects[((virtualIndex % projectCount) + projectCount) % projectCount]
      : undefined;

  // Keep wide equal-height card dimensions & WebGL backing resolution synced with stage
  useLayoutEffect(() => {
    const updateCarouselLayout = () => {
      const rect = stageRef.current?.getBoundingClientRect();
      const stageW = rect?.width || window.innerWidth;
      const stageH = rect?.height || window.innerHeight * 0.72;
      const next = computeCarouselLayout(stageW, stageH);
      setCarouselLayout(next);
      glRendererRef.current?.resize(
        next.stageW,
        next.stageH,
        window.devicePixelRatio || 1,
      );
    };

    updateCarouselLayout();

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && stageRef.current) {
      observer = new ResizeObserver(updateCarouselLayout);
      observer.observe(stageRef.current);
    }
    window.addEventListener("resize", updateCarouselLayout);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", updateCarouselLayout);
    };
  }, [loading, projectCount]);

  // Initialize hardware-accelerated WebGL CRT renderer once stage canvas mounts
  useEffect(() => {
    const canvas = glCanvasRef.current;
    if (!canvas) return;

    const renderer = new CrtCarouselRenderer(canvas);
    glRendererRef.current = renderer;
    canvas.style.opacity = "0";
    const layout = carouselLayoutRef.current;
    renderer.resize(layout.stageW, layout.stageH, window.devicePixelRatio || 1);
    renderer.syncSources(
      allProjectsRef.current.map((p) => ({
        id: p.id,
        url: p.image,
      })),
    );

    return () => {
      if (glAnimRef.current.rafId !== null) {
        window.cancelAnimationFrame(glAnimRef.current.rafId);
        glAnimRef.current.rafId = null;
      }
      glAnimRef.current.active = false;
      glAnimRef.current.phase = "idle";
      renderer.dispose();
      if (glRendererRef.current === renderer) {
        glRendererRef.current = null;
      }
    };
  }, [loading, projectCount > 0]);

  // Preload project textures into GPU VRAM whenever project list updates
  useEffect(() => {
    glRendererRef.current?.syncSources(
      allProjects.map((p) => ({
        id: p.id,
        url: p.image,
      })),
    );
  }, [allProjects]);

  const handleAttachVideo = useCallback(
    (projectId: string, el: HTMLVideoElement | null) => {
      glRendererRef.current?.attachVideoElement(projectId, el);
    },
    [],
  );

  // Zero-tear WebGL -> DOM handoff: keep flat WebGL frame active until every DOM <img> decodes & composites
  useLayoutEffect(() => {
    if (!pendingCanvasHideRef.current) return;
    pendingCanvasHideRef.current = false;
    trackX.jump(0);
    setFallbackSpan(0);
    if (domTrackRef.current) {
      domTrackRef.current.style.opacity = "1";
      domTrackRef.current.style.pointerEvents = "";
    }

    const glAnim = glAnimRef.current;
    if (!glAnim.active || glAnim.phase !== "handoff") {
      if (glCanvasRef.current) {
        glCanvasRef.current.style.opacity = "0";
      }
      return;
    }

    const token = ++handoffTokenRef.current;
    const domEl = domTrackRef.current;
    const imgs = domEl ? Array.from(domEl.querySelectorAll("img")) : [];
    const decodeAll = Promise.all(
      imgs.map((img) => {
        if (
          img.complete &&
          img.naturalWidth > 0 &&
          typeof img.decode === "function"
        ) {
          return img.decode().catch(() => {});
        }
        return Promise.resolve();
      }),
    );

    void decodeAll.then(() => {
      if (handoffTokenRef.current !== token) return;
      window.requestAnimationFrame(() => {
        if (handoffTokenRef.current !== token) return;
        window.requestAnimationFrame(() => {
          if (handoffTokenRef.current !== token) return;
          glAnimRef.current.handoffReady = true;
        });
      });
    });
  }, [virtualIndex, glCommitTick, trackX]);

  useEffect(() => {
    return () => {
      handoffTokenRef.current += 1;
      fallbackAnimRef.current?.stop();
      if (glAnimRef.current.rafId !== null) {
        window.cancelAnimationFrame(glAnimRef.current.rafId);
        glAnimRef.current.rafId = null;
      }
    };
  }, []);

  const drawGlScene = useCallback(
    (baseVirtual: number, trackOffsetPx: number, warp: number, delta: number) => {
      const renderer = glRendererRef.current;
      const projects = allProjectsRef.current;
      if (!renderer || !renderer.isReady() || projects.length === 0) return;

      const layout = carouselLayoutRef.current;
      const count = projects.length;
      const stageCenterX = layout.stageW * 0.5;
      const stageCenterY = layout.stageH * 0.5;
      const showPeeks = showPeekCardsRef.current;
      const minO = showPeeks
        ? Math.min(-2, delta - 2)
        : delta === 0
          ? 0
          : Math.min(0, delta - 1);
      const maxO = showPeeks
        ? Math.max(2, delta + 2)
        : delta === 0
          ? 0
          : Math.max(0, delta + 1);

      const cards: CrtCardDraw[] = [];
      for (let o = minO; o <= maxO; o++) {
        const vSlot = baseVirtual + o;
        const pIdx = ((vSlot % count) + count) % count;
        const proj = projects[pIdx];
        if (!proj) continue;
        const cx = stageCenterX + o * layout.slotStride + trackOffsetPx;
        cards.push({
          id: proj.id,
          centerX: cx,
          centerY: stageCenterY,
          width: layout.cardW,
          height: layout.cardH,
          opacity: 1,
        });
      }

      renderer.render(cards, warp);
    },
    [],
  );

  /**
   * Hardware-accelerated 60-120 FPS WebGL CRT transition (zero SVG filters, zero DOM mutations mid-slide):
   * 1) All boxes curve flat -> convex (cembung)
   * 2) Pure GPU horizontal slide across any number of slots
   * 3) Immediate flatten back to crisp flat rectangle on arrival (zero hold delay)
   */
  const triggerProjectSlide = useCallback(
    (delta: number) => {
      const count = allProjectsRef.current.length;
      if (count <= 1 || delta === 0) return;

      const glAnim = glAnimRef.current;
      // Block interrupts during active bulge/slide, allow seamless chaining during flatten/handoff
      if (glAnim.active && (glAnim.phase === "bulge" || glAnim.phase === "slide")) {
        return;
      }

      handoffTokenRef.current += 1;
      const isInterruptibleTail =
        glAnim.active &&
        (glAnim.phase === "flatten" || glAnim.phase === "handoff");
      const baseVirtual = isInterruptibleTail
        ? glAnim.targetVirtual
        : virtualIndex;
      const targetVirtual = baseVirtual + delta;

      if (prefersReducedMotion) {
        setVirtualIndex(targetVirtual);
        setEmphasizedVirtual(targetVirtual);
        return;
      }

      const renderer = glRendererRef.current;
      const canvas = glCanvasRef.current;
      const domTrack = domTrackRef.current;

      // Pure-GPU CSS fallback only if WebGL context is unavailable
      if (!renderer || !renderer.isReady() || !canvas || !domTrack) {
        fallbackAnimRef.current?.stop();
        setEmphasizedVirtual(targetVirtual);
        setFallbackSpan(delta);
        const slideAnim = animate(
          trackX,
          -delta * carouselLayoutRef.current.slotStride,
          {
            duration: Math.min(0.75, 0.48 + (Math.abs(delta) - 1) * 0.11),
            ease: [0.22, 1, 0.36, 1],
          },
        );
        fallbackAnimRef.current = slideAnim;
        slideAnim.then(() => {
          pendingCanvasHideRef.current = true;
          setVirtualIndex(targetVirtual);
          setGlCommitTick((c) => c + 1);
        });
        return;
      }

      if (glAnim.rafId !== null) {
        window.cancelAnimationFrame(glAnim.rafId);
        glAnim.rafId = null;
      }

      const layout = carouselLayoutRef.current;
      renderer.resize(
        layout.stageW,
        layout.stageH,
        window.devicePixelRatio || 1,
      );

      const startWarp =
        glAnim.active && glAnim.phase === "flatten" ? glAnim.currentWarp : 0;

      glAnim.active = true;
      glAnim.phase = "bulge";
      glAnim.phaseStart = performance.now();
      glAnim.baseVirtual = baseVirtual;
      glAnim.targetVirtual = targetVirtual;
      glAnim.delta = delta;
      glAnim.startWarp = startWarp;
      glAnim.currentWarp = startWarp;
      glAnim.currentTrackX = 0;
      glAnim.slideDurationMs = Math.min(800, 500 + (Math.abs(delta) - 1) * 115);
      glAnim.handoffReady = false;

      // Highlight target project shortcut tab immediately
      setEmphasizedVirtual(targetVirtual);

      // Paint initial WebGL frame synchronously BEFORE hiding DOM track for zero-blink swap
      drawGlScene(baseVirtual, 0, startWarp, delta);
      canvas.style.opacity = "1";
      domTrack.style.opacity = "0";
      domTrack.style.pointerEvents = "none";

      const BULGE_MS = Math.max(110, Math.round((1 - startWarp) * 220));
      const FLATTEN_MS = 300;

      const tick = (now: number) => {
        if (!glAnim.active) return;
        const liveLayout = carouselLayoutRef.current;

        if (glAnim.phase === "bulge") {
          const t = Math.min(1, (now - glAnim.phaseStart) / BULGE_MS);
          const eased = 1 - Math.pow(1 - t, 3);
          glAnim.currentWarp = glAnim.startWarp + (1 - glAnim.startWarp) * eased;
          drawGlScene(glAnim.baseVirtual, 0, glAnim.currentWarp, glAnim.delta);
          if (t >= 1) {
            glAnim.currentWarp = 1;
            glAnim.phase = "slide";
            glAnim.phaseStart = now;
          }
        } else if (glAnim.phase === "slide") {
          const t = Math.min(1, (now - glAnim.phaseStart) / glAnim.slideDurationMs);
          // Smooth zero-velocity-endpoint easeInOutCubic eliminates start/stop jerks
          const eased =
            t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          glAnim.currentTrackX = -glAnim.delta * liveLayout.slotStride * eased;
          drawGlScene(glAnim.baseVirtual, glAnim.currentTrackX, 1, glAnim.delta);
          if (t >= 1) {
            glAnim.currentTrackX = -glAnim.delta * liveLayout.slotStride;
            glAnim.phase = "flatten";
            glAnim.phaseStart = now;
          }
        } else if (glAnim.phase === "flatten") {
          const t = Math.min(1, (now - glAnim.phaseStart) / FLATTEN_MS);
          const eased = 1 - Math.pow(1 - t, 3);
          glAnim.currentWarp = 1 - eased;
          drawGlScene(
            glAnim.baseVirtual,
            glAnim.currentTrackX,
            glAnim.currentWarp,
            glAnim.delta,
          );
          if (t >= 1) {
            glAnim.currentWarp = 0;
            glAnim.phase = "handoff";
            glAnim.phaseStart = now;
            glAnim.handoffReady = false;
            pendingCanvasHideRef.current = true;
            setVirtualIndex(glAnim.targetVirtual);
            setGlCommitTick((c) => c + 1);
          }
        } else if (glAnim.phase === "handoff") {
          if (glAnim.handoffReady || now - glAnim.phaseStart > 450) {
            glAnim.active = false;
            glAnim.phase = "idle";
            glAnim.rafId = null;
            if (glCanvasRef.current) {
              glCanvasRef.current.style.opacity = "0";
            }
            return;
          }
          // Keep drawing resting flat WebGL frame on each tick (preserveDrawingBuffer: false) until DOM <img> decodes
          drawGlScene(glAnim.targetVirtual, 0, 0, 0);
        }

        glAnim.rafId = window.requestAnimationFrame(tick);
      };

      glAnim.rafId = window.requestAnimationFrame(tick);
    },
    [virtualIndex, prefersReducedMotion, trackX, drawGlScene],
  );

  const handleSelectProjectOffset = useCallback(
    (offset: number) => {
      const count = allProjectsRef.current.length;
      if (count === 0) return;
      setStep((prev) => (prev < 4 ? 4 : prev));
      if (count <= 1 || offset === 0) return;
      triggerProjectSlide(offset);
    },
    [triggerProjectSlide],
  );

  const activeDomOffsets = useMemo(() => {
    if (projectCount <= 1) return [0];
    if (fallbackSpan === 0) return [...REST_OFFSETS];
    const minO = Math.min(-2, fallbackSpan - 2);
    const maxO = Math.max(2, fallbackSpan + 2);
    const list: number[] = [];
    for (let o = minO; o <= maxO; o++) {
      list.push(o);
    }
    return list;
  }, [projectCount, fallbackSpan]);

  const handlePrev = () => {
    triggerProjectSlide(-1);
  };

  const handleNext = () => {
    triggerProjectSlide(1);
  };

  const handleOpenProject = (project: NormalizedProject) => {
    if (project.isDbProject) {
      navigate(`/project/${project.id}`);
      return;
    }
    if (project.link && project.link !== "#") {
      window.open(project.link, "_blank", "noopener,noreferrer");
    }
  };

  const sectionTitleText = lang === "id" ? "PROYEK SAYA" : "MY PROJECTS";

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
  }, [sectionTitleText, heroFontPx, dockDxMV, dockDyMV, dockScaleMV]);

  useEffect(() => {
    if (step !== 1) return;
    const checkDocked = (latest: number) => {
      if (dockEffortRef.current >= TOTAL_DOCK_EFFORT && latest >= 0.996) {
        scrollAccumRef.current = 0;
        lastStepTimeRef.current = Date.now() + 180;
        setStep(2);
      }
    };
    checkDocked(smoothDock.get());
    return smoothDock.on("change", checkDocked);
  }, [step, smoothDock]);

  if (step === 1) hadCenterIntroRef.current = true;
  if (step === 0) {
    hadCenterIntroRef.current = false;
    if (dockEffortRef.current !== 0) {
      dockEffortRef.current = 0;
      dockMV.jump(0);
    }
  }
  if (step >= 2 && dockEffortRef.current !== TOTAL_DOCK_EFFORT) {
    dockEffortRef.current = TOTAL_DOCK_EFFORT;
    dockMV.jump(1);
  }

  const heroPhase: "hidden" | "center" | "docked" =
    step === 1
      ? "center"
      : step >= 2 && hadCenterIntroRef.current
        ? "docked"
        : "hidden";
  const showHeroOverlay = !prefersReducedMotion && !skipIntro;
  const showDockedTitle = Boolean(prefersReducedMotion) || step >= 2;
  const showCategoryBar = Boolean(prefersReducedMotion) || step >= 3;
  const showCenterCard = Boolean(prefersReducedMotion) || step >= 4;
  const showPeekCards = Boolean(prefersReducedMotion) || step >= 5;
  showPeekCardsRef.current = showPeekCards;

  return (
    <section
      ref={sectionRef}
      id="my-projects"
      tabIndex={-1}
      aria-label={lang === "id" ? "Proyek Saya" : "My Projects"}
      onClick={(e) => {
        if (isFrozen && step < MAX_STEP) {
          if (
            e.target instanceof Element &&
            e.target.closest("button, a, [role='button']")
          ) {
            return;
          }
          if (step === 1) {
            dockEffortRef.current = TOTAL_DOCK_EFFORT;
            dockMV.set(1);
            return;
          }
          advanceStep(999);
        }
      }}
      onKeyDown={(e) => {
        if (!showCenterCard) return;
        if (e.key === "ArrowLeft") handlePrev();
        if (e.key === "ArrowRight") handleNext();
      }}
      className={cn(
        "relative z-30 min-h-screen min-h-[640px] flex flex-col justify-between overflow-hidden pt-12 pb-5 sm:pt-14 sm:pb-7 transition-colors duration-300",
        isSectionLight
          ? "bg-white text-slate-950"
          : "bg-[#08090c] text-white",
      )}
    >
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
        <Section6HeroTitleIntro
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
              duration: hadCenterIntroRef.current ? 0 : 0.25,
              ease: "easeOut",
            }}
            className="inline-block will-change-transform"
          >
            {sectionTitleText}
          </motion.span>
        </span>
      </div>

      {/* Subtle ambient glow fading in with Step 3 centerpiece so Step 0 stays exact seamless white/dark */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ opacity: showCenterCard ? 1 : 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className={cn(
          "pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 mx-auto h-[380px] w-[70%] rounded-full blur-[120px]",
          isSectionLight ? "bg-blue-500/8" : "bg-blue-600/12",
        )}
      />

      <div className="relative z-10 flex w-full min-h-0 flex-1 flex-col">
        {/* Step 3: Single-Row Infinite-Loop 5-Project Shortcut Bar (active project centered) */}
        <motion.div
          initial={false}
          animate={{
            opacity: showCategoryBar ? 1 : 0,
            y: showCategoryBar ? 0 : 18,
          }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            "mx-auto mt-4 sm:mt-5 mb-2.5 sm:mb-3 w-full max-w-7xl px-6 sm:px-10 md:px-14",
            !showCategoryBar && "pointer-events-none",
          )}
        >
          <div className="pb-2.5">
            {allProjects.length > 0 && (() => {
              const count = allProjects.length;
              const renderTabSlot = (offset: number) => {
                const slotIdx =
                  (((emphasizedVirtual + offset) % count) + count) % count;
                const project = allProjects[slotIdx];
                if (!project) return null;
                const isSelected = offset === 0;
                const isOuter = Math.abs(offset) === 2;
                return (
                  <button
                    key={`tab-slot-${offset}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleSelectProjectOffset(offset)}
                    className={cn(
                      "relative py-1 leading-snug text-center whitespace-nowrap transition-opacity duration-200 cursor-pointer",
                      isOuter ? "hidden md:inline-grid" : "inline-grid",
                      isSelected
                        ? "shrink-0 text-[11px] sm:text-[12px] opacity-100"
                        : "min-w-0 text-[10px] sm:text-[11px] opacity-50 hover:opacity-80",
                      isSectionLight ? "text-slate-950" : "text-white",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="invisible col-start-1 row-start-1 font-bold"
                    >
                      {project.shortTitle}
                    </span>
                    <span
                      className={cn(
                        "col-start-1 row-start-1 truncate",
                        isSelected
                          ? "font-bold max-w-[44vw] md:max-w-none"
                          : "font-normal max-w-[24vw] md:max-w-full",
                      )}
                    >
                      {project.shortTitle}
                    </span>
                  </button>
                );
              };

              if (count === 1) {
                return (
                  <div
                    role="tablist"
                    aria-label={
                      lang === "id"
                        ? "Navigasi daftar proyek"
                        : "Project shortcuts"
                    }
                    className="flex items-center justify-center"
                  >
                    {renderTabSlot(0)}
                  </div>
                );
              }

              return (
                <div
                  role="tablist"
                  aria-label={
                    lang === "id"
                      ? "Navigasi daftar proyek"
                      : "Project shortcuts"
                  }
                  className="flex w-full items-center gap-3 sm:gap-5 overflow-hidden"
                >
                  <div className="flex min-w-0 flex-1 items-center justify-end gap-3 sm:gap-5 overflow-hidden">
                    {renderTabSlot(-2)}
                    {renderTabSlot(-1)}
                  </div>
                  {renderTabSlot(0)}
                  <div className="flex min-w-0 flex-1 items-center justify-start gap-3 sm:gap-5 overflow-hidden">
                    {renderTabSlot(1)}
                    {renderTabSlot(2)}
                  </div>
                </div>
              );
            })()}
          </div>
        </motion.div>

        {/* Wide Equal-Height Flat <-> Convex CRT Sliding Track Carousel */}
        {loading && allProjects.length === 0 ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="size-10 rounded-full border-4 border-blue-500/20 border-t-blue-500 animate-spin" />
          </div>
        ) : activeProject ? (
          <div
            ref={stageRef}
            onPointerDown={(e) => {
              swipeStartRef.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerUp={(e) => {
              const start = swipeStartRef.current;
              swipeStartRef.current = null;
              if (!start) return;
              const dx = e.clientX - start.x;
              const dy = e.clientY - start.y;
              if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                if (dx < 0) handleNext();
                else handlePrev();
              }
            }}
            onPointerCancel={() => {
              swipeStartRef.current = null;
            }}
            className="relative flex w-full min-h-0 flex-1 items-center justify-center overflow-hidden"
          >
            {/* Hardware-accelerated WebGL CRT canvas active exclusively during transitions */}
            <canvas
              ref={glCanvasRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 h-full w-full opacity-0"
            />

            {/* Crisp resting DOM track (zero SVG filters, hover-only overlays) */}
            <motion.div
              ref={domTrackRef}
              style={{
                x: trackX,
                width: carouselLayout.cardW,
                height: carouselLayout.cardH,
              }}
              className="relative z-10 shrink-0 will-change-transform"
            >
              {activeDomOffsets.map(
                (offset) => {
                  const count = allProjects.length;
                  const virtualSlot = virtualIndex + offset;
                  const projectIdx = ((virtualSlot % count) + count) % count;
                  const slotProject = allProjects[projectIdx];
                  if (!slotProject) return null;

                  const visible =
                    offset === 0
                      ? showCenterCard
                      : showPeekCards ||
                        (fallbackSpan !== 0 &&
                          showCenterCard &&
                          offset === fallbackSpan);

                  return (
                    <ShowcaseProjectCard
                      key={virtualSlot}
                      project={slotProject}
                      offset={offset}
                      visible={visible}
                      widthPx={carouselLayout.cardW}
                      heightPx={carouselLayout.cardH}
                      leftPx={offset * carouselLayout.slotStride}
                      lang={lang}
                      isSectionLight={isSectionLight}
                      broken={Boolean(brokenImages[slotProject.id])}
                      onVideoRef={handleAttachVideo}
                      onImageError={() =>
                        setBrokenImages((prev) => ({
                          ...prev,
                          [slotProject.id]: true,
                        }))
                      }
                      onClick={() => {
                        if (offset === 0) {
                          if (
                            !glAnimRef.current.active ||
                            glAnimRef.current.phase === "handoff"
                          ) {
                            handleOpenProject(slotProject);
                          }
                          return;
                        }
                        if (offset === -1) {
                          handlePrev();
                          return;
                        }
                        if (offset === 1) {
                          handleNext();
                        }
                      }}
                    />
                  );
                },
              )}
            </motion.div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
