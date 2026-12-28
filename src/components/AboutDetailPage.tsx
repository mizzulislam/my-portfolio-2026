import React, { useRef, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  useScroll,
  useTransform,
  AnimatePresence,
  MotionValue,
} from "motion/react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { AssetImage } from "./ui/creative-ledger/AssetImage";
import { AnimatedCounter } from "./ui";
import { SmartEdgePanel } from "./layout/SmartEdgePanel";
import { SubpageFooter } from "./layout/SubpageFooter";
import type { PortfolioMode } from "../types/portfolioMode";
import { useAboutPhotos } from "../hooks/useAboutPhotos";
import { useSiteSettings } from "../hooks/useSiteSettings";
import { getSafeImageUrl } from "../lib/imageHelper";
import { useDocumentSeo, buildBreadcrumbSchema, SITE_NAME, SITE_ORIGIN } from "../lib/seo";
import { getSubpageReturnTarget, markReturningToHome } from "../lib/homeReturnState";
import { cn } from "../lib/utils";
import { lockPageScroll } from "../lib/pageScrollLock";

const FALLBACK_PORTFOLIO_PHOTOS = [
  {
    src: "/assets/portfolio/izzul-1.webp",
    captionId: "Bersama rekan kerja dan tim",
    captionEn: "Izzul with colleagues",
  },
  {
    src: "/assets/portfolio/izzul-2.webp",
    captionId: "Menangani dokumen dan pelaporan pajak",
    captionEn: "Izzul working with documents",
  },
  {
    src: "/assets/portfolio/izzul-3.webp",
    captionId: "Presentasi Sistem MyTax",
    captionEn: "MyTax System Presentation",
  },
  {
    src: "/assets/portfolio/izzul-4.jpg",
    captionId: "Di balik lensa kamera",
    captionEn: "Izzul behind the camera",
  },
  {
    src: "/assets/portfolio/izzul-5.jpeg",
    captionId: "Momen kelulusan sarjana",
    captionEn: "Graduation Side-by-Side",
  },
];

interface AboutDetailPageProps {
  isDark: boolean;
  setIsDark: (dark: boolean) => void;
  lang: "en" | "id";
  setLang: (lang: "en" | "id") => void;
  toggleMusic: () => void;
  isMusicPlaying?: boolean;
  contactLabel: string;
  aboutText: string;
  stat1: string;
  stat2: string;
  identityMode?: PortfolioMode;
}

interface PhotoNode {
  id: string;
  chapterIndex: number;
  src: string;
  captionId: string;
  captionEn: string;
  side: "left" | "right";
  baseX: number;
  baseY: number;
  aspect: "portrait" | "square" | "landscape";
  fallbackBg: string;
  zOffset: number;
  tier: 0 | 1 | 2; // 0 = front-most, 1 = mid-layer, 2 = back-layer
}

const FALLBACK_PALETTE = [
  "bg-[#9E9E9E]/35",
  "bg-[#B6B57B]/35",
  "bg-[#A78B89]/35",
  "bg-[#80B078]/35",
  "bg-[#729AA5]/35",
  "bg-[#A982AF]/35",
];

// Generate 6 photos per chapter (3 left, 3 right = 30 layered nodes across 5 chapters)
// Paired Z-depths across left & right so both sides stay balanced at every scroll position
const SLOT_TEMPLATES: Omit<
  PhotoNode,
  "id" | "chapterIndex" | "src" | "captionId" | "captionEn" | "fallbackBg"
>[] = [
  // 3 Left (shifted slightly downward so top-left card clears the Beranda button)
  { side: "left", baseX: -35, baseY: -18, aspect: "portrait", zOffset: -0.022, tier: 0 },
  { side: "left", baseX: -24, baseY: 4, aspect: "square", zOffset: 0, tier: 1 },
  { side: "left", baseX: -34, baseY: 26, aspect: "landscape", zOffset: 0.022, tier: 2 },
  // 3 Right (mirrored tiers & Z-depths, balanced vertical rhythm)
  { side: "right", baseX: 35, baseY: 1, aspect: "portrait", zOffset: -0.022, tier: 0 },
  { side: "right", baseX: 24, baseY: -20, aspect: "square", zOffset: 0, tier: 1 },
  { side: "right", baseX: 34, baseY: 25, aspect: "landscape", zOffset: 0.022, tier: 2 },
];

