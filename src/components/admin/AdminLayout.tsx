import { adminLabels } from "./adminLabels";
import { useTheme } from "@/src/app/ThemeContext";
import React, { ReactNode, useState, useEffect, useId, useLayoutEffect, useRef } from "react";
import { User } from "@supabase/supabase-js";
import { motion, AnimatePresence } from "motion/react";
import {
  Folder,
  Mail,
  PanelBottom,
  MessageSquare,
  Award,
  Briefcase,
  Zap,
  Image,
  LogOut,
  LayoutDashboard,
  Monitor,
  BookOpen,
  BookMarked,
  Building2,
  Users,
  User as UserIcon,
  Sliders,
  Server,
  GraduationCap,
  ListChecks,
  ChartNoAxesCombined,
  PenTool,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  Menu,
  X,
  ExternalLink,
  Sun,
  Moon,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/src/lib/utils";
import { CMS_DATABASE_PING_EVENT, measureDatabaseLatency } from "@/src/lib/api/cmsMaintenance";
import { Tooltip } from "@/src/components/ui/Tooltip";
import * as Dialog from "@radix-ui/react-dialog";
import { portfolioModeLabels, type PortfolioMode } from "@/src/types/portfolioMode";
import "./admin-theme.css";

interface MenuEntry {
  key: string;
  label: string;
  pageLabel?: string;
  icon: LucideIcon;
  children?: MenuEntry[];
}

const MENU_GROUPS: { id: string; entries: MenuEntry[] }[] = [
  { id: "main", entries: [
    { key: "overview", label: adminLabels["overview"], icon: LayoutDashboard },
    { key: "messages", label: adminLabels["messages"], icon: MessageSquare },
  ] },
  {
    id: "content",
    entries: [
      { key: "hero", label: adminLabels["hero"], icon: Monitor },
      { key: "about-me", label: adminLabels["about-me"], icon: UserIcon },
      { key: "education", label: "Pendidikan", icon: GraduationCap, children: [
        { key: "education-formal", label: adminLabels["education-formal"], icon: BookOpen },
        { key: "education-nonformal", label: adminLabels["education-nonformal"], icon: BookMarked },
      ] },
      { key: "experience-group", label: "Pengalaman", icon: Briefcase, children: [
        { key: "experience-work", label: adminLabels["experience-work"], icon: Building2 },
        { key: "experience-org", label: adminLabels["experience-org"], icon: Users },
      { key: "experience", label: adminLabels.experience, icon: Briefcase },
      ] },
      { key: "work-approach", label: adminLabels["work-approach"], icon: ListChecks },
      { key: "projects", label: adminLabels["projects"], icon: Folder },
      { key: "skills", label: adminLabels["skills"], icon: Zap },
      { key: "certifications", label: adminLabels["certifications"], icon: Award },
      { key: "contact", label: adminLabels["contact"], icon: Mail },
      { key: "footer", label: adminLabels["footer"], icon: PanelBottom },
      { key: "about", label: adminLabels["about"], icon: Image },
    ],
  },
  { id: "config", entries: [
    { key: "settings", label: adminLabels["settings"], icon: Sliders },
    { key: "system", label: adminLabels["system"], icon: Server },
  ] },
];
const topLevelMenus = MENU_GROUPS.flatMap((group) => group.entries);

function AccountMenu({ email, onLogout }: { email?: string; onLogout: () => void }) {
  return (
    <Dialog.Root modal={false}>
      <Dialog.Trigger asChild>
        <button type="button" aria-label="Menu profil" className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-xl border border-border bg-muted/40 text-primary hover:bg-muted/70 focus-visible:outline-2 focus-visible:outline-primary">
          <UserIcon size={14} />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content aria-describedby={undefined} className="fixed right-3 top-14 z-[10001] w-[min(16rem,calc(100vw-1.5rem))] rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-xl">
          <Dialog.Title className="px-2 pt-1 text-sm font-semibold">Administrator</Dialog.Title>
          {email && <p title={email} className="truncate px-2 pb-2 text-xs text-muted-foreground">{email}</p>}
          <Dialog.Close asChild>
            <button type="button" onClick={onLogout} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm font-medium text-destructive hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-destructive">
              <LogOut size={15} /> Keluar Sistem
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface PortfolioModeSwitcherProps {
  portfolioMode: PortfolioMode;
  onPortfolioModeChange: (mode: PortfolioMode) => void;
}

const portfolioModeOptions = [
  { value: "analyst", shortLabel: "FAT", icon: ChartNoAxesCombined },
  { value: "creator", shortLabel: "Seni", icon: PenTool },
] as const;

function PortfolioModeSwitcher({ portfolioMode, onPortfolioModeChange }: PortfolioModeSwitcherProps) {
  const groupId = useId();
  return (
    <div
      role="radiogroup"
      aria-label="Mode konten portofolio"
      className="relative isolate grid h-9 w-24 shrink-0 grid-cols-2 gap-x-[var(--mode-gap)] rounded-xl border border-input bg-card p-[3px] [--mode-gap:0.25rem] lg:mr-1 lg:w-[12.25rem] lg:[--mode-gap:0.375rem]"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-[3px] grid grid-cols-2 gap-x-[var(--mode-gap)]">
        <span
          className={cn(
            "relative rounded-lg bg-primary/12 text-primary ring-1 ring-primary/35 ring-inset motion-safe:transition-[translate,background-color,box-shadow] motion-safe:duration-220 motion-safe:ease-out",
            "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-t-full after:bg-current after:content-['']",
            portfolioMode === "creator" && "translate-x-[calc(100%_+_var(--mode-gap))]",
          )}
        />
      </div>
      {portfolioModeOptions.map(({ value, shortLabel, icon: Icon }) => (
        <label key={value} className="relative grid min-w-0 cursor-pointer">
          <input
            className="peer sr-only"
            type="radio"
            name={groupId}
            value={value}
            aria-label={portfolioModeLabels[value]}
            checked={portfolioMode === value}
            onChange={() => onPortfolioModeChange(value)}
          />
          <span className="flex items-center justify-center gap-1.5 rounded-lg px-1 text-[11px] font-semibold whitespace-nowrap text-muted-foreground hover:text-foreground peer-checked:text-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-ring md:text-xs">
            <Icon aria-hidden="true" className={cn("hidden size-3.5 shrink-0 lg:block", portfolioMode === value && "text-primary")} />
            <span className="lg:hidden">{shortLabel}</span>
            <span className="hidden lg:inline">{portfolioModeLabels[value]}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

export interface AdminBreadcrumbSubPage {
  label: string;
  onBack: () => void;
}

interface AdminLayoutProps extends PortfolioModeSwitcherProps {
  user: User;
  onLogout: () => void;
  activeMenu: string;
  setActiveMenu: (menu: string) => void;
  subPage?: AdminBreadcrumbSubPage | null;
  children: ReactNode;
}

export default function AdminLayout({
  user,
  onLogout,
  activeMenu,
  setActiveMenu,
  portfolioMode,
  onPortfolioModeChange,
  subPage,
  children,
}: AdminLayoutProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({});
  const [dbLatency, setDbLatency] = useState<number | null | undefined>(undefined);
  const { isDark, setIsDark } = useTheme();

  const sidebarRef = useRef<HTMLElement>(null);
  const activeBtnRef = useRef<HTMLButtonElement>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const desktopToggleRef = useRef<HTMLButtonElement>(null);
  const railOnly = isCollapsed && !isMobileOpen;

  // Admin menus and dialogs can be portaled to the document body.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.cmsMode = portfolioMode;
    return () => { delete root.dataset.cmsMode; };
  }, [portfolioMode]);

  const toggleTheme = () => setIsDark(current => !current);

  // Measure database latency on mount & listen for refresh pings
  useEffect(() => {
    let active = true;
    void measureDatabaseLatency().then((latency) => {
      if (active) setDbLatency(latency);
    });

    const onDbPing = (e: Event) => {
      setDbLatency((e as CustomEvent<number | null>).detail);
    };
    window.addEventListener(CMS_DATABASE_PING_EVENT, onDbPing);
    return () => {
      active = false;
      window.removeEventListener(CMS_DATABASE_PING_EVENT, onDbPing);
    };
  }, []);


  useEffect(() => {
    if (!isMobileOpen) return;
    activeBtnRef.current?.focus({ preventScroll: true });
    const desktop = window.matchMedia("(min-width: 768px)");
    const onResize = () => { if (desktop.matches) setIsMobileOpen(false); };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsMobileOpen(false);
      }
      if (event.key !== "Tab") return;
      const buttons = [...(sidebarRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? [])]
        .filter((button) => button.getClientRects().length > 0);
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    };
    desktop.addEventListener("change", onResize);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      desktop.removeEventListener("change", onResize);
      window.removeEventListener("keydown", onKeyDown);
      if (!desktop.matches) mobileMenuButtonRef.current?.focus({ preventScroll: true });
    };
  }, [isMobileOpen]);

  useEffect(() => {
    if (activeBtnRef.current) {
      activeBtnRef.current.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  }, [activeMenu]);

  const isProjectDetail = activeMenu === "project-detail";
  const menuKey = isProjectDetail ? "projects" : activeMenu;
  const parentMenu = topLevelMenus.find((item) => item.children?.some(({ key }) => key === menuKey));
  const currentMenu = (parentMenu?.children ?? topLevelMenus).find(({ key }) => key === menuKey);
  const breadcrumbParent = isProjectDetail || subPage ? currentMenu : parentMenu;
  const currentPageLabel = isProjectDetail
    ? "Detail proyek"
    : subPage?.label ?? currentMenu?.pageLabel ?? currentMenu?.label ?? "Ringkasan";
  const handleParentBreadcrumbClick = () => {
    if (subPage && !isProjectDetail) {
      subPage.onBack();
      return;
    }
    if (breadcrumbParent?.children) {
      setIsCollapsed(false);
      setExpandedMenus(current => ({ ...current, [breadcrumbParent.key]: true }));
      if (!window.matchMedia("(min-width: 768px)").matches) setIsMobileOpen(true);
      requestAnimationFrame(() => sidebarRef.current?.querySelector<HTMLButtonElement>(
        `[aria-controls="cms-submenu-${breadcrumbParent.key}"]`,
      )?.focus());
    } else if (breadcrumbParent) setActiveMenu(breadcrumbParent.key);
  };
  const previewHref = portfolioMode === "creator" ? "/?mode=seni" : "/";

  const menuButton = (item: MenuEntry, nested = false) => {
    const selected = item.key === menuKey;
    const containsSelection = item.key === parentMenu?.key;
    const submenuId = item.children ? `cms-submenu-${item.key}` : undefined;
    const expanded = !railOnly && Boolean(expandedMenus[item.key]);
    const focusTarget = nested
      ? selected && !railOnly && Boolean(parentMenu && expandedMenus[parentMenu.key])
      : selected || (containsSelection && !expanded);
    const button = (
      <button
        ref={focusTarget ? activeBtnRef : undefined}
        type="button"
        aria-label={item.label}
        aria-current={selected && !submenuId ? "page" : undefined}
        aria-expanded={submenuId ? expanded : undefined}
        aria-controls={submenuId}
        onClick={() => {
          if (railOnly && submenuId) setIsCollapsed(false);
          if (submenuId) {
            setExpandedMenus((current) => ({ ...current, [item.key]: railOnly || !current[item.key] }));
            return;
          }
          setActiveMenu(item.key);
          setIsMobileOpen(false);
        }}
        className={cn(
          "group flex min-h-8.5 w-full cursor-pointer items-center overflow-hidden rounded-lg px-1.5 transition-colors",
          selected ? "bg-primary text-primary-foreground shadow-xs"
            : containsSelection ? "bg-muted/50 text-foreground"
              : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
        )}
      >
        <span className="grid size-8 shrink-0 place-items-center">
          <item.icon size={nested ? 13 : 15} className={cn(!selected && "group-hover:text-primary")} />
        </span>
        {!railOnly && <span className={cn(
          "min-w-0 flex-1 wrap-anywhere py-1 pr-2 text-left text-[11.5px] font-semibold",
        )}>{item.label}</span>}
        {submenuId && !railOnly && <ChevronDown aria-hidden="true" size={14} className={cn("mr-1.5 shrink-0 motion-safe:transition-transform", expanded && "rotate-180")} />}
      </button>
    );
    return <Tooltip label={railOnly ? item.label : null} side="right" offset={10} triggerClassName="w-full align-top">{button}</Tooltip>;
  };

  const logoSrc = isDark
    ? "/assets/creative-ledger/brand/dark-mode-logo.svg"
    : "/assets/creative-ledger/brand/light-mode-logo.svg";

  const databaseReady = typeof dbLatency === "number";
  const dbTooltipLabel = databaseReady ? "Database aktif" : dbLatency === null ? "Database gagal merespons" : "Memeriksa database";
  const dbLatencyText = databaseReady ? `${dbLatency} ms` : dbLatency === null ? "Gagal" : "…";

  return (
    <div className="min-h-screen bg-background text-foreground font-sans flex flex-col md:flex-row antialiased selection:bg-primary/20">
      {/* Mobile Top Header Bar */}
      <header inert={isMobileOpen} className="md:hidden sticky top-0 z-40 h-12 bg-card/90 backdrop-blur-xl border-b border-border px-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            ref={mobileMenuButtonRef}
            type="button"
            onClick={() => setIsMobileOpen(true)}
            className="size-8 rounded-lg bg-muted/60 border border-border text-foreground flex items-center justify-center cursor-pointer transition-colors shrink-0"
            aria-label="Buka Navigasi Menu"
            aria-expanded={isMobileOpen}
            aria-controls="cms-sidebar"
          >
            <Menu size={16} />
          </button>
          <div className="hidden min-w-0 min-[380px]:block">
            {breadcrumbParent ? (
              <button
                type="button"
                onClick={handleParentBreadcrumbClick}
                className="block max-w-full truncate text-left text-[10px] font-medium leading-none text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
              >
                {breadcrumbParent.label}
              </button>
            ) : (
              <span className="text-[10px] font-medium text-muted-foreground block truncate leading-none">
                Portal CMS
              </span>
            )}
            <span className="text-xs font-bold text-foreground block truncate mt-0.5">
              {currentPageLabel}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Tooltip label={dbTooltipLabel} side="bottom">
            <div
              role="status"
              aria-label={`${dbTooltipLabel} (${dbLatencyText})`}
              className={cn(
                "h-8 rounded-xl border inline-flex items-center gap-1.5 px-1.5 text-[11px] font-semibold tabular-nums min-[420px]:px-2",
                databaseReady
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-300",
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full shrink-0",
                  databaseReady ? "bg-emerald-500" : dbLatency === null ? "bg-rose-500" : "bg-amber-500 animate-pulse",
                )}
              />
              <span className="hidden min-[420px]:inline">{dbLatencyText}</span>
            </div>
          </Tooltip>
          <button
            type="button"
            onClick={toggleTheme}
            className="size-8 rounded-xl border border-border bg-card hover:bg-muted/60 text-foreground flex items-center justify-center cursor-pointer transition-colors"
            aria-label={isDark ? "Mode Terang" : "Mode Gelap"}
          >
            {isDark ? <Sun size={14} /> : <Moon size={14} />}
          </button>
          <PortfolioModeSwitcher portfolioMode={portfolioMode} onPortfolioModeChange={onPortfolioModeChange} />
          <a
            href={previewHref}
            target="_blank"
            rel="noreferrer"
            className="size-8 rounded-xl bg-primary/10 border border-primary/25 text-primary flex items-center justify-center"
            aria-label="Buka situs publik"
          >
            <ExternalLink size={14} />
          </a>
          <AccountMenu email={user.email} onLogout={onLogout} />
        </div>
      </header>

      {/* Mobile Backdrop Overlay */}
      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMobileOpen(false)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm md:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        id="cms-sidebar"
        ref={sidebarRef}
        className={cn(
          "admin-sidebar fixed top-0 left-0 z-50 h-dvh bg-card border-r border-border flex flex-col shadow-xl overflow-hidden md:top-12 md:h-[calc(100dvh-3rem)]",
          isCollapsed ? "is-collapsed" : "is-expanded",
          isMobileOpen ? "translate-x-0" : "invisible -translate-x-full md:visible md:translate-x-0",
        )}
      >
        <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border px-3 md:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <img src={logoSrc} alt="" className="size-8 shrink-0 rounded-lg border border-border bg-muted/40 p-1.5" />
            <span className="truncate text-xs font-semibold">Portfolio 2026</span>
          </div>
          <button type="button" onClick={() => setIsMobileOpen(false)} className="grid size-8 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground hover:text-foreground" aria-label="Tutup Navigasi">
            <X size={14} />
          </button>
        </div>

        {/* Grouped Navigation Menu */}
        <nav className="flex-1 py-2.5 px-2 flex flex-col overflow-y-auto no-scrollbar motion-safe:scroll-smooth pb-6">
          {MENU_GROUPS.map((group, groupIdx) => (
            <div key={group.id} className={cn(groupIdx > 0 && "mt-1.5")}>
              {groupIdx > 0 && <div role="separator" className={cn("my-2 ml-3.5 h-px bg-border/70", railOnly ? "w-5" : "mr-3.5")} />}
              <ul className="flex flex-col gap-0.5">
                {group.entries.map((item) => (
                  <li key={item.key}>
                    {menuButton(item)}
                    {item.children && <ul id={`cms-submenu-${item.key}`} aria-label={item.label} hidden={railOnly || !expandedMenus[item.key]} className={cn(
                      "relative mt-0.5 flex-col gap-0.5 before:pointer-events-none before:absolute before:inset-y-1 before:w-px before:bg-border",
                      "pl-8 before:left-5.5 before:-translate-x-1/2",
                      !railOnly && expandedMenus[item.key] ? "flex" : "hidden",
                    )}>
                      {item.children.map((child) => <li key={child.key}>{menuButton(child, true)}</li>)}
                    </ul>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      {/* Main Content Column (Desktop Top Header + Page Body) */}
      <div
        inert={isMobileOpen}
        className={cn(
          "admin-main flex-1 min-w-0 flex flex-col min-h-screen overflow-x-clip md:pt-12",
          isCollapsed ? "is-collapsed" : "is-expanded",
        )}
      >
        {/* Desktop Top Header Bar (slim, Altcycles-inspired) */}
        <header className="fixed inset-x-0 top-0 z-[60] hidden h-12 items-center gap-4 border-b border-border/80 bg-card/90 pr-5 backdrop-blur-md md:flex">
          <div className={cn(
            "flex h-full shrink-0 items-center gap-2.5 overflow-hidden border-r border-border/80 pl-3.5 transition-[width] duration-300 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
            isCollapsed ? "w-[60px]" : "w-[224px]",
          )}>
            <Tooltip label={isCollapsed ? "Buka Sidebar" : "Lipat Sidebar"} side="bottom">
              <button
                ref={desktopToggleRef}
                type="button"
                aria-label={isCollapsed ? "Buka Sidebar" : "Lipat Sidebar"}
                aria-expanded={!isCollapsed}
                aria-controls="cms-sidebar"
                onClick={() => setIsCollapsed((prev) => !prev)}
                className="group relative grid size-8 cursor-pointer place-items-center rounded-lg border border-border bg-muted/40 hover:border-primary/40"
              >
                <img src={logoSrc} alt="" className="size-5 object-contain group-hover:opacity-0 group-focus-visible:opacity-0" />
                {React.createElement(isCollapsed ? PanelLeftOpen : PanelLeftClose, { size: 15, className: "absolute text-primary opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" })}
              </button>
            </Tooltip>
            {!isCollapsed && (
              <div className="min-w-0 pr-3 leading-tight">
                <p className="truncate text-xs font-semibold">Portfolio 2026</p>
                <p className="truncate text-[10px] font-medium text-primary">Portal CMS</p>
              </div>
            )}
          </div>
          {/* Left: Interactive Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground min-w-0 flex-1 truncate"
          >
            <button
              type="button"
              onClick={() => setActiveMenu("overview")}
              aria-label="Portal CMS"
              className="min-w-0 shrink-0 max-w-[48%] truncate cursor-pointer font-medium transition-colors hover:text-foreground"
            >
              <span className="hidden lg:inline">Portal </span>CMS
            </button>
            <span className="text-muted-foreground/50 select-none">/</span>
            {breadcrumbParent && (
              <>
                <button
                  type="button"
                  onClick={handleParentBreadcrumbClick}
                  title={breadcrumbParent.label}
                  className="min-w-0 shrink-0 max-w-[45%] truncate cursor-pointer font-medium transition-colors hover:text-foreground"
                >
                  {breadcrumbParent.label}
                </button>
                <span className="text-muted-foreground/50 select-none">/</span>
              </>
            )}
            <span title={currentPageLabel} aria-current="page" className="text-foreground font-semibold truncate">
              {currentPageLabel}
            </span>
          </nav>

          {/* Right: DB Latency Box + Icon-only Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Tooltip label={dbTooltipLabel} side="bottom">
              <div
                role="status"
                aria-label={`${dbTooltipLabel} (${dbLatencyText})`}
                className={cn(
                  "h-8 px-2.5 rounded-xl border inline-flex items-center gap-1.5 text-[11px] font-semibold tabular-nums transition-colors select-none",
                  databaseReady
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-300",
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full shrink-0",
                    databaseReady
                      ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]"
                      : dbLatency === null ? "bg-rose-500" : "bg-amber-500 animate-pulse",
                  )}
                />
                <span>{dbLatencyText}</span>
              </div>
            </Tooltip>

            <PortfolioModeSwitcher portfolioMode={portfolioMode} onPortfolioModeChange={onPortfolioModeChange} />
            <Tooltip label="Buka situs publik" side="bottom">
              <a
                href={previewHref}
                target="_blank"
                rel="noreferrer"
                aria-label="Buka situs publik"
                className="size-8 rounded-xl border border-border bg-card hover:bg-muted/60 text-primary shadow-2xs flex items-center justify-center transition-colors"
              >
                <ExternalLink size={14} />
              </a>
            </Tooltip>

            <Tooltip label={isDark ? "Mode Terang" : "Mode Gelap"} side="bottom">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Mode Terang" : "Mode Gelap"}
                className="size-8 rounded-xl border border-border bg-card hover:bg-muted/60 text-muted-foreground hover:text-foreground shadow-2xs flex items-center justify-center cursor-pointer transition-colors"
              >
                {isDark ? <Sun size={14} /> : <Moon size={14} />}
              </button>
            </Tooltip>

            <AccountMenu email={user.email} onLogout={onLogout} />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-5 lg:p-6 min-w-0">
          <div className="max-w-7xl mx-auto pb-14">{children}</div>
        </main>
      </div>
    </div>
  );
}
