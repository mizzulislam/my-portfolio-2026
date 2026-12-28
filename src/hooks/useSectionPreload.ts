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
  const activate = (target: Element) => {
    const listeners = targets.get(target);
    if (!listeners) return;
    targets.delete(target);
    observer?.unobserve(target);
    listeners.forEach((listener) => listener());
  };
  const pendingDeferred = new Set<Element>();
  let deferredRaf = 0;
  const CHUNK_SIZE = 2;
  const flushDeferred = () => {
    deferredRaf = 0;
    if (!pendingDeferred.size) return;
    const all = Array.from(pendingDeferred);
    const slice = all.slice(0, CHUNK_SIZE);
    for (const target of slice) {
      pendingDeferred.delete(target);
      const count = targets.get(target)?.size ?? 0;
      // Avoid flooding startTransition when many <AssetImage defer> children share one section ref.
      if (count > 0 && count <= 3) {
        startTransition(() => activate(target));
      } else {
        activate(target);
      }
    }
    if (pendingDeferred.size > 0) {
      deferredRaf = window.requestAnimationFrame(flushDeferred);
    }
  };

  let observer: IntersectionObserver;
  const observe = () => {
    observer?.disconnect();
    // Percent root margins use width. Compute the distance from height instead.
    const margin = Math.max(0, Math.ceil(window.innerHeight * screens) - 1);
    observer = new IntersectionObserver((entries) => {
      const immediate: Element[] = [];
      let hasDeferred = false;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        const bounds = entry.boundingClientRect;
        if (bounds.top >= window.innerHeight || bounds.bottom <= 0) {
          pendingDeferred.add(entry.target);
          hasDeferred = true;
        } else {
          immediate.push(entry.target);
        }
      }
      for (const target of immediate) {
        pendingDeferred.delete(target);
        activate(target);
      }
      if (hasDeferred && !deferredRaf) {
        deferredRaf = window.requestAnimationFrame(flushDeferred);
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
        pendingDeferred.delete(target);
        observer.unobserve(target);
        targets.delete(target);
      }
      if (!targets.size) {
        if (deferredRaf) {
          window.cancelAnimationFrame(deferredRaf);
          deferredRaf = 0;
        }
        pendingDeferred.clear();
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
