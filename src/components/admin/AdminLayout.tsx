import React, { ReactNode, useState, useEffect, useRef } from "react";
import { User } from "@supabase/supabase-js";
import { motion, AnimatePresence } from "motion/react";
import {
  Folder,
  MessageSquare,
  Award,
  Briefcase,
  Zap,
  Image,
  LogOut,
  LayoutDashboard,
  User as UserIcon,
  Sliders,
  Server,
  GraduationCap,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  ExternalLink,
  Sun,
  Moon,
} from "lucide-react";
import { cn } from "@/src/lib/utils";
import { supabase } from "@/src/lib/supabase";
import { Tooltip } from "@/src/components/ui/Tooltip";

export const MENUS = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "messages", label: "Messages", icon: MessageSquare },
  { key: "projects", label: "Projects", icon: Folder },
  { key: "certifications", label: "Certificates", icon: Award },
  { key: "education", label: "Education", icon: GraduationCap },
  { key: "experience", label: "Experience", icon: Briefcase },
  { key: "skills", label: "Skills", icon: Zap },
  { key: "about", label: "About Photos", icon: Image },
  { key: "settings", label: "Site & Hero", icon: Sliders },
  { key: "system", label: "System & Health", icon: Server },
] as const;

const MENU_GROUPS = [
  { id: "main", label: "Utama", keys: ["overview", "messages"] },
  {
    id: "content",
    label: "Konten Portofolio",
    keys: ["projects", "certifications", "education", "experience", "skills", "about"],
  },
  { id: "config", label: "Konfigurasi", keys: ["settings", "system"] },
];

interface AdminLayoutProps {
  user: User;
  onLogout: () => void;
  activeMenu: string;
  setActiveMenu: (menu: string) => void;
  children: ReactNode;
}

