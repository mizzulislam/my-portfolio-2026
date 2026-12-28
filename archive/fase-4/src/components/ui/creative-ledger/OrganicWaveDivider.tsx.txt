import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { cn } from "@/src/lib/utils";

interface OrganicWaveDividerProps {
  className?: string;
  flip?: boolean;
  tone?: "sage" | "sky" | "card" | "background";
}

const TONE_FILL: Record<NonNullable<OrganicWaveDividerProps["tone"]>, string> = {
  sage: "fill-emerald-500/10 dark:fill-emerald-400/10",
  sky: "fill-sky-500/10 dark:fill-sky-400/10",
  card: "fill-card",
  background: "fill-background",
};

export function OrganicWaveDivider({
  className,
  flip = false,
  tone = "sage",
}: OrganicWaveDividerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const translateX = useTransform(scrollYProgress, [0, 1], [-24, 24]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn(
        "w-full overflow-hidden leading-none select-none pointer-events-none",
        flip && "rotate-180",
        className,
      )}
    >
      <motion.svg
        style={{ x: translateX }}
        viewBox="0 0 1440 96"
        preserveAspectRatio="none"
        className="w-[106%] -ml-[3%] h-12 sm:h-16 md:h-20 block"
      >
        <path
          d="M0,48 C240,92 480,4 720,48 C960,92 1200,12 1440,48 L1440,96 L0,96 Z"
          className={TONE_FILL[tone]}
        />
        <path
          d="M0,64 C300,20 600,96 900,52 C1140,18 1320,76 1440,60 L1440,96 L0,96 Z"
          className="fill-background/70"
        />
      </motion.svg>
    </div>
  );
}
