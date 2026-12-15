import React, { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Sun, Moon, Volume2, VolumeX, Mail, ChevronRight } from "lucide-react";
import { Tooltip } from "../ui/Tooltip";

interface SmartEdgePanelProps {
  isDark: boolean;
  setIsDark: (dark: boolean) => void;
  lang: "en" | "id";
  setLang: (lang: "en" | "id") => void;
  toggleMusic: () => void;
  isMusicPlaying: boolean;
  contactLabel: string;
  contactHref?: string;
  onContactClick?: () => void;
  className?: string;
}

export function SmartEdgePanel({
  isDark,
  setIsDark,
  lang,
  setLang,
  toggleMusic,
  isMusicPlaying,
  contactLabel,
  contactHref = "#contact",
  onContactClick,
  className = "",
}: SmartEdgePanelProps) {
  const [edgeOpen, setEdgeOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const edgeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 639px)");
    const syncViewport = () => setIsMobile(media.matches);
    syncViewport();
    media.addEventListener("change", syncViewport);
    return () => media.removeEventListener("change", syncViewport);
  }, []);

  useEffect(() => {
    if (!edgeOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (edgeRef.current && !edgeRef.current.contains(e.target as Node)) {
        setEdgeOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEdgeOpen(false);
    };
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [edgeOpen]);

  return (
    <div
      ref={edgeRef}
      onMouseEnter={() => setEdgeOpen(true)}
      onMouseLeave={() => setEdgeOpen(false)}
      className={`fixed left-0 top-1/2 -translate-y-1/2 z-[999] flex items-center ${className}`}
    >
      <div
        className={`flex items-center rounded-r-xl border border-l-0 shadow-xl backdrop-blur-md transition-colors duration-300 overflow-hidden ${
          isDark
            ? "bg-white text-slate-900 border-slate-200/90"
            : "bg-primary text-white border-primary/80"
        }`}
      >
        {/* Smooth Spring-Animated 4 Controls */}
        <motion.div
          initial={false}
          animate={{
            width: edgeOpen ? (isMobile ? 44 : 52) : 0,
            opacity: edgeOpen ? 1 : 0,
          }}
          transition={{
            type: "spring",
            stiffness: 320,
            damping: 30,
            mass: 0.75,
          }}
          className="overflow-hidden shrink-0"
        >
          <div
            style={{ width: isMobile ? 44 : 52 }}
            className="flex flex-col items-center gap-1 py-2 pl-1 pr-0.5 sm:gap-1.5 sm:py-2.5 sm:pl-2"
          >
            {/* 1. Toggle Theme */}
            <Tooltip
              side="right"
              offset={18}
              label={
                lang === "id"
                  ? isDark
                    ? "Mode Terang"
                    : "Mode Gelap"
                  : isDark
                    ? "Light Mode"
                    : "Dark Mode"
              }
            >
            <button
              type="button"
              onClick={() => setIsDark(!isDark)}
              aria-label="Toggle theme"
              className={`size-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer sm:size-9 sm:rounded-xl ${
                isDark
                  ? "hover:bg-slate-100 text-amber-500"
                  : "hover:bg-white/15 text-white"
              }`}
            >
              {isDark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            </Tooltip>

            {/* 2. Toggle Language (ID / EN text only) */}
            <Tooltip side="right" offset={18} label={lang === "en" ? "Switch to ID" : "Ganti ke EN"}>
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "id" : "en")}
              aria-label="Change language"
              className={`size-8 rounded-lg flex items-center justify-center text-[11px] font-extrabold uppercase tracking-wider transition-colors cursor-pointer sm:size-9 sm:rounded-xl sm:text-xs ${
                isDark
                  ? "hover:bg-slate-100 text-slate-600"
                  : "hover:bg-white/15 text-white"
              }`}
            >
              {lang === "en" ? "ID" : "EN"}
            </button>
            </Tooltip>

            {/* 3. Toggle Music */}
            <Tooltip side="right" offset={18} label="Perunggu - Gemilang">
            <button
              type="button"
              onClick={toggleMusic}
              aria-label="Toggle music player"
              className={`size-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer sm:size-9 sm:rounded-xl ${
                isDark
                  ? "hover:bg-slate-100 text-slate-600"
                  : "hover:bg-white/15 text-white"
              }`}
            >
              {isMusicPlaying ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>
            </Tooltip>

            <div
              className={`w-5 h-px my-0.5 ${
                isDark ? "bg-slate-200" : "bg-white/25"
              }`}
            />

            {/* 4. Rekrut Saya / Contact */}
            <Tooltip side="right" offset={18} label={contactLabel}>
            <a
              href={contactHref}
              onClick={(event) => {
                setEdgeOpen(false);
                if (onContactClick) {
                  event.preventDefault();
                  onContactClick();
                }
              }}
              aria-label={contactLabel}
              className={`size-8 rounded-lg flex items-center justify-center shadow-sm transition-all active:scale-95 sm:size-9 sm:rounded-xl ${
                isDark
                  ? "bg-primary hover:bg-primary/90 text-white"
                  : "bg-white hover:bg-white/90 text-primary"
              }`}
            >
              <Mail size={16} />
            </a>
            </Tooltip>
          </div>
        </motion.div>

        {/* Slim Edge Handle / Tab */}
        <button
          type="button"
          onClick={() => setEdgeOpen((prev) => !prev)}
          aria-label="Toggle quick controls"
          aria-expanded={edgeOpen}
          className="w-4 min-w-4 min-h-11 py-3 flex flex-col items-center justify-center gap-1 cursor-pointer select-none shrink-0 sm:min-h-0 sm:py-4"
        >
          <span
            className={`w-0.5 h-3.5 rounded-full transition-colors ${
              isDark ? "bg-slate-300" : "bg-white/45"
            }`}
          />
          <ChevronRight
            size={11}
            className={`transition-transform duration-300 ${
              edgeOpen ? "rotate-180" : ""
            } ${isDark ? "text-slate-600" : "text-white"}`}
          />
          <span
            className={`w-0.5 h-3.5 rounded-full transition-colors ${
              isDark ? "bg-slate-300" : "bg-white/45"
            }`}
          />
        </button>
      </div>
    </div>
  );
}
