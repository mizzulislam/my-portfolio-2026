import { useCareerExperience } from "../../hooks/useCareerExperience";
import { useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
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
  Info,
  LayoutGrid,
  List,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { createPortal } from "react-dom";
import { InteractiveGrid } from "../ui";
import { landingImage } from "../../lib/landingMedia";
import officeDark from "../../assets/lighting/office-dark.png";
import officeLight from "../../assets/lighting/office-light.png";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import { Tooltip } from "../ui/Tooltip";
import { cn } from "../../lib/utils";
import type { WorkItem } from "../../types";
import { WorkDialogScrollArea } from "./WorkDialogScrollArea";
import { DeskGameDialogPanel, DeskGameDialogText, deskGameDialogControl } from "./DeskGameDialog";
import { StickyNotesGameDialog } from "./StickyNotesGameDialog";
import { deskAssetPlacement } from "@/src/features/work-experience/deskAssets";
import { DEFAULT_WORK_DESK } from "@/src/features/work-experience/workDeskContent";
import type { LandingContent } from "@/src/types/siteSettings";
import { WorkIdCard } from "./WorkIdCard";
import { DeskTourButton } from "./DeskTourButton";
import { DeskDialogClose, DeskTouchHint, deskTouchGlow } from "./DeskObjectControls";
import { useDeskObjectPreview } from "@/src/features/desk-tour/useDeskObjectPreview";
import { captureDeskView, restoreDeskView, type DeskView } from "../../lib/deskView";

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
  autoStartGuide?: boolean;
  content: LandingContent;
  fullName: string;
  onPrevSection?: () => void;
  onNextSection?: () => void;
}

