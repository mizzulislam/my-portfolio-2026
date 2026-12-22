import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import { useLenis } from "lenis/react";
import { useReducedMotionPreference } from "../../hooks/useReducedMotionPreference";
import lightningFillWhite from "../../assets/landing/transition/lightning-fill-white.webp";
import lightningOutlineBlack from "../../assets/landing/transition/lightning-outline-black.webp";
import lightningOutlineWhite from "../../assets/landing/transition/lightning-outline-white.webp";
import "./certificationContactTransition.css";

interface CertificationContactTransitionProps {
  isDark: boolean;
  modeKey: string;
  beforeSection: ReactNode;
  contactSection: ReactNode;
}

const SVG_WIDTH = 4480;
const CUTOUT_CENTER_X = 2239.87;
const CUTOUT_CENTER_Y = 1178.68;
const CUTOUT_BOUNDS = {
  x: 627.275,
  y: 635.186,
  width: 3225.185,
  height: 1086.984,
} as const;

// Scroll runway multipliers (relative to viewport height) including hold buffers before/after transition.
const PRE_HOLD_RATIO = 1.35;
const WRAP_RUNWAY_RATIO = 1.45;
const FILL_RUNWAY_RATIO = 1.15;
const COVERED_BUFFER_RATIO = 0.35;
const EXIT_RUNWAY_RATIO = 1.45;
const POST_HOLD_RATIO = 1.35;

// Exact twin-Z monogram strokes from public/assets/creative-ledger/brand/dark-mode-logo.svg.
const LOGO_PATH_UPPER =
  "M1018.57 31.3037H2239.87V635.186C2239.87 784.948 2108.7 811.519 1930.14 876.738C1906.99 886.401 1887.15 893.647 1857.39 903.309L1573.01 983.022L1427.51 1024.09L640.502 1251.15C630.582 1253.56 627.275 1263.22 627.275 1270.47C630.582 1280.13 640.502 1284.96 653.729 1284.96H2239.87V1722.17H35.3672V1224.57C35.3672 1074.81 141.183 944.373 319.748 876.738C339.588 869.492 362.735 862.245 389.189 852.583L673.57 772.871L822.374 726.976L1609.38 504.747C1619.3 499.916 1629.22 492.67 1622.61 485.423C1619.3 475.761 1612.69 468.514 1596.15 468.514H1018.57V31.3037Z";

const LOGO_PATH_LOWER =
  "M3461.16 2326.04H2239.87V1722.17C2239.87 1572.41 2371.03 1545.82 2549.6 1480.6C2572.75 1470.94 2592.59 1463.69 2622.35 1454.03L2906.73 1374.32L3052.23 1333.25L3839.23 1106.19C3849.15 1103.78 3852.46 1094.12 3852.46 1086.87C3849.15 1077.21 3839.23 1072.38 3826.01 1072.38H2239.87V635.186L4444.37 635.166V1132.76C4444.37 1282.53 4338.55 1412.97 4159.99 1480.6C4140.15 1487.85 4117 1495.09 4090.54 1504.76L3806.16 1584.47L3657.36 1630.36L2870.35 1852.59C2860.43 1857.42 2850.51 1864.67 2857.13 1871.92C2860.43 1881.58 2867.05 1888.82 2883.58 1888.82H3461.16V2326.04Z";

// Closed central negative-space lightning void matching the uploaded lightning assets.
const LIGHTNING_CUTOUT_PATH =
  "M2239.87 635.186C2239.87 784.948 2108.7 811.519 1930.14 876.738C1906.99 886.401 1887.15 893.647 1857.39 903.309L1573.01 983.022L1427.51 1024.09L640.502 1251.15C630.582 1253.56 627.275 1263.22 627.275 1270.47C630.582 1280.13 640.502 1284.96 653.729 1284.96H2239.87V1722.17C2239.87 1572.41 2371.03 1545.82 2549.6 1480.6C2572.75 1470.94 2592.59 1463.69 2622.35 1454.03L2906.73 1374.32L3052.23 1333.25L3839.23 1106.19C3849.15 1103.78 3852.46 1094.12 3852.46 1086.87C3849.15 1077.21 3839.23 1072.38 3826.01 1072.38H2239.87V635.186Z";

