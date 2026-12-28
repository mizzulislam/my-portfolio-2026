import { useState, useRef, useEffect } from "react";
import { animate, useInView, useReducedMotion } from "motion/react";

export function AnimatedCounter({ to, duration = 2 }: { to: number; duration?: number }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  // A negative horizontal margin excludes a narrow zero in the first mobile column.
  const seen = useInView(ref, { once: true, margin: "-50px 0px" });
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!seen || reduced) return;
    const controls = animate(0, to, {
      duration,
      ease: "easeOut",
      onUpdate: value => setCount(Math.floor(value)),
      onComplete: () => setCount(to),
    });
    return () => controls.stop();
  }, [seen, to, duration, reduced]);
  return <span ref={ref}>
    <span className="sr-only">{to}</span>
    <span aria-hidden="true">{reduced ? to : count}</span>
  </span>;
}
