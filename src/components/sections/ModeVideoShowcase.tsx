import { useSectionPreload } from "../../hooks/useSectionPreload";
import { useSectionActivity } from "../../hooks/useSectionActivity";
import mobileVideo from "../../assets/landing/hero/mode-mobile.webm";
import videoPoster from "../../assets/landing/hero/mode-poster.webp";
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowDownRight, Linkedin, Instagram, Youtube, Github, FileText } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useLenis } from "lenis/react";
import { DEFAULT_LANDING_CONTENT, Bilingual, type SiteSettings } from "../../types/siteSettings";
import { cn } from "../../lib/utils";
import { isVideoMediaUrl } from "../../lib/mediaTypes";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import { PortfolioVideo } from "../ui/creative-ledger/PortfolioVideo";
import { Tooltip } from "../ui/Tooltip";

interface ModeVideoShowcaseProps {
  settings: SiteSettings;
  skipIntro?: boolean;
  prepareEarly?: boolean;
  subscribeIntroStart?: (listener: () => void) => () => void;
  isDark?: boolean;
  lang?: "en" | "id";
}

const pick = (value: Bilingual, fallback: Bilingual, lang: "en" | "id") =>
  value[lang]?.trim() || fallback[lang];

const isExternalHref = (href: string) => /^(https?:)?\/\//i.test(href) || /^mailto:|^tel:/i.test(href);

// Steps:
// 0: Video plays cleanly without overlay
// 1: 50% theme-adaptive overlay box fades in
// 2: "TENTANG SAYA" appears (top-left)
// 3: 3-line quote rises line by line from below (bottom-left)
// 4: 3-line quote shifts right & vertical left accent line draws top-to-bottom
// 5: "Lihat Selengkapnya ->" button appears (bottom-right, still frozen)
// 6 (MAX_STEP): After one more ~2x scroll, page scroll unlocks to Section 3
const MAX_STEP = 6;
const CTA_DRAG_THRESHOLD = 0.72;

function ShowcaseBackgroundVideo({
  sectionRef,
  source,
  poster,
  shouldLoadVideo,
  compact,
  introPrepareEarly,
  bundled,
  onError,
}: {
  sectionRef: React.RefObject<HTMLElement | null>;
  source: string;
  poster: string | undefined;
  shouldLoadVideo: boolean;
  compact: boolean;
  introPrepareEarly: boolean;
  bundled: boolean;
  onError: () => void;
}) {
  const player = useRef<HTMLVideoElement>(null);
  const visible = useSectionActivity(sectionRef);

  useEffect(() => {
    const video = player.current;
    if (!video) return;
    if (!shouldLoadVideo) {
      video.pause();
      return;
    }
    if (visible) void video.play().catch(() => { /* Keep the poster when autoplay is blocked. */ });
    else video.pause();
  }, [visible, source, shouldLoadVideo]);

  return (
    <PortfolioVideo
      ref={player}
      src={shouldLoadVideo ? source : undefined}
      active={Boolean(shouldLoadVideo && visible)}
      poster={poster}
      onError={onError}
      loop
      muted
      playsInline
      preload={shouldLoadVideo ? (introPrepareEarly && bundled ? "auto" : "metadata") : "none"}
      className={cn(
        "w-full h-full object-cover object-center",
        compact && "max-md:[transform:translateZ(0)] max-md:[backface-visibility:hidden]",
      )}
    />
  );
}

