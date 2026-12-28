import React, { useCallback, useEffect, useRef, useState } from "react";
import studyDark from "../../assets/lighting/study-dark.png";
import studyLight from "../../assets/lighting/study-light.png";
import rimDark from "../../assets/lighting/rim-dark.png";
import rimLight from "../../assets/lighting/rim-light.png";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  MapPin,
  Award,
  BookOpen,
  GraduationCap,
  LayoutGrid,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import { InteractiveGrid } from "../ui";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import { Tooltip } from "../ui/Tooltip";
import { cn } from "../../lib/utils";
import { lockPageScroll } from "../../lib/pageScrollLock";
import { localizedEducationPeriod } from "@/src/features/education/educationPeriod";
import { educationBookPosition, educationDeskAssets, getEducationBookSizeClass } from "@/src/features/education/educationScene";
import { ShelfCertificateGallery } from "./ShelfCertificateGallery";
import { DeskTourButton } from "./DeskTourButton";
import { DeskDialogClose, DeskTouchHint, deskTouchGlow } from "./DeskObjectControls";
import { useDeskObjectPreview } from "@/src/features/desk-tour/useDeskObjectPreview";
import { captureDeskView, restoreDeskView, type DeskView } from "../../lib/deskView";
import {
  DEFAULT_EDUCATION_DESK,
  type LandingContent,
} from "../../types/siteSettings";
import "../../features/education/paperDetailEntrance.css";

const paperControlColors = "border-slate-300/90 bg-white/90 text-slate-700 hover:bg-slate-900 hover:text-white";
const paperAvatarSrc = "/assets/creative-ledger/education/avatar-reading.webp";

interface PaperEntrance {
  mobile: boolean;
  origin: { x: number; y: number } | null;
}

interface EducationDeskShowcaseProps {
  content: LandingContent;
  isDark: boolean;
  lang?: "en" | "id";
  isActive?: boolean;
  autoStartGuide?: boolean;
  onPrevSection?: () => void;
  onNextSection?: () => void;
}

