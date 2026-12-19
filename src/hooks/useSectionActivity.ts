import { useEffect, useState, type RefObject } from "react";

/** Unlike preloading, playback and continuous effects stop when the section leaves view. */
export function useSectionActivity(ref: RefObject<HTMLElement | null>) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let visible = typeof IntersectionObserver === "undefined";
    const sync = () => setActive(visible && !document.hidden);
    const observer = visible ? null : new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio > 0;
      sync();
    }, { threshold: [0, 0.001] });
    observer?.observe(element);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [ref]);

  return active;
}
