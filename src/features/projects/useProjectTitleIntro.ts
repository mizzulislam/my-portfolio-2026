import { useEffect, useRef, useState, type RefObject } from "react";
import { useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useLenis } from "lenis/react";
import { lockPageScroll } from "../../lib/pageScrollLock";

// Keep the former gallery's title gesture, ending as soon as the title docks.
const skipIntroHashes = ["#my-projects", "#project-carousel", "#skills", "#certifications", "#certifications-backup", "#contact", "#contact-form", "#footer"];
const HOLD = 1300;
const TRAVEL = 350;
const END = HOLD + TRAVEL;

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
      if (top > 40) setPinned(false);
      if (top > 2 || Date.now() < cooldown.current) return;
      if (skipIntroHashes.includes(window.location.hash)) return finish();
      if (Math.abs(top) > 1) {
        const y = Math.round(window.scrollY + top);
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
    const unlock = lockPageScroll();
    let initialScroll = 0;
    const finish = () => setPhase("docked");
    const advance = (delta: number, upThreshold = 12) => {
      if (phase === "center" && (delta > 0 || effort.current > 1)) {
        effort.current = Math.min(END, Math.max(0, effort.current + delta));
        dock.set(Math.max(0, (effort.current - HOLD) / TRAVEL));
      } else if (delta < -upThreshold) {
        cooldown.current = Date.now() + 750;
        unlock();
        setPinned(false);
        const y = Math.max(0, window.scrollY - Math.max(80, -delta));
        if (lenis) lenis.scrollTo(y, { duration: 0.7 });
        else window.scrollTo({ top: y, behavior: "smooth" });
      } else if (delta > 0) {
        initialScroll += delta;
        if (initialScroll >= 120) setPhase("center");
      }
    };
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      e.stopPropagation();
      advance(e.deltaY);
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
      advance(dy * (scrub ? 1.6 : dy > 0 ? 2.2 : 2), 36);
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
      if (effort.current >= END && value >= 0.996) finish();
    });
    window.addEventListener("wheel", wheel, { passive: false, capture: true });
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", move, { passive: false, capture: true });
    window.addEventListener("keydown", key);
    window.addEventListener("hashchange", finish);
    window.addEventListener("portfolio:navigate", finish);
    return () => {
      unlock();
      stop();
      window.removeEventListener("wheel", wheel, true);
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", move, true);
      window.removeEventListener("keydown", key);
      window.removeEventListener("hashchange", finish);
      window.removeEventListener("portfolio:navigate", finish);
    };
  }, [pinned, phase, ready, lenis, dock, smoothDock]);

  const onClick = () => {
    if (ready || !pinned) return;
    if (phase === "hidden") setPhase("center");
    else {
      effort.current = END;
      dock.set(1);
    }
  };
  return { phase, smoothDock, ready, onClick, finish: () => setPhase("docked") };
}
