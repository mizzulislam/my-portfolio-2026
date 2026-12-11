import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "motion/react";
import { ArrowRight, Linkedin, Instagram, Youtube, Github, FileText } from "lucide-react";
import { Link } from "react-router-dom";
import { useLenis } from "lenis/react";
import { useSiteSettings } from "../../hooks/useSiteSettings";
import { DEFAULT_LANDING_CONTENT, Bilingual } from "../../types/siteSettings";
import { cn } from "../../lib/utils";
import { lockPageScroll } from "../../lib/pageScrollLock";
import { Tooltip } from "../ui/Tooltip";

interface ModeVideoShowcaseProps {
  skipIntro?: boolean;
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

export function ModeVideoShowcase({
  isDark = true,
  lang = "id",
  skipIntro = false,
}: ModeVideoShowcaseProps) {
  const [step, setStep] = useState<number>(() => {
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
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);
  const settings = useSiteSettings();
  const showcase = settings.landing_content.showcase;
  const d = DEFAULT_LANDING_CONTENT.showcase;
  const sectionRef = useRef<HTMLElement>(null);
  const scrollAccumRef = useRef<number>(0);
  const lastStepTimeRef = useRef<number>(0);
  const touchStartYRef = useRef<number | null>(null);
  const lenis = useLenis();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === "undefined") {
      setShouldLoadVideo(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setShouldLoadVideo(true);
      observer.disconnect();
    }, { rootMargin: "240px 0px" });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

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

  // Engage freeze cleanly at exact Section 2 top (offsetTop) so zero Hero pixels peek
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

    const checkFreezeEngage = () => {
      const el = sectionRef.current;
      const snapY = el ? el.offsetTop : Math.ceil(window.innerHeight);
      if (window.scrollY >= snapY - 2) {
        if (Math.abs(window.scrollY - snapY) > 1) {
          if (lenis) {
            lenis.scrollTo(snapY, { immediate: true });
          }
          window.scrollTo(0, snapY);
        }
        setIsFrozen(true);
      } else if (window.scrollY < snapY - 40) {
        setIsFrozen(false);
      }
    };

    checkFreezeEngage();
    window.addEventListener("scroll", checkFreezeEngage, { passive: true });
    return () => {
      window.removeEventListener("scroll", checkFreezeEngage);
    };
  }, [step, lenis, skipIntro]);

  // Lock page scroll while frozen at Section 2 until step === MAX_STEP
  useEffect(() => {
    if (skipIntro || !isFrozen || step >= MAX_STEP) return;

    const el = sectionRef.current;
    const snapY = el ? el.offsetTop : Math.ceil(window.innerHeight);
    if (Math.abs(window.scrollY - snapY) > 1) {
      if (lenis) {
        lenis.scrollTo(snapY, { immediate: true });
      }
      window.scrollTo(0, snapY);
    }

    const releaseScroll = lockPageScroll();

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
      e.preventDefault();
      e.stopPropagation();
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
  }, [isFrozen, step, advanceStep, lenis, skipIntro]);

  const lines = pick(showcase.quote, d.quote, lang)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const labelText = pick(showcase.label, d.label, lang);
  const ctaLabel = pick(showcase.cta_label, d.cta_label, lang);
  const ctaHref = showcase.cta_href?.trim() || d.cta_href;
  const ctaIsExternal = isExternalHref(ctaHref);
  const CtaComp: React.ElementType = ctaIsExternal ? "a" : Link;
  const ctaLinkProps = ctaIsExternal
    ? { href: ctaHref, target: "_blank", rel: "noreferrer" }
    : { to: ctaHref };
  const videoUrl = showcase.video_url?.trim() || d.video_url;
  const cvLabel = pick(showcase.cv_label, d.cv_label, lang);
  const socials = [
    { href: settings.resume_url, label: cvLabel, icon: FileText },
    { href: settings.linkedin_url, label: "LinkedIn", icon: Linkedin },
    { href: settings.instagram_url, label: "Instagram", icon: Instagram },
    { href: settings.youtube_url, label: "YouTube", icon: Youtube },
    { href: settings.github_url, label: "GitHub", icon: Github },
  ].filter((s) => !!s.href?.trim());
  const showOverlay = step >= 1;
  const showTitle = step >= 2;
  const showLines = step >= 3;
  const showLineAccent = step >= 4;
  const showButton = step >= 5;

  return (
    <section
      ref={sectionRef}
      id="mode-showcase"
      onClick={() => {
        if (isFrozen && step < MAX_STEP) advanceStep(999);
      }}
      className="relative z-10 h-screen min-h-[640px] w-full overflow-hidden bg-background shadow-[0_-24px_60px_rgba(0,0,0,0.28)] select-none"
    >
      {/* Full-Screen Video */}
      <video
        key={videoUrl}
        src={shouldLoadVideo ? videoUrl : undefined}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        className="w-full h-full object-cover object-center"
      />

      {/* Step 1: 50% Theme-Adaptive Overlay Box (scroll-triggered) */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: showOverlay ? 1 : 0 }}
        transition={{ duration: 1.15, ease: "easeOut" }}
        className={cn(
          "pointer-events-none absolute inset-0 transition-colors duration-500",
          isDark ? "bg-slate-950/50" : "bg-white/50",
        )}
      />

      {/* Editorial Foreground Content */}
      <div className="absolute inset-0 z-10 max-w-7xl mx-auto px-6 sm:px-10 md:px-14 py-10 sm:py-12 flex flex-col justify-between pointer-events-none">
        {/* Step 2: Top Row — TENTANG SAYA (left) & Social Media Buttons (right, aligned with Lihat Selengkapnya) */}
        <div className="pt-2 flex items-center justify-between gap-4">
          <motion.span
            initial={{ opacity: 0, y: -8 }}
            animate={{
              opacity: showTitle ? 1 : 0,
              y: showTitle ? 0 : -8,
            }}
            transition={{ duration: 1.0, ease: "easeOut" }}
            className={cn(
              "inline-block text-xs sm:text-sm font-semibold uppercase tracking-[0.22em]",
              isDark ? "text-white/85" : "text-slate-900/85",
            )}
          >
            {labelText}
          </motion.span>

          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{
              opacity: showTitle ? 1 : 0,
              y: showTitle ? 0 : -8,
              pointerEvents: showTitle ? "auto" : "none",
            }}
            transition={{ duration: 1.0, ease: "easeOut" }}
            className="flex items-center gap-2.5"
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

        {/* Bottom Row: Left 3-line quote + vertical accent line, Right CTA button */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          {/* Step 3 & 4: Bottom-Left 3-line text + vertical accent bar */}
          <div className="relative max-w-xl">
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
              {lines.map((line, idx) => (
                <div key={idx} className="overflow-hidden">
                  <motion.p
                    initial={{ y: "100%", opacity: 0 }}
                    animate={{
                      y: showLines ? "0%" : "100%",
                      opacity: showLines ? 1 : 0,
                    }}
                    transition={{
                      duration: 1.05,
                      delay: showLines ? idx * 0.24 : 0,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="m-0"
                  >
                    {line}
                  </motion.p>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Step 5: Bottom-Right Lihat Selengkapnya -> Sub-page */}
          <div className="pointer-events-auto self-start md:self-end shrink-0">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{
                opacity: showButton ? 1 : 0,
                y: showButton ? 0 : 12,
                pointerEvents: showButton ? "auto" : "none",
              }}
              transition={{ duration: 1.0, ease: "easeOut" }}
            >
              <CtaComp
                {...ctaLinkProps}
                onClick={(e: React.MouseEvent) => e.stopPropagation()}
                data-glow-theme={isDark ? "dark" : "light"}
                className={cn(
                  "glow-border-control group relative inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full border bg-transparent text-xs sm:text-sm font-medium italic transition-all duration-300",
                  isDark
                    ? "border-white/75 text-white"
                    : "border-slate-900/75 text-slate-900",
                )}
              >
                <span aria-hidden="true" className="glow-border-stroke" />

                <span className="relative z-10">
                  {ctaLabel}
                </span>
                <ArrowRight className="relative z-10 size-4 not-italic transition-transform duration-300 group-hover:translate-x-0.5" />
              </CtaComp>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
