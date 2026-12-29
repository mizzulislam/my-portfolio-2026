import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowDown } from "lucide-react";
import { useLenis } from "lenis/react";
import { InteractiveGrid } from "../ui";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import { SectionProps } from "../../types";
import { cn } from "../../lib/utils";
import { lockPageScroll } from "../../lib/pageScrollLock";
import { useSectionActivity } from "../../hooks/useSectionActivity";
import { isMusicControl } from "../../hooks/usePortfolioMusic";
import { DEFAULT_LANDING_CONTENT, Bilingual } from "../../types/siteSettings";

interface HeroProps extends SectionProps {
  hero: typeof DEFAULT_LANDING_CONTENT.hero;
  skipIntro?: boolean;
  onIntroStart?: () => void;
  onScrollStart?: () => void;
  onIntroProgress?: (progress: number) => void;
  lang?: "en" | "id";
  mode?: "analyst" | "creator";
  setMode?: (mode: "analyst" | "creator") => void;
}

const pick = (value: Bilingual, fallback: Bilingual, lang: "en" | "id") =>
  value[lang]?.trim() || fallback[lang];

const modeButton = "min-h-11 font-bold text-muted-foreground hover:text-foreground aria-pressed:text-foreground transition-colors cursor-pointer whitespace-nowrap";

const HERO_SCROLL_CONFIG = {
  desktop: {
    pauseThreshold: 560,
    letterThreshold: 65,
    stepThreshold: 380,
    letterCooldown: 75,
    stepCooldown: 240,
    touchMultiplier: 2.2,
  },
  mobile: {
    pauseThreshold: 240,
    letterThreshold: 30,
    stepThreshold: 160,
    letterCooldown: 45,
    stepCooldown: 135,
    touchMultiplier: 2.8,
  },
} as const;

function getHeroScrollConfig() {
  const isMobile = typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
  return isMobile ? HERO_SCROLL_CONFIG.mobile : HERO_SCROLL_CONFIG.desktop;
}