/**
 * Builds a bounded outer rectangle for the even-odd stencil curtain so GPU path
 * tessellation stays well below 24.8 fixed-point limits across all zoom levels.
 */
function getBoundedCurtainBounds(
  viewportW: number,
  viewportH: number,
  pxScaleX: number,
  pxScaleY: number,
) {
  const halfSpanX = Math.max(2600, Math.ceil((viewportW * 0.65) / pxScaleX));
  const halfSpanY = Math.max(1500, Math.ceil((viewportH * 0.65) / pxScaleY));
  const minX = Math.min(400, Math.round(CUTOUT_CENTER_X - halfSpanX));
  const maxX = Math.max(4080, Math.round(CUTOUT_CENTER_X + halfSpanX));
  const minY = Math.min(400, Math.round(CUTOUT_CENTER_Y - halfSpanY));
  const maxY = Math.max(1960, Math.round(CUTOUT_CENTER_Y + halfSpanY));
  return {
    key: `${minX}|${maxX}|${minY}|${maxY}`,
    d: `M${minX} ${minY}H${maxX}V${maxY}H${minX}Z ${LIGHTNING_CUTOUT_PATH}`,
  };
}

const MAX_HORIZONTAL_STRETCH = 0.12;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const remap = (v: number, inMin: number, inMax: number) =>
  inMax <= inMin ? (v >= inMax ? 1 : 0) : clamp01((v - inMin) / (inMax - inMin));
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutQuad = (t: number) => 1 - (1 - t) * (1 - t);
const easeInQuad = (t: number) => t * t;

interface TrackMetrics {
  viewportW: number;
  viewportH: number;
  baseLogoWidth: number;
  clearScale: number;
  s0: number;
  s1: number;
  s2: number;
  s3: number;
  s4: number;
  s5: number;
  beforeStickyTop: number;
}

/**
 * Computes scroll milestones [s0..s5] and viewport-safe clear zoom scale:
 * - [yBeforeBottom..s0]: Hold full beforeSection for deliberate scroll before transition starts
 * - [s0..s1]: Wrap frozen beforeSection with hollow-lightning logo
 * - [s1..s2]: Keep beforeSection frozen while center fills full with blue lightning
 * - [s2..s3]: Keep wrapped overlay + full blue bolt locked while scrolling to Contact
 * - [s3..s4]: Freeze full Contact while reverse glowing portal expands open
 * - [s4..s5]: Hold revealed full Contact cleanly before unsticking or reversing upward
 */
