import { useEffect, useRef, useState, type RefObject } from "react";
import { useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useLenis } from "lenis/react";

// Keep the former gallery's title gesture, ending as soon as the title docks.
const skipIntroHashes = ["#my-projects", "#project-carousel", "#skills", "#certifications", "#certifications-backup", "#contact", "#contact-form", "#footer"];
const INTRO_SCROLL_CONFIG = {
  desktop: {
    initialThreshold: 120,
    hold: 1300,
    travel: 350,
    touchScrubMultiplier: 1.6,
    touchEnterMultiplier: 2.2,
  },
  mobile: {
    initialThreshold: 70,
    hold: 620,
    travel: 260,
    touchScrubMultiplier: 2.0,
    touchEnterMultiplier: 2.6,
  },
} as const;

function getIntroScrollConfig() {
  const isMobile = typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
  return isMobile ? INTRO_SCROLL_CONFIG.mobile : INTRO_SCROLL_CONFIG.desktop;
}

export function useProjectTitleIntro(section: RefObject<HTMLElement | null>, returning: boolean) {
  const lenis = useLenis();
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<"hidden" | "center" | "docked">(() =>
    skipIntroHashes.includes(window.location.hash) ? "docked" : "hidden",
  );
  const [pinned, setPinned] = useState(false);
  const effort = useRef(0);
  const touchY = useRef<number | null>(null);
  const cooldown = useRef(0);
  const pinnedYRef = useRef<number | null>(null);
  const dock = useMotionValue(0);
  const smoothDock = useSpring(dock, {
    stiffness: 185, damping: 28, mass: 0.85, restDelta: 0.0005, restSpeed: 0.005,
  });
  const ready = returning || !!reduced || phase === "docked";

  useEffect(() => {
    if (ready) return;
    const finish = () => setPhase("docked");
    const check = () => {
      const el = section.current;
      if (!el) return;
      const { top } = el.getBoundingClientRect();
      // A linked section can settle a few pixels below the viewport after fonts load.
      if (window.location.hash === "#my-projects" || top < -120) return finish();
      if (top > 40) {
        pinnedYRef.current = null;
        setPinned(false);
        return;
      }
      if (top > 2 || Date.now() < cooldown.current) return;
      if (skipIntroHashes.includes(window.location.hash)) return finish();
      const y = Math.round(window.scrollY + top);
      pinnedYRef.current = y;
      if (Math.abs(top) > 1) {
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo(0, y);
      }
      setPinned(true);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("hashchange", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("hashchange", check);
    };
  }, [section, ready, lenis]);

  useEffect(() => {
    if (ready || !pinned) return;
    const root = document.documentElement;
    const prevOverscroll = root.style.overscrollBehaviorY;
    root.style.overscrollBehaviorY = "none";
    lenis?.stop();
    const unlock = () => {
      root.style.overscrollBehaviorY = prevOverscroll;
      lenis?.start();
    };
    let initialScroll = 0;
    const finish = () => setPhase("docked");
    const clampScroll = () => {
      const pinY = pinnedYRef.current;
      if (pinY !== null && Math.abs(window.scrollY - pinY) > 2) {
        window.scrollTo({ top: pinY, behavior: "instant" });
      }
    };
    const advance = (delta: number, upThreshold = 12) => {
      const { initialThreshold, hold, travel } = getIntroScrollConfig();
      const end = hold + travel;
      if (phase === "center" && (delta > 0 || effort.current > 1)) {
        effort.current = Math.min(end, Math.max(0, effort.current + delta));
        dock.set(Math.max(0, (effort.current - hold) / travel));
      } else if (delta < -upThreshold) {
        cooldown.current = Date.now() + 750;
        pinnedYRef.current = null;
        unlock();
        setPinned(false);
        const y = Math.max(0, window.scrollY - Math.max(80, -delta));
        if (lenis) lenis.scrollTo(y, { duration: 0.7 });
        else window.scrollTo({ top: y, behavior: "smooth" });
      } else if (delta > 0) {
        initialScroll += delta;
        if (initialScroll >= initialThreshold) setPhase("center");
      }
    };
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      e.stopPropagation();
      advance(e.deltaY);
    };
    const blockScrollbarDrag = (e: PointerEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest("[data-overlay-scrollbar]")) return;
      e.preventDefault();
      e.stopPropagation();
    };
    const start = (e: TouchEvent) => { touchY.current = e.touches[0]?.clientY ?? null; };
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 1 || touchY.current === null) return;
      e.preventDefault();
      e.stopPropagation();
      const dy = touchY.current - e.touches[0].clientY;
      const scrub = phase === "center" && (dy > 0 || effort.current > 1);
      if (scrub ? Math.abs(dy) <= 1 : dy <= 2 && dy >= -18) return;
      touchY.current = e.touches[0].clientY;
      const { touchScrubMultiplier, touchEnterMultiplier } = getIntroScrollConfig();
      advance(dy * (scrub ? touchScrubMultiplier : dy > 0 ? touchEnterMultiplier : 2), 36);
    };
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof Element && e.target.closest("input,textarea,button,a,select,[contenteditable=true]")) return;
      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        advance(e.key === "ArrowDown" ? 120 : 240);
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        advance(effort.current > 1 ? (e.key === "ArrowUp" ? -120 : -240) : -180);
      }
    };
    const stop = smoothDock.on("change", value => {
      if (dock.get() >= 0.999 && value >= 0.996) finish();
    });
    window.addEventListener("wheel", wheel, { passive: false, capture: true });
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", move, { passive: false, capture: true });
    window.addEventListener("pointerdown", blockScrollbarDrag, true);
    window.addEventListener("scroll", clampScroll, { passive: true });
    window.addEventListener("keydown", key);
    window.addEventListener("hashchange", finish);
    window.addEventListener("portfolio:navigate", finish);
    return () => {
      unlock();
      stop();
      window.removeEventListener("wheel", wheel, true);
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", move, true);
      window.removeEventListener("pointerdown", blockScrollbarDrag, true);
      window.removeEventListener("scroll", clampScroll);
      window.removeEventListener("keydown", key);
      window.removeEventListener("hashchange", finish);
      window.removeEventListener("portfolio:navigate", finish);
    };
  }, [pinned, phase, ready, lenis, dock, smoothDock]);

  const onClick = () => {
    if (ready || !pinned) return;
    if (phase === "hidden") setPhase("center");
    else {
      const { hold, travel } = getIntroScrollConfig();
      effort.current = hold + travel;
      dock.set(1);
    }
  };
  return { phase, smoothDock, ready, onClick, finish: () => setPhase("docked") };
}
