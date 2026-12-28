import { mediaUrl } from "@/src/lib/mediaUrl";
import React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Award,
  BriefcaseBusiness,
  FileText,
  FolderKanban,
  Github,
  GraduationCap,
  Instagram,
  Linkedin,
  Menu,
  X,
  Youtube,
} from "lucide-react";
import { SidebarProps } from "../../types";
import type { SiteSettings } from "../../types/siteSettings";
import { lockPageScroll } from "../../lib/pageScrollLock";

const sectionNumbers: Record<string, string> = {
  "mode-showcase": "02", "education-showcase": "03", "experience-showcase": "04",
  "my-projects": "06", skills: "07", certifications: "08",
};

const NAV_ICONS = [GraduationCap, BriefcaseBusiness, FolderKanban, Award, Menu, FileText];

export function Sidebar({
  settings,
  isMenuOpen,
  setIsMenuOpen,
  isDark,
  t,
  navEnKeys,
  onNavigateSection,
}: SidebarProps & { settings: SiteSettings }) {
  const panel = React.useRef<HTMLElement>(null);
  const backdrop = React.useRef<HTMLButtonElement>(null);
  React.useLayoutEffect(() => {
    const node = panel.current;
    if (!isMenuOpen || !node) return;
    const trigger = document.getElementById("portfolio-menu-trigger");
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnResize = () => { if (desktop.matches) setIsMenuOpen(false); };
    const unlock = lockPageScroll();
    const inert: HTMLElement[] = [];
    node.inert = false;
    node.querySelector("button")?.focus({ preventScroll: true });
    for (let child: HTMLElement = node; child.parentElement && child !== document.body; child = child.parentElement) {
      for (const sibling of child.parentElement.children) {
        if (sibling instanceof HTMLElement && sibling !== child && sibling !== backdrop.current && !sibling.inert) {
          sibling.inert = true;
          inert.push(sibling);
        }
      }
    }
    const keydown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setIsMenuOpen(false);
      }
      if (e.key !== "Tab") return;
      const items = [...node.querySelectorAll<HTMLElement>("a[href],button:not(:disabled)")]
        .filter(item => item.tabIndex >= 0 && item.getClientRects().length);
      const first = items[0], last = items.at(-1);
      if (!node.contains(document.activeElement) || document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first)?.focus();
      }
    };
    desktop.addEventListener("change", closeOnResize);
    document.addEventListener("keydown", keydown, true);
    return () => {
      document.removeEventListener("keydown", keydown, true);
      desktop.removeEventListener("change", closeOnResize);
      node.inert = true;
      inert.forEach(sibling => { sibling.inert = false; });
      unlock();
      if (!desktop.matches) trigger?.focus({ preventScroll: true });
    };
  }, [isMenuOpen, setIsMenuOpen]);
  const socials = [
    { href: mediaUrl(settings.linkedin_url), label: "LinkedIn", icon: Linkedin },
    { href: mediaUrl(settings.instagram_url), label: "Instagram", icon: Instagram },
    { href: mediaUrl(settings.youtube_url), label: "YouTube", icon: Youtube },
    { href: mediaUrl(settings.github_url), label: "GitHub", icon: Github },
  ].filter((social) => social.href?.trim());

  const navigateTo = (targetId: string) => {
    setIsMenuOpen(false);
    if (onNavigateSection(targetId)) return;
    const el = document.getElementById(targetId);
    if (!el) return;
    const top = window.scrollY + el.getBoundingClientRect().top;
    window.scrollTo({ top, behavior: "smooth" });
    window.history.replaceState(null, "", `#${targetId}`);
  };

  return (
    <AnimatePresence>
      {isMenuOpen && (
        <>
          <motion.button
            ref={backdrop}
            tabIndex={-1}
            aria-hidden="true"
            type="button"
            aria-label="Tutup menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMenuOpen(false)}
            className="fixed inset-0 z-[110] cursor-default bg-slate-950/55 backdrop-blur-sm lg:hidden"
          />

          <motion.aside
            ref={panel}
            role="dialog"
            aria-modal="true"
            id="portfolio-mobile-menu"
            data-lenis-prevent
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 280, damping: 30, mass: 0.8 }}
            aria-label="Menu navigasi mobile"
            className={`fixed left-0 top-0 z-[120] flex h-dvh w-[min(82vw,23rem)] flex-col overflow-hidden rounded-r-[1.75rem] border-r p-5 shadow-2xl sm:p-6 lg:hidden ${isDark ? "border-white/10 bg-[#020617] text-white" : "border-slate-200 bg-white text-slate-900"}`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={
                    isDark
                      ? "/assets/creative-ledger/brand/dark-mode-logo.svg"
                      : "/assets/creative-ledger/brand/light-mode-logo.svg"
                  }
                  alt="Portfolio logo"
                  className="h-7 w-auto object-contain"
                />
                <div>
                  <p className="font-display text-sm font-bold tracking-[0.14em]">MENU</p>
                  <p className={`mt-0.5 text-[10px] tracking-wide ${isDark ? "text-slate-500" : "text-slate-400"}`}>Navigate the portfolio</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMenuOpen(false)}
                aria-label="Tutup menu"
                className={`flex size-11 items-center justify-center rounded-xl transition-colors ${isDark ? "bg-white/5 text-white hover:bg-white/10" : "bg-slate-100 text-slate-900 hover:bg-slate-200"}`}
              >
                <X size={20} />
              </button>
            </div>

            <nav className="mt-8 flex-1 overflow-y-auto" aria-label="Navigasi utama">
              <div className="grid grid-cols-2 gap-3">
                {t.nav.map((item: string, idx: number) => {
                  const Icon = NAV_ICONS[idx] ?? FileText;
                  return (
                    <motion.a
                      key={navEnKeys[idx] || idx}
                      href={`#${navEnKeys[idx]}`}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.06 + idx * 0.05, duration: 0.28, ease: "easeOut" }}
                      onClick={(event) => {
                        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
                        event.preventDefault();
                        navigateTo(navEnKeys[idx]);
                      }}
                      className={`group relative min-h-[6.25rem] overflow-hidden rounded-2xl border p-4 transition-all duration-200 active:scale-[0.98] ${isDark ? "border-white/10 bg-white/[0.035] hover:-translate-y-0.5 hover:border-blue-400/40 hover:bg-blue-400/10" : "border-slate-200 bg-slate-50/80 hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50"}`}
                    >
                      <span className={`absolute right-4 top-4 font-mono text-[10px] ${isDark ? "text-blue-400/75" : "text-blue-600/75"}`}>{sectionNumbers[navEnKeys[idx]]}</span>
                      <Icon size={24} strokeWidth={1.8} className={`absolute left-4 top-4 ${isDark ? "text-blue-400" : "text-blue-600"}`} />
                      <span className="absolute bottom-4 left-4 max-w-[calc(100%-3.5rem)] text-xs font-semibold tracking-wide">{item}</span>
                      <ArrowUpRight size={15} className="absolute bottom-4 right-4 opacity-30 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
                    </motion.a>
                  );
                })}
              </div>
            </nav>

            <footer className={`mt-5 border-t pt-5 ${isDark ? "border-white/10" : "border-slate-200"}`}>
              <div>
                <div>
                  <p className={`font-display text-lg font-bold leading-tight tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>{t.contactHeader}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2">
                {socials.map((social) => {
                  const Icon = social.icon;
                  return (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={social.label}
                      className={`flex size-10 items-center justify-center rounded-xl border transition-all duration-200 hover:-translate-y-0.5 ${isDark ? "border-white/10 bg-white/5 text-slate-300 hover:border-blue-400/40 hover:bg-blue-400/10 hover:text-white" : "border-slate-200 bg-slate-50 text-slate-500 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"}`}
                    >
                      <Icon size={16} />
                    </a>
                  );
                })}
              </div>
            </footer>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
