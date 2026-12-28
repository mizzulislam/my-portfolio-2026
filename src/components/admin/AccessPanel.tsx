import { useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { Pause, Play } from "lucide-react";
import { useTheme } from "../../app/ThemeContext";
import { SITE_NAME } from "../../lib/seo";
import { MOTION_DURATIONS, SHOWCASE_REVEAL } from "../../lib/motion-tokens";
import { Button } from "../ui/button";
import "./accessPanel.css";

// Fan the curves out at the edges and pinch them together behind the form.
const strands = Array.from({ length: 32 }, (_, i) => {
  const t = i / 31;
  return `M -40 ${140 + t * 320}
    C 210 ${620 - t * 730} 320 ${45 + t * 690} 720 400
    S 1140 ${825 - t * 900} 1480 ${300 + t * 330}`;
});

function Waves() {
  const waves = useRef<SVGSVGElement>(null);
  const [paused, setPaused] = useState(false);

  function toggleMotion() {
    waves.current?.getAnimations({ subtree: true }).forEach(animation => {
      if (paused) animation.play();
      else animation.pause();
    });
    setPaused(!paused);
  }

  return (
    <>
      <svg ref={waves} aria-hidden="true" className="access-waves" viewBox="0 0 1440 800" preserveAspectRatio="none" fill="none"
        style={{ animationDuration: `${MOTION_DURATIONS.ambient}s` }}>
        <g stroke="currentColor" strokeOpacity=".36">
          {strands.map(d => <path key={d} d={d} vectorEffect="non-scaling-stroke" />)}
        </g>
        <g stroke="var(--accent-foreground)" strokeWidth="3" strokeLinecap="round">
          {[2, 11, 21, 30].map(i => (
            <path key={i} d={strands[i]} pathLength="1000" strokeDasharray="2 248"
              style={{ animationDelay: `-${i / strands.length * MOTION_DURATIONS.ambient}s` }} />
          ))}
        </g>
      </svg>
      <Button type="button" variant="ghost" size="icon"
        className="absolute bottom-2 right-3 size-11 text-muted-foreground motion-reduce:hidden"
        aria-label={paused ? "Lanjutkan animasi" : "Jeda animasi"}
        onClick={toggleMotion}>
        {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
      </Button>
    </>
  );
}

export function AccessPanel({ title, children }: { title: string; children: ReactNode }) {
  const { isDark } = useTheme();
  const reduced = useReducedMotion();

  return (
    <main className="access-page relative isolate grid min-h-dvh place-items-center overflow-hidden bg-background px-4 py-14 text-foreground">
      <motion.section
        aria-labelledby="access-title"
        initial={reduced ? false : { opacity: 0, y: SHOWCASE_REVEAL.distance }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: SHOWCASE_REVEAL.headline, ease: SHOWCASE_REVEAL.ease }}
        className="access-panel w-full max-w-sm rounded-3xl border border-border bg-card/95 p-6 text-card-foreground sm:p-8"
      >
        <header className="mb-6 flex flex-col items-center gap-4">
          <Link to="/" aria-label={`Beranda ${SITE_NAME}`}
            className="inline-flex h-11 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring motion-safe:transition-transform motion-safe:hover:scale-110">
            <img src={`/assets/creative-ledger/brand/${isDark ? "dark" : "light"}-mode-logo.svg`}
              alt={SITE_NAME} className="h-9 w-auto" />
          </Link>
          <h1 id="access-title" className="text-center font-display text-2xl font-bold tracking-tight">{title}</h1>
        </header>
        {children}
      </motion.section>
      <Waves />
    </main>
  );
}
