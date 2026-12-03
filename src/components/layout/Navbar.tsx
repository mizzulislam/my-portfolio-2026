import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import {
  Menu,
  Sun,
  Moon,
  Languages,
  Volume2,
  VolumeX,
  Mail,
} from "lucide-react";
import { NavbarProps } from "../../types";
import { siteSettingsApi } from "../../lib/api/siteSettings";
import { SiteSettings, DEFAULT_SITE_SETTINGS } from "../../types/siteSettings";

export function Navbar({
  scrolled,
  isDark,
  setIsDark,
  lang,
  setLang,
  toggleMusic,
  isMusicPlaying,
  setIsMenuOpen,
  t,
  navEnKeys,
}: NavbarProps) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    siteSettingsApi.get().then(setSettings);
  }, []);

  const statusDotClass =
    settings.availability_status === "busy"
      ? "bg-amber-400"
      : settings.availability_status === "open_to_collaborations"
        ? "bg-blue-400"
        : "bg-emerald-400";

  return (
    <nav
      className={`fixed top-0 w-full z-50 transition-all duration-300 ${scrolled ? (isDark ? "bg-[#020617]/80 backdrop-blur-md border-b border-white/5 py-4" : "bg-white/80 backdrop-blur-md border-b border-slate-200 py-4") : "bg-transparent py-5"}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex justify-between items-center h-full">
        <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
          <motion.button
            whileTap={{ scale: 0.85, rotate: 90 }}
            onClick={() => setIsMenuOpen(true)}
            className={`lg:hidden p-2 rounded-xl border transition-all ${isDark ? "bg-white/5 border-white/10 text-white" : "bg-slate-50 border-slate-200 text-slate-900"}`}
          >
            <Menu size={20} />
          </motion.button>
          <div className="flex items-center gap-2">
            <a
              href="#hero"
              className={`font-black text-lg sm:text-xl xl:text-2xl tracking-tighter uppercase leading-none transition-colors ${isDark ? "text-white hover:text-blue-300" : "text-slate-900 hover:text-blue-600"}`}
            >
              {t.badge}
            </a>
            <span
              title={settings.availability_badge_text}
              className="relative flex h-2.5 w-2.5"
            >
              {settings.availability_status !== "busy" && (
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${statusDotClass}`}
                />
              )}
              <span
                className={`relative inline-flex rounded-full h-2.5 w-2.5 ${statusDotClass}`}
              />
            </span>
          </div>
        </div>

        {/* Navigation Links - Desktop */}
        <div className="hidden lg:flex items-center gap-5 xl:gap-8 px-4">
          {t.nav.map((item: string, idx: number) => (
            <a
              key={idx}
              href={`#${navEnKeys[idx]}`}
              className={`transition-colors uppercase tracking-wider text-xs font-semibold whitespace-nowrap ${isDark ? "text-slate-300 hover:text-blue-400" : "text-slate-700 hover:text-blue-600"}`}
            >
              {item}
            </a>
          ))}
        </div>

        <div className="hidden lg:flex items-center gap-2.5 xl:gap-3 flex-shrink-0">
          <button
            onClick={() => setIsDark(!isDark)}
            aria-label="Toggle theme"
            className={`w-10 h-10 rounded-full border transition-all flex items-center justify-center ${isDark ? "bg-white/5 border-white/10 text-yellow-400 hover:bg-white/10" : "bg-slate-100 border-slate-200 text-indigo-600 hover:bg-slate-200"}`}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            onClick={() => setLang(lang === "en" ? "id" : "en")}
            aria-label="Change language"
            className={`flex items-center gap-2 px-3.5 h-10 border rounded-full text-xs font-bold transition-all group ${isDark ? "bg-white/5 border-white/10 text-slate-200 hover:bg-blue-600 hover:text-white" : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-blue-600 hover:text-white"}`}
          >
            <Languages
              size={15}
              className="group-hover:rotate-12 transition-transform"
            />
            <span className="uppercase tracking-wider leading-none">
              {lang === "en" ? "ID" : "EN"}
            </span>
          </button>
          <button
            onClick={toggleMusic}
            aria-label="Toggle music player"
            className={`w-10 h-10 rounded-full border transition-all flex items-center justify-center relative ${isDark ? "bg-white/5 border-white/10 text-blue-400 hover:bg-white/10" : "bg-slate-100 border-slate-200 text-blue-600 hover:bg-slate-200"}`}
            title="Perunggu - Gemilang"
          >
            {isMusicPlaying ? (
              <Volume2 size={18} className="animate-pulse" />
            ) : (
              <VolumeX size={18} />
            )}
          </button>
          <a
            href="#contact"
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 h-10 flex items-center justify-center rounded-full transition-all shadow-lg active:scale-95 text-xs font-bold uppercase tracking-wider whitespace-nowrap"
          >
            {t.contactBtn}
          </a>
        </div>

        <a
          href="#contact"
          className="hidden sm:flex lg:hidden bg-blue-600 text-white p-2 rounded-full shadow-lg active:scale-95 flex-shrink-0"
        >
          <Mail size={18} />
        </a>
      </div>
    </nav>
  );
}
