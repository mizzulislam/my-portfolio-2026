import { startTransition, useEffect, useState, type RefObject } from "react";

// Turn off proximity loading for comparisons without changing the navigation or scroll logic.
export const sectionPreloadEnabled = import.meta.env.VITE_SECTION_PRELOAD !== "false";

// Speculative work is optional. Direct navigation and the proximity observer
// can always reveal the section immediately, even if the browser never idles.
export function useIdlePreload(requested: boolean, delay: number) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!requested || ready || !sectionPreloadEnabled) return;
    let timer: number | undefined;
    let idle: number | undefined;
    const cancel = () => {
      window.clearTimeout(timer);
      if (idle !== undefined) window.cancelIdleCallback(idle);
    };
    const prepare = () => {
      if (!document.hidden) startTransition(() => setReady(true));
    };
    const schedule = () => {
      cancel();
      if (document.hidden) return;
      timer = window.setTimeout(() => {
        if (window.requestIdleCallback) idle = window.requestIdleCallback(prepare);
        else prepare();
      }, delay);
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      cancel();
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [requested, ready, delay]);
  return ready;
}

// Many thumbnails can belong to one section. Share the observer and resize listener.
function createObserver(screens: number) {
  const targets = new Map<Element, Set<() => void>>();
  const activate = (target: Element) => targets.get(target)?.forEach(listener => listener());
  let observer: IntersectionObserver;
  const observe = () => {
    observer?.disconnect();
    // Percent root margins use width. Compute the distance from height instead.
    const margin = Math.max(0, Math.ceil(window.innerHeight * screens) - 1);
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const bounds = entry.boundingClientRect;
        if (bounds.top >= window.innerHeight || bounds.bottom <= 0) {
          startTransition(() => activate(entry.target));
        } else {
          activate(entry.target);
        }
      }
    }, { rootMargin: margin + "px 0px" });
    targets.forEach((_, target) => observer.observe(target));
  };
  observe();
  window.addEventListener("resize", observe);
  const watch = (target: Element, listener: () => void) => {
    const listeners = targets.get(target) ?? new Set<() => void>();
    if (!listeners.size) {
      targets.set(target, listeners);
      observer.observe(target);
    }
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (!listeners.size) {
        observer.unobserve(target);
        targets.delete(target);
      }
      if (!targets.size) {
        observer.disconnect();
        window.removeEventListener("resize", observe);
        observers.delete(screens);
      }
    };
  };
  return { watch, activate };
}

const observers = new Map<number, ReturnType<typeof createObserver>>();

// Menu links can skip several viewports. Begin preparing the destination on click.
export function preloadSection(id: string) {
  const target = document.getElementById(id);
  if (target) observers.forEach(observer => observer.activate(target));
}

/** Activate once, keeping state and assets available on the way back up. */
export function useSectionPreload(ref: RefObject<HTMLElement | null>, screens = 1.5) {
  const [ready, setReady] = useState(!sectionPreloadEnabled);
  useEffect(() => {
    if (ready) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setReady(true);
      return;
    }
    const target = el.closest("section, footer") ?? el;
    if (target.id && window.location.hash === "#" + target.id) {
      setReady(true);
      return;
    }
    const observer = observers.get(screens) ?? createObserver(screens);
    observers.set(screens, observer);
    return observer.watch(target, () => setReady(true));
  }, [ready, ref, screens]);
  return ready;
}
