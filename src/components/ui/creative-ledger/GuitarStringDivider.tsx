import React, { useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/src/lib/utils";

export function GuitarStringDivider({ className }: { className?: string }) {
  const [plucked, setPlucked] = useState(false);

  return (
    <div
      onMouseEnter={() => setPlucked(true)}
      onMouseLeave={() => setPlucked(false)}
      className={cn(
        "w-full py-3 cursor-pointer select-none overflow-hidden",
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 1200 24" className="w-full h-6 overflow-visible">
        <motion.path
          d="M 0 12 Q 600 12 1200 12"
          animate={
            plucked
              ? {
                  d: [
                    "M 0 12 Q 600 12 1200 12",
                    "M 0 12 Q 600 2 1200 12",
                    "M 0 12 Q 600 21 1200 12",
                    "M 0 12 Q 600 7 1200 12",
                    "M 0 12 Q 600 15 1200 12",
                    "M 0 12 Q 600 12 1200 12",
                  ],
                }
              : { d: "M 0 12 Q 600 12 1200 12" }
          }
          transition={{ duration: 0.7, ease: "easeOut" }}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="text-primary/40 hover:text-primary transition-colors"
        />
      </svg>
    </div>
  );
}
