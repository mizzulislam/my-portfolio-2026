import { useCallback, useEffect, useRef, useState } from "react";
import { Info } from "lucide-react";
import { toast } from "sonner";
import { readStoragePreferences, tourStorageKey } from "../../lib/storagePreferences";

interface DeskTourButtonProps {
  kind: "education" | "work";
  lang: "id" | "en";
  autoStart: boolean;
}

const mobileDeskQuery = "(width < 64rem)";
const shownTours = new Set<DeskTourButtonProps["kind"]>();

function wasTourShown(kind: DeskTourButtonProps["kind"]) {
  if (shownTours.has(kind)) return true;
  try {
    return readStoragePreferences().tours && localStorage.getItem(tourStorageKey(kind)) === "1";
  } catch {
    return false;
  }
}

function rememberTour(kind: DeskTourButtonProps["kind"]) {
  shownTours.add(kind);
  try {
    if (readStoragePreferences().tours) localStorage.setItem(tourStorageKey(kind), "1");
  } catch {
    // Keep it once per page visit when storage is unavailable.
  }
}

function fillsViewport(section: HTMLElement) {
  const { top, right, bottom, left } = section.getBoundingClientRect();
  const tolerance = 3;
  return top <= tolerance && left <= tolerance &&
    bottom >= window.innerHeight - tolerance &&
    right >= document.documentElement.clientWidth - tolerance;
}

export function DeskTourButton({ kind, lang, autoStart }: DeskTourButtonProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const stopTour = useRef<(() => void) | null>(null);
  const loading = useRef(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => () => stopTour.current?.(), []);

  const openTour = useCallback(async (canAutoStart?: () => boolean) => {
    const trigger = triggerRef.current;
    const mobileLayout = window.matchMedia(mobileDeskQuery);
    if (!trigger?.getClientRects().length || loading.current) return false;

    loading.current = true;
    setIsLoading(true);
    try {
      const { startDeskTour } = await import("../../features/desk-tour/deskTour");
      if (!trigger.getClientRects().length || (canAutoStart && !canAutoStart())) return false;
      stopTour.current = startDeskTour({ trigger, kind, lang, mobileLayout });
      if (!stopTour.current) return false;
      rememberTour(kind);
      return true;
    } catch {
      if (!canAutoStart && trigger.getClientRects().length) {
        toast.error(lang === "id" ? "Panduan gagal dimuat. Coba lagi." : "The guide could not load. Try again.");
      }
      return false;
    } finally {
      loading.current = false;
      if (trigger.isConnected) setIsLoading(false);
    }
  }, [kind, lang]);

  useEffect(() => {
    const trigger = triggerRef.current;
    const section = trigger?.closest("section");
    if (!autoStart || !section || wasTourShown(kind)) return;

    const mobileLayout = window.matchMedia(mobileDeskQuery);
    let stopped = false;
    let timer: number | undefined;
    let observer: IntersectionObserver | undefined;

    const canAutoStart = () => !stopped && trigger.getClientRects().length > 0 && !wasTourShown(kind) &&
      !document.querySelector('[role="dialog"][aria-modal="true"]') && fillsViewport(section);

    const checkVisibility = () => {
      if (wasTourShown(kind)) {
        stopWatching();
        return;
      }
      window.clearTimeout(timer);
      if (canAutoStart()) {
        timer = window.setTimeout(() => {
          if (canAutoStart()) void openTour(canAutoStart).then((opened) => {
            if (opened) stopWatching();
          });
        }, 320);
      }
    };

    const observeSection = () => {
      observer?.disconnect();
      window.clearTimeout(timer);
      if (stopped || !trigger.getClientRects().length) return;
      const { width, height } = section.getBoundingClientRect();
      // A taller section can fill the viewport before its intersection ratio reaches one.
      const visibleRatio = width && height
        ? Math.min(1, document.documentElement.clientWidth / width) * Math.min(1, window.innerHeight / height)
        : 1;
      observer = new IntersectionObserver(checkVisibility, { threshold: [0, visibleRatio * 0.998] });
      observer.observe(section);
    };

    const sizeObserver = new ResizeObserver(observeSection);
    function stopWatching() {
      stopped = true;
      window.clearTimeout(timer);
      observer?.disconnect();
      sizeObserver.disconnect();
      window.removeEventListener("resize", observeSection);
      mobileLayout.removeEventListener("change", observeSection);
    }

    sizeObserver.observe(section);
    window.addEventListener("resize", observeSection);
    mobileLayout.addEventListener("change", observeSection);
    return stopWatching;
  }, [autoStart, kind, openTour]);

  return (
    <button
      ref={triggerRef}
      type="button"
      aria-label={lang === "id" ? "Buka panduan" : "Open guide"}
      aria-haspopup="dialog"
      aria-busy={isLoading}
      aria-disabled={isLoading}
      onClick={() => void openTour()}
      className="pointer-events-auto relative inline-flex shrink-0 cursor-pointer items-center justify-center text-current focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring after:absolute after:left-1/2 after:top-1/2 after:size-11 after:-translate-x-1/2 after:-translate-y-1/2"
    >
      <Info aria-hidden="true" className="size-[1em]" />
    </button>
  );
}