function computeTrackMetrics(
  beforeTrack: HTMLElement,
  beforeSticky: HTMLElement,
  contactTrack: HTMLElement,
  contactSticky: HTMLElement,
): TrackMetrics {
  const viewportW = window.innerWidth || 1440;
  const viewportH = window.innerHeight || 900;
  const scrollY = window.scrollY;

  const baseLogoWidth = Math.min(Math.max(330, viewportW * 0.72), 1040);
  const pxAt1x = baseLogoWidth / SVG_WIDTH;
  const heightClear = (viewportH * 0.5) / (pxAt1x * 106);
  const widthClear = (viewportW * 0.5) / (pxAt1x * 1450);
  const clearScale = Math.max(22, heightClear * 1.15, widthClear * 1.15);

  const beforeRect = beforeSticky.getBoundingClientRect();
  const beforeTrackRect = beforeTrack.getBoundingClientRect();
  const contactTrackRect = contactTrack.getBoundingClientRect();
  const contactStickyRect = contactSticky.getBoundingClientRect();

  const beforeH = beforeRect.height || viewportH;
  const excessBefore = Math.max(0, beforeH - viewportH);
  const r0Hold = Math.max(320, Math.round(viewportH * PRE_HOLD_RATIO));
  const r1 = Math.max(760, Math.round(viewportH * WRAP_RUNWAY_RATIO));
  const r2 = Math.max(620, Math.round(viewportH * FILL_RUNWAY_RATIO));
  const r4 = Math.max(760, Math.round(viewportH * EXIT_RUNWAY_RATIO));
  const r5Hold = Math.max(320, Math.round(viewportH * POST_HOLD_RATIO));

  const yBeforeTop = beforeTrackRect.top + scrollY;
  const s0 = yBeforeTop + excessBefore + r0Hold;
  const s1 = s0 + r1;
  const s2 = s1 + r2;

  const yContactTop = contactTrackRect.top + scrollY;
  const s3 = yContactTop;
  const s4 = s3 + r4;
  const totalContactRunway = Math.max(r4 + r5Hold, contactTrackRect.height - contactStickyRect.height);
  const s5 = s3 + totalContactRunway;

  return {
    viewportW,
    viewportH,
    baseLogoWidth,
    clearScale,
    s0,
    s1: Math.max(s0 + 1, s1),
    s2: Math.max(s1 + 1, s2),
    s3: Math.max(s2 + 1, s3),
    s4: Math.max(s3 + 1, s4),
    s5: Math.max(s4 + 1, s5),
    beforeStickyTop: -excessBefore,
  };
}

/**
 * Scroll-driven 4-stage portal transition from Certifications to Contact.
 * Uses strict same-color inside strokes on the logo paths with zero outer drop shadow.
 */
