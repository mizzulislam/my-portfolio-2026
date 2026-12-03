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

export const MENUS = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "projects", label: "Projects", icon: Folder },
  { key: "messages", label: "Messages", icon: MessageSquare },
  { key: "certifications", label: "Certificates", icon: Award },
  { key: "education", label: "Education", icon: GraduationCap },
  { key: "experience", label: "Experience", icon: Briefcase },
  { key: "skills", label: "Skills", icon: Zap },
  { key: "about", label: "About Photos", icon: Image },
  { key: "settings", label: "Site & Hero", icon: Sliders },
  { key: "system", label: "System & Health", icon: Server },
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
  const [isDark, setIsDark] = useState(() =>
    typeof document !== "undefined"
      ? document.documentElement.classList.contains("dark")
      : true,
  );

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
  };

  // Close mobile drawer on ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const activeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (activeBtnRef.current) {
      activeBtnRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [activeMenu]);

  const currentMenuObj = MENUS.find(
    (m) => m.key === activeMenu || (m.key === "projects" && activeMenu === "project-detail")
  );

  return (
    <div className="min-h-screen bg-background text-foreground font-sans flex flex-col md:flex-row antialiased selection:bg-primary/20">
      {/* Mobile Top Header Bar */}
      <header className="md:hidden sticky top-0 z-40 h-16 bg-card/90 backdrop-blur-xl border-b border-border px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsMobileOpen(true)}
            className="size-10 rounded-xl bg-muted/60 border border-border text-foreground flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Buka Navigasi Menu"
          >
            <Menu size={20} />
          </button>
          <div>
            <span className="text-xs font-bold tracking-tight text-foreground block">
              Portfolio CMS
            </span>
            <span className="text-[11px] text-primary font-semibold block -mt-0.5">
              {currentMenuObj?.label || "Admin Hub"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="size-9 rounded-xl border border-border bg-muted/40 text-foreground flex items-center justify-center cursor-pointer"
            aria-label="Ganti Tema"
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="px-3 h-9 rounded-xl bg-primary/10 border border-primary/25 text-primary text-xs font-semibold flex items-center gap-1.5"
          >
            <ExternalLink size={14} />
            <span>Live</span>
          </a>
        </div>
      </header>

      {/* ── Mobile Backdrop Overlay ── */}
      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMobileOpen(false)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm md:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar Component */}
      <aside
        className={cn(
          "admin-sidebar fixed top-0 left-0 z-50 h-screen bg-card border-r border-border flex flex-col shadow-xl overflow-hidden",
          isCollapsed ? "is-collapsed" : "is-expanded",
          isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
        )}
      >
        {/* Sidebar Header */}
        <div className="h-16 px-4 flex items-center justify-between shrink-0 border-b border-border/80 overflow-hidden">
          {isCollapsed ? (
            <button
              type="button"
              onClick={() => setIsCollapsed(false)}
              className="size-10 rounded-xl bg-muted/60 border border-border hover:border-primary/50 hover:bg-primary/10 text-primary flex items-center justify-center cursor-pointer transition-all duration-150 group mx-auto"
              title="Buka Sidebar (Expand)"
              aria-label="Buka Sidebar"
            >
              <PanelLeftOpen size={20} className="group-hover:scale-110 transition-transform duration-150" />
            </button>
          ) : (
            <>
              <div className="flex items-center gap-3 overflow-hidden min-w-0">
                <button
                  type="button"
                  onClick={() => setIsCollapsed(true)}
                  className="size-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-sm hover:bg-primary/90 cursor-pointer transition-all"
                  title="Lipat Sidebar"
                >
                  <LayoutDashboard size={20} />
                </button>

                <div className="truncate flex flex-col justify-center">
                  <span className="text-xs font-bold tracking-tight text-foreground block whitespace-nowrap">
                    Portfolio 2026
                  </span>
                  <span className="text-[11px] font-semibold text-primary block whitespace-nowrap">
                    Executive CMS
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsCollapsed(true)}
                className="hidden md:flex size-8 items-center justify-center rounded-xl bg-muted/50 border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-all cursor-pointer shrink-0 ml-1"
                title="Lipat Sidebar"
                aria-label="Lipat Sidebar"
              >
                <PanelLeftClose size={16} />
              </button>

              <button
                type="button"
                onClick={() => setIsMobileOpen(false)}
                className="md:hidden size-8 flex items-center justify-center rounded-xl bg-muted/50 border border-border text-muted-foreground hover:text-foreground shrink-0 ml-1"
              >
                <X size={16} />
              </button>
            </>
          )}
        </div>

        {/* Navigation Menu Links */}
        <nav className="flex-1 py-3 px-3 flex flex-col gap-1 overflow-y-auto no-scrollbar scroll-smooth pb-8">
          {MENUS.map((m) => {
            const isTabActive =
              activeMenu === m.key || (m.key === "projects" && activeMenu === "project-detail");

            return (
              <button
                key={m.key}
                ref={isTabActive ? activeBtnRef : undefined}
                type="button"
                onClick={() => {
                  setActiveMenu(m.key);
                  setIsMobileOpen(false);
                }}
                className={cn(
                  "w-full h-10 rounded-xl flex items-center overflow-hidden cursor-pointer transition-colors duration-150 group",
                  isTabActive
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/60",
                )}
                title={isCollapsed ? m.label : undefined}
              >
                <div className="size-10 shrink-0 flex items-center justify-center">
                  <m.icon
                    size={18}
                    className={cn(
                      "shrink-0 transition-transform duration-150",
                      isTabActive
                        ? "text-primary-foreground"
                        : "text-muted-foreground group-hover:text-primary",
                    )}
                  />
                </div>
                <span
                  className={cn(
                    "text-xs font-semibold whitespace-nowrap overflow-hidden truncate transition-[opacity,max-width] duration-200 ease-out pr-2",
                    isCollapsed ? "opacity-0 max-w-0 pointer-events-none" : "opacity-100 max-w-[170px] flex-1 text-left",
                  )}
                >
                  {m.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* User Profile, Theme Toggle & Sign Out Footer */}
        <div className="p-3 border-t border-border/80 shrink-0 bg-card flex flex-col gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full h-9 rounded-xl flex items-center overflow-hidden text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors duration-150 cursor-pointer"
            title={isCollapsed ? (isDark ? "Mode Terang" : "Mode Gelap") : undefined}
          >
            <div className="size-10 shrink-0 flex items-center justify-center">
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </div>
            <span
              className={cn(
                "text-xs font-semibold whitespace-nowrap overflow-hidden transition-[opacity,max-width] duration-200 ease-out pr-2",
                isCollapsed ? "opacity-0 max-w-0 pointer-events-none" : "opacity-100 max-w-[150px] text-left",
              )}
            >
              {isDark ? "Mode Terang" : "Mode Gelap"}
            </span>
          </button>

          <div
            className="w-full h-10 rounded-xl bg-muted/40 border border-border/70 flex items-center overflow-hidden"
            title={isCollapsed ? `${user.email} - Administrator` : undefined}
          >
            <div className="size-10 shrink-0 flex items-center justify-center">
              <div className="size-7 rounded-lg bg-primary/10 border border-primary/25 text-primary flex items-center justify-center shrink-0">
                <UserIcon size={15} />
              </div>
            </div>

            <div
              className={cn(
                "min-w-0 overflow-hidden pr-2 flex flex-col justify-center transition-[opacity,max-width] duration-200 ease-out",
                isCollapsed
                  ? "opacity-0 max-w-0 pointer-events-none"
                  : "opacity-100 max-w-[170px] flex-1 text-left",
              )}
            >
              <p className="text-[11px] font-semibold text-foreground truncate leading-tight whitespace-nowrap">
                {user.email}
              </p>
              <span className="text-[10px] text-muted-foreground font-medium block mt-0.5 whitespace-nowrap">
                Active Administrator
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full h-9 rounded-xl flex items-center overflow-hidden text-destructive hover:bg-destructive/10 transition-colors duration-150 cursor-pointer"
            title={isCollapsed ? "Keluar Sistem (Sign Out)" : undefined}
          >
            <div className="size-10 shrink-0 flex items-center justify-center">
              <LogOut size={16} className="shrink-0" />
            </div>
            <span
              className={cn(
                "text-xs font-semibold whitespace-nowrap overflow-hidden transition-[opacity,max-width] duration-200 ease-out pr-2",
                isCollapsed ? "opacity-0 max-w-0 pointer-events-none" : "opacity-100 max-w-[140px] text-left",
              )}
            >
              Keluar Sistem
            </span>
          </button>
        </div>
      </aside>

      {/* ── Main Content Area with fluid synchronized margin transition ── */}
      <main
        className={`admin-main ${
          isCollapsed ? "is-collapsed" : "is-expanded"
        } flex-1 p-4 sm:p-6 lg:p-8 min-w-0 overflow-y-auto no-scrollbar`}
      >
        <div className="max-w-7xl mx-auto pb-16">{children}</div>
      </main>
    </div>
  );
}
