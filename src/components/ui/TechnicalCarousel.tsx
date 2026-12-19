import { useState, useRef, useLayoutEffect } from "react";
import { MotionValue } from "motion/react";
import { TechnicalTool } from "@/src/types";
import { SkillLogoBox } from "./SkillLogoBox";

export function TechnicalCarousel({
  tools,
  isDark,
  isScannerActive,
  mouseX,
}: {
  tools: TechnicalTool[];
  isDark: boolean;
  isScannerActive: boolean;
  mouseX: MotionValue<number>;
}) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState<number[]>([]);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    const section = grid?.closest("section");
    if (!grid || !section || !isScannerActive) return;

    let centers: number[] = [];
    let previous: number[] | undefined;
    const scan = (x: number) => {
      const next: number[] = [];
      centers.forEach((center, index) => {
        if (Math.abs(center - x) < 60) next.push(index);
      });
      const last = previous;
      if (last && next.length === last.length && next.every((value, i) => last[i] === value)) return;
      previous = next;
      setRevealed(next);
    };
    const measure = () => {
      const left = section.getBoundingClientRect().left;
      centers = Array.from(grid.children, (child) => {
        const rect = child.getBoundingClientRect();
        return rect.left + rect.width / 2 - left;
      });
      scan(mouseX.get());
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    observer.observe(section);
    const unsubscribe = mouseX.on("change", scan);
    return () => {
      unsubscribe();
      observer.disconnect();
    };
  }, [isScannerActive, mouseX, tools.length]);

  return (
    <div
      className={`relative select-none w-full flex flex-col items-center justify-start transition-all duration-700 ${isScannerActive ? "cursor-crosshair" : "cursor-default"}`}
    >
      <div ref={gridRef} className="grid grid-cols-4 place-items-center gap-y-6 gap-x-4 relative z-20 w-full max-w-4xl mx-auto">
        {tools.map((tool: TechnicalTool, idx: number) => (
          <SkillLogoBox
            key={idx}
            skill={tool}
            isDark={isDark}
            type="tech"
            isRevealed={isScannerActive && revealed.includes(idx)}
          />
        ))}
      </div>
    </div>
  );
}
