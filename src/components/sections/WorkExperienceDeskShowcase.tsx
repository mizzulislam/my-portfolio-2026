import { useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { AnimatePresence, motion } from "motion/react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowUpAZ,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { createPortal } from "react-dom";
import { InteractiveGrid } from "../ui";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import { Tooltip } from "../ui/Tooltip";
import { cn } from "../../lib/utils";
import type { WorkItem } from "../../types";
import { WorkDialogScrollArea } from "./WorkDialogScrollArea";
import { StickyNotesGameDialog } from "./StickyNotesGameDialog";
import { deskAssetPlacement } from "@/src/features/work-experience/deskAssets";
import { DEFAULT_WORK_DESK } from "@/src/features/work-experience/workDeskContent";
import type { LandingContent } from "@/src/types/siteSettings";
import { WorkIdCard } from "./WorkIdCard";

function WorkDialogButton({ className, children, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      className={cn("glow-border-control cursor-pointer border focus-visible:outline-none", className)}
    >
      <span aria-hidden="true" className="glow-border-stroke" />
      {children}
    </button>
  );
}

interface WorkExperienceDeskShowcaseProps {
  isDark: boolean;
  lang?: "en" | "id";
  isActive?: boolean;
  workExperience: WorkItem[];
  organizationExperience: WorkItem[];
  isExperienceLoading: boolean;
  experienceFailed: boolean;
  content: LandingContent;
  fullName: string;
  onPrevSection?: () => void;
  onNextSection?: () => void;
}

export function WorkExperienceDeskShowcase({
  isDark,
  lang = "id",
  isActive = true,
  workExperience,
  organizationExperience,
  isExperienceLoading,
  experienceFailed,
  content,
  fullName,
  onPrevSection,
  onNextSection,
}: WorkExperienceDeskShowcaseProps) {
  const { assets, labels, stickers, notes } = content.work_desk;
  const txt = (key: keyof typeof labels) => labels[key][lang];
  const accessible = (key: keyof typeof labels) => txt(key) || DEFAULT_WORK_DESK.labels[key][lang];
  const artwork = stickers.filter((sticker) => sticker.image);
  const backdrop = isDark ? assets.backdropDark : assets.backdropLight;
  const deskMask = `url(${JSON.stringify(assets.desk)})`;
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [dialogKind, setDialogKind] = useState<"work" | "organization">("work");
  const titleKey = dialogKind === "organization" ? "organizationTitle" : "workTitle";
  const [isLaptopOpen, setIsLaptopOpen] = useState(false);
  const [isPanelWiped, setIsPanelWiped] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isBoxClosing, setIsBoxClosing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [locationFilter, setLocationFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [durationFilter, setDurationFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState<"recent" | "oldest" | "az">("recent");
  const [openMenu, setOpenMenu] = useState<"filters" | "sort" | null>(null);
  const [selectedExperienceId, setSelectedExperienceId] = useState<WorkItem["id"] | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const dialogTriggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const boxCloseTimerRef = useRef<number | null>(null);
  const panelWipeTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const laptopCloseTimerRef = useRef<number | null>(null);
  const sceneScrollRef = useRef<HTMLDivElement>(null);
  const dialogExperience = dialogKind === "organization" ? organizationExperience : workExperience;

  useEffect(() => {
    const sceneScroll = sceneScrollRef.current;
    if (!sceneScroll || !isActive) return;

    const frame = window.requestAnimationFrame(() => {
      sceneScroll.scrollLeft = (sceneScroll.scrollWidth - sceneScroll.clientWidth) / 2;
    });

    return () => window.cancelAnimationFrame(frame);
  }, [backdrop, isActive]);

  const locations = useMemo(
    () => Array.from(new Set(dialogExperience.map((item) => item.location).filter(Boolean))),
    [dialogExperience],
  );

  const roles = useMemo(
    () => Array.from(new Set(dialogExperience.map((item) => item.title).filter(Boolean))),
    [dialogExperience],
  );

  const durationLabel = (period: string) => {
    const monthIndex: Record<string, number> = {
      jan: 0, januari: 0, feb: 1, februari: 1, mar: 2, maret: 2, apr: 3, april: 3,
      may: 4, mei: 4, jun: 5, juni: 5, jul: 6, juli: 6, aug: 7, agustus: 7,
      sep: 8, september: 8, oct: 9, okt: 9, oktober: 9, nov: 10, november: 10,
      dec: 11, des: 11, desember: 11,
    };
    const parts = period.split("-").map((part) => part.trim());
    const parseDate = (value: string) => {
      const match = value.toLowerCase().match(/([a-z]+)\s+(\d{4})/);
      return match ? { month: monthIndex[match[1]] ?? 0, year: Number(match[2]) } : null;
    };
    const start = parseDate(parts[0] ?? "");
    const end = parts[1]?.toLowerCase().includes("sekarang") || parts[1]?.toLowerCase().includes("present")
      ? { month: new Date().getMonth(), year: new Date().getFullYear() }
      : parseDate(parts[1] ?? "");
    if (!start || !end) return "unknown";
    const months = Math.max(1, (end.year - start.year) * 12 + end.month - start.month + 1);
    return months <= 6 ? "short" : months <= 12 ? "medium" : "long";
  };

  const filteredWorkExperience = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = dialogExperience.filter((item) => {
      const searchableText = [item.title, item.company, item.location, ...item.details]
        .join(" ")
        .toLowerCase();
      const matchesQuery = !query || searchableText.includes(query);
      const matchesLocation = locationFilter === "all" || item.location === locationFilter;
      const matchesRole = roleFilter === "all" || item.title === roleFilter;
      const matchesDuration = durationFilter === "all" || durationLabel(item.period) === durationFilter;
      return matchesQuery && matchesLocation && matchesRole && matchesDuration;
    });

    if (sortOrder === "az") {
      return [...filtered].sort((a, b) => a.company.localeCompare(b.company));
    }

    return sortOrder === "oldest" ? [...filtered].reverse() : filtered;
  }, [dialogExperience, durationFilter, locationFilter, roleFilter, searchQuery, sortOrder]);

  const activeExperience = useMemo(
    () => filteredWorkExperience.find((item) => item.id === selectedExperienceId) ?? filteredWorkExperience[0],
    [filteredWorkExperience, selectedExperienceId],
  );

  useEffect(() => {
    if (filteredWorkExperience.length > 0 && !filteredWorkExperience.some((item) => item.id === selectedExperienceId)) {
      setSelectedExperienceId(filteredWorkExperience[0].id);
    }
  }, [filteredWorkExperience, selectedExperienceId]);

  const closeDialog = () => {
    if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
    if (!isDialogOpen || isClosing) return;
    dialogRef.current?.focus({ preventScroll: true });
    setIsClosing(true);
    setIsPanelWiped(false);
    setIsBoxClosing(false);
    boxCloseTimerRef.current = window.setTimeout(() => setIsBoxClosing(true), 280);
    closeTimerRef.current = window.setTimeout(() => {
      setIsDialogOpen(false);
      setIsClosing(false);
      setIsBoxClosing(false);
      laptopCloseTimerRef.current = window.setTimeout(() => setIsLaptopOpen(false), 1000);
    }, 1060);
  };

  const handleLaptopTrigger = (trigger: HTMLButtonElement) => {
    if (!isActive || isDialogOpen || isLaptopOpen) return;
    if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
    dialogTriggerRef.current = trigger;
    setDialogKind("work");
    setSelectedExperienceId(null);
    setIsClosing(false);
    setIsBoxClosing(false);
    setIsLaptopOpen(true);
    openTimerRef.current = window.setTimeout(() => {
      setIsDialogOpen(true);
    }, 1000);
  };

  const handleOrganizationTrigger = (trigger: HTMLButtonElement) => {
    if (!isActive || isDialogOpen || isLaptopOpen) return;
    if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
    dialogTriggerRef.current = trigger;
    setDialogKind("organization");
    setSelectedExperienceId(organizationExperience[0]?.id ?? null);
    setSearchQuery("");
    setLocationFilter("all");
    setRoleFilter("all");
    setDurationFilter("all");
    setSortOrder("recent");
    setIsClosing(false);
    setIsBoxClosing(false);
    openTimerRef.current = window.setTimeout(() => {
      setIsDialogOpen(true);
    }, 180);
  };

  useEffect(() => {
    return () => {
      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
      if (panelWipeTimerRef.current) window.clearTimeout(panelWipeTimerRef.current);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      if (boxCloseTimerRef.current) window.clearTimeout(boxCloseTimerRef.current);
      if (laptopCloseTimerRef.current) window.clearTimeout(laptopCloseTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isDialogOpen) {
      setIsPanelWiped(false);
      setOpenMenu(null);
      return;
    }

    panelWipeTimerRef.current = window.setTimeout(() => setIsPanelWiped(true), 760);
    return () => {
      if (panelWipeTimerRef.current) window.clearTimeout(panelWipeTimerRef.current);
    };
  }, [isDialogOpen]);

  useEffect(() => {
    if (!isDialogOpen) return;

    document.body.classList.add("work-experience-dialog-open");
    return () => document.body.classList.remove("work-experience-dialog-open");
  }, [isDialogOpen]);

  return (
    <section
      id="experience-showcase"
      className="h-full min-h-screen w-full pt-8 sm:pt-10 pb-0 relative z-20 overflow-hidden max-lg:pt-0 bg-background flex flex-col justify-between"
    >
      {/* The mobile header and navigation stay with this slide, outside the panning scene. */}
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 top-10 z-30 px-6 text-xs font-semibold uppercase tracking-[0.22em] sm:top-12 sm:px-10 sm:text-sm md:px-14 lg:hidden",
          isDark
            ? "text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]"
            : "text-slate-900/90 drop-shadow-[0_1px_4px_rgba(255,255,255,0.75)]",
        )}
      >
        {txt("heading")}
      </div>

      {isActive && (onPrevSection || onNextSection) && (
        <div className="pointer-events-none absolute inset-x-0 top-[50svh] z-30 flex -translate-y-1/2 items-center justify-between px-6 sm:px-10 md:px-14 lg:hidden">
          {onPrevSection ? (
            <button
              type="button"
              onClick={onPrevSection}
              aria-label={accessible("backToEducation")}
              className={cn(
                "pointer-events-auto inline-flex size-10 items-center justify-center rounded-full border backdrop-blur-md shadow-lg",
                isDark
                  ? "bg-slate-950/70 border-white/20 text-white"
                  : "bg-white/80 border-slate-900/10 text-slate-900",
              )}
            >
              <ChevronLeft className="size-5" />
            </button>
          ) : (
            <span />
          )}

          {onNextSection ? (
            <button
              type="button"
              onClick={onNextSection}
              aria-label={accessible("backToEducation")}
              className={cn(
                "pointer-events-auto inline-flex size-10 items-center justify-center rounded-full border backdrop-blur-md shadow-lg",
                isDark
                  ? "bg-slate-950/70 border-white/20 text-white"
                  : "bg-white/80 border-slate-900/10 text-slate-900",
              )}
            >
              <ChevronRight className="size-5" />
            </button>
          ) : (
            <span />
          )}
        </div>
      )}

      <div className="w-full max-w-7xl mx-auto px-6 sm:px-10 md:px-14 relative z-10 flex flex-col">
        {/* Top-Left Title matching Section 2 (TENTANG SAYA) & Section 3 (PENDIDIKAN SAYA) */}
        <div className="pt-2 mb-4 sm:mb-6 flex items-center justify-between gap-4 max-lg:hidden">
          <motion.span
            initial={{ opacity: 0, y: -8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className={cn(
              "inline-block text-xs sm:text-sm font-semibold uppercase tracking-[0.22em] transition-colors duration-300 max-lg:pointer-events-none",
              isDark
                ? "text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]"
                : "text-slate-900/90 drop-shadow-[0_1px_4px_rgba(255,255,255,0.75)]",
            )}
          >
            {txt("heading")}
          </motion.span>
          {isActive && ((!assets.laptopClosed && workExperience.length > 0) || (artwork.length === 0 && organizationExperience.length > 0)) && (
            <div className="flex flex-wrap justify-end gap-2 max-lg:pointer-events-auto">
              {!assets.laptopClosed && workExperience.length > 0 && (
                <WorkDialogButton type="button" aria-haspopup="dialog" onClick={(event) => handleLaptopTrigger(event.currentTarget)}
                  className="rounded-xl border border-white/20 bg-slate-950/80 px-3 py-2 text-xs text-white">
                  {accessible("workTitle")}
                </WorkDialogButton>
              )}
              {artwork.length === 0 && organizationExperience.length > 0 && (
                <WorkDialogButton type="button" aria-haspopup="dialog" onClick={(event) => handleOrganizationTrigger(event.currentTarget)}
                  className="rounded-xl border border-white/20 bg-slate-950/80 px-3 py-2 text-xs text-white">
                  {accessible("organizationTitle")}
                </WorkDialogButton>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Frozen Left & Right Section Navigation Buttons (only rendered when slide is active so tooltips never overlap) */}
      {isActive && (onPrevSection || onNextSection) && (
        <div className="pointer-events-none absolute inset-x-0 top-[50svh] -translate-y-1/2 z-30 px-6 sm:px-10 md:px-14 max-lg:hidden">
          <div className="w-full max-w-[980px] mx-auto max-lg:max-w-none flex items-center justify-between">
            {onPrevSection ? (
              <div className="pointer-events-auto">
                <Tooltip
                  label={txt("backToEducation")}
                  side="top"
                  delay={60}
                >
                  <button
                    type="button"
                    onClick={onPrevSection}
                    aria-label={accessible("backToEducation")}
                    className={cn(
                      "group relative inline-flex items-center justify-center size-10 sm:size-11 rounded-full border backdrop-blur-md shadow-sm transition-all duration-300 cursor-pointer",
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
                        className="absolute inset-[-150%] animate-[spin_2.2s_linear_infinite]"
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
            ) : (
              <div />
            )}

            {onNextSection ? (
              <div className="pointer-events-auto">
                <Tooltip
                  label={txt("backToEducation")}
                  side="top"
                  delay={60}
                >
                  <button
                    type="button"
                    onClick={onNextSection}
                    aria-label={accessible("backToEducation")}
                    className={cn(
                      "group relative inline-flex items-center justify-center size-10 sm:size-11 rounded-full border backdrop-blur-md shadow-sm transition-all duration-300 cursor-pointer",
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
                        className="absolute inset-[-150%] animate-[spin_2.2s_linear_infinite]"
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
            ) : (
              <div />
            )}
          </div>
        </div>
      )}

      <div
        ref={sceneScrollRef}
        className="max-lg:flex max-lg:min-h-screen max-lg:flex-1 max-lg:flex-col max-lg:overflow-x-auto max-lg:overflow-y-hidden max-lg:overscroll-x-contain lg:contents"
      >
        <div className="max-lg:relative max-lg:flex max-lg:w-[245%] max-lg:flex-1 max-lg:flex-col max-lg:overflow-clip lg:contents">
          <InteractiveGrid isDark={isDark} />

          {/* Office Workspace Backdrop (Dark & Light Mode) */}
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none select-none absolute inset-0 z-0 overflow-hidden transition-colors duration-300",
              isDark ? "bg-[#0F192E]" : "bg-[#CBD4E1]",
            )}
          >
            <AssetImage
              src={backdrop}
              alt=""
              // Backdrop transform controls:
              // PC: edit `lg:scale-[...]`, `lg:translate-x-[...]`, and `lg:translate-y-[...]`.
              // Mobile: edit the matching `max-lg:` values below. Keep these separate so PC is unaffected.
              className={cn(
                "work-backdrop-image w-full h-[175%] object-cover object-top -translate-y-[48.80%] lg:scale-[1.35] lg:translate-x-0 max-lg:w-full max-lg:h-full max-lg:object-contain max-lg:scale-[1.32] max-lg:translate-x-0 max-lg:translate-y-[-10.50%] transition-all duration-300",
                isDark ? "brightness-95" : "brightness-[1.02] saturate-[1.02]",
              )}
            />
            {/* Subtle top gradient so section heading remains crisp & readable */}
            <div
              className={cn(
                "absolute inset-x-0 top-0 h-28 bg-gradient-to-b to-transparent transition-colors duration-300",
                isDark ? "from-slate-950/45" : "from-white/55",
              )}
            />
          </div>

          {/* Edge-to-Edge Office Partition Desk Stage (fills 100% viewport width left-to-right) */}
          <div className="relative z-10 w-full mt-auto origin-bottom lg:scale-[1.15] lg:translate-x-0 lg:translate-y-[12.55%] max-lg:scale-[1.073] max-lg:translate-x-0 max-lg:translate-y-[12.55%]">
            <div
              className={cn(
                "relative w-full transition-[filter] duration-300",
                !assets.desk && "aspect-[2067/737]",
                isDark
                  ? "brightness-[0.84] contrast-[1.06] saturate-[0.88]"
                  : "brightness-[1.02] saturate-[1.04]",
              )}
            >
              <AssetImage
                src={assets.desk}
                alt=""
                className="w-full h-auto block select-none drop-shadow-[0_-14px_28px_rgba(2,6,23,0.52)]"
              />

              {/* Masked directional light & ambient shadow matching EducationDeskShowcase */}
              {assets.desk && <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10"
                style={{
                  WebkitMaskImage: deskMask,
                  maskImage: deskMask,
                  WebkitMaskSize: "100% 100%",
                  maskSize: "100% 100%",
                  WebkitMaskRepeat: "no-repeat",
                  maskRepeat: "no-repeat",
                  background: isDark
                    ? "linear-gradient(245deg, rgba(147, 197, 253, 0.22) 0%, rgba(59, 130, 246, 0.1) 30%, rgba(15, 23, 42, 0.08) 60%, rgba(2, 6, 23, 0.38) 100%)"
                    : "linear-gradient(245deg, rgba(255, 248, 214, 0.3) 0%, rgba(254, 240, 138, 0.12) 32%, transparent 62%, rgba(120, 53, 15, 0.1) 100%)",
                  mixBlendMode: "soft-light",
                }}
              />}

              {/* 1. Sticky Notes attached on the vertical white desk partition */}
              {assets.stickyNotes && notes.length > 0 && (
                <StickyNotesGameDialog lang={lang} content={content.work_desk} disabled={!isActive || isDialogOpen || isLaptopOpen} />
              )}

              {/* 2. One interactive organization-sticker cluster on the right side of the partition */}
              {artwork.length > 0 && <Tooltip
                label={txt("organizationTooltip")}
                side="top"
                delay={60}
                triggerClassName={deskAssetPlacement.stickerGroup}
              >
                <motion.button
                  type="button"
                  onClick={(event) => handleOrganizationTrigger(event.currentTarget)}
                  aria-haspopup="dialog"
                  disabled={!isActive || isDialogOpen || isLaptopOpen}
                  whileHover={{ y: -3, scale: 1.03 }}
                  transition={{ type: "spring", stiffness: 480, damping: 28 }}
                  aria-label={accessible("organizationTooltip")}
                  className="group relative block h-full w-full cursor-pointer appearance-none border-0 bg-transparent p-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  {artwork.map((sticker) => (
                      <AssetImage
                        key={sticker.id}
                        src={sticker.image}
                        alt=""
                        style={{ left: `${sticker.left}%`, top: `${sticker.top}%`, width: `${sticker.width}%`, rotate: `${sticker.rotation}deg` }}
                        className={cn(
                          "absolute block h-auto select-none",
                        )}
                      />
                  ))}
                </motion.button>
              </Tooltip>}

              {/* 3. Pen Holder Cup at back-left corner of center workstation */}
              <div className={cn("pointer-events-none absolute z-20", deskAssetPlacement.penHolder)}>
                <AssetImage
                  src={assets.penHolder}
                  alt=""
                  className="w-full h-auto block select-none drop-shadow-[0_8px_14px_rgba(2,6,23,0.38)]"
                />
              </div>

              {/* 4. Notebook & Lanyard ID Card on left side of desktop */}
              <div className={cn("pointer-events-none absolute z-20", deskAssetPlacement.notebook)}>
                <AssetImage
                  src={assets.notebook}
                  alt=""
                  draggable={false}
                  className="block h-auto w-full select-none drop-shadow-[0_12px_18px_rgba(2,6,23,0.42)]"
                />
                {assets.lanyard && <WorkIdCard
                  lang={lang}
                  content={content}
                  fullName={fullName}
                  disabled={!isActive || isDialogOpen || isLaptopOpen}
                />}
              </div>

              {/* 5. Laptop trigger: closed -> open for 1.5s -> dialog */}
              {assets.laptopClosed && <button
                type="button"
                disabled={!isActive || isDialogOpen}
                onClick={(event) => handleLaptopTrigger(event.currentTarget)}
                aria-haspopup="dialog"
                aria-label={accessible("workTooltip")}
                className={cn(
                  "group absolute z-20 appearance-none border-0 bg-transparent p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                  deskAssetPlacement.laptop,
                  isLaptopOpen ? deskAssetPlacement.laptopOpen : deskAssetPlacement.laptopClosed,
                  isDialogOpen ? "pointer-events-none" : "cursor-pointer",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl transition-all duration-500",
                    isLaptopOpen
                      ? "h-[72%] w-[92%] bg-primary/25 opacity-100"
                      : "h-[48%] w-[82%] bg-primary/0 opacity-0 group-hover:h-[68%] group-hover:w-[98%] group-hover:bg-primary/22 group-hover:opacity-100",
                  )}
                />
                <Tooltip
                  label={txt(isLaptopOpen ? "laptopOpenTooltip" : "workTooltip")}
                  side="top"
                  offset={isLaptopOpen ? 10 : -10}
                  delay={60}
                >
                  <AssetImage
                    src={isLaptopOpen && assets.laptopOpen ? assets.laptopOpen : assets.laptopClosed}
                    alt=""
                    className="relative w-full h-auto block select-none drop-shadow-[0_14px_22px_rgba(2,6,23,0.45)] transition-[filter] duration-500 group-hover:drop-shadow-[0_0_16px_rgba(125,211,252,0.56)]"
                  />
                </Tooltip>
              </button>}

              {/* 6. Mousepad & Wireless Mouse on right side of laptop */}
              <div className={cn("pointer-events-none absolute z-20", deskAssetPlacement.mousepad)}>
                <AssetImage
                  src={assets.mousepad}
                  alt=""
                  className="w-full h-auto block select-none drop-shadow-[0_6px_12px_rgba(2,6,23,0.34)]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isDialogOpen && (
              <motion.div
                data-lenis-prevent
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24 }}
                className={cn(
                  "fixed inset-0 z-[998] overscroll-none flex items-stretch justify-start p-0",
                  isDark
                    ? "bg-black/75"
                    : "bg-slate-100/72",
                  isDialogOpen ? "cursor-pointer" : "cursor-wait",
                )}
              >
                  <Dialog.Root open>
                  <Dialog.Overlay className="absolute inset-0 cursor-pointer" onClick={closeDialog} />
                  <Dialog.Content
                    asChild
                    aria-describedby={undefined}
                    onPointerDownOutside={(event) => event.preventDefault()}
                    onEscapeKeyDown={(event) => { event.preventDefault(); closeDialog(); }}
                    onCloseAutoFocus={(event) => {
                      event.preventDefault();
                      dialogTriggerRef.current?.focus({ preventScroll: true });
                    }}
                  >
                  <motion.div
                    ref={dialogRef}
                    tabIndex={-1}
                    data-lenis-prevent
                    initial={{ width: "0%" }}
                    animate={{ width: isBoxClosing ? "0%" : "100%" }}
                    exit={{ width: "0%" }}
                    transition={{ duration: 0.76, ease: [0.22, 1, 0.36, 1] }}
                    onClick={(event) => event.stopPropagation()}
                    className={cn(
                      "work-dialog-surface relative mt-[10.75vh] mb-[6vh] h-[78vh] shrink-0 overflow-hidden border-y shadow-[0_24px_80px_rgba(2,6,23,0.38)] backdrop-blur-xl",
                      isDark
                        ? "border-white/12 bg-slate-950/70 text-white"
                        : "border-slate-900/15 bg-[#f7f8fa]/90 text-black",
                    )}
                    data-work-dialog-theme={isDark ? "dark" : "light"}
                    data-glow-theme={isDark ? "dark" : "light"}
                  >
                    <Dialog.Title className="sr-only">
                      {accessible(titleKey)}
                    </Dialog.Title>
                    {isPanelWiped && !isClosing && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.38, ease: "easeOut" }}
                        className="flex h-full min-h-0 flex-col md:flex-row"
                      >
                        <aside className={cn(
                          "flex max-h-[35%] w-full shrink-0 flex-col border-b px-4 pt-3 md:max-h-none md:w-[min(340px,32vw)] md:min-w-[240px] md:border-b-0 md:border-r md:p-7",
                          isDark ? "border-white/10" : "border-slate-900/10",
                        )}>
                          <div className={cn("-mx-4 flex shrink-0 items-center justify-between gap-3 border-b px-4 pb-2 md:-mx-7 md:items-start md:px-7 md:pb-5", isDark ? "border-white/10" : "border-slate-900/12")}>
                            <div className="min-w-0">
                              <p
                                className={cn(
                                  "break-words font-bold tracking-tight",
                                  dialogKind === "organization"
                                    ? "text-lg sm:text-xl"
                                    : "text-xl sm:text-2xl",
                                )}
                              >
                                {txt(titleKey)}
                              </p>
                              {dialogKind === "work" && txt("workSubtitle") && (
                                <p className="mt-2 text-xs leading-relaxed text-current/65">{txt("workSubtitle")}</p>
                              )}
                            </div>
                            <WorkDialogButton
                              type="button"
                              onClick={closeDialog}
                              aria-label={accessible("close")}
                              className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/8 text-current/70 transition-colors hover:bg-white/15 hover:text-current focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                              <X className="size-4" />
                            </WorkDialogButton>
                          </div>

                          <div className="flex min-h-0 flex-1 gap-1.5 overflow-auto px-1 py-2 md:block md:space-y-1.5 md:pt-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            {filteredWorkExperience.map((item) => {
                              const isSelected = activeExperience?.id === item.id;
                              const FolderIcon = isSelected ? FolderOpen : Folder;

                              return (
                                <WorkDialogButton
                                  key={item.id}
                                  aria-pressed={isSelected}
                                  onClick={() => setSelectedExperienceId(item.id)}
                                  className={cn(
                                    "flex w-auto shrink-0 items-center gap-2.5 rounded-xl border-transparent px-3 py-2.5 text-left text-sm md:w-full",
                                    isSelected
                                      ? "bg-primary/15 font-semibold text-primary"
                                      : "text-current/60 hover:bg-white/8 hover:text-current",
                                  )}
                                >
                                  <FolderIcon aria-hidden="true" className="size-4 shrink-0" />
                                  <span className="min-w-0 truncate">{item.company}</span>
                                </WorkDialogButton>
                              );
                            })}
                          </div>
                        </aside>

                        <main className="relative flex min-h-0 min-w-0 flex-1 flex-col">
                          <div className="flex shrink-0 flex-col gap-3 border-b border-white/10 px-4 py-3 md:px-8 md:py-5">
                            <div className="flex flex-wrap items-center gap-2">
                              <label className="relative min-w-0 basis-full md:min-w-[220px] md:flex-1">
                              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-current/45" />
                              <input
                                aria-label={accessible("searchLabel")}
                                value={searchQuery}
                                onChange={(event) => setSearchQuery(event.target.value)}
                                placeholder={txt("searchHint")}
                                className="h-11 w-full rounded-xl border border-white/12 bg-white/8 pl-10 pr-4 text-sm text-current outline-none placeholder:text-current/40 focus:border-primary/65 focus:ring-2 focus:ring-primary/15"
                              />
                              </label>

                            <div className="relative">
                              <WorkDialogButton type="button" onClick={() => setOpenMenu(openMenu === "filters" ? null : "filters")} className="flex h-11 items-center gap-2 rounded-xl border border-white/12 bg-white/8 px-3 text-sm text-current/75 transition-colors hover:bg-white/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-expanded={openMenu === "filters"}>
                                <SlidersHorizontal className="size-4 text-primary" /><span>{accessible("filter")}</span><ChevronDown className="size-4 text-current/45" />
                              </WorkDialogButton>
                              {openMenu === "filters" && (
                                <div className={cn(
                                  "absolute left-0 top-[calc(100%+8px)] z-[1001] flex max-h-[min(48dvh,26rem)] w-[min(18rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border p-2 shadow-2xl backdrop-blur-xl md:left-auto md:right-0",
                                  isDark ? "border-white/12 bg-slate-900/95" : "border-slate-900/10 bg-[#f7f8fa]/98",
                                )}>
                                  <WorkDialogScrollArea
                                    contentClassName="space-y-3 py-2 pl-2 pr-6"
                                    thumbClassName="bg-primary/65"
                                  >
                                    <p className="px-2 text-xs font-semibold text-current/65">
                                      {txt("filterHeading")}
                                    </p>
                                    {[
                                      {
                                        label: txt("location"),
                                        selected: locationFilter,
                                        onSelect: setLocationFilter,
                                        options: [
                                          ["all", accessible("allLocations")],
                                          ...locations.map((location) => [location, location]),
                                        ],
                                      },
                                      {
                                        label: txt("role"),
                                        selected: roleFilter,
                                        onSelect: setRoleFilter,
                                        options: [
                                          ["all", accessible("allRoles")],
                                          ...roles.map((role) => [role, role]),
                                        ],
                                      },
                                      {
                                        label: txt("duration"),
                                        selected: durationFilter,
                                        onSelect: setDurationFilter,
                                        options: [
                                          ["all", accessible("allDurations")],
                                          ["short", accessible("short")],
                                          ["medium", accessible("medium")],
                                          ["long", accessible("long")],
                                        ],
                                      },
                                    ].map(({ label, selected, onSelect, options }, index) => (
                                      <div key={index} className="space-y-1">
                                        <p className="px-2 text-xs font-semibold text-current/65">{label}</p>
                                        {options.map(([value, optionLabel]) => (
                                          <WorkDialogButton
                                            key={value}
                                            aria-pressed={selected === value}
                                            onClick={() => onSelect(value)}
                                            className={cn(
                                              "flex w-full items-center gap-2 rounded-lg border-transparent px-2 py-2 text-left text-sm",
                                              selected === value ? "bg-primary/15 text-primary" : "text-current/80",
                                            )}
                                          >
                                            <span
                                              aria-hidden="true"
                                              className={cn(
                                                "flex size-4 shrink-0 items-center justify-center rounded border text-[10px]",
                                                selected === value ? "border-primary bg-primary text-primary-foreground" : "border-current/30",
                                              )}
                                            >
                                              {selected === value ? "✓" : ""}
                                            </span>
                                            {optionLabel}
                                          </WorkDialogButton>
                                        ))}
                                      </div>
                                    ))}
                                  </WorkDialogScrollArea>
                                  <div className="shrink-0 border-t border-border p-2">
                                    <WorkDialogButton
                                      onClick={() => setOpenMenu(null)}
                                      className="w-full rounded-lg border-primary/20 px-2 py-2 text-sm font-semibold text-primary"
                                    >
                                      {accessible("applyFilters")}
                                    </WorkDialogButton>
                                  </div>
                                </div>
                              )}
                            </div>

                            <div className="relative">
                              <WorkDialogButton type="button" onClick={() => setOpenMenu(openMenu === "sort" ? null : "sort")} className="flex h-11 items-center gap-2 rounded-xl border border-white/12 bg-white/8 px-3 text-sm text-current/75 transition-colors hover:bg-white/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-expanded={openMenu === "sort"}>
                                <ArrowUpAZ className="size-4 text-primary" /><span>{accessible(sortOrder === "az" ? "alphabet" : sortOrder)}</span><ChevronDown className="size-4 text-current/45" />
                              </WorkDialogButton>
                              {openMenu === "sort" && <div className={cn("absolute left-0 top-[calc(100%+8px)] z-[1001] w-44 rounded-xl border p-1.5 shadow-2xl md:left-auto md:right-0", isDark ? "border-white/12 bg-slate-900/95" : "border-slate-900/10 bg-white/95")}>
                                {(["recent", "oldest", "az"] as const).map((value) => <WorkDialogButton type="button" key={value} onClick={() => { setSortOrder(value); setOpenMenu(null); }} className={cn("w-full rounded-lg border-transparent px-3 py-2 text-left text-sm", sortOrder === value ? "bg-primary/15 text-primary" : "text-current/70 hover:bg-white/10 hover:text-current")}>{accessible(value === "az" ? "alphabet" : value)}</WorkDialogButton>)}
                              </div>}
                            </div>
                          </div>

                          </div>

                          <WorkDialogScrollArea
                            key={activeExperience?.id}
                            className="flex-1"
                            contentClassName="flex min-h-full flex-col px-5 py-5 pr-8 sm:px-8 sm:py-7 sm:pr-12"
                            thumbClassName={isDark ? "bg-white/65" : "bg-slate-900/50"}
                          >
                            {isExperienceLoading ? (
                              <div className="flex flex-1 items-center justify-center"><div className="size-9 animate-spin rounded-full border-2 border-primary/25 border-t-primary" /></div>
                            ) : filteredWorkExperience.length === 0 ? (
                              <div className="flex flex-1 flex-col items-center justify-center text-center text-current/60"><Search className="mb-3 size-8" /><p className="font-semibold">{txt(experienceFailed ? "loadError" : "emptyTitle")}</p>{!experienceFailed && dialogExperience.length > 0 && <p className="mt-1 text-sm">{txt("emptyHint")}</p>}</div>
                            ) : activeExperience ? (
                              <article className="mx-auto max-w-4xl pb-10">
                                <div className="flex flex-col gap-5 border-b border-white/10 pb-7 sm:flex-row sm:items-start">
                                  <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-white p-3 shadow-sm">{activeExperience.logo ? <img src={activeExperience.logo} alt={activeExperience.company} className="size-full object-contain" referrerPolicy="no-referrer" /> : <BriefcaseBusiness className="size-8 text-primary" />}</div>
                                  <div className="min-w-0 flex-1"><h2 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{activeExperience.company}</h2><p className="mt-2 text-lg font-semibold text-current/75 sm:text-xl">{activeExperience.title}</p><div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-current/60"><span className="inline-flex items-center gap-2"><CalendarDays className="size-4 text-primary" />{activeExperience.period}</span>{activeExperience.location && <span className="inline-flex items-center gap-2"><MapPin className="size-4 text-primary" />{activeExperience.location}</span>}</div></div>
                                </div>
                                {activeExperience.details.length > 0 && <div className="pt-7">{txt("contributions") && <p className="mb-4 text-sm font-semibold text-current/55">{txt("contributions")}</p>}<ul className="space-y-4">{activeExperience.details.map((detail, detailIndex) => <li key={`${activeExperience.id}-${detailIndex}`} className="flex items-start gap-3 text-base leading-relaxed text-current/78 sm:text-lg"><CheckCircle2 className="mt-1 size-5 shrink-0 text-primary" /><span>{detail}</span></li>)}</ul></div>}
                              </article>
                             ) : null}
                          </WorkDialogScrollArea>
                        </main>
                      </motion.div>
                    )}
                  </motion.div>
                  </Dialog.Content>
                  </Dialog.Root>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </section>
  );
}
