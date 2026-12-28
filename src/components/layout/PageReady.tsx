import { useLayoutEffect } from "react";
import { MOTION_DURATIONS, MOTION_EASINGS } from "../../lib/motion-tokens";

// The loader lives outside the React root so the logo animation survives startup.
// Suspense runs this effect when the route is visible and cleans it up if it hides.
export function PageReady({ lang }: { lang: "id" | "en" }) {
  useLayoutEffect(() => {
    document.getElementById("page-loader")?.setAttribute(
      "aria-label", lang === "id" ? "Memuat halaman…" : "Loading page…",
    );
  }, [lang]);

  useLayoutEffect(() => {
    const loader = document.getElementById("page-loader");
    if (!loader) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !loader.animate) {
      loader.hidden = true;
      return () => { loader.hidden = false; };
    }

    let move: Animation | undefined;
    let dim: Animation | undefined;
    let fade: Animation | undefined;
    let cancelled = false;
    const raf = window.requestAnimationFrame(() => {
      if (cancelled) return;
      const mark = loader.querySelector<HTMLElement>(".loader-mark");
      const track = loader.querySelector<HTMLElement>(".loader-track");
      const logo = document.querySelector<HTMLElement>("[data-portfolio-logo]");
      const atTop = (!location.hash || location.hash === "#hero") && window.scrollY === 0;
      let fadeDelay = 0;
      if (atTop && mark && logo) {
        const from = mark.getBoundingClientRect();
        const to = logo.getBoundingClientRect();
        const y = to.top + to.height / 2 - (from.top + from.height / 2);
        const duration = MOTION_DURATIONS.slow * 1000;
        const delay = Math.max(0, duration - performance.now());
        dim = track?.animate({ opacity: [1, 0] }, {
          delay, duration: MOTION_DURATIONS.fast * 1000, fill: "forwards",
        });
        move = mark.animate({ transform: `translateY(${y}px) scale(${to.height / from.height})` }, {
          delay, duration, easing: MOTION_EASINGS.inOutCubic, fill: "forwards",
        });
        // Reveal the header only once both logos are aligned.
        fadeDelay = delay + duration;
      }

      fade = loader.animate({ opacity: [1, 0] }, {
        delay: fadeDelay, duration: MOTION_DURATIONS.normal * 1000, fill: "forwards",
      });
      fade.onfinish = () => { loader.hidden = true; };
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
      move?.cancel();
      dim?.cancel();
      fade?.cancel();
      loader.hidden = false;
    };
  }, []);

  return null;
}
