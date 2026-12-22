import React, { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Menu } from "lucide-react";
import { useLenis } from "lenis/react";
import { NavbarProps } from "../../types";
import { SmartEdgePanel } from "./SmartEdgePanel";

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
  onNavigateSection,
  heroOnly = false,
}: NavbarProps & { heroOnly?: boolean }) {
  const [headerOffsetY, setHeaderOffsetY] = useState(0);
  const [smoothSlide, setSmoothSlide] = useState(false);
  const [isAtHeroTop, setIsAtHeroTop] = useState(true);
  const [showHeaderBg, setShowHeaderBg] = useState(false);
  const lastScrollYRef = useRef(0);
  const upScrollAccumRef = useRef(0);
  const isShownByUpScrollRef = useRef(false);
  const lenis = useLenis();

  useEffect(() => {
    lastScrollYRef.current = window.scrollY;

    const handleSmartHeader = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollYRef.current;
      lastScrollYRef.current = currentY;

      const showcaseEl = document.getElementById("mode-showcase");
      const showcaseTop = showcaseEl
        ? showcaseEl.getBoundingClientRect().top
        : Infinity;
      const halfHero = window.innerHeight * 0.5;

      // 1. At Hero or while Section 2 has not yet covered half of Hero (> 50vh):
      //    Keep header visible at top: 0 and transparent
      if (currentY <= 10 || showcaseTop > halfHero) {
        upScrollAccumRef.current = 0;
        isShownByUpScrollRef.current = false;
        setIsAtHeroTop(true);
        setShowHeaderBg(false);
        setSmoothSlide(currentY > 10);
        setHeaderOffsetY(0);
        return;
      }

      setIsAtHeroTop(false);

      // 2. As soon as Section 2 covers half of Hero (showcaseTop <= 50vh) while scrolling down,
      //    or scrolling down anywhere below: hide header smoothly upward
      if (delta > 3 || (showcaseTop <= halfHero && delta >= 0 && !isShownByUpScrollRef.current)) {
        upScrollAccumRef.current = 0;
        isShownByUpScrollRef.current = false;
        setSmoothSlide(true);
        setHeaderOffsetY(-100);
        return;
      }

      // 3. Scrolling up: require ~2x deliberate scroll (~180px) before showing header
      if (delta < 0) {
        upScrollAccumRef.current += Math.abs(delta);
        if (upScrollAccumRef.current >= 180) {
          isShownByUpScrollRef.current = true;
          setShowHeaderBg(true);
          setSmoothSlide(true);
          setHeaderOffsetY(0);
        }
      }
    };

    handleSmartHeader();
    window.addEventListener("scroll", handleSmartHeader, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleSmartHeader);
    };
  }, []);

  const leftNav = t.nav.slice(0, 3);
  const leftKeys = navEnKeys.slice(0, 3);
  const rightNav = t.nav.slice(3, 6);
  const rightKeys = navEnKeys.slice(3, 6);

  const handleSmoothNav = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetId: string,
  ) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    const isLanding = window.location.pathname === "/";
    if (!isLanding) {
      window.location.href = targetId === "hero" ? "/" : `/#${targetId}`;
      return;
    }

    const smoothScrollToY = (top: number) => {
      if (lenis) {
        lenis.scrollTo(top, {
          duration: 1.6,
          easing: (x) => 1 - Math.pow(1 - x, 4),
        });
      } else {
        window.scrollTo({ top, behavior: "smooth" });
      }
    };

    if (targetId === "hero") {
      smoothScrollToY(0);
      if (window.location.hash) {
        window.history.replaceState(null, "", "/");
      }
      return;
    }

    if (onNavigateSection(targetId)) return;
    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      const targetTop =
        window.scrollY + targetEl.getBoundingClientRect().top;
      smoothScrollToY(targetTop);
      window.history.replaceState(null, "", `#${targetId}`);
    }
  };

  return (
    <>
      <nav
        style={{ transform: `translateY(${headerOffsetY}px)` }}
        className={`fixed top-0 w-full z-50 ${
          smoothSlide
            ? "transition-all duration-400 ease-out"
            : "transition-colors duration-300"
        } ${headerOffsetY <= -84 ? "pointer-events-none" : ""} ${
          showHeaderBg && !isAtHeroTop && scrolled
            ? isDark
              ? "bg-[#020617]/85 backdrop-blur-md border-b border-white/5 py-3.5"
              : "bg-white/85 backdrop-blur-md border-b border-slate-200 py-3.5"
            : "bg-transparent py-5"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-3 items-center h-full">
          {/* Left: Mobile Hamburger + Desktop Left Links (Tentang, Pendidikan, Pengalaman) */}
          <div className="flex items-center justify-start">
            {!heroOnly && (
              <>
                <motion.button
                  whileTap={{ scale: 0.85, rotate: 90 }}
                  onClick={() => setIsMenuOpen(true)}
                  aria-label="Open menu"
                  className={`lg:hidden p-2 rounded-xl border transition-all ${
                    isDark
                      ? "bg-white/5 border-white/10 text-white"
                      : "bg-slate-50 border-slate-200 text-slate-900"
                  }`}
                >
                  <Menu size={20} />
                </motion.button>

                <div className="hidden lg:flex items-center gap-6 xl:gap-8">
                  {leftNav.map((item: string, idx: number) => (
                    <a
                      key={leftKeys[idx] || idx}
                      href={`#${leftKeys[idx]}`}
                      onClick={(e) => handleSmoothNav(e, leftKeys[idx])}
                      className={`transition-colors uppercase tracking-wider text-xs font-semibold whitespace-nowrap ${
                        isDark
                          ? "text-slate-300 hover:text-blue-400"
                          : "text-slate-700 hover:text-blue-600"
                      }`}
                    >
                      {item}
                    </a>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Center: Brand Logo */}
          <div className="flex items-center justify-center">
            <a
              data-portfolio-logo
              href="#hero"
              onClick={(e) => handleSmoothNav(e, "hero")}
              aria-label={t.badge || "Portfolio Home"}
              className="relative inline-flex items-center h-8 sm:h-9 transition-transform hover:scale-[1.03] active:scale-[0.98]"
            >
              <img
                src={
                  isDark
                    ? "/assets/creative-ledger/brand/dark-mode-logo.svg"
                    : "/assets/creative-ledger/brand/light-mode-logo.svg"
                }
                alt={t.badge || "Logo"}
                className="h-full w-auto object-contain transition-all duration-300"
              />
            </a>
          </div>

          {/* Right: Desktop Right Links (Proyek, Keahlian, Sertifikasi) */}
          <div className="flex items-center justify-end">
            {!heroOnly && (
              <div className="hidden lg:flex items-center gap-6 xl:gap-8">
                {rightNav.map((item: string, idx: number) => (
                  <a
                    key={rightKeys[idx] || idx}
                    href={`#${rightKeys[idx]}`}
                    onClick={(e) => handleSmoothNav(e, rightKeys[idx])}
                    className={`transition-colors uppercase tracking-wider text-xs font-semibold whitespace-nowrap ${
                      isDark
                        ? "text-slate-300 hover:text-blue-400"
                        : "text-slate-700 hover:text-blue-600"
                    }`}
                  >
                    {item}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Frozen Top-Layer Left-Center Smart Edge Panel */}
      <SmartEdgePanel
        isDark={isDark}
        setIsDark={setIsDark}
        lang={lang}
        setLang={setLang}
        toggleMusic={toggleMusic}
        isMusicPlaying={isMusicPlaying}
        contactLabel={t.contactBtn}
        contactHref="#contact"
        onContactClick={() => {
          onNavigateSection("contact");
        }}
      />
    </>
  );
}