export function EducationDeskShowcase({
  content,
  isDark,
  lang = "id",
  isActive = true,
  autoStartGuide = false,
  onPrevSection,
  onNextSection,
}: EducationDeskShowcaseProps) {
  const educationItems = content.education_desk ?? DEFAULT_EDUCATION_DESK;
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(0, educationItems.length - 1),
  );
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isDrawerRetracted, setIsDrawerRetracted] = useState(true);
  const isSectionNavigationLocked = isDrawerOpen || !isDrawerRetracted;
  const [isDrawerHovered, setIsDrawerHovered] = useState(false);
  const touch = useDeskObjectPreview(isActive);
  const [isPaperModalOpen, setIsPaperModalOpen] = useState(false);
  const [paperEntrance, setPaperEntrance] = useState<PaperEntrance>({ mobile: false, origin: null });
  const [isScrolling, setIsScrolling] = useState(false);
  const [scrollMetrics, setScrollMetrics] = useState({
    topRatio: 0,
    heightRatio: 1,
    hasOverflow: false,
  });
  const sectionRef = useRef<HTMLElement>(null);
  const backdropLayerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<number | null>(null);
  const prevDrawerOpenRef = useRef(false);
  const isPaperModalOpenRef = useRef(false);
  const didDragBookRef = useRef(false);
  const drawerViewRef = useRef<DeskView | null>(null);
  const drawerReturnRef = useRef<DeskView | null>(null);
  const paperViewRef = useRef<DeskView | null>(null);
  const closedDrawerRef = useRef<HTMLButtonElement>(null);
  isPaperModalOpenRef.current = isPaperModalOpen;

  useEffect(() => {
    setActiveIndex(prev => Math.max(0, Math.min(prev, educationItems.length - 1)));
    if (!educationItems.length) {
      setIsDrawerOpen(false);
      setIsDrawerHovered(false);
      setIsPaperModalOpen(false);
    }
  }, [educationItems.length]);

  const selected = educationItems[activeIndex] ?? educationItems[0] ?? DEFAULT_EDUCATION_DESK[0];
  const selectedInstitution = (lang === "en" && selected.institutionEn) || selected.institution;
  const selectedLocation = (lang === "en" && selected.locationEn) || selected.location;
  const selectedPeriod = localizedEducationPeriod(selected.period, lang);

  const drawerAction = isDrawerOpen
    ? lang === "id" ? "Tutup laci" : "Close drawer"
    : lang === "id" ? "Buka laci detail" : "Open detail drawer";
  const paperAction = lang === "id" ? "Buka detail pendidikan" : "Open education details";
  const bookAction = lang === "id" ? "Buka laci dari ijazah" : "Open drawer from the diploma";

  const toggleDrawer = (trigger: HTMLElement) => {
    if (!isDrawerOpen) drawerViewRef.current = captureDeskView(trigger);
    setIsDrawerOpen(!isDrawerOpen);
    setIsDrawerHovered(false);
  };

  const openPaperModal = (trigger: HTMLElement) => {
    paperViewRef.current = captureDeskView(trigger);
    const mobile = window.matchMedia("(width < 64rem)").matches;
    let origin: PaperEntrance["origin"] = null;
    if (mobile && window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
      const rect = trigger.getBoundingClientRect();
      // Center the entrance on the portion of the paper that is actually visible.
      origin = {
        x: (Math.max(0, rect.left) + Math.min(window.innerWidth, rect.right)) / 2,
        y: (Math.max(0, rect.top) + Math.min(window.innerHeight, rect.bottom)) / 2,
      };
    }
    setPaperEntrance({ mobile, origin });
    setIsPaperModalOpen(true);
  };

  const closePaperModal = () => {
    setIsPaperModalOpen(false);
  };

  useEffect(() => {
    if (!isDrawerOpen || !window.matchMedia("(width < 64rem) and (prefers-reduced-motion: no-preference)").matches) return;
    const avatar = new Image();
    avatar.src = paperAvatarSrc;
    void avatar.decode().catch(() => {});
  }, [isDrawerOpen]);

  const updateScrollMetrics = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    const maxScroll = scrollHeight - clientHeight;
    if (maxScroll <= 4) {
      setScrollMetrics({ topRatio: 0, heightRatio: 1, hasOverflow: false });
      return;
    }
    setScrollMetrics({
      topRatio: scrollTop / maxScroll,
      heightRatio: clientHeight / scrollHeight,
      hasOverflow: true,
    });
  }, []);

  const handleModalScroll = useCallback(() => {
    updateScrollMetrics();
    setIsScrolling(true);
    if (scrollTimeoutRef.current) {
      window.clearTimeout(scrollTimeoutRef.current);
    }
    scrollTimeoutRef.current = window.setTimeout(() => {
      setIsScrolling(false);
    }, 900);
  }, [updateScrollMetrics]);

  // Keep room backdrop statically locked inside the fixed-height section.
  useEffect(() => {
    if (backdropLayerRef.current) {
      backdropLayerRef.current.style.transform = "";
    }
  }, []);

  // Auto-scroll and freeze the page until the drawer is closed.
  useEffect(() => {
    const wasOpen = prevDrawerOpenRef.current;
    prevDrawerOpenRef.current = isDrawerOpen;

    const sectionEl = sectionRef.current;
    const stageEl = stageRef.current;
    let lockTimer: number | null = null;
    let unlockScroll: (() => void) | undefined;
    let closeTriggered = false;
    let touchStart: { x: number; y: number } | undefined;

    const trackTouchStart = (event: TouchEvent) => {
      const finger = event.touches[0];
      touchStart = finger ? { x: finger.clientX, y: finger.clientY } : undefined;
    };

    const triggerCloseFromScroll = () => {
      if (closeTriggered || isPaperModalOpenRef.current) return;
      closeTriggered = true;
      setIsDrawerOpen(false);
    };

    const preventBackgroundScroll = (e: Event) => {
      if (
        scrollContainerRef.current &&
        scrollContainerRef.current.contains(e.target as Node)
      ) {
        return;
      }
      e.preventDefault();
      if (e.type === "wheel") {
        if (Math.abs((e as WheelEvent).deltaY) > 4) {
          triggerCloseFromScroll();
        }
      } else if (e.type === "touchmove") {
        const finger = (e as TouchEvent).touches[0];
        if (finger && touchStart && Math.hypot(finger.clientX - touchStart.x, finger.clientY - touchStart.y) >= 12) {
          triggerCloseFromScroll();
        }
      }
    };

    const handleScrollKeys = (e: KeyboardEvent) => {
      if (e.defaultPrevented || isPaperModalOpenRef.current) return;
      if (e.key === " " && e.target instanceof Element &&
        e.target.closest("button, a, input, textarea, select, [role='button'], [contenteditable]")) return;
      if (
        e.key === "ArrowDown" ||
        e.key === "ArrowUp" ||
        e.key === "PageDown" ||
        e.key === "PageUp" ||
        e.key === " "
      ) {
        e.preventDefault();
        triggerCloseFromScroll();
      }
    };

    const applyFreeze = () => {
      unlockScroll = lockPageScroll();
      window.addEventListener("wheel", preventBackgroundScroll, {
        passive: false,
      });
      window.addEventListener("touchmove", preventBackgroundScroll, {
        passive: false,
      });
      window.addEventListener("touchstart", trackTouchStart, { passive: true });
      window.addEventListener("keydown", handleScrollKeys, { passive: false });
    };

    if (isDrawerOpen) {
      if (!wasOpen && sectionEl && stageEl) {
        const sectionTop = window.scrollY + sectionEl.getBoundingClientRect().top;
        const deskFrame =
          stageEl.querySelector<HTMLElement>("[data-desk-frame]") ?? stageEl;
        const deskRect = deskFrame.getBoundingClientRect();
        // Drawer sits at top 77.5% with height 0.956 * width * (341/1024), protruding ~17% of desk width over the next section.
        const expandedBottom =
          window.scrollY + deskRect.bottom + deskRect.width * 0.175;
        const targetY = Math.max(
          sectionTop,
          expandedBottom - window.innerHeight,
        );
        if (Math.abs(targetY - window.scrollY) > 2) {
          window.scrollTo({ top: targetY, behavior: "smooth" });
          lockTimer = window.setTimeout(applyFreeze, 420);
        } else {
          applyFreeze();
        }
      } else {
        applyFreeze();
      }
    } else if (wasOpen && sectionEl) {
      const view = drawerViewRef.current;
      drawerViewRef.current = null;
      if (window.matchMedia("(width < 64rem)").matches && view) {
        drawerReturnRef.current = view;
      } else {
        const sectionTop = window.scrollY + sectionEl.getBoundingClientRect().top;
        if (Math.abs(sectionTop - window.scrollY) > 2) {
          window.scrollTo({ top: sectionTop, behavior: "smooth" });
        }
        view?.trigger.focus({ preventScroll: true });
      }
    }

    return () => {
      if (lockTimer) window.clearTimeout(lockTimer);
      unlockScroll?.();
      window.removeEventListener("wheel", preventBackgroundScroll);
      window.removeEventListener("touchmove", preventBackgroundScroll);
      window.removeEventListener("touchstart", trackTouchStart);
      window.removeEventListener("keydown", handleScrollKeys);
    };
  }, [isDrawerOpen]);

  useEffect(() => {
    if (isPaperModalOpen) return lockPageScroll();
  }, [isPaperModalOpen]);

  useEffect(() => {
    if (!isPaperModalOpen) {
      setIsScrolling(false);
      return;
    }
    const raf = window.requestAnimationFrame(() => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
      updateScrollMetrics();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        setDirection(-1);
        setActiveIndex((prev) =>
          prev === 0 ? educationItems.length - 1 : prev - 1,
        );
      } else if (e.key === "ArrowRight") {
        setDirection(1);
        setActiveIndex((prev) =>
          prev === educationItems.length - 1 ? 0 : prev + 1,
        );
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      if (scrollTimeoutRef.current) {
        window.clearTimeout(scrollTimeoutRef.current);
      }
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPaperModalOpen, educationItems.length, selected.id, updateScrollMetrics]);

  const handlePrev = () => {
    setDirection(-1);
    setActiveIndex((prev) =>
      prev === 0 ? educationItems.length - 1 : prev - 1,
    );
  };

  const handleNext = () => {
    setDirection(1);
    setActiveIndex((prev) =>
      prev === educationItems.length - 1 ? 0 : prev + 1,
    );
  };

  return (
    <section
      ref={sectionRef}
      id="education-showcase"
      {...touch.sectionHandlers}
      className="h-dvh md:h-screen min-h-[640px] w-full min-w-0 flex flex-col pt-8 sm:pt-10 pb-0 px-6 sm:px-10 md:px-14 relative z-20 overflow-x-clip [contain:layout_paint] bg-background shadow-[0_-24px_60px_rgba(0,0,0,0.28)]"
    >
      <InteractiveGrid isDark={isDark} active={isActive} />

      {/* Room Backdrop for Dark & Light Mode — locked strictly to section bounds so drawer opening never shifts or scales it */}
      <div
        ref={backdropLayerRef}
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-0 overflow-hidden"
      >
        <img
          src={
            isDark
              ? educationDeskAssets.darkRoom
              : educationDeskAssets.lightRoom
          }
          alt=""
          decoding="async"
          className="w-full h-full object-cover object-top max-lg:scale-[1] max-lg:translate-x-0 max-lg:translate-y-0 transition-opacity duration-300"
        />
      </div>

      {/* Anchor the buttons to the section so content padding does not offset them. */}
      {isActive && (
        <div className="pointer-events-none absolute inset-x-0 top-[50svh] -translate-y-1/2 z-30 px-6 sm:px-10 md:px-14">
          <div className="mx-auto flex w-full min-w-0 items-center justify-between lg:max-w-[980px]">
            <div className="pointer-events-auto">
              <Tooltip
                label={
                  onPrevSection && isSectionNavigationLocked
                    ? lang === "id" ? "Tutup laci untuk lanjut" : "Close the drawer to continue"
                    : onPrevSection
                    ? lang === "id"
                      ? "Ke Pengalaman Kerja & Organisasi"
                      : "To Work & Organization Experience"
                    : lang === "id"
                      ? "Sebelumnya"
                      : "Previous"
                }
                side="top"
                delay={60}
              >
                <button
                  type="button"
                  disabled={Boolean(onPrevSection) && isSectionNavigationLocked}
                  onClick={onPrevSection ?? handlePrev}
                  aria-label={
                    onPrevSection
                      ? lang === "id"
                        ? "Pindah ke Pengalaman Kerja & Organisasi"
                        : "Switch to Work & Organization Experience"
                      : lang === "id"
                        ? "Buku sebelumnya"
                        : "Previous book"
                  }
                  className={cn(
                    "group relative inline-flex items-center justify-center size-10 lg:size-11 rounded-full border backdrop-blur-md shadow-sm transition-all duration-300 cursor-pointer",
                    "disabled:pointer-events-none disabled:opacity-40",
                    isDark
                      ? "bg-slate-950/50 border-white/15 text-white hover:bg-slate-900/70 hover:border-transparent hover:shadow-[0_0_20px_rgba(96,165,250,0.55)]"
                      : "bg-white/70 border-slate-900/10 text-slate-900 hover:bg-white/90 hover:border-transparent hover:shadow-[0_0_20px_rgba(37,99,235,0.45)]",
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
                      className="absolute inset-[-150%] group-hover:animate-[spin_2.2s_linear_infinite]"
                      style={{
                        background: isDark
                          ? "conic-gradient(from 0deg, transparent 0deg, transparent 190deg, #60a5fa 265deg, #ffffff 330deg, transparent 360deg)"
                          : "conic-gradient(from 0deg, transparent 0deg, transparent 190deg, #38bdf8 265deg, #2563eb 330deg, transparent 360deg)",
                      }}
                    />
                  </span>
                  <ChevronLeft className="relative z-10 size-5 transition-transform duration-300 group-hover:-translate-x-0.5" />
                </button>
              </Tooltip>
            </div>

            <div className="pointer-events-auto">
              <Tooltip
                label={
                  onNextSection && isSectionNavigationLocked
                    ? lang === "id" ? "Tutup laci untuk lanjut" : "Close the drawer to continue"
                    : onNextSection
                    ? lang === "id"
                      ? "Ke Pengalaman Kerja & Organisasi"
                      : "To Work & Organization Experience"
                    : lang === "id"
                      ? "Selanjutnya"
                      : "Next"
                }
                side="top"
                delay={60}
              >
                <button
                  type="button"
                  disabled={Boolean(onNextSection) && isSectionNavigationLocked}
                  onClick={onNextSection ?? handleNext}
                  data-desk-tour={onNextSection ? "switch-section" : undefined}
                  aria-label={
                    onNextSection
                      ? lang === "id"
                        ? "Pindah ke Pengalaman Kerja & Organisasi"
                        : "Switch to Work & Organization Experience"
                      : lang === "id"
                        ? "Buku berikutnya"
                        : "Next book"
                  }
                  className={cn(
                    "group relative inline-flex items-center justify-center size-10 lg:size-11 rounded-full border backdrop-blur-md shadow-sm transition-all duration-300 cursor-pointer",
                    "disabled:pointer-events-none disabled:opacity-40",
                    isDark
                      ? "bg-slate-950/50 border-white/15 text-white hover:bg-slate-900/70 hover:border-transparent hover:shadow-[0_0_20px_rgba(96,165,250,0.55)]"
                      : "bg-white/70 border-slate-900/10 text-slate-900 hover:bg-white/90 hover:border-transparent hover:shadow-[0_0_20px_rgba(37,99,235,0.45)]",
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
                      className="absolute inset-[-150%] group-hover:animate-[spin_2.2s_linear_infinite]"
                      style={{
                        background: isDark
                          ? "conic-gradient(from 0deg, transparent 0deg, transparent 190deg, #60a5fa 265deg, #ffffff 330deg, transparent 360deg)"
                          : "conic-gradient(from 0deg, transparent 0deg, transparent 190deg, #38bdf8 265deg, #2563eb 330deg, transparent 360deg)",
                      }}
                    />
                  </span>
                  <ChevronRight className="relative z-10 size-5 transition-transform duration-300 group-hover:translate-x-0.5" />
                </button>
              </Tooltip>
            </div>
          </div>
        </div>
      )}

      <div className="showcase-title-position">
        <h2
          className={cn(
            "showcase-title-text",
            isDark ? "text-white/85" : "text-slate-900/85",
          )}
        >
          {lang === "id" ? "PENDIDIKAN SAYA" : "MY EDUCATION"}
          {isActive && !isSectionNavigationLocked && !isPaperModalOpen && (
            <DeskTourButton kind="education" lang={lang} autoStart={autoStartGuide} />
          )}
        </h2>
      </div>

      <div className="w-full min-w-0 max-w-7xl mx-auto relative z-10 flex flex-1 flex-col min-h-0">
        <div className="mb-4 flex min-h-6 min-w-0 justify-end pt-2 sm:mb-6 sm:min-h-7">
          {educationItems.length > 1 && (
            <div
              role="tablist"
              data-desk-tour="education-tabs"
              aria-label={
                lang === "id"
                  ? "Pilih jenjang pendidikan"
                  : "Select education level"
              }
              className={cn(
                "no-scrollbar inline-flex max-lg:hidden min-w-0 max-w-full items-center gap-0.5 overflow-x-auto overflow-y-hidden rounded-full border p-1 shadow-sm backdrop-blur-md transition-colors duration-300",
                isDark
                  ? "bg-slate-950/50 border-white/15"
                  : "bg-white/70 border-slate-900/10",
              )}
            >
              {educationItems.map((entry, idx) => {
                const isActive = idx === activeIndex;
                const institution = (lang === "en" && entry.institutionEn) || entry.institution;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    role="tab"
                    title={institution}
                    aria-selected={isActive}
                    onClick={() => {
                      setDirection(idx > activeIndex ? 1 : -1);
                      setActiveIndex(idx);
                      setIsDrawerOpen(false);
                    }}
                    className={cn(
                      "relative shrink-0 px-2.5 sm:px-3.5 py-1 rounded-full text-[11px] sm:text-xs font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer",
                      isActive
                        ? "text-white"
                        : isDark
                          ? "text-slate-300 hover:text-white"
                          : "text-slate-600 hover:text-slate-900",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "pointer-events-none absolute inset-0 rounded-full shadow-sm transition-opacity duration-200",
                        isDark ? "bg-blue-500/85" : "bg-slate-900",
                        isActive ? "opacity-100" : "opacity-0",
                      )}
                    />
                    <span className="relative z-10 block max-w-44 truncate">{institution}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Interactive Wooden Desk Stage: Keep entire desk inside #education-showcase so only the opened drawer protrudes into Section 5 */}
        <div
          ref={stageRef}
          className="relative max-lg:w-[140%] max-lg:left-1/2 max-lg:-translate-x-1/2 max-lg:mx-0 w-full min-w-0 max-w-[980px] lg:max-w-[min(980px,calc((max(100vh,640px)-8rem)*1.48+6rem))] mx-auto mt-auto px-0 lg:px-12 sm:px-16 mb-0 flex items-center justify-center select-none [overflow-anchor:none]"
        >

          {/* Desk + Centered Book + Interactive Bottom Drawer */}
          <div className="relative flex-1 min-w-0">
            <div className="relative">
            {/* Grounded floor contact shadow under desk (kept inside desk footprint so Section 5 stays untouched when drawer is closed) */}
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute bottom-1 left-[2%] right-[7%] h-7 sm:h-9 rounded-[100%] blur-lg transition-colors duration-300",
                isDark ? "bg-black/75" : "bg-amber-950/35",
              )}
            />

            <div
              data-desk-frame
              className={cn(
                "relative w-full",
                isActive && "md:[transform:translateZ(0)] md:[backface-visibility:hidden]",
                isDark
                  ? "md:brightness-[0.82] md:contrast-[1.06] md:saturate-[0.85]"
                  : "md:brightness-[1.02] md:saturate-[1.04]",
              )}
            >
              <AssetImage
                src={educationDeskAssets.desk}
                alt={lang === "id" ? "Meja Belajar" : "Study Desk"}
                className={cn(
                  "relative z-[2] w-full h-auto block opacity-100",
                  isDark
                    ? "md:drop-shadow-[-14px_20px_26px_rgba(2,6,23,0.58)]"
                    : "md:drop-shadow-[-12px_18px_22px_rgba(120,65,20,0.25)]",
                )}
              />

              {/* Lower-desk lighting stays at z-[5], strictly behind the open drawer (z-10) so desk silhouettes never bleed across it */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[5]"
                style={{
                  WebkitMaskImage:
                    `url('${educationDeskAssets.desk}')`,
                  maskImage:
                    `url('${educationDeskAssets.desk}')`,
                  WebkitMaskSize: "100% 100%",
                  maskSize: "100% 100%",
                  WebkitMaskRepeat: "no-repeat",
                  maskRepeat: "no-repeat",
                  background: `url(${isDark ? studyDark : studyLight}) center / 100% 100% no-repeat`,
                  mixBlendMode: "soft-light",
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[5] max-md:hidden"
                style={{
                  WebkitMaskImage:
                    `url('${educationDeskAssets.desk}')`,
                  maskImage:
                    `url('${educationDeskAssets.desk}')`,
                  WebkitMaskSize: "100% 100%",
                  maskSize: "100% 100%",
                  WebkitMaskRepeat: "no-repeat",
                  maskRepeat: "no-repeat",
                  background: `url(${isDark ? rimDark : rimLight}) center / 100% 100% no-repeat`,
                  mixBlendMode: "screen",
                }}
              />

              {/* Tabletop Overlay: sits above the drawer (z-20) and below the books (z-25) so the open drawer emerges naturally from under the desk lip */}
              <AssetImage
                src={educationDeskAssets.tabletop}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 w-full h-auto block z-20 opacity-100"
              />

              {/* Tabletop-only directional light & rim reflection masked strictly to desk-top-overlay */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[21] max-md:hidden"
                style={{
                  WebkitMaskImage:
                    `url('${educationDeskAssets.tabletop}')`,
                  maskImage:
                    `url('${educationDeskAssets.tabletop}')`,
                  WebkitMaskSize: "100% 100%",
                  maskSize: "100% 100%",
                  WebkitMaskRepeat: "no-repeat",
                  maskRepeat: "no-repeat",
                  background: `url(${isDark ? studyDark : studyLight}) center / 100% 100% no-repeat`,
                  mixBlendMode: "soft-light",
                }}
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[21] max-md:hidden"
                style={{
                  WebkitMaskImage:
                    `url('${educationDeskAssets.tabletop}')`,
                  maskImage:
                    `url('${educationDeskAssets.tabletop}')`,
                  WebkitMaskSize: "100% 100%",
                  maskSize: "100% 100%",
                  WebkitMaskRepeat: "no-repeat",
                  maskRepeat: "no-repeat",
                  background: `url(${isDark ? rimDark : rimLight}) center / 100% 100% no-repeat`,
                  mixBlendMode: "screen",
                }}
              />

              {/* Interactive On-Shelf Certificate Gallery Album */}
              <ShelfCertificateGallery certificates={content.non_formal_certs} lang={lang} isDark={isDark} touch={touch} />

              {/* Single Centered Book/Diploma with 100% full opacity & instant hover */}
              <AnimatePresence mode="wait" custom={direction}>
                {educationItems.length > 0 && <motion.div
                  key={selected.id}
                  custom={direction}
                  initial={{
                    opacity: 0,
                    x: direction * 36,
                    scale: 0.94,
                  }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{
                    opacity: 0,
                    x: direction * -36,
                    scale: 0.94,
                  }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    educationBookPosition,
                    getEducationBookSizeClass(selected.bookStyle),
                  )}
                >
                  <Tooltip
                    label={lang === "id" ? "Klik dan geser untuk melihat jenjang lainnya" : "Click and drag to see other education levels"}
                    side="top"
                    offset={10}
                    delay={60}
                    deskTrigger
                  >
                    <motion.button
                      type="button"
                      data-desk-tour="diploma"
                      data-desk-object="diploma"
                      aria-label={bookAction}
                      whileHover={{ y: -4, scale: 1.02 }}
                      drag={educationItems.length > 1 ? "x" : false}
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.28}
                      onDragStart={() => {
                        touch.clear();
                        didDragBookRef.current = true;
                      }}
                      onDragEnd={(_, info) => {
                        if (info.offset.x < -38 || info.velocity.x < -300) {
                          handleNext();
                        } else if (info.offset.x > 38 || info.velocity.x > 300) {
                          handlePrev();
                        }
                        window.setTimeout(() => {
                          didDragBookRef.current = false;
                        }, 80);
                      }}
                      transition={{
                        type: "spring",
                        stiffness: 550,
                        damping: 28,
                        mass: 0.5,
                      }}
                      onClick={(event) => {
                        if (!didDragBookRef.current && !isDrawerOpen && touch.activate(event, bookAction)) {
                          toggleDrawer(event.currentTarget);
                        }
                      }}
                      className={cn(
                        "relative block w-full appearance-none border-0 bg-transparent p-0 touch-pan-y select-none transition-[filter] duration-200 opacity-100 cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-ring",
                        touch.preview?.object === "diploma"
                          ? deskTouchGlow
                          : "drop-shadow-[0_18px_22px_rgba(0,0,0,0.40)] hover:drop-shadow-[0_16px_26px_rgba(96,165,250,0.5)]",
                      )}
                    >
                      <AssetImage
                        src={selected.image}
                        alt={selectedInstitution}
                        draggable={false}
                        className="w-full h-auto block opacity-100 pointer-events-none select-none"
                      />
                    </motion.button>
                  </Tooltip>
                </motion.div>}
              </AnimatePresence>

              {educationItems.length > 0 && !isDrawerOpen && (
                <button
                  ref={closedDrawerRef}
                  type="button"
                  data-desk-tour="drawer"
                  data-desk-object="drawer"
                  aria-label={drawerAction}
                  aria-disabled={!isDrawerRetracted}
                  onClick={(event) => {
                    if (isDrawerRetracted && touch.activate(event, drawerAction)) toggleDrawer(event.currentTarget);
                  }}
                  className="absolute inset-x-[7%] bottom-[3.5%] z-[27] h-[14%] min-h-12 cursor-pointer appearance-none border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-ring lg:hidden"
                />
              )}

              {/* Interactive Bottom Drawer Layer (single continuous asset sliding behind desk-top-overlay) */}
              <motion.div
                initial={false}
                onAnimationStart={() => {
                  if (isDrawerOpen) setIsDrawerRetracted(false);
                }}
                onAnimationComplete={() => {
                  if (!isDrawerOpen) {
                    setIsDrawerRetracted(true);
                    const view = drawerReturnRef.current;
                    drawerReturnRef.current = null;
                    if (view) window.requestAnimationFrame(() => restoreDeskView(view, closedDrawerRef.current));
                  }
                }}
                onClick={(event) => {
                  if (isDrawerOpen && touch.activate(event, drawerAction)) {
                    toggleDrawer(event.currentTarget);
                  }
                }}
                animate={{
                  y: isDrawerOpen
                    ? "0%"
                    : isDrawerHovered
                      ? "-53.5%"
                      : "-56.5%",
                  scale: isDrawerOpen
                    ? 1
                    : isDrawerHovered
                      ? 0.925
                      : 0.918,
                }}
                transition={{
                  duration: 0.48,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ transformOrigin: "top center" }}
                className={cn(
                  "group absolute left-[2.2%] top-[77.5%] w-[95.6%] z-10 will-change-transform",
                  isDrawerOpen ? "pointer-events-auto cursor-pointer" : "pointer-events-none",
                )}
              >
                {educationItems.length > 0 && <button
                  type="button"
                  data-desk-tour="drawer"
                  data-desk-object="drawer"
                  aria-label={drawerAction}
                  onClick={(event) => {
                    event.stopPropagation();
                    if (touch.activate(event, drawerAction)) toggleDrawer(event.currentTarget);
                  }}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") setIsDrawerHovered(true);
                  }}
                  onPointerLeave={() => setIsDrawerHovered(false)}
                  className={cn(
                    "pointer-events-auto absolute cursor-pointer appearance-none border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-ring",
                    isDrawerOpen
                      ? "bottom-0 inset-x-[2%] z-30 h-[30%] min-h-12"
                      : "bottom-0 inset-x-[2%] z-30 hidden h-[30%] lg:block",
                  )}
                />}

                {/* Open Drawer Base Image */}
                <AssetImage
                  src={educationDeskAssets.drawer}
                  alt={
                    isDrawerOpen
                      ? lang === "id"
                        ? "Laci Terbuka"
                        : "Open Drawer"
                      : lang === "id"
                        ? "Laci Tertutup"
                        : "Closed Drawer"
                  }
                  className={cn(
                    "w-full h-auto block opacity-100",
                    touch.preview?.object === "drawer" && deskTouchGlow,
                    touch.preview?.object === "drawer" ? null : isDrawerOpen
                      ? "drop-shadow-[0_20px_28px_rgba(0,0,0,0.48)]"
                      : isDrawerHovered
                        ? "drop-shadow-[0_6px_14px_rgba(96,165,250,0.45)]"
                        : "",
                  )}
                />

                {/* Centered tooltip right on the white front panel of the drawer */}
                {isDrawerHovered && (
                  <div
                    role="tooltip"
                    className={cn(
                      "pointer-events-none absolute bottom-[5%] sm:bottom-[12%] left-1/2 -translate-x-1/2 z-40 hidden whitespace-nowrap rounded-full border px-3 py-1 text-[10px] sm:text-[11px] font-semibold shadow-sm transition-opacity duration-150 lg:block",
                      "border-slate-200 bg-white text-slate-900",
                    )}
                  >
                    {isDrawerOpen
                      ? lang === "id"
                        ? "Klik laci untuk menutup"
                        : "Click drawer to close"
                      : lang === "id"
                        ? "Klik laci untuk lihat detail pendidikan"
                        : "Click drawer to view education details"}
                  </div>
                )}

                {/* Interactive Paper sitting cleanly inside the white drawer floor */}
                  <motion.button
                    type="button"
                    disabled={!isDrawerOpen}
                    data-desk-object="education-paper"
                    aria-label={paperAction}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isDrawerOpen && touch.activate(e, paperAction)) openPaperModal(e.currentTarget);
                    }}
                    whileHover={isDrawerOpen ? { y: -3, scale: 1.01 } : undefined}
                    transition={{
                      type: "spring",
                      stiffness: 500,
                      damping: 28,
                    }}
                    className={cn(
                      "group/paper absolute left-[11%] top-[11%] w-[78%] aspect-[987/263] z-20 text-left focus:outline-none transition-opacity duration-200",
                      isDrawerOpen
                        ? "opacity-100 cursor-pointer"
                        : "opacity-0 pointer-events-none",
                    )}
                  >
                    <Tooltip
                      label={
                        lang === "id"
                          ? "Klik kertas untuk detail lengkap"
                          : "Click paper for full details"
                      }
                      side="right"
                      offset={14}
                      delay={60}
                      deskTrigger
                      triggerClassName="w-full h-full block"
                    >
                      <AssetImage
                        src="/assets/creative-ledger/education/paper-drawer.webp?v=3"
                        alt={
                          lang === "id"
                            ? "Kertas Ringkasan Pendidikan"
                            : "Education Summary Paper"
                        }
                        className={cn(
                          "block size-full object-cover transition-[filter] duration-200",
                          touch.preview?.object === "education-paper"
                            ? deskTouchGlow
                            : "drop-shadow-[0_6px_12px_rgba(0,0,0,0.2)] group-hover/paper:drop-shadow-[0_0_16px_rgba(96,165,250,0.65)] group-hover/paper:brightness-[1.03]",
                        )}
                      />

                      {/* Summary text overlaid proportionally inside the visible paper area */}
                      <div className="absolute inset-x-[7.5%] top-[22%] bottom-[14%] pl-[3%] pr-[2.5%] flex flex-col justify-center gap-0.5 sm:gap-1 pointer-events-none">
                        {/* Row 1: Jenjang Pendidikan */}
                        <p className="text-[8px] sm:text-[10px] font-semibold text-blue-700 leading-tight">
                          {selected.level[lang]}
                        </p>

                        {/* Row 2: Nama Instansi (kiri, bold) & Periode Pendidikan (kanan, sejajar) */}
                        <div className="flex items-baseline justify-between gap-3 sm:gap-6">
                          <p className="min-w-0 flex-1 text-[11px] sm:text-sm md:text-base font-bold text-slate-900 truncate leading-tight">
                            {selectedInstitution}
                          </p>
                          <span className="shrink-0 text-[9px] sm:text-xs font-medium text-slate-900 leading-tight text-right">
                            {selectedPeriod}
                          </span>
                        </div>

                        {/* Row 3: Jurusan / Lokasi (kiri, medium) & Nilai Akhir / IPK (kanan, sejajar) */}
                        <div className="flex items-baseline justify-between gap-3 sm:gap-6">
                          <p className="min-w-0 flex-1 text-[9px] sm:text-xs font-medium text-slate-900 truncate leading-snug">
                            {selected.drawerSub[lang]}
                          </p>
                          {selected.badge && (
                            <span className="shrink-0 text-[9px] sm:text-xs font-medium text-slate-900 leading-snug text-right">
                              {selected.badge}
                            </span>
                          )}
                        </div>
                      </div>
                    </Tooltip>
                  </motion.button>

                  {/* Front white panel overlay (z-30) only when open so paper bottom edge tucks behind the drawer lip */}
                  {isDrawerOpen && (
                    <AssetImage
                      src="/assets/creative-ledger/education/drawer-front-overlay.webp?v=3"
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 left-0 w-full h-auto block z-30 opacity-100"
                    />
                  )}
                </motion.div>
            </div>
            </div>
          </div>
        </div>
      </div>

      {touch.preview && <DeskTouchHint key={touch.preview.object} preview={touch.preview} lang={lang} />}

      {/* Full Paper Modal Dialog (portaled to document.body so it sits above navbar stacking context) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isPaperModalOpen && (
              <motion.div
                data-lenis-prevent
                data-paper-entrance={paperEntrance.origin ? "" : undefined}
                initial={paperEntrance.mobile ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-[9999] bg-black/75 lg:backdrop-blur-sm overscroll-none flex items-stretch justify-start p-0 cursor-pointer"
              >
            <Dialog.Root open onOpenChange={(open) => { if (!open) closePaperModal(); }}>
            <Dialog.Overlay className="absolute inset-0" onClick={closePaperModal} />
            <Dialog.Content
              asChild
              aria-describedby={undefined}
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                const view = paperViewRef.current;
                paperViewRef.current = null;
                window.requestAnimationFrame(() => restoreDeskView(view, closedDrawerRef.current));
              }}
            >
            <motion.div
              initial={paperEntrance.mobile ? false : { opacity: 0, x: -24 }}
              animate={paperEntrance.mobile ? undefined : { opacity: 1, x: 0 }}
              exit={paperEntrance.mobile ? undefined : { opacity: 0, x: -16 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="relative z-10 aspect-[782/990] h-screen max-h-screen max-w-[92vw] select-text cursor-default outline-none max-lg:aspect-auto max-lg:h-dvh max-lg:w-full max-lg:max-w-none"
            >
              <Dialog.Title className="sr-only">{paperAction}</Dialog.Title>
              {/* Flat Archival Paper Asset */}
              <AssetImage
                src="/assets/creative-ledger/education/paper-modal.webp?v=3"
                alt={
                  lang === "id"
                    ? "Dokumen Detail Pendidikan"
                    : "Education Detail Document"
                }
                className="education-paper-surface w-full h-full object-fill lg:drop-shadow-[0_30px_60px_rgba(0,0,0,0.65)] pointer-events-none"
              />

              {paperEntrance.origin && (
                <div
                  aria-hidden="true"
                  className="education-paper-avatar pointer-events-none absolute inset-0 z-40 select-none overflow-hidden"
                  style={{
                    "--paper-origin-x": `${paperEntrance.origin.x}px`,
                    "--paper-origin-y": `${paperEntrance.origin.y}px`,
                  } as React.CSSProperties}
                >
                  <div className="education-paper-avatar-art">
                    <AssetImage
                      src={paperAvatarSrc}
                      className="relative block size-full object-contain"
                    />
                  </div>
                </div>
              )}

              {/* Mobile-only floating navigation and close controls. */}
              <div className="pointer-events-none absolute inset-x-3 top-1/2 z-50 flex -translate-y-1/2 items-center justify-between lg:hidden">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label={lang === "id" ? "Jenjang sebelumnya" : "Previous education"}
                  className={cn("pointer-events-auto inline-flex size-9 items-center justify-center rounded-full border shadow-lg transition-colors", paperControlColors)}
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label={lang === "id" ? "Jenjang berikutnya" : "Next education"}
                  className={cn("pointer-events-auto inline-flex size-9 items-center justify-center rounded-full border shadow-lg transition-colors", paperControlColors)}
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>

              <DeskDialogClose
                label={lang === "id" ? "Tutup detail pendidikan" : "Close education details"}
                onClick={closePaperModal}
                className={cn("lg:hidden", paperControlColors)}
              />

              {/* Document Content Overlaid Inside the HVS Paper (native scrollbar hidden) */}
              <div
                ref={scrollContainerRef}
                data-lenis-prevent
                onScroll={handleModalScroll}
                className="education-paper-details absolute inset-x-[9%] top-[8.5%] bottom-[7.5%] overflow-y-auto overscroll-contain pr-1 text-slate-800 space-y-5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden max-lg:top-[max(4rem,8.5%,calc(env(safe-area-inset-top)_+_3.5rem))]"
              >
                {/* Institution Header */}
                <div className="border-b border-slate-200 pb-5 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-blue-700">
                      <BookOpen className="size-3.5" />
                      {selected.level[lang]}
                    </span>

                    <div className="hidden lg:inline-flex items-center gap-1.5 shrink-0">
                      <Tooltip
                        label={lang === "id" ? "Sebelumnya" : "Previous"}
                        side="bottom"
                        delay={60}
                      >
                        <button
                          type="button"
                          onClick={handlePrev}
                          aria-label={
                            lang === "id"
                              ? "Jenjang sebelumnya"
                              : "Previous education"
                          }
                          className="size-7 rounded-full border border-slate-300/90 bg-white/80 text-slate-700 hover:bg-slate-900 hover:text-white hover:border-slate-900 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="size-4" />
                        </button>
                      </Tooltip>

                      <span className="text-[11px] font-semibold tabular-nums text-slate-500 px-1">
                        {activeIndex + 1} / {educationItems.length}
                      </span>

                      <Tooltip
                        label={lang === "id" ? "Selanjutnya" : "Next"}
                        side="bottom"
                        delay={60}
                      >
                        <button
                          type="button"
                          onClick={handleNext}
                          aria-label={
                            lang === "id"
                              ? "Jenjang berikutnya"
                              : "Next education"
                          }
                          className="size-7 rounded-full border border-slate-300/90 bg-white/80 text-slate-700 hover:bg-slate-900 hover:text-white hover:border-slate-900 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronRight className="size-4" />
                        </button>
                      </Tooltip>
                    </div>
                  </div>

                  <div className="flex items-center gap-3.5 sm:gap-4">
                    <div className="size-13 sm:size-14 rounded-xl bg-white border border-slate-200/90 shadow-xs p-1.5 shrink-0 flex items-center justify-center overflow-hidden">
                      <AssetImage
                        src={selected.logo ?? ""}
                        alt={selectedInstitution}
                        className="w-full h-full object-contain"
                        fallback={
                          <GraduationCap className="size-6 text-blue-700" />
                        }
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight leading-snug">
                        {selectedInstitution}
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-x-5 gap-y-1 text-xs">
                        {selected.major && (
                          <>
                            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 min-w-0">
                              <LayoutGrid className="size-3.5 text-rose-500 shrink-0" />
                              <span className="truncate">{selected.major[lang]}</span>
                            </span>

                            {selected.badge ? (
                              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 shrink-0">
                                <Award className="size-3.5 text-emerald-600 shrink-0" />
                                <span>{selected.badge}</span>
                              </span>
                            ) : (
                              <span className="hidden sm:block" />
                            )}
                          </>
                        )}

                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                          <Calendar className="size-3.5 text-amber-500 shrink-0" />
                          <span>{selectedPeriod}</span>
                        </span>

                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 shrink-0">
                          <MapPin className="size-3.5 text-blue-600 shrink-0" />
                          <span>{selectedLocation}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bullet-point Achievements */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {lang === "id"
                      ? "Ringkasan & Pencapaian"
                      : "Highlights & Achievements"}
                  </h4>
                  <ul className="space-y-2.5">
                    {selected.details[lang].map((point, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-800 leading-relaxed"
                      >
                        <CheckCircle2 className="size-4 text-blue-600 shrink-0 mt-0.5" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Courses / Subjects */}
                <div className="space-y-2.5 pt-4 border-t border-slate-200">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <BookOpen className="size-3.5 text-blue-700" />
                    {lang === "id"
                      ? "Mata Kuliah / Pelajaran Utama"
                      : "Key Courses & Subjects"}
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.courses[lang].map((course) => (
                      <span
                        key={course}
                        className="px-2.5 py-1 rounded-md bg-slate-900/5 border border-slate-300/90 text-slate-800 text-[11px] font-medium"
                      >
                        {course}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Ultra-thin auto-hiding custom scrollbar (no arrows, shorter track, visible only while scrolling) */}
              {scrollMetrics.hasOverflow && (
                <div
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute right-[5.2%] top-[13%] bottom-[12%] w-[3px] rounded-full bg-slate-200/60 transition-opacity duration-300",
                    isScrolling ? "opacity-100" : "opacity-0",
                  )}
                >
                  <div
                    className="w-full rounded-full bg-slate-500/75"
                    style={{
                      height: `${Math.max(18, scrollMetrics.heightRatio * 100)}%`,
                      transform: `translateY(${
                        (scrollMetrics.topRatio *
                          (100 - Math.max(18, scrollMetrics.heightRatio * 100))) /
                        Math.max(18, scrollMetrics.heightRatio * 100) *
                        100
                      }%)`,
                    }}
                  />
                </div>
              )}
            </motion.div>
            </Dialog.Content>
            </Dialog.Root>

            {/* Desktop avatar reading the document */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 18 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="pointer-events-none select-none fixed bottom-0 right-10 z-20 hidden w-[424px] lg:block xl:w-[464px]"
            >
              <AssetImage
                src={paperAvatarSrc}
                alt={lang === "id" ? "Avatar Membaca Dokumen" : "Avatar Reading Document"}
                className="w-full h-auto block drop-shadow-[0_18px_36px_rgba(0,0,0,0.55)]"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>,
          document.body,
        )}
    </section>
  );
}