export default function AdminLayout({
  user,
  onLogout,
  activeMenu,
  setActiveMenu,
  children,
}: AdminLayoutProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [dbLatency, setDbLatency] = useState<number | null>(null);
  const [isDark, setIsDark] = useState(() =>
    typeof document !== "undefined"
      ? document.documentElement.classList.contains("dark")
      : true,
  );

  const sidebarRef = useRef<HTMLElement>(null);
  const activeBtnRef = useRef<HTMLButtonElement>(null);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
  };

  // Measure database latency on mount & listen for refresh pings
  useEffect(() => {
    let active = true;
    const pingDb = async () => {
      const start = performance.now();
      try {
        await supabase.from("projects").select("id", { count: "exact", head: true });
        if (active) setDbLatency(Math.round(performance.now() - start));
      } catch {
        if (active) setDbLatency(null);
      }
    };
    void pingDb();

    const onDbPing = (e: Event) => {
      const ms = (e as CustomEvent<number>).detail;
      if (typeof ms === "number") setDbLatency(ms);
    };
    window.addEventListener("cms:db-ping", onDbPing);
    return () => {
      active = false;
      window.removeEventListener("cms:db-ping", onDbPing);
    };
  }, []);

  // Auto-collapse desktop sidebar when clicking anywhere outside the sidebar
  useEffect(() => {
    if (isCollapsed) return;
    const handleClickOutsideSidebar = (event: MouseEvent) => {
      const target = event.target as Node;
      if (sidebarRef.current && !sidebarRef.current.contains(target)) {
        setIsCollapsed(true);
      }
    };
    document.addEventListener("mousedown", handleClickOutsideSidebar);
    return () => document.removeEventListener("mousedown", handleClickOutsideSidebar);
  }, [isCollapsed]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (activeBtnRef.current) {
      activeBtnRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [activeMenu]);

  const isProjectDetail = activeMenu === "project-detail";
  const currentMenuObj = MENUS.find(
    (m) => m.key === activeMenu || (m.key === "projects" && isProjectDetail),
  );

  const logoSrc = isDark
    ? "/assets/creative-ledger/brand/dark-mode-logo.svg"
    : "/assets/creative-ledger/brand/light-mode-logo.svg";

  const dbTooltipLabel = "Database Aktif";
  const dbLatencyText = dbLatency !== null ? `${dbLatency} ms` : "…";

  return (
    <div className="min-h-screen bg-background text-foreground font-sans flex flex-col md:flex-row antialiased selection:bg-primary/20">
      {/* Mobile Top Header Bar */}
      <header className="md:hidden sticky top-0 z-40 h-12 bg-card/90 backdrop-blur-xl border-b border-border px-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setIsMobileOpen(true)}
            className="size-8 rounded-lg bg-muted/60 border border-border text-foreground flex items-center justify-center cursor-pointer transition-colors shrink-0"
            aria-label="Buka Navigasi Menu"
          >
            <Menu size={16} />
          </button>
          <div className="min-w-0">
            <span className="text-[10px] font-medium text-muted-foreground block leading-none">
              Executive CMS
            </span>
            <span className="text-xs font-bold text-foreground block truncate mt-0.5">
              {isProjectDetail ? "Project Detail" : currentMenuObj?.label || "Overview"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Tooltip label={dbTooltipLabel} side="bottom">
            <div
              aria-label={`${dbTooltipLabel} (${dbLatencyText})`}
              className={cn(
                "h-8 px-2 rounded-xl border inline-flex items-center gap-1.5 text-[11px] font-semibold tabular-nums",
                dbLatency !== null
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-400",
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full shrink-0",
                  dbLatency !== null ? "bg-emerald-500" : "bg-amber-500 animate-pulse",
                )}
              />
              <span>{dbLatencyText}</span>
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
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="size-8 rounded-xl bg-primary/10 border border-primary/25 text-primary flex items-center justify-center"
            aria-label="Live Preview"
          >
            <ExternalLink size={14} />
          </a>
          <button
            type="button"
            onClick={onLogout}
            className="size-8 rounded-xl border border-destructive/25 bg-destructive/5 text-destructive flex items-center justify-center cursor-pointer"
            aria-label="Keluar Sistem"
          >
            <LogOut size={14} />
          </button>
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
        ref={sidebarRef}
        className={cn(
          "admin-sidebar fixed top-0 left-0 z-50 h-screen bg-card border-r border-border flex flex-col shadow-xl overflow-hidden",
          isCollapsed ? "is-collapsed" : "is-expanded",
          isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
        )}
      >
        {/* Sidebar Header: Portfolio Logo with hover collapse toggle */}
        <div
          className={cn(
            "h-12 px-2.5 flex items-center shrink-0 border-b border-border/80 overflow-hidden",
            isCollapsed ? "justify-center" : "justify-between gap-2",
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Tooltip
              label={isCollapsed ? "Buka Sidebar" : "Lipat Sidebar"}
              side={isCollapsed ? "right" : "bottom"}
            >
              <button
                type="button"
                onClick={() => setIsCollapsed((prev) => !prev)}
                aria-label={isCollapsed ? "Buka Sidebar" : "Lipat Sidebar"}
                className="group relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/80 bg-muted/40 hover:bg-primary/10 hover:border-primary/40 transition-all duration-200 cursor-pointer"
              >
                <img
                  src={logoSrc}
                  alt="Portfolio Logo"
                  className="size-5 object-contain transition-all duration-200 opacity-100 scale-100 group-hover:opacity-0 group-hover:scale-75 pointer-events-none"
                />
                {isCollapsed ? (
                  <PanelLeftOpen
                    size={15}
                    className="absolute text-primary transition-all duration-200 opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100"
                  />
                ) : (
                  <PanelLeftClose
                    size={15}
                    className="absolute text-primary transition-all duration-200 opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100"
                  />
                )}
              </button>
            </Tooltip>

            {!isCollapsed && (
              <div className="min-w-0 flex flex-col justify-center">
                <span className="text-[11px] font-bold tracking-tight text-foreground block whitespace-nowrap truncate leading-tight">
                  Portfolio 2026
                </span>
                <span className="text-[10px] font-semibold text-primary block whitespace-nowrap leading-tight">
                  Executive CMS
                </span>
              </div>
            )}
          </div>

          {!isCollapsed && (
            <button
              type="button"
              onClick={() => setIsMobileOpen(false)}
              className="md:hidden size-7 flex items-center justify-center rounded-lg bg-muted/50 border border-border text-muted-foreground hover:text-foreground shrink-0"
              aria-label="Tutup Navigasi"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Grouped Navigation Menu */}
        <nav className="flex-1 py-2.5 px-2 flex flex-col overflow-y-auto no-scrollbar scroll-smooth pb-6">
          {MENU_GROUPS.map((group, groupIdx) => {
            const items = group.keys
              .map((k) => MENUS.find((m) => m.key === k))
              .filter(Boolean) as (typeof MENUS)[number][];

            return (
              <div key={group.id} className={cn(groupIdx > 0 && "mt-1.5")}>
                {isCollapsed ? (
                  groupIdx > 0 && <div className="w-5 h-px bg-border/70 mx-auto my-2" />
                ) : (
                  <p className="px-2 pt-2 pb-1 text-[9.5px] font-bold uppercase tracking-[0.14em] text-muted-foreground/70 select-none">
                    {group.label}
                  </p>
                )}

                <div className="flex flex-col gap-0.5">
                  {items.map((m) => {
                    const isTabActive =
                      activeMenu === m.key || (m.key === "projects" && isProjectDetail);

                    const btn = (
                      <button
                        key={m.key}
                        ref={isTabActive ? activeBtnRef : undefined}
                        type="button"
                        onClick={() => {
                          setActiveMenu(m.key);
                          setIsMobileOpen(false);
                        }}
                        className={cn(
                          "w-full h-8.5 rounded-lg flex items-center overflow-hidden cursor-pointer transition-colors duration-150 group",
                          isCollapsed ? "justify-center px-0" : "px-1",
                          isTabActive
                            ? "bg-primary text-primary-foreground shadow-xs"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/60",
                        )}
                      >
                        <div className="size-8 shrink-0 flex items-center justify-center">
                          <m.icon
                            size={15}
                            className={cn(
                              "shrink-0 transition-transform duration-150",
                              isTabActive
                                ? "text-primary-foreground"
                                : "text-muted-foreground group-hover:text-primary",
                            )}
                          />
                        </div>
                        {!isCollapsed && (
                          <span className="text-[11.5px] font-semibold whitespace-nowrap overflow-hidden truncate flex-1 text-left pr-2">
                            {m.label}
                          </span>
                        )}
                      </button>
                    );

                    return isCollapsed ? (
                      <Tooltip key={m.key} label={m.label} side="right" offset={10}>
                        {btn}
                      </Tooltip>
                    ) : (
                      btn
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Column (Desktop Top Header + Page Body) */}
      <div
        className={cn(
          "admin-main flex-1 min-w-0 flex flex-col min-h-screen overflow-x-clip",
          isCollapsed ? "is-collapsed" : "is-expanded",
        )}
      >
        {/* Desktop Top Header Bar (slim, Altcycles-inspired) */}
        <header className="hidden md:flex h-12 border-b border-border/80 bg-card/90 backdrop-blur-md px-5 items-center justify-between sticky top-0 z-30 gap-4">
          {/* Left: Interactive Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground min-w-0 flex-1 truncate"
          >
            <button
              type="button"
              onClick={() => setActiveMenu("overview")}
              className="hover:text-foreground transition-colors font-medium whitespace-nowrap cursor-pointer"
            >
              Executive CMS
            </button>
            <span className="text-muted-foreground/50 select-none">/</span>
            {isProjectDetail ? (
              <>
                <button
                  type="button"
                  onClick={() => setActiveMenu("projects")}
                  className="hover:text-foreground transition-colors font-medium whitespace-nowrap cursor-pointer"
                >
                  Projects
                </button>
                <span className="text-muted-foreground/50 select-none">/</span>
                <span className="text-foreground font-semibold truncate">
                  Project Detail
                </span>
              </>
            ) : (
              <span className="text-foreground font-semibold truncate">
                {currentMenuObj?.label || "Overview"}
              </span>
            )}
          </nav>

          {/* Right: DB Latency Box + Icon-only Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Tooltip label={dbTooltipLabel} side="bottom">
              <div
                aria-label={`${dbTooltipLabel} (${dbLatencyText})`}
                className={cn(
                  "h-8 px-2.5 rounded-xl border inline-flex items-center gap-1.5 text-[11px] font-semibold tabular-nums transition-colors select-none",
                  dbLatency !== null
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-400",
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full shrink-0",
                    dbLatency !== null
                      ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]"
                      : "bg-amber-500 animate-pulse",
                  )}
                />
                <span>{dbLatencyText}</span>
              </div>
            </Tooltip>

            <Tooltip label="Live Preview" side="bottom">
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                aria-label="Live Preview"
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

            <div className="h-4 w-px bg-border/80 mx-0.5" />

            <Tooltip label={`${user.email} • Active Administrator`} side="bottom">
              <button
                type="button"
                aria-label={user.email || "Administrator"}
                className="size-8 rounded-xl border border-border/80 bg-muted/40 hover:bg-muted/70 text-primary flex items-center justify-center transition-colors"
              >
                <UserIcon size={14} />
              </button>
            </Tooltip>

            <Tooltip label="Keluar Sistem" side="bottom">
              <button
                type="button"
                onClick={onLogout}
                aria-label="Keluar Sistem"
                className="size-8 rounded-xl border border-destructive/25 bg-destructive/5 hover:bg-destructive/15 text-destructive flex items-center justify-center cursor-pointer transition-colors"
              >
                <LogOut size={14} />
              </button>
            </Tooltip>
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