export function Hero({
  hero,
  isDark,
  lang = "id",
  mode = "analyst",
  setMode,
  skipIntro = false,
  onIntroStart,
  onScrollStart,
  onIntroProgress,
}: HeroProps) {
  const d = DEFAULT_LANDING_CONTENT.hero;
  const introText = pick(hero.intro, d.intro, lang);
  const presentsText = pick(hero.presents, d.presents, lang);
  const modeFatLabel = pick(hero.mode_fat_label, d.mode_fat_label, lang);
  const modeSeniLabel = pick(hero.mode_seni_label, d.mode_seni_label, lang);
  const scrollHint = pick(hero.scroll_hint, d.scroll_hint, lang);
  const backdropUrl = hero.backdrop_url?.trim() || d.backdrop_url;
  const words = introText.split(/\s+/).filter(Boolean);

  const portfolioWord = pick(hero.title, d.title, lang).toUpperCase();
  const portfolioLetters = portfolioWord.split("");
  // Steps:
  // 0..(words-1): Greeting words fade in one by one
  // shrinkStep: Greeting shrinks directly into its final Row 1 slot
  // 6..(5 + letters.length): "PORTOFOLIO" fades in letter by letter
  // 6 + letters.length: "|" divider fades in
  // 7 + letters.length: "Mode FAT" slides in from right to left
  // 8 + letters.length: "Mode Seni" slides in from left to right
  // 9 + letters.length (maxStep): Floating Scroll Down button appears
  const shrinkStep = Math.max(1, words.length);
  const dividerStep = shrinkStep + portfolioLetters.length + 1;
  const modeFatStep = shrinkStep + portfolioLetters.length + 2;
  const modeSeniStep = shrinkStep + portfolioLetters.length + 3;
  const maxStep = shrinkStep + portfolioLetters.length + 4;

  const [step, setStep] = useState<number>(() => {
    if (skipIntro) return maxStep;
    if (typeof window !== "undefined") {
      if (
        mode === "creator" ||
        window.scrollY > 40 ||
        (window.location.hash && window.location.hash !== "#hero")
      ) {
        return maxStep;
      }
    }
    return 0;
  });

  useEffect(() => {
    if (mode === "creator" && step < maxStep) {
      setStep(maxStep);
    }
  }, [mode, step, maxStep]);
  const [kickerIndex, setKickerIndex] = useState<0 | 1>(0);
  const scrollAccumRef = useRef<number>(0);
  const lastStepTimeRef = useRef<number>(0);
  const touchStartYRef = useRef<number | null>(null);
  const touchScrolledRef = useRef(false);
  const lenis = useLenis();
  const heroArea = useRef<HTMLDivElement>(null);
  const visible = useSectionActivity(heroArea);
  const inIntro = step > 0 && step < maxStep && !skipIntro;
  useEffect(() => {
    if (inIntro) onIntroStart?.();
  }, [inIntro, onIntroStart]);
  useEffect(() => {
    const progress = step <= 0 ? 0 : (step - 1) / Math.max(1, maxStep - 1);
    onIntroProgress?.(Math.max(0, Math.min(1, progress)));
  }, [step, maxStep, onIntroProgress]);

  // Safety check in case browser restores scroll position asynchronously after mount
  useEffect(() => {
    const syncRestoredScroll = () => {
      if (window.scrollY > 40) {
        setStep(maxStep);
      }
    };
    if (step >= maxStep) return;
    const timer = window.setTimeout(syncRestoredScroll, 80);
    window.addEventListener("scroll", syncRestoredScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", syncRestoredScroll);
    };
  }, [step, maxStep]);

  const advanceStep = useCallback(
    (delta = 999) => {
      const now = Date.now();
      const scrollConfig = getHeroScrollConfig();
      const isBeforePortfolio = step === shrinkStep;
      const isAfterPortfolio = step === dividerStep - 1;
      const isLetterPhase = step > shrinkStep && step < dividerStep - 1;

      const threshold =
        isBeforePortfolio || isAfterPortfolio
          ? scrollConfig.pauseThreshold
          : isLetterPhase
            ? scrollConfig.letterThreshold
            : scrollConfig.stepThreshold;
      const cooldown = isLetterPhase
        ? scrollConfig.letterCooldown
        : scrollConfig.stepCooldown;

      scrollAccumRef.current += delta;
      if (scrollAccumRef.current < threshold) return;
      if (now - lastStepTimeRef.current < cooldown) return;

      scrollAccumRef.current = 0;
      lastStepTimeRef.current = now;
      setStep((prev) => (prev < maxStep ? prev + 1 : prev));
    },
    [step, shrinkStep, dividerStep, maxStep],
  );

  // Alternate Row 1 text every 3.5s once greeting has shrunk (FAT mode only)
  useEffect(() => {
    if (!visible || step < shrinkStep || mode === "creator") return;
    const timer = window.setInterval(() => {
      setKickerIndex((prev) => (prev === 0 ? 1 : 0));
    }, 3500);
    return () => window.clearInterval(timer);
  }, [step, shrinkStep, visible, mode]);

  // Lock page scroll completely while Hero sequence hasn't reached maxStep
  // Prevents trackpad sub-pixel inertia (0 < deltaY <= 2) from leaking to Lenis/native scroll
  useEffect(() => {
    if (skipIntro) {
      setStep(maxStep);
      return;
    }
    if (step >= maxStep) return;
    const releaseScroll = lockPageScroll();

    const handleWheel = (e: WheelEvent) => {
      if (isMusicControl(e)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.deltaY > 0) {
        onScrollStart?.();
        advanceStep(e.deltaY);
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      touchScrolledRef.current = false;
      if (e.touches[0]) {
        touchStartYRef.current = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (isMusicControl(e)) return;
      e.preventDefault();
      e.stopPropagation();
      if (touchStartYRef.current === null || !e.touches[0]) return;
      const diff = touchStartYRef.current - e.touches[0].clientY;
      if (diff > 2) {
        touchScrolledRef.current = true;
        onScrollStart?.();
        touchStartYRef.current = e.touches[0].clientY;
        advanceStep(diff * getHeroScrollConfig().touchMultiplier);
      }
    };

    const handleTouchEnd = () => {
      if (!touchScrolledRef.current) return;
      touchScrolledRef.current = false;
      onScrollStart?.();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isMusicControl(e)) return;
      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        onScrollStart?.();
        advanceStep(999);
      }
    };

    const handleHashChange = () => {
      setStep(maxStep);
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
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("hashchange", handleHashChange);

    return () => {
      releaseScroll();
      window.removeEventListener("wheel", handleWheel, { capture: true });
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove, {
        capture: true,
      });
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, [step, maxStep, advanceStep, skipIntro, onScrollStart]);

  const visibleWordCount = Math.min(step + 1, words.length);
  const isShrunk = step >= shrinkStep;
  const visibleLetterCount = Math.max(0, step - shrinkStep);
  const showPortfolio = visibleLetterCount > 0;
  const showDivider = step >= dividerStep;
  const showModeFat = step >= modeFatStep;
  const showModeSeni = step >= modeSeniStep;
  const showScrollBtn = step >= maxStep;

  return (
    <>
    {/* The sticky hero stays geometrically in view under the other sections.
        Observe its original, non-sticky footprint instead. */}
    <div ref={heroArea} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-dvh md:h-screen min-h-[640px]" />
    <section
      id="hero"
      onClick={() => {
        if (step < maxStep) advanceStep(999);
      }}
      className={cn(
        "sticky top-0 z-0 h-dvh md:h-screen min-h-[640px] flex flex-col justify-between items-center overflow-hidden bg-background pt-20 pb-16 sm:pb-12 px-4 sm:px-6 select-none",
        step < maxStep && "max-md:touch-none",
      )}
    >
      {/* Interactive Cursor Grid */}
      {visible && <InteractiveGrid isDark={isDark} />}

      {/* Frozen Full-Bleed Backdrop (anchored bottom so any crop happens at the top) */}
      <div className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
        <AssetImage
          src={backdropUrl}
          fetchPriority="high"
          alt=""
          className={cn(
            "w-full h-full object-cover object-bottom opacity-75 dark:opacity-55 transition-[filter] duration-500",
            mode === "creator" && "grayscale",
          )}
        />
        <div className="absolute inset-0 z-[1] bg-gradient-to-b from-background/55 via-background/25 to-background/80" />
      </div>

      {/* Top Spacer */}
      <div className="h-1" />

      {/* Keep the FAT rows in both modes so the switch never follows the artwork's height. */}
      <div className={cn(
        "mx-auto text-center relative z-10 flex flex-col items-center justify-center w-full -mt-6 sm:-mt-10 gap-4 sm:gap-8",
        mode !== "creator" && "max-w-7xl",
      )}>
        <div className="h-8 sm:h-16 flex items-center justify-center w-full">
          {mode !== "creator" && (
            <motion.div
              animate={{
                y: isShrunk ? 0 : "var(--hero-greeting-offset)",
                scale: isShrunk
                  ? "var(--hero-kicker-scale)"
                  : "var(--hero-greeting-scale)",
              }}
              transition={{ duration: 1.85, ease: [0.42, 0, 0.2, 1] }}
              style={{ transformOrigin: "center center" }}
              className="flex items-center justify-center w-full [--hero-greeting-offset:65px] [--hero-greeting-scale:1] [--hero-kicker-scale:0.7] sm:[--hero-greeting-offset:148px] sm:[--hero-greeting-scale:1] sm:[--hero-kicker-scale:0.42]"
            >
              {!isShrunk ? (
                <p className="font-display font-light leading-none whitespace-nowrap text-[clamp(1.2rem,5.4vw,4.25rem)] sm:text-[clamp(1.6rem,4.4vw,4.25rem)] tracking-tight text-foreground">
                  {words.map((word, idx) => {
                    const isVisible = idx < visibleWordCount;
                    return (
                      <motion.span
                        key={`${lang}-word-${idx}`}
                        initial={{
                          opacity: idx === 0 ? 1 : 0,
                          y: idx === 0 ? 0 : 12,
                        }}
                        animate={{
                          opacity: isVisible ? 1 : 0,
                          y: isVisible ? 0 : 12,
                        }}
                        transition={{ duration: 0.7, ease: "easeOut" }}
                        className="inline-block font-light"
                      >
                        {word}
                        {idx < words.length - 1 ? "\u00A0" : ""}
                      </motion.span>
                    );
                  })}
                </p>
              ) : (
                <div className="relative flex h-full w-full items-center justify-center overflow-visible">
                  <AnimatePresence initial={false} mode="wait">
                    {kickerIndex === 1 ? (
                      <motion.p
                        key="kicker-presents"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.65, ease: "easeOut" }}
                        className="absolute font-display font-light leading-none whitespace-nowrap text-[clamp(1.2rem,5.4vw,4.25rem)] sm:text-[clamp(1.6rem,4.4vw,4.25rem)] tracking-tight text-muted-foreground"
                      >
                        {presentsText}
                      </motion.p>
                    ) : (
                      <motion.p
                        key="kicker-greeting-static"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.65, ease: "easeOut" }}
                        className="absolute font-display font-light leading-none whitespace-nowrap text-[clamp(1.2rem,5.4vw,4.25rem)] sm:text-[clamp(1.6rem,4.4vw,4.25rem)] tracking-tight text-muted-foreground"
                      >
                        {introText}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </motion.div>
          )}
        </div>

        {/* The artwork can extend up into the empty greeting row. */}
        <div className="relative flex items-center justify-center w-full h-16 sm:h-32 md:h-40">
          {mode === "creator" ? (
            <>
              <h1 className="sr-only">
                {lang === "id"
                  ? "Muhammad Izzul Islam — Mode Seni (Coming Soon)"
                  : "Muhammad Izzul Islam — Creator Mode (Coming Soon)"}
              </h1>
              <motion.div
                key={isDark ? "coming-soon-white" : "coming-soon-black"}
                data-glitch={visible ? "true" : "false"}
                initial={{ opacity: 0, y: 14, filter: "blur(10px)" }}
                animate={{
                  opacity: showPortfolio ? 1 : 0,
                  y: showPortfolio ? 0 : 14,
                  filter: showPortfolio ? "blur(0px)" : "blur(10px)",
                }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                className="hero-glitch absolute bottom-0 w-[min(calc(100vw-2.5rem),calc(42svh*4.0089))] sm:w-[min(calc(100vw-3.25rem),calc(46svh*4.0089),88rem)] aspect-[1800/449] select-none"
              >
                <img
                  src={
                    isDark
                      ? "/assets/creative-ledger/hero/coming-soon-white.png"
                      : "/assets/creative-ledger/hero/coming-soon-black.png"
                  }
                  alt="COMING SOON"
                  className="hero-glitch-img hero-glitch-base"
                  draggable={false}
                />
                <img
                  src={
                    isDark
                      ? "/assets/creative-ledger/hero/coming-soon-white.png"
                      : "/assets/creative-ledger/hero/coming-soon-black.png"
                  }
                  alt=""
                  aria-hidden="true"
                  className="hero-glitch-img hero-glitch-purple"
                  data-theme={isDark ? "dark" : "light"}
                  draggable={false}
                />
                <img
                  src={
                    isDark
                      ? "/assets/creative-ledger/hero/coming-soon-white.png"
                      : "/assets/creative-ledger/hero/coming-soon-black.png"
                  }
                  alt=""
                  aria-hidden="true"
                  className="hero-glitch-img hero-glitch-pink"
                  data-theme={isDark ? "dark" : "light"}
                  draggable={false}
                />
                <img
                  src={
                    isDark
                      ? "/assets/creative-ledger/hero/coming-soon-white.png"
                      : "/assets/creative-ledger/hero/coming-soon-black.png"
                  }
                  alt=""
                  aria-hidden="true"
                  className="hero-glitch-img hero-glitch-blue"
                  data-theme={isDark ? "dark" : "light"}
                  draggable={false}
                />
              </motion.div>
            </>
          ) : (
            <h1
              aria-label={
                lang === "id"
                  ? "Muhammad Izzul Islam — Portofolio Resmi, Akuntansi Syariah, Teknisi Pajak CTT dan Web Developer"
                  : "Muhammad Izzul Islam — Official Portfolio, Sharia Accounting, Certified Tax Technician CTT and Web Developer"
              }
              className={cn(
                "font-display whitespace-nowrap text-[clamp(2.65rem,12vw,9.25rem)] sm:text-8xl md:text-[7.5rem] lg:text-[9.25rem] font-extrabold tracking-tight leading-none text-foreground uppercase",
                !showPortfolio && "opacity-0",
              )}
            >
              <span className="sr-only">
                {lang === "id"
                  ? "Muhammad Izzul Islam — Portofolio Resmi | Akuntansi Syariah, Teknisi Pajak (CTT) & Web Developer. "
                  : "Muhammad Izzul Islam — Official Portfolio | Sharia Accounting, Certified Tax Technician (CTT) & Web Developer. "}
              </span>
              {portfolioLetters.map((letter, idx) => {
                const isVisible = idx < visibleLetterCount;
                const keepWillChange = step > shrinkStep && !showDivider;
                return (
                  <span
                    key={`${lang}-letter-${idx}`}
                    aria-hidden="true"
                    className="inline-block [transform:translateZ(0)] [backface-visibility:hidden]"
                  >
                    <motion.span
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: isVisible ? 1 : 0, y: isVisible ? 0 : 16 }}
                      transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                      className={keepWillChange ? "inline-block will-change-transform" : "inline-block"}
                    >
                      <motion.span
                        initial={{ filter: "blur(12px)" }}
                        animate={{ filter: isVisible ? "blur(0px)" : "blur(12px)" }}
                        transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                        className={keepWillChange ? "inline-block will-change-[filter]" : "inline-block"}
                      >
                        {letter}
                      </motion.span>
                    </motion.span>
                  </span>
                );
              })}
            </h1>
          )}
        </div>

        {/* Row 3: "|" divider -> "Mode FAT" (right-to-left) -> "Mode Seni" (left-to-right) */}
        <div className="h-8 sm:h-16 flex items-center justify-center w-full">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-4 font-display font-light text-[clamp(0.85rem,1.5vw,1.45rem)] tracking-tight w-full max-w-md">
            <div className="flex justify-end">
              {showModeFat && (
                <motion.button
                  type="button"
                  aria-pressed={mode === "analyst"}
                  initial={{ opacity: 0, x: 26 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setMode?.("analyst");
                  }}
                  className={modeButton}
                >
                  {modeFatLabel}
                </motion.button>
              )}
            </div>

            <div className="flex justify-center">
              {showDivider && (
                <motion.span
                  initial={{ opacity: 0, scaleY: 0.4 }}
                  animate={{ opacity: 1, scaleY: 1 }}
                  transition={{ duration: 0.55, ease: "easeOut" }}
                  className="text-muted-foreground/60 select-none"
                >
                  |
                </motion.span>
              )}
            </div>

            <div className="flex justify-start">
              {showModeSeni && (
                <motion.button
                  type="button"
                  aria-pressed={mode === "creator"}
                  initial={{ opacity: 0, x: -26 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setMode?.("creator");
                  }}
                  className={modeButton}
                >
                  {modeSeniLabel}
                </motion.button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Slot: Scroll hint before final step, Floating Scroll Down Button at final step (FAT mode only) */}
      <div className="relative z-10 h-11 flex items-center justify-center">
        {!showScrollBtn ? (
          <motion.span
            animate={{ opacity: visible ? [0.4, 0.85, 0.4] : 0.4 }}
            transition={{ duration: 1.8, repeat: visible ? Infinity : 0, ease: "easeInOut" }}
            className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground"
          >
            {scrollHint}
          </motion.span>
        ) : mode !== "creator" ? (
          <motion.a
            href="#mode-showcase"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onScrollStart?.();
              const targetY = window.innerHeight;
              if (lenis) {
                lenis.scrollTo(targetY, {
                  duration: 1.9,
                  easing: (t) =>
                    t < 0.4
                      ? 0.25 * Math.pow(t / 0.4, 2.5)
                      : 0.25 + 0.75 * (1 - Math.pow(1 - (t - 0.4) / 0.6, 2.4)),
                });
              } else {
                window.scrollTo({ top: targetY, behavior: "smooth" });
              }
            }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: visible ? [0, -5, 0] : 0 }}
            transition={{
              opacity: { duration: 0.7 },
              y: { duration: 2.2, repeat: visible ? Infinity : 0, ease: "easeInOut" },
            }}
            aria-label="Scroll to Section 2"
            className={cn(
              "inline-flex items-center justify-center size-11 rounded-full border border-border/80 bg-card/90 hover:bg-primary hover:text-primary-foreground hover:border-primary text-foreground backdrop-blur-sm shadow-lg transition-colors",
            )}
          >
            <ArrowDown className="size-4" />
          </motion.a>
        ) : null}
      </div>
    </section>
    </>
  );
}
