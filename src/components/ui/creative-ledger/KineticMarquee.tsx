import { useSectionActivity } from "../../../hooks/useSectionActivity";
import React from "react";
import { cn } from "@/src/lib/utils";

interface KineticMarqueeProps {
  items: string[];
  className?: string;
}

export function KineticMarquee({ items, className }: KineticMarqueeProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const visible = useSectionActivity(ref);
  const repeated = [...items, ...items];

  return (
    <div
      ref={ref}
      className={cn(
        "relative w-full overflow-hidden border-y border-border/80 bg-card/70 backdrop-blur-xs py-3.5 select-none group",
        className,
      )}
    >
      <div
        className="flex w-max animate-marquee"
        style={{ animationPlayState: visible ? undefined : "paused" }}
      >
        {repeated.map((label, idx) => (
          <div
            key={`${label}-${idx}`}
            className="flex items-center gap-6 px-4 shrink-0"
          >
            <span className="font-display text-xs sm:text-sm font-bold tracking-wider uppercase text-foreground/85">
              {label}
            </span>
            <span className="text-primary font-bold text-xs" aria-hidden="true">
              /
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