function TunnelPhotoCard({
  node,
  scrollYProgress,
  totalChapters,
  isDark,
  lang,
  onSelect,
}: {
  node: PhotoNode;
  scrollYProgress: MotionValue<number>;
  totalChapters: number;
  isDark: boolean;
  lang: "en" | "id";
  onSelect: (node: PhotoNode) => void;
}) {
  const chapterCenter = node.chapterIndex / Math.max(1, totalChapters - 1);
  const center = Math.min(1, Math.max(0, chapterCenter + node.zOffset));
  // Asymmetric Z-curve: deeper back window (0.48) for multi-tier atmospheric depth,
  // while outgoing layer exits fast & clean (0.14) so it never blocks the next chapter
  const spanBack = 0.48;
  const spanFront = 0.14;

  const progress = useTransform(scrollYProgress, (p) => {
    const diff = p - center;
    if (diff < 0) return Math.max(-1, diff / spanBack);
    return Math.min(1, diff / spanFront);
  });

  // 3D Tunnel progression: t = -1 (deepest/faintest) -> 0 (sharp focus) -> +1 (quick clean exit)
  const scale = useTransform(progress, (t) =>
    t < 0 ? Math.max(0.18, 1 + t * 0.82) : 1 + t * 0.55,
  );
  const opacity = useTransform(progress, (t) => {
    if (t <= -1 || t >= 1) return 0;
    // Flat 100% opacity plateau across all 3 tiers when the chapter is fully displayed
    if (t >= -0.08 && t <= 0.25) return 1;
    if (t < -0.08) {
      const norm = (t + 1) / 0.92; // 0 at t=-1, 1 at t=-0.08
      const baseOpacity = Math.pow(norm, 1.75);
      const tierFade = 1 - node.tier * 0.16 * Math.min(1, Math.abs(t) * 2.2);
      return Math.max(0, baseOpacity * tierFade);
    }
    // t > 0.25: clean fade-out as it passes camera
    return Math.max(0, 1 - (t - 0.25) / 0.75);
  });
  const x = useTransform(progress, (t) => {
    const factor = t < 0 ? 1 + t * 0.54 : 1 + t * 0.55;
    return `${(node.baseX * factor).toFixed(2)}vw`;
  });
  const y = useTransform(progress, (t) => {
    const factor = t < 0 ? 1 + t * 0.52 : 1 + t * 0.42;
    return `${(node.baseY * factor).toFixed(2)}vh`;
  });
  const filter = useTransform(progress, (t) => {
    // Active photos stay 100% sharp (0px blur); only distant upcoming photos soften with depth
    if (t < 0) {
      const distanceBlur = Math.pow(Math.abs(t), 1.4) * (5.5 + node.tier * 2.8);
      return `blur(${distanceBlur.toFixed(1)}px)`;
    }
    return "blur(0px)";
  });
  // Closer cards always stack cleanly in front of deeper distant cards
  const zIndex = useTransform(progress, (t) => Math.round((t + 1) * 100));
  const pointerEvents = useTransform(opacity, (o) => (o > 0.25 ? "auto" : "none"));
  const photoButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const syncVisibility = (value: number) => {
      if (photoButton.current) photoButton.current.inert = value <= 0.25;
    };
    syncVisibility(opacity.get());
    return opacity.on("change", syncVisibility);
  }, [opacity]);

  const sizeClass =
    node.aspect === "portrait"
      ? "w-24 sm:w-44 md:w-52 aspect-[3/4]"
      : node.aspect === "landscape"
        ? "w-28 sm:w-52 md:w-64 aspect-[4/3]"
        : "w-24 sm:w-40 md:w-44 aspect-square";

  return (
    <motion.button
      ref={photoButton}
      type="button"
      onClick={() => onSelect(node)}
      style={{
        left: "50%",
        top: "50%",
        x,
        y,
        scale,
        opacity,
        filter,
        zIndex,
        pointerEvents,
        translateX: "-50%",
        translateY: "-50%",
      }}
      className={cn(
        "absolute rounded-xl overflow-hidden border transition-shadow cursor-pointer group",
        sizeClass,
        node.baseY < 0 || (node.baseY < 5 && node.side === "left") ? "-mt-16 sm:mt-0" : "mt-16 sm:mt-0",
        node.tier === 0
          ? "shadow-[0_28px_65px_rgba(0,0,0,0.32)]"
          : node.tier === 1
            ? "shadow-[0_20px_50px_rgba(0,0,0,0.24)]"
            : "shadow-[0_14px_38px_rgba(0,0,0,0.18)]",
        isDark ? "border-white/15" : "border-black/10",
      )}
    >
      <AssetImage
        src={node.src}
        alt={lang === "id" ? node.captionId : node.captionEn}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        fallback={
          <div
            className={cn(
              "w-full h-full flex flex-col items-center justify-center p-3 text-center",
              node.fallbackBg,
            )}
          >
            <span
              className={cn(
                "text-[10px] font-bold uppercase tracking-widest opacity-60",
                isDark ? "text-white" : "text-slate-900",
              )}
            >
              {node.id.toUpperCase()}
            </span>
          </div>
        }
      />
    </motion.button>
  );
}

