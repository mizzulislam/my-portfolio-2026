/**
 * Token Motion & Animasi Terstandar (mengadopsi pola Altcycles)
 * Zero-Layout-Shift, GPU acceleration (transform & opacity),
 * dan kepatuhan terhadap prefers-reduced-motion.
 */

export const MOTION_DURATIONS = {
  ambient: 16,
  instant: 0.1,
  fast: 0.15,
  normal: 0.2,
  relaxed: 0.3,
  slow: 0.5,
} as const;

export const SHOWCASE_REVEAL = {
  ease: [0.22, 1, 0.36, 1] as const,
  headline: 0.36,
  group: 0.32,
  stagger: 0.06,
  distance: 10,
} as const;

// The trail is sampled by distance and time. Web Animations uses milliseconds.
export const CERTIFICATE_TRAIL = {
  spacing: .9,
  interval: 120,
  enter: MOTION_DURATIONS.relaxed * 1000,
  hold: MOTION_DURATIONS.normal * 1000,
  fade: MOTION_DURATIONS.instant * 1000,
} as const;

export const MOTION_SPRINGS = {
  lanyardSwing: {
    type: "spring" as const,
    stiffness: 92,
    damping: 7.5,
  },
  lanyardLift: {
    type: "spring" as const,
    stiffness: 180,
    damping: 14,
  },
  snappy: {
    type: "spring" as const,
    stiffness: 500,
    damping: 35,
    mass: 0.8,
  },
  smooth: {
    type: "spring" as const,
    stiffness: 400,
    damping: 30,
    mass: 1,
  },
  gentle: {
    type: "spring" as const,
    stiffness: 300,
    damping: 28,
  },
} as const;

export const MOTION_EASINGS = {
  outQuint: "cubic-bezier(0.16, 1, 0.3, 1)",
  outExpo: "cubic-bezier(0.19, 1, 0.22, 1)",
  inOutCubic: "cubic-bezier(0.65, 0, 0.35, 1)",
} as const;

export const MOTION_CLASSES = {
  pressable:
    "active:scale-[0.98] transition-all duration-100 ease-out motion-reduce:transform-none motion-reduce:transition-none",
  dialogContent:
    "duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 motion-reduce:animate-none",
  dialogOverlay:
    "duration-200 ease-out animate-in fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 motion-reduce:animate-none",
} as const;