export function ModeVideoShowcase({
  settings,
  isDark = true,
  lang = "id",
  skipIntro = false,
  prepareEarly = false,
  subscribeIntroStart,
}: ModeVideoShowcaseProps) {
  const [introPrepareEarly, setIntroPrepareEarly] = useState(prepareEarly);
  useEffect(() => {
    if (prepareEarly) {
      setIntroPrepareEarly(true);
      return;
    }
    if (!subscribeIntroStart) return;
    return subscribeIntroStart(() => setIntroPrepareEarly(true));
  }, [prepareEarly, subscribeIntroStart]);
  const navigate = useNavigate();
  const [step, setStep] = useState<number>(() => {
    if (skipIntro) return MAX_STEP;
    if (typeof window !== "undefined") {
      const targetIdentityY = window.innerHeight * 1.45;
      if (
        window.scrollY > targetIdentityY ||
        (window.location.hash &&
          window.location.hash !== "#hero" &&
          window.location.hash !== "#mode-showcase")
      ) {
        return MAX_STEP;
      }
    }
    return 0;
  });

  const [isFrozen, setIsFrozen] = useState(false);
  const [ctaDragWidth, setCtaDragWidth] = useState<number | null>(null);
  const [isCtaDragging, setIsCtaDragging] = useState(false);
  const showcase = settings.landing_content.showcase;
  const d = DEFAULT_LANDING_CONTENT.showcase;
  const anchorRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const scrollAccumRef = useRef<number>(0);
  const lastStepTimeRef = useRef<number>(0);
  const touchStartYRef = useRef<number | null>(null);
  const touchOnInteractiveRef = useRef(false);
  const isSnappingRef = useRef(false);
  const isFrozenRef = useRef(false);
  isFrozenRef.current = isFrozen;
  const ctaDragStartXRef = useRef<number | null>(null);
  const ctaDragStartWidthRef = useRef(0);
  const ctaDragMaxWidthRef = useRef(0);
  const ctaActivatedRef = useRef(false);
  const ctaPointerTypeRef = useRef<string | null>(null);
  const ctaGestureMovedRef = useRef(false);
  const dragEvents = useRef<AbortController | null>(null);
  useEffect(() => () => dragEvents.current?.abort(), []);
  const lenis = useLenis();

  const reduceMotion = useReducedMotion();
  const [saveData] = useState(() => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
  const nearVideo = useSectionPreload(sectionRef, 0.15);
  // Pick once per visit to avoid restarting the video on rotation or resize.
  const [compact] = useState(() => window.matchMedia("(max-width: 1023px)").matches);
  const [retryOriginal, setRetryOriginal] = useState(false);
  const videoUrl = showcase.video_url?.trim() || d.video_url;
  const bundled = videoUrl === d.video_url;
  const source = bundled && compact && !retryOriginal ? mobileVideo : videoUrl;
  const isVideoSource = bundled || isVideoMediaUrl(source);
  const shouldLoadVideo = nearVideo && !reduceMotion && !saveData;

  const advanceStep = useCallback(
    (delta = 999) => {
      const now = Date.now();
      // Require ~2x deliberate scroll (~220px), plus +50px (270px) to unlock Section 3
      const threshold = step === MAX_STEP - 1 ? 270 : 220;
      const cooldown = 280;

      scrollAccumRef.current += delta;
      if (scrollAccumRef.current < threshold) return;
      if (now - lastStepTimeRef.current < cooldown) return;

      scrollAccumRef.current = 0;
      lastStepTimeRef.current = now;
      setStep((prev) => (prev < MAX_STEP ? prev + 1 : prev));
    },
    [step],
  );

  const getSnapY = useCallback(
    () =>
      anchorRef.current
        ? Math.round(anchorRef.current.getBoundingClientRect().top + window.scrollY)
        : Math.ceil(window.innerHeight),
    [],
  );

  const snapYRef = useRef<number | null>(null);

  useEffect(() => {
    const invalidateSnapY = () => {
      snapYRef.current = null;
    };
    const ro = new ResizeObserver(invalidateSnapY);
    // The zero-height anchor moves with the hero, including mobile toolbar changes.
    const hero = document.getElementById("hero");
    if (hero) ro.observe(hero);
    if (anchorRef.current) ro.observe(anchorRef.current);
    ro.observe(document.documentElement);
    window.addEventListener("resize", invalidateSnapY, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", invalidateSnapY);
    };
  }, []);

  const snapToSection = useCallback(() => {
    if (isSnappingRef.current) return;
    const snapY = snapYRef.current ??= getSnapY();
    if (window.scrollY >= snapY - 2) {
      if (Math.abs(window.scrollY - snapY) > 2) {
        isSnappingRef.current = true;
        try {
          if (lenis) {
            lenis.stop();
            lenis.scrollTo(snapY, { immediate: true, force: true });
            if (!isFrozenRef.current) {
              lenis.start();
            }
          }
          if (Math.abs(window.scrollY - snapY) > 2) {
            window.scrollTo(0, snapY);
          }
        } finally {
          isSnappingRef.current = false;
        }
      }
      isFrozenRef.current = true;
      setIsFrozen(true);
    } else if (window.scrollY < snapY - 40) {
      isFrozenRef.current = false;
      setIsFrozen(false);
    }
  }, [getSnapY, lenis]);

  // Engage freeze cleanly at exact Section 2 top (anchorRef) so Section 3 never leaks on fast overshoots
  useEffect(() => {
    if (skipIntro) {
      setStep(MAX_STEP);
      setIsFrozen(false);
      return;
    }
    if (step >= MAX_STEP) {
      setIsFrozen(false);
      return;
    }

    snapToSection();
    window.addEventListener("scroll", snapToSection, { passive: true });
    return () => {
      window.removeEventListener("scroll", snapToSection);
    };
  }, [step, skipIntro, snapToSection]);

  useLenis(() => {
    if (!skipIntro && step < MAX_STEP) {
      snapToSection();
    }
  }, [skipIntro, step, snapToSection]);

  // Lock page scroll while frozen at Section 2 without toggling root overflow (avoids layout reflow)
  useEffect(() => {
    if (skipIntro || !isFrozen || step >= MAX_STEP) return;

    snapToSection();

    const root = document.documentElement;
    const prevOverscroll = root.style.overscrollBehaviorY;
    root.style.overscrollBehaviorY = "none";
    lenis?.stop();

    const releaseScroll = () => {
      root.style.overscrollBehaviorY = prevOverscroll;
      lenis?.start();
    };

    const unlockAndScrollUp = (upAmount: number) => {
      setIsFrozen(false);
      releaseScroll();
      const target = Math.max(0, window.scrollY - Math.max(80, upAmount));
      if (lenis) {
        lenis.scrollTo(target, { duration: 0.7 });
      } else {
        window.scrollTo({ top: target, behavior: "smooth" });
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.deltaY > 0) {
        advanceStep(e.deltaY);
      } else if (e.deltaY < -12) {
        unlockAndScrollUp(Math.abs(e.deltaY));
      }
    };

    const blockScrollbarDrag = (e: PointerEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest("[data-overlay-scrollbar]")) return;
      e.preventDefault();
      e.stopPropagation();
    };

    const handleTouchStart = (e: TouchEvent) => {
      touchOnInteractiveRef.current =
        e.target instanceof Element && Boolean(e.target.closest("a, button"));
      if (e.touches[0]) {
        touchStartYRef.current = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (touchOnInteractiveRef.current) return;
      e.preventDefault();
      e.stopPropagation();
      if (touchStartYRef.current === null || !e.touches[0]) return;
      const diff = touchStartYRef.current - e.touches[0].clientY;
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
        advanceStep(999);
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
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
    window.addEventListener("pointerdown", blockScrollbarDrag, true);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("hashchange", handleHashChange);

    return () => {
      releaseScroll();
      window.removeEventListener("wheel", handleWheel, { capture: true });
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove, {
        capture: true,
      });
      window.removeEventListener("pointerdown", blockScrollbarDrag, true);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, [isFrozen, step, advanceStep, lenis, skipIntro, snapToSection]);

  const quoteText = pick(showcase.quote, d.quote, lang).replace(/\s+/g, " ").trim();
  const quoteWords = quoteText ? quoteText.split(" ") : [];
  const quoteTextRef = useRef<HTMLDivElement>(null);
  const [wordLineIndexes, setWordLineIndexes] = useState<number[]>([]);
  const labelText = pick(showcase.label, d.label, lang);
  const ctaLabel = pick(showcase.cta_label, d.cta_label, lang);
  const ctaHref = showcase.cta_href?.trim() || d.cta_href;
  const ctaIsExternal = isExternalHref(ctaHref);
  const CtaComp: React.ElementType = ctaIsExternal ? "a" : Link;
  const ctaLinkProps = ctaIsExternal
    ? { href: ctaHref, target: "_blank", rel: "noreferrer" }
    : { to: ctaHref };
  const cvLabel = pick(showcase.cv_label, d.cv_label, lang);
  const socials = useMemo(
    () =>
      [
        { href: settings.resume_url, label: cvLabel, icon: FileText },
        { href: settings.linkedin_url, label: "LinkedIn", icon: Linkedin },
        { href: settings.instagram_url, label: "Instagram", icon: Instagram },
        { href: settings.youtube_url, label: "YouTube", icon: Youtube },
        { href: settings.github_url, label: "GitHub", icon: Github },
      ].filter((s) => !!s.href?.trim()),
    [settings.resume_url, settings.linkedin_url, settings.instagram_url, settings.youtube_url, settings.github_url, cvLabel],
  );
  const showOverlay = step >= 1;
  const showTitle = step >= 2;
  const showLines = step >= 3;
  const showLineAccent = step >= 4;
  const showButton = step >= 5;

  const openCta = useCallback(() => {
    if (ctaIsExternal) {
      window.open(ctaHref, "_blank", "noopener,noreferrer");
    } else {
      navigate(ctaHref);
    }
  }, [ctaHref, ctaIsExternal, navigate]);

  const resetCtaDrag = useCallback(() => {
    ctaDragStartXRef.current = null;
    ctaDragStartWidthRef.current = 0;
    ctaDragMaxWidthRef.current = 0;
    ctaActivatedRef.current = false;
    setIsCtaDragging(false);
    setCtaDragWidth(null);
  }, []);

  const handleCtaPointerDown = (event: React.PointerEvent<HTMLAnchorElement>) => {
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    const parent = event.currentTarget.parentElement;
    if (!parent) return;
    // Do not call preventDefault or capture pointer until horizontal drag starts, so taps click cleanly.
    ctaPointerTypeRef.current = event.pointerType;
    ctaGestureMovedRef.current = false;
    ctaDragStartXRef.current = event.clientX;
    ctaDragStartWidthRef.current = event.currentTarget.getBoundingClientRect().width;
    ctaDragMaxWidthRef.current = parent.getBoundingClientRect().width;
    ctaActivatedRef.current = false;
  };

  const updateCtaDrag = (clientX: number) => {
    if (ctaDragStartXRef.current === null) return;
    const maxDistance = Math.max(1, ctaDragMaxWidthRef.current - ctaDragStartWidthRef.current);
    const displacement = clientX - ctaDragStartXRef.current;
    if (!ctaGestureMovedRef.current && Math.abs(displacement) <= 8) return;
    if (!ctaGestureMovedRef.current) {
      ctaGestureMovedRef.current = true;
      setIsCtaDragging(true);
    }
    const progress = Math.min(1, Math.max(0, displacement / maxDistance));
    setCtaDragWidth(ctaDragStartWidthRef.current + maxDistance * progress);
    if (progress >= CTA_DRAG_THRESHOLD && !ctaActivatedRef.current) {
      ctaActivatedRef.current = true;
      setCtaDragWidth(ctaDragMaxWidthRef.current);
      openCta();
      window.setTimeout(resetCtaDrag, 180);
      window.setTimeout(() => {
        ctaPointerTypeRef.current = null;
        ctaGestureMovedRef.current = false;
      }, 250);
    }
  };

  const finishCtaDrag = (clientX: number) => {
    if (ctaDragStartXRef.current === null) return;
    if (!ctaGestureMovedRef.current) {
      resetCtaDrag();
      return;
    }
    const maxDistance = Math.max(1, ctaDragMaxWidthRef.current - ctaDragStartWidthRef.current);
    const progress = Math.min(1, Math.max(0, (clientX - ctaDragStartXRef.current) / maxDistance));
    const activated = progress >= CTA_DRAG_THRESHOLD;
    if (activated && !ctaActivatedRef.current) {
      ctaActivatedRef.current = true;
      setCtaDragWidth(ctaDragMaxWidthRef.current);
      window.setTimeout(() => {
        resetCtaDrag();
      }, 180);
      openCta();
      window.setTimeout(() => {
        ctaPointerTypeRef.current = null;
        ctaGestureMovedRef.current = false;
      }, 250);
      return;
    }
    resetCtaDrag();
    window.setTimeout(() => {
      ctaPointerTypeRef.current = null;
      ctaGestureMovedRef.current = false;
    }, 250);
  };

  const handleCtaPointerMove = (event: React.PointerEvent<HTMLAnchorElement>) => {
    if (ctaDragStartXRef.current === null) return;
    const displacement = Math.abs(event.clientX - ctaDragStartXRef.current);
    if (displacement > 8 && !event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (ctaGestureMovedRef.current || displacement > 8) {
      event.preventDefault();
    }
    updateCtaDrag(event.clientX);
  };

  const handleCtaPointerUp = (event: React.PointerEvent<HTMLAnchorElement>) => {
    if (ctaDragStartXRef.current === null) return;
    if (ctaGestureMovedRef.current) {
      event.preventDefault();
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    finishCtaDrag(event.clientX);
  };

  const handleCtaMouseDown = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (ctaPointerTypeRef.current !== null) return;
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    const parent = event.currentTarget.parentElement;
    if (!parent) return;
    ctaPointerTypeRef.current = "mouse";
    ctaGestureMovedRef.current = false;
    ctaDragStartXRef.current = event.clientX;
    ctaDragStartWidthRef.current = event.currentTarget.getBoundingClientRect().width;
    ctaDragMaxWidthRef.current = parent.getBoundingClientRect().width;
    ctaActivatedRef.current = false;

    dragEvents.current?.abort();
    const events = new AbortController();
    dragEvents.current = events;
    const handleWindowMouseMove = (moveEvent: MouseEvent) => {
      if (ctaGestureMovedRef.current || Math.abs(moveEvent.clientX - (ctaDragStartXRef.current ?? moveEvent.clientX)) > 8) {
        moveEvent.preventDefault();
      }
      updateCtaDrag(moveEvent.clientX);
    };
    const handleWindowMouseUp = (upEvent: MouseEvent) => {
      if (ctaGestureMovedRef.current) upEvent.preventDefault();
      finishCtaDrag(upEvent.clientX);
      events.abort();
    };
    window.addEventListener("mousemove", handleWindowMouseMove, { passive: false, signal: events.signal });
    window.addEventListener("mouseup", handleWindowMouseUp, { passive: false, signal: events.signal });
  };

  const handleCtaMouseMove = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (ctaPointerTypeRef.current !== "mouse" || ctaDragStartXRef.current === null) return;
    event.preventDefault();
    updateCtaDrag(event.clientX);
  };

  const handleCtaMouseUp = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (ctaPointerTypeRef.current !== "mouse" || ctaDragStartXRef.current === null) return;
    event.preventDefault();
    finishCtaDrag(event.clientX);
  };

  useEffect(() => {
    const container = quoteTextRef.current;
    if (!container || quoteWords.length === 0) return;

    const measureLines = () => {
      const words = Array.from(container.children) as HTMLElement[];
      const lineTops: number[] = [];
      const indexes = words.map((word) => {
        const top = word.offsetTop;
        let lineIndex = lineTops.findIndex((lineTop) => Math.abs(lineTop - top) < 2);
        if (lineIndex === -1) {
          lineTops.push(top);
          lineIndex = lineTops.length - 1;
        }
        return lineIndex;
      });
      setWordLineIndexes(indexes);
    };

    const frame = window.requestAnimationFrame(measureLines);
    const resizeObserver = new ResizeObserver(measureLines);
    resizeObserver.observe(container);
    window.addEventListener("resize", measureLines);
    return () => {
      window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("resize", measureLines);
    };
  }, [quoteText, quoteWords.length]);

  const holdSectionPin = !skipIntro && step < MAX_STEP;

  const handleVideoError = useCallback(() => {
    if (source === mobileVideo) setRetryOriginal(true);
  }, [source]);

  const backgroundMedia = useMemo(() => {
    if (isVideoSource) {
      return (
        <ShowcaseBackgroundVideo
          sectionRef={sectionRef}
          source={source}
          poster={nearVideo && (bundled || !shouldLoadVideo) ? videoPoster : undefined}
          shouldLoadVideo={Boolean(shouldLoadVideo)}
          compact={Boolean(compact)}
          introPrepareEarly={introPrepareEarly}
          bundled={bundled}
          onError={handleVideoError}
        />
      );
    }
    return (
      <AssetImage
        defer
        src={source}
        alt=""
        className="w-full h-full object-cover object-center"
      />
    );
  }, [isVideoSource, shouldLoadVideo, source, compact, nearVideo, bundled, introPrepareEarly, handleVideoError]);

  return (
    <>
    <div ref={anchorRef} data-mode-showcase-anchor="true" aria-hidden="true" className="pointer-events-none h-0 w-full" />
    <section
      ref={sectionRef}
      id="mode-showcase"
      onClick={() => {
        if (isFrozen && step < MAX_STEP) advanceStep(999);
      }}
      className={cn(
        "h-dvh md:h-screen min-h-[640px] w-full overflow-hidden bg-background shadow-[0_-24px_60px_rgba(0,0,0,0.28)] select-none",
        holdSectionPin ? "sticky top-0 z-30" : "relative z-10",
      )}
    >
      {/* Full-Screen Media */}
      {backgroundMedia}

      {/* Step 1: 50% Theme-Adaptive Overlay Box (scroll-triggered) */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: showOverlay ? 1 : 0 }}
        transition={{ duration: 1.15, ease: "easeOut" }}
        className={cn(
          "pointer-events-none absolute inset-0 z-[1] transition-colors duration-500",
          isDark ? "bg-slate-950/50" : "bg-white/50",
        )}
      />

      <div className="showcase-title-position grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[1rem] gap-x-4 sm:grid-rows-[1.25rem]">
        <motion.h2
          initial={{ opacity: 0, y: -8 }}
          animate={{
            opacity: showTitle ? 1 : 0,
            y: showTitle ? 0 : -8,
          }}
          transition={{ duration: 1.0, ease: "easeOut" }}
          className={cn(
            "showcase-title-text",
            isDark ? "text-white/85" : "text-slate-900/85",
          )}
        >
          {labelText}
        </motion.h2>
        {/* Center the first mobile icon on the title line. */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{
            opacity: showTitle ? 1 : 0,
            y: showTitle ? 0 : -8,
            pointerEvents: showTitle ? "auto" : "none",
          }}
          transition={{ duration: 1.0, ease: "easeOut" }}
          className="-mt-2.5 flex flex-col items-end gap-2 self-start sm:mt-0 sm:flex-row sm:items-center sm:gap-2.5 sm:self-center"
        >
          {socials.map((social) => (
            <Tooltip key={social.label} label={social.label} side="bottom">
              <a
                href={social.href}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={social.label}
                data-glow-theme={isDark ? "dark" : "light"}
                className={cn(
                  "glow-border-control group relative inline-flex items-center justify-center size-9 sm:size-10 rounded-full border bg-transparent transition-all duration-300",
                  isDark
                    ? "border-white/75 text-white"
                    : "border-slate-900/75 text-slate-900",
                )}
              >
                <span aria-hidden="true" className="glow-border-stroke" />
                <social.icon className="relative z-10 size-4" />
              </a>
            </Tooltip>
          ))}
        </motion.div>
      </div>

      {/* Editorial Foreground Content */}
      <div className="absolute inset-0 z-10 max-w-7xl mx-auto px-6 sm:px-10 md:px-14 py-10 sm:py-12 flex flex-col justify-end pointer-events-none">
        {/* Bottom Row: Left 3-line quote + vertical accent line, Right CTA button */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          {/* Step 3 & 4: Bottom-Left 3-line text + vertical accent bar */}
          <div className="relative w-[calc(95vw-3rem)] max-w-none overflow-hidden sm:w-full sm:max-w-xl">
            <motion.span
              initial={{ scaleY: 0, opacity: 0 }}
              animate={{
                scaleY: showLineAccent ? 1 : 0,
                opacity: showLineAccent ? 1 : 0,
              }}
              transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: "top center" }}
              className={cn(
                "absolute left-0 top-1 bottom-1 w-[2px] rounded-full",
                isDark ? "bg-white/90" : "bg-slate-900/90",
              )}
            />

            <motion.div
              animate={{ x: showLineAccent ? 18 : 0 }}
              transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "font-sans text-base sm:text-xl md:text-2xl font-normal leading-snug tracking-tight",
                isDark ? "text-white" : "text-slate-900",
              )}
            >
              <div ref={quoteTextRef} className="w-full">
                {quoteWords.map((word, idx) => (
                  <React.Fragment key={`${word}-${idx}`}>
                    <span className="inline-block overflow-hidden align-bottom whitespace-nowrap">
                      <motion.span
                        initial={{ y: "100%", opacity: 0 }}
                        animate={{
                          y: showLines ? "0%" : "100%",
                          opacity: showLines ? 1 : 0,
                        }}
                        transition={{
                          duration: 1.05,
                          delay: showLines ? (wordLineIndexes[idx] ?? 0) * 0.24 : 0,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="inline-block"
                      >
                        {word}
                      </motion.span>
                    </span>
                    {idx < quoteWords.length - 1 ? " " : ""}
                  </React.Fragment>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Step 5: Mobile drag-to-open CTA, desktop click CTA */}
          <div className="pointer-events-auto w-full self-start shrink-0 md:w-auto md:self-end">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{
                opacity: showButton ? 1 : 0,
                y: showButton ? 0 : 12,
                pointerEvents: showButton ? "auto" : "none",
              }}
              transition={{ duration: 1.0, ease: "easeOut" }}
              className="w-full md:w-auto"
            >
              <CtaComp
                {...ctaLinkProps}
                onPointerDown={handleCtaPointerDown}
                onPointerMove={handleCtaPointerMove}
                onPointerUp={handleCtaPointerUp}
                onPointerCancel={resetCtaDrag}
                onMouseDown={handleCtaMouseDown}
                onMouseMove={handleCtaMouseMove}
                onMouseUp={handleCtaMouseUp}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  if (ctaGestureMovedRef.current) {
                    e.preventDefault();
                  }
                }}
                data-glow-theme={isDark ? "dark" : "light"}
                style={ctaDragWidth === null ? undefined : { width: `${ctaDragWidth}px` }}
                className={cn(
                  "glow-border-control mobile-live-glow group relative inline-flex w-auto items-center justify-between gap-2.5 px-5 py-2.5 rounded-full border bg-transparent text-xs sm:text-sm font-medium italic transition-[width,background-color,border-color] duration-200",
                  isCtaDragging && "touch-none",
                  isDark
                    ? "border-white/75 text-white"
                    : "border-slate-900/75 text-slate-900",
                )}
              >
                <span aria-hidden="true" className="glow-border-stroke" />

                <span className="relative z-10">
                  {ctaLabel}
                </span>
                <ArrowDownRight aria-hidden="true" className="relative z-10 size-4 not-italic motion-safe:transition-transform motion-safe:duration-160 motion-safe:group-hover:translate-x-[3px] motion-safe:group-hover:translate-y-[3px]" />
              </CtaComp>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
    </>
  );
}