export function WorkExperienceDeskShowcase({
  isDark,
  lang = "id",
  isActive = true,
  autoStartGuide = false,
  content,
  fullName,
  onPrevSection,
  onNextSection,
}: WorkExperienceDeskShowcaseProps) {
  const {
    work: workExperience,
    org: organizationExperience,
    loading: isExperienceLoading,
    failed: experienceFailed,
  } = useCareerExperience(lang);
  const { assets, labels, stickers, notes } = content.work_desk;
  const txt = (key: keyof typeof labels) => labels[key]?.[lang] ?? "";
  const accessible = (key: keyof typeof labels) => txt(key) || DEFAULT_WORK_DESK.labels[key][lang];
  const artwork = stickers.filter((sticker) => sticker.image);
  const backdrop = isDark ? assets.backdropDark : assets.backdropLight;
  const deskMask = `url(${JSON.stringify(landingImage(assets.desk))})`;
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isMobileDialog, setIsMobileDialog] = useState(false);
  const reduceMotion = useReducedMotion();
  const touch = useDeskObjectPreview(isActive);
  const [dialogKind, setDialogKind] = useState<"work" | "organization">("work");
  const titleKey = dialogKind === "organization" ? "organizationTitle" : "workTitle";
  const workInfoTitle = lang === "id" ? "Tentang pengalaman kerja" : "About work experience";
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
  const [showWorkDescription, setShowWorkDescription] = useState(false);
  const [selectedExperienceId, setSelectedExperienceId] = useState<WorkItem["id"] | null>(null);
  const [mobileExperienceId, setMobileExperienceId] = useState<WorkItem["id"] | null>(null);
  const [experienceViewMode, setExperienceViewMode] = useState<"list" | "grid">("list");
  const isExperienceGrid = experienceViewMode === "grid";
  const ExperienceEntryButton = isExperienceGrid ? "button" : WorkDialogButton;
  const openTimerRef = useRef<number | null>(null);
  const dialogViewRef = useRef<DeskView | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const filterMenuRef = useRef<HTMLDivElement>(null);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const returnFolderFocusRef = useRef<WorkItem["id"] | null>(null);
  const mobileDetailHeadingRef = useRef<HTMLHeadingElement>(null);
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
  const mobileExperience = mobileExperienceId === null
    ? undefined
    : dialogExperience.find((item) => item.id === mobileExperienceId);

  useEffect(() => {
    if (isDialogOpen && isMobileDialog && mobileExperienceId !== null) {
      mobileDetailHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [isDialogOpen, isMobileDialog, mobileExperienceId]);

  useEffect(() => {
    if (filteredWorkExperience.length > 0 && !filteredWorkExperience.some((item) => item.id === selectedExperienceId)) {
      setSelectedExperienceId(filteredWorkExperience[0].id);
    }
  }, [filteredWorkExperience, selectedExperienceId]);

  const closeDialog = () => {
    if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
    if (!isDialogOpen || isClosing) return;
    if (isMobileDialog) {
      setIsDialogOpen(false);
      setIsLaptopOpen(false);
      return;
    }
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
    const mobile = window.matchMedia("(width < 64rem)").matches;
    dialogViewRef.current = captureDeskView(trigger);
    setIsMobileDialog(mobile);
    setDialogKind("work");
    setSelectedExperienceId(null);
    setMobileExperienceId(null);
    returnFolderFocusRef.current = null;
    setShowWorkDescription(false);
    setIsClosing(false);
    setIsBoxClosing(false);
    setIsLaptopOpen(true);
    openTimerRef.current = window.setTimeout(() => {
      setIsDialogOpen(true);
    }, mobile ? (reduceMotion ? 0 : 280) : 1000);
  };

  const handleOrganizationTrigger = (trigger: HTMLButtonElement) => {
    if (!isActive || isDialogOpen || isLaptopOpen) return;
    if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
    const mobile = window.matchMedia("(width < 64rem)").matches;
    dialogViewRef.current = captureDeskView(trigger);
    setIsMobileDialog(mobile);
    setDialogKind("organization");
    setSelectedExperienceId(organizationExperience[0]?.id ?? null);
    setMobileExperienceId(null);
    returnFolderFocusRef.current = null;
    setShowWorkDescription(false);
    setSearchQuery("");
    setLocationFilter("all");
    setRoleFilter("all");
    setDurationFilter("all");
    setSortOrder("recent");
    setIsClosing(false);
    setIsBoxClosing(false);
    if (mobile) setIsDialogOpen(true);
    else openTimerRef.current = window.setTimeout(() => setIsDialogOpen(true), 180);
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

    if (isMobileDialog) return;
    panelWipeTimerRef.current = window.setTimeout(() => setIsPanelWiped(true), 760);
    return () => {
      if (panelWipeTimerRef.current) window.clearTimeout(panelWipeTimerRef.current);
    };
  }, [isDialogOpen, isMobileDialog]);

  useEffect(() => {
    if (!isDialogOpen) return;

    document.body.classList.add("work-experience-dialog-open");
    return () => document.body.classList.remove("work-experience-dialog-open");
  }, [isDialogOpen]);

  useEffect(() => {
    if (!isDialogOpen || !openMenu) return;

    const menuRef = openMenu === "filters" ? filterMenuRef : sortMenuRef;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        setOpenMenu(null);
      }
    };

    document.addEventListener("click", closeOnOutsideClick, true);
    return () => document.removeEventListener("click", closeOnOutsideClick, true);
  }, [isDialogOpen, openMenu]);

  const detailExperience = isMobileDialog ? mobileExperience : activeExperience;
  const thumbClassName = isDark ? "bg-white/65" : "bg-slate-900/50";

  const experienceStatus = isExperienceLoading ? (
    <div role="status" className="flex flex-1 items-center justify-center">
      <div
        aria-label={lang === "id" ? "Memuat pengalaman" : "Loading experiences"}
        className="size-9 animate-spin rounded-full border-2 border-primary/25 border-t-primary"
      />
    </div>
  ) : filteredWorkExperience.length === 0 ? (
    <div className="flex flex-1 flex-col items-center justify-center text-center text-current/60">
      <Search aria-hidden="true" className="mb-3 size-8" />
      <p className="font-semibold">{txt(experienceFailed ? "loadError" : "emptyTitle")}</p>
      {!experienceFailed && dialogExperience.length > 0 && <p className="mt-1 text-sm">{txt("emptyHint")}</p>}
    </div>
  ) : null;

  const experienceDetails = detailExperience && (
    <article className="mx-auto max-w-4xl pb-10">
      <div className="flex flex-col gap-5 border-b border-white/10 pb-7 sm:flex-row sm:items-start">
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-white p-3 shadow-sm">
          {detailExperience.logo ? (
            <AssetImage src={detailExperience.logo} alt={detailExperience.company} className="size-full object-contain" />
          ) : (
            <BriefcaseBusiness aria-hidden="true" className="size-8 text-primary" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h2
            ref={isMobileDialog ? mobileDetailHeadingRef : undefined}
            tabIndex={isMobileDialog ? -1 : undefined}
            className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl"
          >
            {detailExperience.company}
          </h2>
          <p className="mt-2 text-lg font-semibold text-current/75 sm:text-xl">{detailExperience.title}</p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-current/60">
            <span className="inline-flex items-center gap-2">
              <CalendarDays aria-hidden="true" className="size-4 text-primary" />
              {detailExperience.period}
            </span>
            {detailExperience.location && (
              <span className="inline-flex items-center gap-2">
                <MapPin aria-hidden="true" className="size-4 text-primary" />
                {detailExperience.location}
              </span>
            )}
          </div>
        </div>
      </div>
      {detailExperience.details.length > 0 && (
        <div className="pt-7">
          {txt("contributions") && <p className="mb-4 text-sm font-semibold text-current/55">{txt("contributions")}</p>}
          <ul className="space-y-4">
            {detailExperience.details.map((detail, index) => (
              <li key={index} className="flex items-start gap-3 text-base leading-relaxed text-current/78 sm:text-lg">
                <CheckCircle2 aria-hidden="true" className="mt-1 size-5 shrink-0 text-primary" />
                <span>{detail}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );

  const workInfoDialog = dialogKind === "work" && txt("workSubtitle") && (
    <Dialog.Root open={showWorkDescription} onOpenChange={setShowWorkDescription}>
      <Dialog.Trigger asChild>
        <WorkDialogButton
          type="button"
          aria-label={workInfoTitle}
          className="flex size-8 shrink-0 items-center justify-center rounded-full border-transparent text-current/65 transition-colors hover:text-current focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Info className="size-4" />
        </WorkDialogButton>
      </Dialog.Trigger>
      <DeskGameDialogPanel
        title={workInfoTitle}
        description={txt("workSubtitle")}
        closeLabel={accessible("close")}
        onClose={() => setShowWorkDescription(false)}
        reducedMotion={reduceMotion ?? false}
        nested
        avatar={notes.find((note) => note.avatar)}
        footer={(
          <Dialog.Close className={cn(deskGameDialogControl, "ml-auto")}>
            {accessible("close")}
          </Dialog.Close>
        )}
      >
        <div aria-hidden="true" className="pr-10">
          <DeskGameDialogText text={txt("workSubtitle")} reducedMotion={reduceMotion ?? false} />
        </div>
      </DeskGameDialogPanel>
    </Dialog.Root>
  );

  const toolbar = (
    <div className={cn(
      "flex shrink-0 flex-col gap-3 border-b border-white/10 px-4 py-3 max-lg:relative max-lg:z-20 md:px-8 md:py-5",
      !isDark && "lg:border-slate-900/12",
    )}>
      <div className="flex flex-nowrap items-center gap-2">
        <label className="relative min-w-0 basis-full flex-1 max-lg:basis-auto lg:min-w-[220px]">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-current/45" />
          <input
            aria-label={accessible("searchLabel")}
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={txt("searchHint")}
            className="h-11 w-full rounded-xl border border-white/12 bg-white/8 pl-10 pr-4 text-sm text-current outline-none placeholder:text-current/40 focus:border-primary/65 focus:ring-2 focus:ring-primary/15"
          />
        </label>

        <div ref={filterMenuRef} className="lg:relative">
          <WorkDialogButton
            onClick={() => setOpenMenu((menu) => menu === "filters" ? null : "filters")}
            className="flex h-11 shrink-0 items-center gap-2 rounded-xl border border-white/12 bg-white/8 px-3 text-sm text-current/75 transition-colors hover:bg-white/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary max-lg:size-11 max-lg:justify-center max-lg:px-0"
            aria-label={accessible("filter")}
            aria-expanded={openMenu === "filters"}
          >
            <SlidersHorizontal aria-hidden="true" className="size-4 text-primary" />
            <span className="max-lg:hidden">{accessible("filter")}</span>
            <ChevronDown aria-hidden="true" className="size-4 text-current/45 max-lg:hidden" />
          </WorkDialogButton>
          {openMenu === "filters" && (
            <div className={cn(
              "absolute top-[calc(100%+8px)] z-[1001] flex max-h-[min(48dvh,26rem)] w-[min(18rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border p-2 shadow-2xl backdrop-blur-xl max-lg:right-4 max-lg:top-[calc(100%-0.25rem)] lg:right-0",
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

        <div ref={sortMenuRef} className="lg:relative">
          <WorkDialogButton
            onClick={() => setOpenMenu((menu) => menu === "sort" ? null : "sort")}
            className="flex h-11 shrink-0 items-center gap-2 rounded-xl border border-white/12 bg-white/8 px-3 text-sm text-current/75 transition-colors hover:bg-white/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary max-lg:size-11 max-lg:justify-center max-lg:px-0"
            aria-label={isMobileDialog ? (lang === "id" ? "Urutkan" : "Sort") : accessible(sortOrder === "az" ? "alphabet" : sortOrder)}
            aria-expanded={openMenu === "sort"}
          >
            <ArrowUpAZ aria-hidden="true" className="size-4 text-primary" />
            <span className="max-lg:hidden">{accessible(sortOrder === "az" ? "alphabet" : sortOrder)}</span>
            <ChevronDown aria-hidden="true" className="size-4 text-current/45 max-lg:hidden" />
          </WorkDialogButton>
          {openMenu === "sort" && (
            <div className={cn(
              "absolute top-[calc(100%+8px)] z-[1001] w-44 max-w-[calc(100%-2rem)] rounded-xl border p-1.5 shadow-2xl max-lg:right-4 max-lg:top-[calc(100%-0.25rem)] lg:right-0 lg:max-w-none",
              isDark ? "border-white/12 bg-slate-900/95" : "border-slate-900/10 bg-white/95",
            )}>
              {(["recent", "oldest", "az"] as const).map((value) => (
                <WorkDialogButton
                  key={value}
                  aria-pressed={sortOrder === value}
                  onClick={() => {
                    setSortOrder(value);
                    setOpenMenu(null);
                  }}
                  className={cn(
                    "w-full rounded-lg border-transparent px-3 py-2 text-left text-sm",
                    sortOrder === value ? "bg-primary/15 text-primary" : "text-current/70 hover:bg-white/10 hover:text-current",
                  )}
                >
                  {accessible(value === "az" ? "alphabet" : value)}
                </WorkDialogButton>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <section
      id="experience-showcase"
      {...touch.sectionHandlers}
      className="h-full min-h-dvh md:min-h-screen w-full pt-8 sm:pt-10 pb-0 relative z-20 overflow-hidden [contain:layout_paint] max-lg:pt-0 bg-background flex flex-col justify-between"
    >
      {/* Keep the heading anchored to the slide while the office scene pans. */}
      <div className="showcase-title-position">
        <h2
          className={cn(
            "showcase-title-text",
            isDark
              ? "text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]"
              : "text-slate-900/90 drop-shadow-[0_1px_4px_rgba(255,255,255,0.75)]",
          )}
        >
          <span>{txt("heading")}</span>
          {isActive && !isDialogOpen && !isLaptopOpen && (
            <DeskTourButton kind="work" lang={lang} autoStart={autoStartGuide} />
          )}
        </h2>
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
              data-desk-tour="switch-section"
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
        <div className="pt-2 mb-4 sm:mb-6 flex min-h-7 items-center justify-end gap-4 max-lg:hidden">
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
                    data-desk-tour="switch-section"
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
        data-desk-tour-scroller=""
        className="max-lg:flex max-lg:min-h-screen max-lg:flex-1 max-lg:flex-col max-lg:overflow-x-auto max-lg:overflow-y-hidden max-lg:overscroll-x-contain lg:contents"
      >
        <div className="max-lg:relative max-lg:flex max-lg:w-[245%] max-lg:flex-1 max-lg:flex-col max-lg:overflow-clip lg:contents">
          <InteractiveGrid isDark={isDark} active={isActive} />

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
                "relative w-full",
                isActive && "md:[transform:translateZ(0)] md:[backface-visibility:hidden]",
                !assets.desk && "aspect-[2067/737]",
                isDark
                  ? "md:brightness-[0.84] md:contrast-[1.06] md:saturate-[0.88]"
                  : "md:brightness-[1.02] md:saturate-[1.04]",
              )}
            >
              <AssetImage
                src={assets.desk}
                alt=""
                className="w-full h-auto block select-none md:drop-shadow-[0_-14px_28px_rgba(2,6,23,0.52)]"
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
                  // A custom CMS desk can have a different aspect ratio and light angle.
                  background: assets.desk === DEFAULT_WORK_DESK.assets.desk
                    ? `url(${isDark ? officeDark : officeLight}) center / 100% 100% no-repeat`
                    : isDark
                    ? "linear-gradient(245deg, rgba(147, 197, 253, 0.22) 0%, rgba(59, 130, 246, 0.1) 30%, rgba(15, 23, 42, 0.08) 60%, rgba(2, 6, 23, 0.38) 100%)"
                    : "linear-gradient(245deg, rgba(255, 248, 214, 0.3) 0%, rgba(254, 240, 138, 0.12) 32%, transparent 62%, rgba(120, 53, 15, 0.1) 100%)",
                  mixBlendMode: "soft-light",
                }}
              />}

              {/* 1. Sticky Notes attached on the vertical white desk partition */}
              {assets.stickyNotes && notes.length > 0 && (
                <StickyNotesGameDialog lang={lang} content={content.work_desk} disabled={!isActive || isDialogOpen || isLaptopOpen} touch={touch} />
              )}

              {/* 2. One interactive organization-sticker cluster on the right side of the partition */}
              {artwork.length > 0 && <Tooltip
                label={txt("organizationTooltip")}
                side="top"
                delay={60}
                deskTrigger
                triggerClassName={deskAssetPlacement.stickerGroup}
              >
                <motion.button
                  type="button"
                  data-desk-tour="stickers"
                  data-desk-object="stickers"
                  onClick={(event) => {
                    if (touch.activate(event, accessible("organizationTooltip"))) handleOrganizationTrigger(event.currentTarget);
                  }}
                  aria-haspopup="dialog"
                  disabled={!isActive || isDialogOpen || isLaptopOpen}
                  whileHover={{ y: -3, scale: 1.03 }}
                  transition={{ type: "spring", stiffness: 480, damping: 28 }}
                  aria-label={accessible("organizationTooltip")}
                  className={cn(
                    "group relative block h-full w-full cursor-pointer appearance-none border-0 bg-transparent p-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                    touch.preview?.object === "stickers" && deskTouchGlow,
                  )}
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
                  touch={touch}
                  disabled={!isActive || isDialogOpen || isLaptopOpen}
                />}
              </div>

              {/* Open the laptop before revealing the experience panel. */}
              {assets.laptopClosed && <button
                type="button"
                data-desk-tour="laptop"
                data-desk-object="laptop"
                disabled={!isActive || isDialogOpen}
                onClick={(event) => {
                  if (touch.activate(event, accessible("workTooltip"))) handleLaptopTrigger(event.currentTarget);
                }}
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
                    "pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl transition-all duration-500 max-md:hidden",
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
                  deskTrigger
                >
                  <AssetImage
                    src={isLaptopOpen && assets.laptopOpen ? assets.laptopOpen : assets.laptopClosed}
                    alt=""
                    className={cn(
                      "relative block h-auto w-full select-none transition-[filter] duration-300",
                      touch.preview?.object === "laptop"
                        ? deskTouchGlow
                        : "drop-shadow-[0_14px_22px_rgba(2,6,23,0.45)] group-hover:drop-shadow-[0_0_16px_rgba(125,211,252,0.56)]",
                    )}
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

      {touch.preview && <DeskTouchHint key={touch.preview.object} preview={touch.preview} lang={lang} />}

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isDialogOpen && (
              <motion.div
                data-lenis-prevent
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.24 }}
                className={cn(
                  "fixed inset-0 z-[1100] overscroll-none flex items-stretch justify-start p-0 lg:z-[998]",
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
                      const view = dialogViewRef.current;
                      dialogViewRef.current = null;
                      window.requestAnimationFrame(() => restoreDeskView(view));
                    }}
                  >
                  <motion.div
                    ref={dialogRef}
                    tabIndex={-1}
                    data-lenis-prevent
                    initial={isMobileDialog ? false : { width: "0%" }}
                    animate={isMobileDialog ? undefined : { width: isBoxClosing ? "0%" : "100%" }}
                    exit={isMobileDialog ? undefined : { width: "0%" }}
                    transition={{ duration: reduceMotion ? 0 : 0.76, ease: [0.22, 1, 0.36, 1] }}
                    onClick={(event) => event.stopPropagation()}
                    className={cn(
                      "work-dialog-surface relative h-dvh w-full shrink-0 overflow-hidden shadow-[0_24px_80px_rgba(2,6,23,0.38)] max-lg:bg-background max-lg:pt-[env(safe-area-inset-top)] lg:mt-[10.75vh] lg:mb-[6vh] lg:h-[78vh] lg:border-y lg:backdrop-blur-xl",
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
                    {(isMobileDialog || isPanelWiped) && !isClosing && (
                      <motion.div
                        initial={isMobileDialog ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.38, ease: "easeOut" }}
                        className={cn("flex h-full min-h-0", isMobileDialog ? "flex-col" : "flex-row")}
                      >
                        {isMobileDialog ? (
                          <>
                            <header className={cn(
                              "flex shrink-0 items-center justify-between gap-3 border-b px-4 py-2.5",
                              isDark ? "border-white/10" : "border-slate-900/12",
                            )}>
                              <div className="flex min-w-0 items-center gap-1">
                                <p className="min-w-0 text-xl font-bold leading-tight tracking-tight">{accessible(titleKey)}</p>
                                {workInfoDialog}
                              </div>
                              <DeskDialogClose label={accessible("close")} onClick={closeDialog} className="static size-9 shrink-0" />
                            </header>

                            {!mobileExperience && toolbar}

                            <div className={cn(
                              "flex min-h-11 shrink-0 items-center justify-between gap-3 border-b px-4 py-1.5",
                              isDark ? "border-white/10" : "border-slate-900/12",
                              mobileExperience && "max-[360px]:px-3",
                            )}>
                              <nav
                                aria-label={lang === "id" ? "Lokasi di pengalaman" : "Experience navigation"}
                                className="flex min-w-0 items-center justify-start gap-1 text-left text-[clamp(0.625rem,3vw,0.6875rem)] leading-tight font-semibold whitespace-nowrap sm:gap-1.5"
                              >
                                {mobileExperience ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        returnFolderFocusRef.current = mobileExperience.id;
                                        setMobileExperienceId(null);
                                      }}
                                      aria-label={lang === "id" ? `Kembali ke ${accessible(titleKey)}` : `Back to ${accessible(titleKey)}`}
                                      className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded text-primary focus-visible:outline-2 focus-visible:outline-ring"
                                    >
                                      <ChevronLeft aria-hidden="true" className="size-3 shrink-0" />
                                      {accessible(titleKey)}
                                    </button>
                                    <span aria-hidden="true" className="text-current/45">/</span>
                                    <span aria-current="page" title={mobileExperience.company} className="min-w-0 truncate text-current/80">
                                      {mobileExperience.company}
                                    </span>
                                  </>
                                ) : (
                                  <span aria-current="page" className="text-current/80">{accessible(titleKey)}</span>
                                )}
                              </nav>
                              {!mobileExperience && (
                                <div
                                  role="group"
                                  aria-label={lang === "id" ? "Tampilan pengalaman" : "Experience view"}
                                  className="flex shrink-0 rounded-lg border border-border bg-muted/50 p-0.5"
                                >
                                  {([
                                    { mode: "list", icon: List, label: lang === "id" ? "Tampilan daftar" : "List view" },
                                    { mode: "grid", icon: LayoutGrid, label: lang === "id" ? "Tampilan grid" : "Grid view" },
                                  ] as const).map(({ mode, icon: Icon, label }) => (
                                    <button
                                      key={mode}
                                      type="button"
                                      aria-label={label}
                                      aria-pressed={experienceViewMode === mode}
                                      onClick={() => setExperienceViewMode(mode)}
                                      className={cn(
                                        "inline-flex size-8 items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-ring",
                                        experienceViewMode === mode ? "bg-primary/15 text-primary" : "text-current/55",
                                      )}
                                    >
                                      <Icon aria-hidden="true" className="size-4" />
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>

                            {mobileExperience ? (
                              <WorkDialogScrollArea
                                key={mobileExperience.id}
                                className="flex-1"
                                contentClassName="px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5"
                                thumbClassName={thumbClassName}
                              >
                                {experienceDetails}
                              </WorkDialogScrollArea>
                            ) : (
                              <WorkDialogScrollArea
                                className="flex-1"
                                contentClassName="flex min-h-full flex-col px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2"
                                thumbClassName={thumbClassName}
                              >
                                {experienceStatus ?? (
                                  <ul className={cn("grid", isExperienceGrid ? "grid-cols-2 gap-2.5 pt-1" : "grid-cols-1 items-start gap-1.5")}>
                                    {filteredWorkExperience.map((item) => (
                                      <li key={item.id} className="min-w-0">
                                        <ExperienceEntryButton
                                          type="button"
                                          ref={(node) => {
                                            if (node && returnFolderFocusRef.current === item.id) {
                                              returnFolderFocusRef.current = null;
                                              node.focus();
                                            }
                                          }}
                                          onClick={() => {
                                            setOpenMenu(null);
                                            setMobileExperienceId(item.id);
                                          }}
                                          className={cn(
                                            "flex w-full rounded-xl text-left focus-visible:ring-2 focus-visible:ring-primary",
                                            isExperienceGrid
                                              ? [
                                                  "h-full min-h-32 cursor-pointer flex-col gap-3 border bg-linear-to-br p-3",
                                                  "active:ring-1 active:ring-primary/45 motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]",
                                                  isDark
                                                    ? "border-white/12 from-slate-800 via-[#131f33] to-[#0c1526] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_4px_12px_rgba(0,0,0,0.24)]"
                                                    : "border-slate-900/10 from-white via-white to-[#eaf0fa] shadow-[inset_0_1px_0_#fff,0_4px_12px_rgba(15,23,42,0.08)]",
                                                ]
                                              : "min-h-12 items-center gap-2.5 border-transparent px-3 py-2.5 text-sm text-current/75 hover:bg-primary/10 hover:text-primary",
                                          )}
                                        >
                                          {isExperienceGrid ? (
                                            <>
                                              <span className="flex w-full items-start justify-between gap-2">
                                                <AssetImage
                                                  src={item.logo}
                                                  alt=""
                                                  width={40}
                                                  height={40}
                                                  decoding="async"
                                                  className="size-10 shrink-0 rounded-lg bg-white object-contain p-1 shadow-sm"
                                                  fallback={
                                                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/12 text-primary ring-1 ring-primary/15 ring-inset">
                                                      <Folder aria-hidden="true" className="size-5" />
                                                    </span>
                                                  }
                                                />
                                                <span aria-hidden="true" className={cn(
                                                  "grid size-6 shrink-0 place-items-center rounded-full ring-1 ring-inset",
                                                  isDark ? "bg-sky-400/10 text-sky-300 ring-sky-300/15" : "bg-blue-50 text-blue-700 ring-blue-700/12",
                                                )}>
                                                  <ChevronRight className="size-3.5" />
                                                </span>
                                              </span>
                                              <span className="flex w-full min-w-0 flex-col gap-1">
                                                <span className={cn("wrap-anywhere text-sm font-semibold leading-tight", isDark ? "text-slate-50" : "text-slate-900")}>
                                                  {item.company}
                                                </span>
                                                {item.title && (
                                                  <span className={cn("wrap-anywhere text-xs leading-snug", isDark ? "text-slate-400" : "text-slate-600")}>
                                                    {item.title}
                                                  </span>
                                                )}
                                              </span>
                                            </>
                                          ) : (
                                            <>
                                              <Folder aria-hidden="true" className="size-4 shrink-0 text-primary" />
                                              <span className="min-w-0 wrap-anywhere">{item.company}</span>
                                              <ChevronRight aria-hidden="true" className="ml-auto size-4 shrink-0 text-current/45" />
                                            </>
                                          )}
                                        </ExperienceEntryButton>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </WorkDialogScrollArea>
                            )}
                          </>
                        ) : (
                          <>
                            <aside className={cn(
                              "flex w-[min(340px,32vw)] min-w-[240px] shrink-0 flex-col border-r",
                              isDark ? "border-white/10" : "border-slate-900/10",
                            )}>
                              <header className={cn(
                                "flex shrink-0 items-center justify-between gap-3 border-b px-7 py-5",
                                isDark ? "border-white/10" : "border-slate-900/12",
                              )}>
                                <div className="flex min-h-11 min-w-0 items-center gap-1">
                                  <p title={accessible(titleKey)} className="min-w-0 truncate text-lg leading-tight font-bold tracking-tight">
                                    {accessible(titleKey)}
                                  </p>
                                  {workInfoDialog}
                                </div>
                                <WorkDialogButton
                                  type="button"
                                  onClick={closeDialog}
                                  aria-label={accessible("close")}
                                  className="hidden size-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/8 text-current/70 transition-colors hover:bg-white/15 hover:text-current focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:flex"
                                >
                                  <X className="size-4" />
                                </WorkDialogButton>
                              </header>
                              <div className="mx-7 mb-7 min-h-0 flex-1 space-y-1.5 overflow-auto px-1 pb-2 pt-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                                {filteredWorkExperience.map((item) => {
                                  const isSelected = activeExperience?.id === item.id;
                                  const FolderIcon = isSelected ? FolderOpen : Folder;

                                  return (
                                    <WorkDialogButton
                                      key={item.id}
                                      aria-pressed={isSelected}
                                      onClick={() => setSelectedExperienceId(item.id)}
                                      className={cn(
                                        "flex w-full shrink-0 items-center gap-2.5 rounded-xl border-transparent px-3 py-2.5 text-left text-sm",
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
                              {toolbar}
                              <WorkDialogScrollArea
                                key={activeExperience?.id}
                                className="flex-1"
                                contentClassName="flex min-h-full flex-col px-5 py-5 pr-8 sm:px-8 sm:py-7 sm:pr-12"
                                thumbClassName={thumbClassName}
                              >
                                {experienceStatus ?? experienceDetails}
                              </WorkDialogScrollArea>
                            </main>
                          </>
                        )}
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