export function CertificationContactTransition({
  isDark,
  modeKey,
  beforeSection,
  contactSection,
}: CertificationContactTransitionProps) {
  const reduced = useReducedMotionPreference();
  const uid = useId().replace(/:/g, "");
  const boltWipeId = `cct-wipe-${uid}`;
  const logoInsideClipId = `cct-inside-${uid}`;
  const gradBlueId = `cct-blue-${uid}`;
  const gradGlowId = `cct-glow-${uid}`;

  const beforeTrackRef = useRef<HTMLDivElement>(null);
  const beforeStickyRef = useRef<HTMLDivElement>(null);
  const bufferRef = useRef<HTMLDivElement>(null);
  const contactTrackRef = useRef<HTMLDivElement>(null);
  const contactStickyRef = useRef<HTMLDivElement>(null);

  const overlayRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const scaleGroupRef = useRef<SVGGElement>(null);
  const blueLayerRef = useRef<SVGGElement>(null);
  const blueFillImgRef = useRef<SVGImageElement>(null);
  const glowLayerRef = useRef<SVGGElement>(null);
  const wipeRectRef = useRef<SVGRectElement>(null);
  const curtainPathRef = useRef<SVGPathElement>(null);
  const logoGroupRef = useRef<SVGGElement>(null);
  const logoOutlineImgRef = useRef<SVGImageElement>(null);
  const bloomRef = useRef<HTMLDivElement>(null);
  const breakthroughRef = useRef<HTMLDivElement>(null);

  const metricsRef = useRef<TrackMetrics | null>(null);
  const lastCurtainKeyRef = useRef<string>("");
  const drawRef = useRef<(() => void) | null>(null);
  const lenis = useLenis();

  // Inverted curtain/monogram colors in Dark Mode vs Light Mode matching uploaded outline assets exactly.
  const curtainFill = isDark ? "#FFFFFF" : "#040814";
  const logoFill = isDark ? "#000000" : "#FFFFFF";
  const scrimFill = isDark ? "#FFFFFF" : "#030712";

  useLayoutEffect(() => {
    if (reduced) return;

    const beforeTrack = beforeTrackRef.current;
    const beforeSticky = beforeStickyRef.current;
    const contactTrack = contactTrackRef.current;
    const contactSticky = contactStickyRef.current;
    if (!beforeTrack || !beforeSticky || !contactTrack || !contactSticky) return;

    const syncMetrics = () => {
      const m = computeTrackMetrics(beforeTrack, beforeSticky, contactTrack, contactSticky);
      const r0Hold = Math.max(320, Math.round(m.viewportH * PRE_HOLD_RATIO));
      const r1 = Math.max(760, Math.round(m.viewportH * WRAP_RUNWAY_RATIO));
      const r2 = Math.max(620, Math.round(m.viewportH * FILL_RUNWAY_RATIO));
      beforeSticky.style.top = `${m.beforeStickyTop}px`;
      beforeTrack.style.minHeight = `${Math.round(
        beforeSticky.getBoundingClientRect().height + r0Hold + r1 + r2,
      )}px`;

      if (bufferRef.current) {
        const bufferPx = Math.max(240, Math.round(m.viewportH * COVERED_BUFFER_RATIO));
        bufferRef.current.style.height = `${bufferPx}px`;
      }

      const r4Px = Math.max(760, Math.round(m.viewportH * EXIT_RUNWAY_RATIO));
      const r5Hold = Math.max(320, Math.round(m.viewportH * POST_HOLD_RATIO));
      contactTrack.style.minHeight = `${Math.round(contactSticky.getBoundingClientRect().height + r4Px + r5Hold)}px`;

      const settled = computeTrackMetrics(beforeTrack, beforeSticky, contactTrack, contactSticky);
      metricsRef.current = settled;
      svgRef.current?.setAttribute("viewBox", `0 0 ${settled.viewportW} ${settled.viewportH}`);
    };

    const drawFrame = () => {
      const m = metricsRef.current;
      const overlay = overlayRef.current;
      const scaleG = scaleGroupRef.current;
      if (!m || !overlay || !scaleG) return;

      const y = window.scrollY;
      const isMobile = m.viewportW < 768;
      const active = y > m.s0 + 1 && y < m.s4 - 1;

      if (!active) {
        if (overlay.dataset.active !== "false") {
          overlay.dataset.active = "false";
          overlay.dataset.phase = y <= m.s0 + 1 ? "idle" : "settled";
          overlay.style.opacity = "0";
        }
        if (scrimRef.current) {
          scrimRef.current.dataset.active = "false";
          scrimRef.current.style.opacity = "0";
        }
        return;
      }

      if (overlay.dataset.active !== "true") {
        overlay.dataset.active = "true";
      }

      let phase: "phase1" | "phase2" | "phase3" | "phase4" = "phase1";
      let logoScaleMultiplier = 1;
      let blueFillOpacity = 0;
      let blueWipeRatio = 0;
      let glowMixOpacity = 0;
      let curtainOpacity = 1;
      let logoBodyOpacity = 1;
      let scrimOpacity = 0;
      let bloomScale = 0.08;
      let bloomOpacity = 0;
      let breakthroughOpacity = 0;

      if (y <= m.s1) {
        // Stage 1: Wrap frozen beforeSection (Certifications) slowly with hollow-lightning logo.
        phase = "phase1";
        const p1 = clamp01((y - m.s0) / (m.s1 - m.s0));
        const eased = easeInOutCubic(p1);
        logoScaleMultiplier = Math.pow(m.clearScale, 1 - eased);
      } else if (y <= m.s2) {
        // Stage 2: Keep Certifications frozen underneath while center fills FULL with electric blue.
        phase = "phase2";
        const p2 = clamp01((y - m.s1) / (m.s2 - m.s1));
        logoScaleMultiplier = 1;
        blueWipeRatio = easeInOutCubic(remap(p2, 0.04, 0.94));
        blueFillOpacity = remap(p2, 0.0, 0.14);
        scrimOpacity = remap(p2, 0.76, 0.98);
      } else if (y <= m.s3) {
        // Stage 3: Overlay + full blue lightning stay locked while Contact scrolls into place behind it.
        phase = "phase3";
        const p3 = clamp01((y - m.s2) / (m.s3 - m.s2));
        logoScaleMultiplier = 1;
        scrimOpacity = 1;
        blueWipeRatio = 1;
        blueFillOpacity = 1;
        glowMixOpacity = remap(p3, 0.35, 1) * 0.22;
        bloomScale = 0.08 + remap(p3, 0.35, 1) * 0.1;
        bloomOpacity = remap(p3, 0.35, 1) * 0.36;
      } else {
        // Stage 4: Full Contact freezes behind overlay; reverse zoom expands blue bolt into radiant light.
        phase = "phase4";
        const p4 = clamp01((y - m.s3) / (m.s4 - m.s3));
        const zoomProgress = easeInQuad(remap(p4, 0.02, 0.96));
        logoScaleMultiplier = Math.pow(m.clearScale, zoomProgress);
        // On mobile, fade scrim smoothly while the blue bolt still seals the cutout; PC stays unchanged.
        scrimOpacity = isMobile ? 1 - remap(p4, 0.06, 0.26) : 0;

        logoBodyOpacity = 1 - easeOutQuad(remap(p4, 0.16, 0.44));
        curtainOpacity = 1 - remap(p4, 0.68, 0.95);

        blueWipeRatio = 1;
        blueFillOpacity = 1 - remap(p4, 0.34, 0.68);
        glowMixOpacity =
          Math.max(0.22 * (1 - remap(p4, 0.52, 0.84)), easeOutQuad(remap(p4, 0.04, 0.46))) *
          (1 - remap(p4, 0.56, 0.86));

        bloomScale = 0.18 + Math.pow(easeInOutCubic(remap(p4, 0.04, 0.88)), 1.35) * 1.38;
        const bloomRise = Math.max(0.36, remap(p4, 0.04, 0.52)) * 0.92;
        const bloomFade = 1 - remap(p4, 0.64, 0.94);
        bloomOpacity = bloomRise * bloomFade;

        const flashIn = remap(p4, 0.44, 0.68);
        const flashOut = 1 - remap(p4, 0.72, 0.94);
        breakthroughOpacity = flashIn * flashOut * (isDark ? 0.54 : 0.76);
      }

      const overlayOpacity =
        y <= m.s0 + 18
          ? remap(y - m.s0, 0, 18)
          : y >= m.s3 && y >= m.s4 - 80
            ? 1 - remap(y, m.s4 - 80, m.s4)
            : 1;

      overlay.dataset.phase = phase;
      overlay.style.opacity = String(clamp01(overlayOpacity));

      const pxScaleY = (m.baseLogoWidth * logoScaleMultiplier) / SVG_WIDTH;
      // Subtle horizontal widening as the asset zooms larger/closer toward the foreground.
      const zoomDepth =
        logoScaleMultiplier > 1 && m.clearScale > 1
          ? clamp01(Math.log(logoScaleMultiplier) / Math.log(m.clearScale))
          : 0;
      const horizontalStretch = 1 + easeOutQuad(zoomDepth) * MAX_HORIZONTAL_STRETCH;
      const pxScaleX = pxScaleY * horizontalStretch;

      scaleG.setAttribute(
        "transform",
        `translate(${m.viewportW / 2} ${m.viewportH / 2}) scale(${pxScaleX.toFixed(5)} ${pxScaleY.toFixed(5)}) translate(${-CUTOUT_CENTER_X} ${-CUTOUT_CENTER_Y})`,
      );

      if (curtainPathRef.current) {
        if (isMobile) {
          const curtainVisible = curtainOpacity > 0.005;
          curtainPathRef.current.style.display = curtainVisible ? "" : "none";
          if (curtainVisible) {
            const bounds = getBoundedCurtainBounds(m.viewportW, m.viewportH, pxScaleX, pxScaleY);
            if (bounds.key !== lastCurtainKeyRef.current) {
              lastCurtainKeyRef.current = bounds.key;
              curtainPathRef.current.setAttribute("d", bounds.d);
            }
            curtainPathRef.current.style.opacity = curtainOpacity.toFixed(3);
          }
        } else {
          curtainPathRef.current.style.display = "";
          curtainPathRef.current.setAttribute(
            "d",
            getBoundedCurtainBounds(m.viewportW, m.viewportH, pxScaleX, pxScaleY).d,
          );
          curtainPathRef.current.style.opacity = curtainOpacity.toFixed(3);
        }
      }

      if (scrimRef.current) {
        scrimRef.current.dataset.active = scrimOpacity > 0.005 ? "true" : "false";
        scrimRef.current.style.opacity = scrimOpacity.toFixed(3);
      }

      if (wipeRectRef.current) {
        const halfSpread = 1720 * blueWipeRatio;
        wipeRectRef.current.setAttribute("x", (CUTOUT_CENTER_X - halfSpread).toFixed(1));
        wipeRectRef.current.setAttribute("width", (halfSpread * 2).toFixed(1));
      }

      if (isMobile) {
        const hideOversizedRaster = logoScaleMultiplier > 6;

        if (blueLayerRef.current) {
          const showBlue = blueFillOpacity > 0.005;
          blueLayerRef.current.style.display = showBlue ? "" : "none";
          if (showBlue) blueLayerRef.current.style.opacity = blueFillOpacity.toFixed(3);
        }
        if (blueFillImgRef.current) {
          blueFillImgRef.current.style.display = hideOversizedRaster ? "none" : "";
        }
        if (glowLayerRef.current) {
          const showGlow = glowMixOpacity > 0.005;
          glowLayerRef.current.style.display = showGlow ? "" : "none";
          if (showGlow) glowLayerRef.current.style.opacity = glowMixOpacity.toFixed(3);
        }
        if (logoGroupRef.current) {
          const showLogo = logoBodyOpacity > 0.005;
          logoGroupRef.current.style.display = showLogo ? "" : "none";
          if (showLogo) logoGroupRef.current.style.opacity = logoBodyOpacity.toFixed(3);
        }
        if (logoOutlineImgRef.current) {
          logoOutlineImgRef.current.style.display = hideOversizedRaster ? "none" : "";
        }
        if (bloomRef.current) {
          const showBloom = bloomOpacity > 0.005;
          bloomRef.current.style.visibility = showBloom ? "visible" : "hidden";
          if (showBloom) {
            bloomRef.current.style.opacity = bloomOpacity.toFixed(3);
            bloomRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${(bloomScale * horizontalStretch).toFixed(4)}, ${bloomScale.toFixed(4)})`;
          }
        }
        if (breakthroughRef.current) {
          const showBreakthrough = breakthroughOpacity > 0.005;
          breakthroughRef.current.style.visibility = showBreakthrough ? "visible" : "hidden";
          if (showBreakthrough) breakthroughRef.current.style.opacity = breakthroughOpacity.toFixed(3);
        }
      } else {
        if (blueLayerRef.current) {
          blueLayerRef.current.style.display = "";
          blueLayerRef.current.style.opacity = blueFillOpacity.toFixed(3);
        }
        if (blueFillImgRef.current) blueFillImgRef.current.style.display = "";
        if (glowLayerRef.current) {
          glowLayerRef.current.style.display = "";
          glowLayerRef.current.style.opacity = glowMixOpacity.toFixed(3);
        }
        if (logoGroupRef.current) {
          logoGroupRef.current.style.display = "";
          logoGroupRef.current.style.opacity = logoBodyOpacity.toFixed(3);
        }
        if (logoOutlineImgRef.current) logoOutlineImgRef.current.style.display = "";
        if (bloomRef.current) {
          bloomRef.current.style.visibility = "";
          bloomRef.current.style.opacity = bloomOpacity.toFixed(3);
          bloomRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${(bloomScale * horizontalStretch).toFixed(4)}, ${bloomScale.toFixed(4)})`;
        }
        if (breakthroughRef.current) {
          breakthroughRef.current.style.visibility = "";
          breakthroughRef.current.style.opacity = breakthroughOpacity.toFixed(3);
        }
      }
    };

    drawRef.current = drawFrame;
    syncMetrics();
    drawFrame();

    const ro = new ResizeObserver(() => {
      syncMetrics();
      drawFrame();
    });
    ro.observe(beforeSticky);
    ro.observe(contactSticky);
    ro.observe(document.documentElement);

    let rafId = 0;
    const scheduleDraw = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        drawFrame();
      });
    };

    window.addEventListener("scroll", scheduleDraw, { passive: true });
    window.addEventListener("resize", syncMetrics, { passive: true });

    const handleBeforeFocus = (event: FocusEvent) => {
      const m = metricsRef.current;
      const target = event.target;
      if (!m || !(target instanceof HTMLElement) || !target.matches(":focus-visible")) return;
      if (window.scrollY > m.s0) {
        const dest = Math.max(0, m.s0 - 4);
        if (lenis) lenis.scrollTo(dest, { immediate: true });
        else window.scrollTo({ top: dest, behavior: "instant" });
      }
    };

    const handleContactFocus = (event: FocusEvent) => {
      const m = metricsRef.current;
      const target = event.target;
      if (!m || !(target instanceof HTMLElement) || !target.matches(":focus-visible")) return;
      if (window.scrollY < m.s4) {
        if (lenis) lenis.scrollTo(m.s4, { immediate: true });
        else window.scrollTo({ top: m.s4, behavior: "instant" });
      }
    };

    beforeTrack.addEventListener("focusin", handleBeforeFocus);
    contactTrack.addEventListener("focusin", handleContactFocus);

    return () => {
      drawRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("scroll", scheduleDraw);
      window.removeEventListener("resize", syncMetrics);
      beforeTrack.removeEventListener("focusin", handleBeforeFocus);
      contactTrack.removeEventListener("focusin", handleContactFocus);
    };
  }, [isDark, lenis, modeKey, reduced]);

  useLenis(() => {
    if (!reduced) drawRef.current?.();
  }, [reduced]);

  if (reduced) {
    return (
      <>
        {beforeSection}
        {contactSection}
      </>
    );
  }

  return (
    <div className="relative" data-cct-root>
      {/* Stages 1 & 2 Track: includes pre-transition dwell hold + wrap + full lightning blue fill */}
      <div
        ref={beforeTrackRef}
        data-cct-before-track
        style={{ minHeight: "calc(100svh + 395dvh)" }}
        className="relative"
      >
        <div ref={beforeStickyRef} className="sticky top-0 z-10 max-md:[transform:translateZ(0)] max-md:[backface-visibility:hidden]">
          {beforeSection}
        </div>
      </div>

      {/* Stage 3 covered travel buffer between beforeTrack and Contact under locked overlay */}
      <div ref={bufferRef} aria-hidden="true" style={{ height: "35dvh" }} className="pointer-events-none" />

      {/* Behind-curtain scrim sealing the lightning boundary once full in Stage 2/3 */}
      <div
        ref={scrimRef}
        className="cct-behind-scrim"
        aria-hidden="true"
        data-active="false"
        style={{ backgroundColor: scrimFill }}
      />

      {/* Stage 4 Track: pins full Contact behind portal exit + holds revealed Contact before reverse */}
      <div
        ref={contactTrackRef}
        data-contact-freeze-track
        style={{ minHeight: "calc(100svh + 280dvh)" }}
        className="relative"
      >
        <div ref={contactStickyRef} className="sticky top-0 z-10 max-md:[transform:translateZ(0)] max-md:[backface-visibility:hidden]">
          {contactSection}
        </div>
      </div>

      {/* GPU-safe full-viewport portal overlay */}
      <div
        ref={overlayRef}
        className="cct-overlay"
        aria-hidden="true"
        data-active="false"
        data-phase="idle"
        data-theme={isDark ? "dark" : "light"}
      >
        <svg ref={svgRef} viewBox="0 0 1440 900" preserveAspectRatio="none">
          <defs>
            <clipPath id={boltWipeId} clipPathUnits="userSpaceOnUse">
              <rect
                ref={wipeRectRef}
                x={CUTOUT_CENTER_X}
                y={CUTOUT_BOUNDS.y - 60}
                width={0}
                height={CUTOUT_BOUNDS.height + 120}
              />
            </clipPath>

            {/* Confines monogram strokes strictly inside the twin-Z vector silhouette */}
            <clipPath id={logoInsideClipId} clipPathUnits="userSpaceOnUse">
              <path d={LOGO_PATH_UPPER} />
              <path d={LOGO_PATH_LOWER} />
            </clipPath>

            <linearGradient id={gradBlueId} x1="627" y1="635" x2="3852" y2="1722" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1D4ED8" />
              <stop offset="35%" stopColor="#2563EB" />
              <stop offset="52%" stopColor="#60A5FA" />
              <stop offset="72%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#1E40AF" />
            </linearGradient>

            <radialGradient id={gradGlowId} cx="50%" cy="50%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="32%" stopColor="#E0F2FE" />
              <stop offset="68%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#2563EB" />
            </radialGradient>
          </defs>

          <g ref={scaleGroupRef}>
            {/* Stages 2, 3 & early 4: Electric lightning blue filling center cutout from center out */}
            <g ref={blueLayerRef} clipPath={`url(#${boltWipeId})`} style={{ opacity: 0 }}>
              <path d={LIGHTNING_CUTOUT_PATH} fill={`url(#${gradBlueId})`} />
              <image
                ref={blueFillImgRef}
                href={lightningFillWhite}
                x={CUTOUT_BOUNDS.x}
                y={CUTOUT_BOUNDS.y}
                width={CUTOUT_BOUNDS.width}
                height={CUTOUT_BOUNDS.height}
                preserveAspectRatio="none"
                style={{ opacity: 0.22 }}
              />
            </g>

            {/* Stage 4 expanding luminance: intensifies from blue to luminous white-blue light */}
            <g ref={glowLayerRef} style={{ opacity: 0 }}>
              <path d={LIGHTNING_CUTOUT_PATH} fill={`url(#${gradGlowId})`} />
              <path
                d={LIGHTNING_CUTOUT_PATH}
                fill="none"
                stroke="#93C5FD"
                strokeWidth={44}
                strokeOpacity={0.55}
              />
              <path
                d={LIGHTNING_CUTOUT_PATH}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={14}
                strokeOpacity={0.82}
              />
            </g>

            {/* Inverted curtain polarity: #040814 in Light Mode, #F8FAFC in Dark Mode */}
            <path
              ref={curtainPathRef}
              d={`M-4000 -4000H8480V6366H-4000Z ${LIGHTNING_CUTOUT_PATH}`}
              fillRule="evenodd"
              fill={curtainFill}
            />

            {/* Monogram surrounding the cutout with same-color stroke strictly inside (zero shadow) */}
            <g ref={logoGroupRef} clipPath={`url(#${logoInsideClipId})`}>
              <path
                d={LOGO_PATH_UPPER}
                fill={logoFill}
                stroke={logoFill}
                strokeWidth={24}
                strokeLinejoin="round"
              />
              <path
                d={LOGO_PATH_LOWER}
                fill={logoFill}
                stroke={logoFill}
                strokeWidth={24}
                strokeLinejoin="round"
              />
              <image
                ref={logoOutlineImgRef}
                href={isDark ? lightningOutlineBlack : lightningOutlineWhite}
                x={CUTOUT_BOUNDS.x}
                y={CUTOUT_BOUNDS.y}
                width={CUTOUT_BOUNDS.width}
                height={CUTOUT_BOUNDS.height}
                preserveAspectRatio="none"
              />
            </g>
          </g>
        </svg>

        {/* Radial atmospheric glow halo & breakthrough burst */}
        <div ref={bloomRef} className="cct-radial-bloom" />
        <div ref={breakthroughRef} className="cct-breakthrough-veil" />
      </div>
    </div>
  );
}
