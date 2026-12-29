import { animate, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionStyle } from "motion/react";
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { MOTION_SPRINGS } from "../../lib/motion-tokens";

type Grip = {
  id: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  reachX: number;
  reachY: number;
};
const limit = (value: number, max: number) => Math.max(-max, Math.min(max, value));

export function useLanyard() {
  const stage = useRef<HTMLDivElement>(null);
  const grip = useRef<Grip | null>(null);
  const [touched, setTouched] = useState(false);
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const trailingX = useSpring(x, MOTION_SPRINGS.gentle);
  const tilt = useTransform(trailingX, [-260, 260], [11, -11]);
  const style = {
    "--pull-x": useMotionTemplate`${x}px`,
    "--pull-y": useMotionTemplate`${y}px`,
    "--tilt": useMotionTemplate`${tilt}deg`,
  } as MotionStyle;

  useLayoutEffect(() => {
    if (!reduced && stage.current) {
      const { clientWidth, clientHeight } = stage.current;
      x.jump(-Math.min(clientWidth * 0.08, 54));
      y.jump(-clientHeight * 0.09);
      animate(x, 0, MOTION_SPRINGS.lanyardSwing);
      animate(y, 0, MOTION_SPRINGS.lanyardLift);
    }
    return () => {
      x.jump(0);
      y.jump(0);
    };
  }, [reduced, x, y]);

  function release(tap = false) {
    grip.current = null;
    if (reduced || !stage.current) {
      x.jump(0);
      y.jump(0);
      return;
    }
    const { clientWidth, clientHeight } = stage.current;
    // Cap the fling so even a fast swipe leaves the badge within reach.
    const vx = tap ? Math.min(520, clientWidth) : limit(x.getVelocity(), clientWidth * 0.9);
    const vy = tap ? 190 : limit(y.getVelocity(), clientHeight * 0.65);
    animate(x, 0, { ...MOTION_SPRINGS.lanyardSwing, velocity: vx });
    animate(y, 0, { ...MOTION_SPRINGS.lanyardLift, velocity: vy });
  }

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !event.isPrimary || grip.current || !stage.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    x.stop();
    y.stop();
    grip.current = {
      id: event.pointerId, startX: event.clientX, startY: event.clientY, x: x.get(), y: y.get(),
      reachX: Math.min(stage.current.clientWidth * 0.3, event.currentTarget.offsetWidth * 1.15),
      reachY: stage.current.clientHeight * 0.14,
    };
    setTouched(true);
  }

  function pull(event: PointerEvent<HTMLButtonElement>) {
    const hold = grip.current;
    if (hold?.id !== event.pointerId) return;
    x.set(limit(hold.x + event.clientX - hold.startX, hold.reachX));
    y.set(limit(hold.y + event.clientY - hold.startY, hold.reachY));
  }

  function end(event: PointerEvent<HTMLButtonElement>) {
    const hold = grip.current;
    if (hold?.id !== event.pointerId) return;
    const distance = Math.hypot(event.clientX - hold.startX, event.clientY - hold.startY);
    release(event.type === "pointerup" && distance < 4);
  }

  function nudge(event: KeyboardEvent<HTMLButtonElement>) {
    if (grip.current) return;
    const dx = Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");
    const dy = Number(event.key === "ArrowDown") - Number(event.key === "ArrowUp");
    if (!dx && !dy) return;
    event.preventDefault();
    event.stopPropagation();
    setTouched(true);
    const step = event.currentTarget.offsetWidth * 0.16;
    x.jump(dx * step);
    y.jump(dy * step);
  }

  return {
    stage, touched,
    controls: {
      style,
      onPointerDown: start,
      onPointerMove: pull,
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
      onKeyDown: nudge,
      onKeyUp: (event: KeyboardEvent) => {
        if (!grip.current && event.key.startsWith("Arrow")) release();
      },
      onBlur: () => { if (!grip.current) release(); },
      onClick: (event: MouseEvent) => {
        if (!grip.current && event.detail === 0) release(true);
      },
    },
  };
}