export default function AboutDetailPage({
  isDark,
  setIsDark,
  lang,
  setLang,
  toggleMusic,
  isMusicPlaying,
  contactLabel,
  aboutText,
  stat1,
  stat2,
  identityMode = "analyst",
}: AboutDetailPageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const [selectedPhoto, setSelectedPhoto] = useState<PhotoNode | null>(null);
  const closePreview = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!selectedPhoto) return;
    const trigger = document.activeElement;
    const unlock = lockPageScroll();
    closePreview.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedPhoto(null);
      // The close button is the only interactive element in this dialog.
      if (event.key === "Tab") {
        event.preventDefault();
        closePreview.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      unlock();
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, [selectedPhoto]);
  const { items: aboutPhotos } = useAboutPhotos();
  const { about_page_content: aboutContent } = useSiteSettings();
  const chapters = aboutContent.chapters;

  useDocumentSeo({
    title: lang === "en" ? `About ${SITE_NAME} — Profile & Journey` : `Tentang ${SITE_NAME} — Profil & Perjalanan`,
    description:
      aboutContent.bio[lang]?.trim() ||
      aboutText ||
      (lang === "id"
        ? `Profil lengkap dan perjalanan akademik serta karier ${SITE_NAME} dalam bidang Akuntansi Syariah, perpajakan (CTT), dan pengembangan web.`
        : `Full profile, academic, and career journey of ${SITE_NAME} in Sharia Accounting, taxation (CTT), and web engineering.`),
    path: "/about-me",
    type: "profile",
    lang,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "ProfilePage",
          url: `${SITE_ORIGIN}/about-me`,
          name: lang === "en" ? `About ${SITE_NAME}` : `Tentang ${SITE_NAME}`,
          mainEntity: { "@id": `${SITE_ORIGIN}/#person` },
        },
        buildBreadcrumbSchema([
          { name: SITE_NAME, path: "/" },
          { name: lang === "id" ? "Tentang Saya" : "About Me", path: "/about-me" },
        ]),
      ],
    },
  });

  const sourcePhotos =
    aboutPhotos.length > 0
      ? aboutPhotos.map((photo) => ({
          src: getSafeImageUrl(photo.image_url) || "",
          captionId: photo.caption || photo.alt || "Dokumentasi pribadi",
          captionEn: photo.caption || photo.alt || "Personal documentation",
        }))
      : FALLBACK_PORTFOLIO_PHOTOS;

  const baseNodes: PhotoNode[] = chapters.flatMap((ch, chapterIndex) =>
    SLOT_TEMPLATES.map((slot, slotIdx) => ({
      ...slot,
      id: `${ch.id || `ch${chapterIndex + 1}`}-${slotIdx + 1}`,
      chapterIndex,
      src: FALLBACK_PORTFOLIO_PHOTOS[slotIdx % FALLBACK_PORTFOLIO_PHOTOS.length].src,
      captionId: `${ch.title.id} — Dokumentasi ${slotIdx + 1}`,
      captionEn: `${ch.title.en} — Archive ${slotIdx + 1}`,
      fallbackBg:
        FALLBACK_PALETTE[(chapterIndex * 6 + slotIdx) % FALLBACK_PALETTE.length],
    })),
  );

  const resolvedNodes = baseNodes.map((node, index) => {
    const mapped = sourcePhotos[index % sourcePhotos.length];
    return {
      ...node,
      src: mapped?.src || node.src,
      captionId: mapped?.captionId || node.captionId,
      captionEn: mapped?.captionEn || node.captionEn,
    };
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Sync active chapter & detect Section 2 / footer visibility
  const sectionTwoRef = useRef<HTMLElement>(null);
  const footerWrapRef = useRef<HTMLDivElement>(null);
  const [inSectionTwo, setInSectionTwo] = useState(false);
  const [inFooter, setInFooter] = useState(false);

  useEffect(() => {
    const unsubscribe = scrollYProgress.on("change", (latest) => {
      const idx = Math.min(
        chapters.length - 1,
        Math.max(0, Math.round(latest * (chapters.length - 1))),
      );
      setActiveChapter(idx);
    });
    return () => unsubscribe();
  }, [scrollYProgress, chapters.length]);

  useEffect(() => {
    const checkScrollZones = () => {
      const el = sectionTwoRef.current;
      if (el) setInSectionTwo(el.getBoundingClientRect().top <= window.innerHeight * 0.45);
      const footerEl = footerWrapRef.current;
      if (footerEl) setInFooter(footerEl.getBoundingClientRect().top <= 72);
    };
    checkScrollZones();
    window.addEventListener("scroll", checkScrollZones, { passive: true });
    return () => window.removeEventListener("scroll", checkScrollZones);
  }, []);

  const jumpToChapter = (chapterIdx: number) => {
    const clamped = Math.min(chapters.length - 1, Math.max(0, chapterIdx));
    const el = containerRef.current;
    if (!el) return;
    const maxScrollable = el.offsetHeight - window.innerHeight;
    const ratio = clamped / Math.max(1, chapters.length - 1);
    window.scrollTo({
      top: ratio * maxScrollable,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  };

  const currentChapter = chapters[activeChapter] || chapters[0];

  const homeReturn = getSubpageReturnTarget(
    identityMode === "creator" ? "/?mode=seni" : "/",
  );

  return (
    <div
      className={cn(
        "min-h-screen w-full transition-colors duration-500",
        isDark ? "bg-[#020617] text-slate-100" : "bg-[#FFFFFF] text-slate-900",
      )}
    >
      {/* Fixed Top Navigation Bar */}
      <header
        inert={inFooter || undefined}
        className={cn(
          "fixed top-0 inset-x-0 z-40 px-4 sm:px-8 py-4 flex items-center justify-between pointer-events-none transition-opacity duration-200",
          inFooter && "opacity-0",
        )}
      >
        <Link
          to={homeReturn.to}
          state={homeReturn.state}
          onClick={markReturningToHome}
          className={cn(
            "group relative inline-flex items-center gap-2 px-5 py-2 rounded-full border bg-transparent text-xs sm:text-sm font-medium italic transition-all duration-300",
            inFooter ? "pointer-events-none" : "pointer-events-auto",
            isDark
              ? "border-white/75 text-white hover:border-transparent hover:shadow-[0_0_20px_rgba(96,165,250,0.55)]"
              : "border-slate-900/75 text-slate-900 hover:border-transparent hover:shadow-[0_0_20px_rgba(37,99,235,0.45)]",
          )}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[1px] rounded-full p-[1.5px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 overflow-hidden"
            style={{
              WebkitMask:
                "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
              WebkitMaskComposite: "xor",
              maskComposite: "exclude",
            }}
          >
            <span
              className="absolute inset-[-150%] animate-[spin_2.2s_linear_infinite]"
              style={{
                background: isDark
                  ? "conic-gradient(from 0deg, transparent 0deg, transparent 190deg, #60a5fa 265deg, #ffffff 330deg, transparent 360deg)"
                  : "conic-gradient(from 0deg, transparent 0deg, transparent 190deg, #38bdf8 265deg, #2563eb 330deg, transparent 360deg)",
              }}
            />
          </span>
          <ArrowLeft className="relative z-10 size-3.5 not-italic transition-transform duration-300 group-hover:-translate-x-0.5" />
          <span className="relative z-10">
            {lang === "id" ? "Beranda" : "Home"}
          </span>
        </Link>

        {currentChapter && <div
          className={cn(
            "pointer-events-auto flex items-center transition-opacity duration-300",
            inSectionTwo ? "opacity-0 pointer-events-none" : "opacity-100",
          )}
        >
          <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground tabular-nums">
            {String(activeChapter + 1).padStart(2, "0")} /{" "}
            {String(chapters.length).padStart(2, "0")}
          </span>
        </div>}
      </header>

      {/* Left-Center Smart Edge Panel */}
      <SmartEdgePanel
        isDark={isDark}
        setIsDark={setIsDark}
        lang={lang}
        setLang={setLang}
        toggleMusic={toggleMusic}
        isMusicPlaying={isMusicPlaying}
        contactLabel={contactLabel}
        contactHref="/#contact"
      />

      {/* Scroll-Driven 3D Z-Depth Tunnel Container */}
      <main>
      <div ref={containerRef} className={currentChapter ? "relative h-[620vh]" : undefined}>
        {currentChapter && <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col items-center justify-center">
          {/* 3D Floating Photo Cards Layer */}
          <div className="absolute inset-0 z-10 overflow-hidden">
            {resolvedNodes.map((node) => (
              <TunnelPhotoCard
                key={node.id}
                node={node}
                scrollYProgress={scrollYProgress}
                totalChapters={chapters.length}
                isDark={isDark}
                lang={lang}
                onSelect={setSelectedPhoto}
              />
            ))}
          </div>

          {/* Center Safe-Zone Narrative Story */}
          <div className="pointer-events-none relative z-20 mx-4 max-w-md rounded-2xl bg-background/85 px-4 py-3 text-center sm:mx-auto sm:max-w-lg sm:bg-transparent sm:px-6 sm:py-0">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentChapter.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="space-y-2.5"
              >
                <span className="inline-block text-[10px] sm:text-xs font-bold uppercase tracking-[0.26em] text-muted-foreground tabular-nums">
                  {currentChapter.year_range}
                </span>
                <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-snug">
                  {currentChapter.story[lang]}
                </h1>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Bottom-Center Interactive Sliding Chapter Shortcut */}
          <div className="absolute bottom-7 sm:bottom-9 inset-x-0 z-30 flex items-center justify-center px-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => jumpToChapter(activeChapter - 1)}
                disabled={activeChapter === 0}
                aria-label={lang === "id" ? "Bab sebelumnya" : "Previous chapter"}
                className="p-1.5 rounded-full text-muted-foreground hover:text-foreground disabled:opacity-25 transition-colors cursor-pointer"
              >
                <ChevronLeft className="size-4" />
              </button>

              {/* Draggable / Clickable Sliding Chapter Strip */}
              <motion.div
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.2}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -30) jumpToChapter(activeChapter + 1);
                  else if (info.offset.x > 30) jumpToChapter(activeChapter - 1);
                }}
                className="relative w-[270px] sm:w-[360px] h-9 overflow-hidden flex items-center justify-center cursor-grab active:cursor-grabbing select-none"
              >
                {chapters.map((ch, idx) => {
                  const offset = idx - activeChapter;
                  const isActive = offset === 0;
                  const isVisible = Math.abs(offset) <= 1;
                  if (!isVisible) return null;

                  return (
                    <motion.button
                      key={ch.id}
                      type="button"
                      onClick={() => jumpToChapter(idx)}
                      animate={{
                        x: offset * 112,
                        scale: isActive ? 1 : 0.88,
                        opacity: isActive ? 1 : 0.42,
                      }}
                      transition={{
                        type: "spring",
                        stiffness: 340,
                        damping: 30,
                      }}
                      className={cn(
                        "absolute whitespace-nowrap text-xs sm:text-sm tracking-tight transition-colors cursor-pointer px-2 py-1",
                        isActive
                          ? "font-bold text-foreground"
                          : "font-normal text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {ch.title[lang]}
                    </motion.button>
                  );
                })}
              </motion.div>

              <button
                type="button"
                onClick={() => jumpToChapter(activeChapter + 1)}
                disabled={activeChapter === chapters.length - 1}
                aria-label={lang === "id" ? "Bab berikutnya" : "Next chapter"}
                className="p-1.5 rounded-full text-muted-foreground hover:text-foreground disabled:opacity-25 transition-colors cursor-pointer"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        </div>}
      </div>

      {/* Section 2: Minimalist Editorial Profile & Metrics on Solid Plain Backdrop */}
      <section
        ref={sectionTwoRef}
        className={cn(
          "relative z-20 min-h-[78vh] flex items-center py-24 sm:py-32 px-6 sm:px-10 md:px-14 border-t",
          isDark ? "border-white/10 bg-[#020617]" : "border-slate-200/80 bg-[#FFFFFF]",
        )}
      >
        <div className="max-w-5xl mx-auto w-full grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12 items-start">
          {/* Left Column: Editorial Heading + Typographic Metrics */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="md:col-span-4 space-y-8"
          >
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-muted-foreground">
                {aboutContent.profile_kicker[lang]}
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-2">
                {aboutContent.profile_heading[lang]}
              </h2>
            </div>

            <div
              className={cn(
                "grid grid-cols-2 gap-x-6 gap-y-5 pt-6 border-t",
                isDark ? "border-white/10" : "border-slate-200",
              )}
            >
              {aboutContent.metrics.map((metric) => {
                const match = metric.value.trim().match(/^(0|[1-9]\d*)(\+?)$/);
                return (
                  <div key={metric.id}>
                    <p className="font-display text-2xl sm:text-3xl md:text-[2.15rem] leading-none tracking-tight font-extrabold text-primary tabular-nums">
                      {match && Number.isSafeInteger(Number(match[1])) ? (
                        <>
                          <AnimatedCounter to={Number(match[1])} />
                          {match[2]}
                        </>
                      ) : (
                        metric.value
                      )}
                    </p>
                    <p className="text-xs font-medium text-muted-foreground mt-1.5">
                      {metric.label[lang]}
                    </p>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Right Column: Clean Editorial Bio */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "md:col-span-8 md:pl-10 md:border-l space-y-6",
              isDark ? "md:border-white/10" : "md:border-slate-200",
            )}
          >
            <p className="text-base sm:text-xl md:text-2xl font-light leading-relaxed text-pretty text-foreground/90">
              {aboutContent.bio[lang] || aboutText}
            </p>
            {aboutContent.tags.length > 0 && (
              <div className="pt-2 flex flex-wrap items-center gap-2.5">
                {aboutContent.tags.map((tag) => (
                  <span
                    key={tag}
                    className={cn(
                      "px-3 py-1 rounded-[1px] bg-primary text-[11px] font-bold uppercase tracking-wider italic",
                      isDark ? "text-slate-950" : "text-white",
                    )}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </section>
      </main>

      <div ref={footerWrapRef}>
        <SubpageFooter isDark={isDark} lang={lang} identityMode={identityMode} />
      </div>

      {/* Photo Inspection Lightbox */}
      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPhoto(null)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="photo-caption"
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-md w-full rounded-2xl overflow-hidden border border-border bg-card text-card-foreground shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setSelectedPhoto(null)}
                ref={closePreview}
                aria-label={lang === "id" ? "Tutup pratinjau" : "Close preview"}
                className="absolute top-3 right-3 z-10 size-8 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/75 transition-colors cursor-pointer"
              >
                <X className="size-4" />
              </button>
              <div className="aspect-[4/3] w-full overflow-hidden bg-muted">
                <AssetImage
                  src={selectedPhoto.src}
                  alt={
                    lang === "id"
                      ? selectedPhoto.captionId
                      : selectedPhoto.captionEn
                  }
                  className="w-full h-full object-cover"
                  fallback={
                    <div
                      className={cn(
                        "w-full h-full flex items-center justify-center",
                        selectedPhoto.fallbackBg,
                      )}
                    >
                      <span className="text-sm font-bold uppercase tracking-widest opacity-60">
                        {selectedPhoto.id.toUpperCase()}
                      </span>
                    </div>
                  }
                />
              </div>
              <div className="p-4 flex items-center justify-between gap-3">
                <p id="photo-caption" className="text-xs sm:text-sm font-medium">
                  {lang === "id"
                    ? selectedPhoto.captionId
                    : selectedPhoto.captionEn}
                </p>
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground shrink-0">
                  {chapters[selectedPhoto.chapterIndex]?.year_range || ""}
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
