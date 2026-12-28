import { listenToSectionPointer } from "../../lib/sectionPointer";
import { useEffect, useRef } from "react";
import fadeMask from "../../assets/lighting/grid-fade.png";
import spotMask from "../../assets/lighting/grid-spot.png";

const radius = 280;
const pitch = 50;
// A single tile avoids compiling two gradients on the first touch.
const tile = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${pitch}' height='${pitch}'%3E%3Cpath fill='%233b82f6' d='M0 0H${pitch}V1H1V${pitch}H0Z'/%3E%3C/svg%3E")`;

export function InteractiveGrid({ isDark, active = true }: { isDark: boolean; active?: boolean }) {
  const grid = useRef<HTMLDivElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const lines = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active || window.matchMedia("(max-width: 767px)").matches) return;
    const area = grid.current;
    const light = spot.current;
    const pattern = lines.current;
    const target = area?.closest("section") ?? area?.parentElement;
    if (!area || !light || !pattern || !target) return;

    const paint = (clientX: number, clientY: number) => {
      const bounds = area.getBoundingClientRect();
      const left = Math.round(clientX - bounds.left) - radius;
      const top = Math.round(clientY - bounds.top) - radius;
      light.style.transform = "translate3d(" + left + "px," + top + "px,0)";
      // Keep the lines fixed to the section while only moving a small masked tile.
      pattern.style.transform = "translate3d(" + -(left % pitch) + "px," + -(top % pitch) + "px,0)";
      light.style.visibility = "visible";
    };
    return listenToSectionPointer(target, paint, () => {
      light.style.visibility = "hidden";
    });
  }, [active]);

  return (
    <div
      ref={grid}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden max-md:hidden"
      style={{
        maskImage: `url(${fadeMask})`,
        maskSize: "100% 100%",
        opacity: isDark ? 0.6 : 0.3,
      }}
    >
      <div
        ref={spot}
        className="absolute left-0 top-0 overflow-hidden"
        style={{
          visibility: "hidden",
          width: radius * 2,
          height: radius * 2,
          maskImage: `url(${spotMask})`,
          maskSize: "100% 100%",
        }}
      >
        <div
          ref={lines}
          className="absolute"
          style={{
            inset: -pitch * 2,
            backgroundImage: tile,
            backgroundSize: pitch + "px " + pitch + "px",
            filter: "drop-shadow(0 0 8px rgba(59, 130, 246, 0.4))",
          }}
        />
      </div>
    </div>
  );
}
