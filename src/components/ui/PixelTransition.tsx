import { useSectionPreload } from "../../hooks/useSectionPreload";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion, useScroll } from "motion/react";
import { cn } from "../../lib/utils";

interface PixelTransitionProps {
  isDark: boolean;
  className?: string;
}

const FIXED_ROWS = 5;
const BLUE_HEX = "#2563eb";
const TEAL_HEX = "#818cf8";
const TRANSPARENT_HEX = "rgba(0, 0, 0, 0)";
const BLUE_GLOW =
  "0 0 18px rgba(59, 130, 246, 0.72), inset 0 0 10px rgba(147, 197, 253, 0.45)";
const TEAL_GLOW =
  "0 0 18px rgba(129, 140, 248, 0.62), inset 0 0 10px rgba(199, 210, 254, 0.38)";

function getPixelGridCols(width: number): number {
  if (width >= 1280) return 24;
  if (width >= 768) return 18;
  if (width >= 480) return 12;
  return 8;
}

function hashCell(row: number, col: number, seed: number): number {
  let h = (col * 374761393 + row * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}

/**
 * Selects a cohesive 5-row layout of isolated colored accent slots (glowing blue / teal).
 * Strictly enforces 4-neighbor orthogonal exclusion so colored squares NEVER touch H/V.
 * Bottom row (row 4 / Row 5 visually) is capped at 1–3 colored pixels so white stays dominant.
 */
function buildIsolatedAccentSlots(rows: number, cols: number): boolean[][] {
  const slots: boolean[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => false),
  );
  const rowCounts = new Array<number>(rows).fill(0);
  const maxRow5Accents = cols >= 18 ? 3 : cols >= 12 ? 2 : 1;

  const candidates: { r: number; c: number; priority: number }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const rowBias = r === 0 ? 0.14 : r === rows - 1 ? 0.18 : 0;
      candidates.push({
        r,
        c,
        priority: hashCell(r, c, 211) + rowBias,
      });
    }
  }
  candidates.sort((a, b) => a.priority - b.priority);

  const hasAdjacentAccent = (r: number, c: number) =>
    (r > 0 && slots[r - 1][c]) ||
    (r < rows - 1 && slots[r + 1][c]) ||
    (c > 0 && slots[r][c - 1]) ||
    (c < cols - 1 && slots[r][c + 1]);

  for (const { r, c } of candidates) {
    if (r === rows - 1 && rowCounts[r] >= maxRow5Accents) continue;
    const chance =
      r === 0
        ? 0.38
        : r === 1
          ? 0.54
          : r === 2
            ? 0.5
            : r === 3
              ? 0.42
              : 0.55;
    if (hashCell(r, c, 307) > chance) continue;
    if (hasAdjacentAccent(r, c)) continue;
    slots[r][c] = true;
    rowCounts[r]++;
  }

  return slots;
}

/**
 * Selects up to `count` accent columns per row that turn white around mid-scroll
 * so colored pixels organically give way to white rather than staying colored until close-out.
 */
function buildMidScrollWhiteAccents(
  accentSlots: boolean[][],
  rows: number,
  cols: number,
): Map<string, number> {
  const schedule = new Map<string, number>();
  // Focus primarily on Row 0 (2-3 colored -> white) + gentle upward carryover in Rows 1 & 2
  const quotaPerRow = [
    cols >= 12 ? 3 : 2,
    cols >= 12 ? 2 : 1,
    cols >= 12 ? 2 : 1,
    0,
    0,
  ];

  for (let r = 0; r < rows; r++) {
    const quota = quotaPerRow[r];
    if (quota <= 0) continue;

    const accentCols: { c: number; rank: number }[] = [];
    for (let c = 0; c < cols; c++) {
      if (accentSlots[r][c]) {
        accentCols.push({ c, rank: hashCell(r, c, 823) });
      }
    }
    accentCols.sort((a, b) => a.rank - b.rank);

    const effectiveQuota =
      r === 1 ? Math.max(0, Math.min(quota, accentCols.length - 3)) : quota;
    const picked = accentCols.slice(0, Math.min(effectiveQuota, accentCols.length));
    for (let i = 0; i < picked.length; i++) {
      const denom = Math.max(1, picked.length - 1);
      // Stagger mid-scroll conversion cleanly across p = 0.42 .. 0.64 before lower rows retract
      const threshold =
        r === 0
          ? 0.42 + (i / denom) * 0.2
          : r === 1
            ? 0.46 + (i / denom) * 0.18
            : 0.44 + (i / denom) * 0.18;
      schedule.set(`${r}-${picked[i].c}`, threshold);
    }
  }

  return schedule;
}

/**
 * Assigns close-out exit thresholds for Row 2 (r = 1) accents so that during the 3-row and 2-row frames
 * (p ≈ 0.82..0.90) 3 well-spaced colored pixels stay clear, before Row 2 retires cleanly by p <= 0.935
 * leaving strictly Row 1 (r = 0) unchanged in color ahead of final clear at top: 0.
 */
function buildRow1CloseOutAccentExits(
  accentSlots: boolean[][],
  midWhiteSchedule: Map<string, number>,
  cols: number,
): Map<number, number> {
  const exitMap = new Map<number, number>();
  const activeCols: number[] = [];
  for (let c = 0; c < cols; c++) {
    if (accentSlots[1][c] && !midWhiteSchedule.has(`1-${c}`)) {
      activeCols.push(c);
    }
  }
  if (activeCols.length === 0) return exitMap;

  const keeperSet = new Set<number>();
  if (activeCols.length <= 3) {
    for (const c of activeCols) keeperSet.add(c);
  } else {
    const pickIndices = [0, Math.floor((activeCols.length - 1) / 2), activeCols.length - 1];
    for (const idx of pickIndices) keeperSet.add(activeCols[idx]);
  }

  const keeperExits = [0.915, 0.925, 0.935];
  let k = 0;
  for (const c of activeCols) {
    if (keeperSet.has(c)) {
      exitMap.set(c, keeperExits[Math.min(k++, keeperExits.length - 1)]);
    } else {
      // Retire extra Row 2 colored accents cleanly before the 2-row frame (p = 0.84..0.87)
      exitMap.set(c, 0.84 + hashCell(1, c, 59) * 0.03);
    }
  }
  return exitMap;
}

interface RowBlackSchedule {
  row0Cols: number[];
  row1TealCol: number;
  row2Col: number;
  row3Col: number;
}

function pickBestNonAccentCol(
  r: number,
  cols: number,
  accentSlots: boolean[][],
  startCol: number,
  endCol: number,
  isAllowed: (c: number) => boolean = () => true,
  scoreBonus: (c: number) => number = () => 0,
): number {
  let bestCol = -1;
  let bestScore = -Infinity;
  for (let c = Math.max(0, startCol); c <= Math.min(cols - 1, endCol); c++) {
    if (accentSlots[r][c] || !isAllowed(c)) continue;
    const score = hashCell(r, c, 709) + scoreBonus(c);
    if (score > bestScore) {
      bestScore = score;
      bestCol = c;
    }
  }
  return bestCol;
}

/**
 * Picks close-out black pixels per row:
 * - Row 1 (r = 0): 2 separated black pixels (left & right halves)
 * - Row 2 (r = 1): 1 accent-isolated black pixel (will morph black -> teal -> white)
 * - Rows 3–4 (r = 2..3): 1 survivor black pixel each (cleared ahead of 2-row close-out)
 * - Row 5 (r = 4): NEVER receives any black pixel.
 */
function pickRowBlackSchedule(
  accentSlots: boolean[][],
  row1CloseOutExits: Map<number, number>,
  rows: number,
  cols: number,
): RowBlackSchedule {
  const row0Left = pickBestNonAccentCol(
    0,
    cols,
    accentSlots,
    0,
    Math.floor(cols * 0.45),
  );
  let row0Right = pickBestNonAccentCol(
    0,
    cols,
    accentSlots,
    Math.ceil(cols * 0.55),
    cols - 1,
    (c) => c !== row0Left,
  );
  if (row0Right < 0) {
    row0Right = pickBestNonAccentCol(
      0,
      cols,
      accentSlots,
      0,
      cols - 1,
      (c) => c !== row0Left && (row0Left < 0 || Math.abs(c - row0Left) >= 2),
    );
  }
  const row0Cols = [row0Left, row0Right].filter((c) => c >= 0);
  const row0Set = new Set(row0Cols);

  const isRow1AccentIsolated = (c: number, checkRow2: boolean) =>
    !accentSlots[0][c] &&
    (c === 0 || !accentSlots[1][c - 1]) &&
    (c === cols - 1 || !accentSlots[1][c + 1]) &&
    (!checkRow2 || !accentSlots[2][c]);

  let row1TealCol = pickBestNonAccentCol(
    1,
    cols,
    accentSlots,
    0,
    cols - 1,
    (c) => isRow1AccentIsolated(c, true),
    (c) => (row0Set.has(c) ? -0.35 : 0),
  );
  if (row1TealCol < 0) {
    row1TealCol = pickBestNonAccentCol(
      1,
      cols,
      accentSlots,
      0,
      cols - 1,
      (c) => isRow1AccentIsolated(c, false),
      (c) => (row0Set.has(c) ? -0.35 : 0),
    );
  }

  if (row1TealCol < 0) {
    row1TealCol = pickBestNonAccentCol(
      1,
      cols,
      accentSlots,
      0,
      cols - 1,
      (c) =>
        !accentSlots[0][c] &&
        (c === 0 || (row1CloseOutExits.get(c - 1) ?? 0) < 0.875) &&
        (c === cols - 1 || (row1CloseOutExits.get(c + 1) ?? 0) < 0.875),
      (c) => (row0Set.has(c) ? -0.35 : 0),
    );
  }

  const row2Col =
    rows > 2
      ? pickBestNonAccentCol(
          2,
          cols,
          accentSlots,
          0,
          cols - 1,
          () => true,
          (c) => (row1TealCol >= 0 && Math.abs(c - row1TealCol) <= 2 ? -0.35 : 0),
        )
      : -1;

  const row3Col =
    rows > 3
      ? pickBestNonAccentCol(
          3,
          cols,
          accentSlots,
          0,
          cols - 1,
          () => true,
          (c) => (row2Col >= 0 && Math.abs(c - row2Col) <= 2 ? -0.35 : 0),
        )
      : -1;

  return { row0Cols, row1TealCol, row2Col, row3Col };
}

interface CellSpec {
  key: string;
  isOverlapRow: boolean;
  isSurvivor: boolean;
  isAccent: boolean;
  startHex: string;
  sourceHex: string;
  appearAt: number;
  morph1At: number;
  morph2At: number;
  fadeWhiteAt: number;
  morphTealAt?: number;
  clearAt: number;
  exitAt: number;
  accentBaseHex: string;
  accentAltHex: string;
  targetHex: string;
}

function computeBaseExitAt(row: number, exitNoise: number): number {
  switch (row) {
    case 4:
      return 0.65 + exitNoise * 0.07;
    case 3:
      return 0.76 + exitNoise * 0.04;
    case 2:
      return 0.84 + exitNoise * 0.03;
    case 1:
      return 0.84 + exitNoise * 0.03;
    default:
      return 0.98 + exitNoise * 0.01;
  }
}

function resolveCellHex(cell: CellSpec, p: number): string {
  // Complete full exit by p <= 0.99 so Section 5 closing at top: 0 leaves a clean target surface
  if (p >= cell.exitAt) return cell.targetHex;

  if (cell.isAccent) {
    if (p >= cell.fadeWhiteAt) return cell.targetHex;
    if (p >= cell.morph2At) return cell.accentBaseHex;
    if (p >= cell.morph1At) return cell.accentAltHex;
    if (p >= cell.appearAt) return cell.accentBaseHex;
    return cell.startHex;
  }

  if (cell.morphTealAt !== undefined && p >= cell.morphTealAt) {
    return TEAL_HEX;
  }

  if (p >= cell.clearAt) return cell.targetHex;
  // Once pinned near top, paint overlap-row black survivors solidly so Section 5 scrolling behind never exposes page bg
  if (cell.isOverlapRow && cell.isSurvivor && p >= 0.7) return cell.sourceHex;
  return cell.startHex;
}

/**
 * Cohesive 5-row Section 5b bridging Section 5 (WorkApproach) into Section 6 (ProjectArchiveSection):
 * - Row 1 (r = 0) overlaps bottom padding of Section 5 and starts dominated by black; Row 5 (r = 4) starts
 *   white-dominant with 0 black pixels and only 1–3 glowing accents.
 * - White progressively fills upward from lower rows (Row 4 -> Row 3 -> Row 2 -> Row 1) and turns 2–3
 *   colored accents white around mid-scroll before surging to full white around ~3/4 close-out.
 * - Rows 5, 4, 3 retract bottom-up ahead of top close-out, leaving <= 2 rows with <= 1 black pixel/row.
 */
export function PixelTransition({ isDark, className }: PixelTransitionProps) {
  const scrollAnchorRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const near = useSectionPreload(scrollAnchorRef, 2.5);
  const [cols, setCols] = useState(24);

  useLayoutEffect(() => {
    const el = scrollAnchorRef.current;
    if (!el) return;
    const measure = () => {
      const width = el.getBoundingClientRect().width;
      if (width > 0) setCols(getPixelGridCols(width));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Single continuous reversible curve: Row 1 entry at 96% vh -> Section 5 bottom clearing 0% vh (non-sticky anchor avoids sticky clamping when scrolling up from Section 6)
  const { scrollYProgress: phaseProgress } = useScroll({
    target: scrollAnchorRef,
    offset: ["start 96%", "end 0%"],
  });

  const sourceHex = isDark ? "#0a0a0a" : "#ffffff";
  const targetHex = isDark ? "#ffffff" : "#08090c";

  const cells = useMemo(() => {
    if (!near || prefersReducedMotion) return [];
    const accentSlots = buildIsolatedAccentSlots(FIXED_ROWS, cols);
    const midWhiteSchedule = buildMidScrollWhiteAccents(accentSlots, FIXED_ROWS, cols);
    const row1CloseOutExits = buildRow1CloseOutAccentExits(
      accentSlots,
      midWhiteSchedule,
      cols,
    );
    const blackSchedule = pickRowBlackSchedule(
      accentSlots,
      row1CloseOutExits,
      FIXED_ROWS,
      cols,
    );
    const list: CellSpec[] = [];

    for (let r = 0; r < FIXED_ROWS; r++) {
      const isOverlapRow = r === 0;
      const isFinalRow = r === FIXED_ROWS - 1;

      for (let c = 0; c < cols; c++) {
        const enterNoise = hashCell(r, c, 31);
        const initBlackRnd = hashCell(r, c, 419);
        const clearNoise = hashCell(r, c, 503);
        const morph1Noise = hashCell(r, c, 107);
        const morph2Noise = hashCell(r, c, 613);
        const exitNoise = hashCell(r, c, 59);
        const colorRnd = hashCell(r, c, 19);

        const isAccentSlot = accentSlots[r][c];
        const row0Idx = isOverlapRow ? blackSchedule.row0Cols.indexOf(c) : -1;
        const isRow1TealBlack = r === 1 && c === blackSchedule.row1TealCol;
        const isSurvivor =
          !isAccentSlot &&
          (row0Idx >= 0 ||
            isRow1TealBlack ||
            (r === 2 && c === blackSchedule.row2Col) ||
            (r === 3 && c === blackSchedule.row3Col));

        if (isAccentSlot) {
          // Accents appear early (Row 0 starts on Click 1) so even accents turning white mid-scroll shine first
          const appearAt = isOverlapRow
            ? 0.006 + Math.pow(enterNoise, 1.9) * 0.34
            : r === 1
              ? 0.04 + enterNoise * 0.34
              : r === 2
                ? 0.03 + enterNoise * 0.32
                : r === 3
                  ? 0.02 + enterNoise * 0.28
                  : 0.01 + enterNoise * 0.22;

          const fadeWhiteAt = midWhiteSchedule.get(`${r}-${c}`) ?? 2;

          const candidateMorph1 = 0.16 + morph1Noise * 0.48;
          const morph1At =
            fadeWhiteAt > 1
              ? morph1Noise < 0.78 && candidateMorph1 > appearAt + 0.08
                ? Math.min(0.64, candidateMorph1)
                : 2
              : morph1Noise < 0.55 &&
                  candidateMorph1 > appearAt + 0.06 &&
                  candidateMorph1 < fadeWhiteAt - 0.08
                ? candidateMorph1
                : 2;

          const morph2At =
            fadeWhiteAt > 1 && morph1At <= 1 && r <= 3 && morph2Noise < 0.68
              ? Math.min(0.78, Math.max(morph1At + 0.14, 0.48 + morph2Noise * 0.3))
              : 2;

          // Keep pre-appear accents predominantly black in rows 1..3 so early grid stays dark at top
          const startHex = isOverlapRow
            ? TRANSPARENT_HEX
            : r === 1 && initBlackRnd < 0.86
              ? sourceHex
              : r === 2 && initBlackRnd < 0.7
                ? sourceHex
                : r === 3 && initBlackRnd < 0.44
                  ? sourceHex
                  : targetHex;

          const accentBaseHex = colorRnd < 0.52 ? BLUE_HEX : TEAL_HEX;
          const accentAltHex = accentBaseHex === BLUE_HEX ? TEAL_HEX : BLUE_HEX;

          // Bottom-up retraction: rows 4, 3, 2, 1 retire step-by-step (4 -> 3 -> 2 -> 1 -> 0); Row 1 keeps its accents unchanged into 1-row stage
          const exitAt =
            r === 1
              ? (row1CloseOutExits.get(c) ?? computeBaseExitAt(r, exitNoise))
              : computeBaseExitAt(r, exitNoise);

          list.push({
            key: `${r}-${c}`,
            isOverlapRow,
            isSurvivor: false,
            isAccent: true,
            startHex,
            sourceHex,
            appearAt,
            morph1At,
            morph2At,
            fadeWhiteAt,
            clearAt: 0,
            exitAt,
            accentBaseHex,
            accentAltHex,
            targetHex,
          });
          continue;
        }

        // Non-accent slots: strict sequential close-out (4 -> 3 -> 2 -> 1 -> full target)
        let startHex = targetHex;
        let clearAt = -1;
        let morphTealAt: number | undefined;
        let exitAt = computeBaseExitAt(r, exitNoise);

        if (isFinalRow) {
          // Row 5 (r = 4) never displays black pixels — overwhelmingly white
          startHex = targetHex;
          clearAt = -1;
        } else if (isSurvivor) {
          startHex = isOverlapRow ? TRANSPARENT_HEX : sourceHex;
          if (r === 3) {
            clearAt = 0.72;
            exitAt = 0.795;
          } else if (r === 2) {
            clearAt = 0.76;
            exitAt = 0.865;
          } else if (isRow1TealBlack) {
            // Row 2 black pixel flashes glowing teal before Row 2 retires cleanly ahead of 1-row stage
            clearAt = 2;
            morphTealAt = 0.875;
            exitAt = 0.93;
          } else {
            // Row 1 retains left & right blacks in 2-row stage; right black clears before 1-row stage (p = 0.935), left clears on top exit
            clearAt = 2;
            exitAt = row0Idx === 0 ? 0.986 : 0.935;
          }
        } else if (isOverlapRow) {
          // Row 1 starts ~92% black; sparse early notch (~8%), white surge at [0.58..0.80]
          startHex = TRANSPARENT_HEX;
          clearAt =
            clearNoise < 0.08
              ? 0.03 + (clearNoise / 0.08) * 0.49
              : 0.58 + ((clearNoise - 0.08) / 0.92) * 0.22;
          exitAt = 0.988;
        } else if (r === 1) {
          // Row 2 starts ~90% black; sweeps cleanly to 0 regular blacks by p <= 0.76
          const startsBlack = initBlackRnd < 0.9;
          startHex = startsBlack ? sourceHex : targetHex;
          clearAt = !startsBlack
            ? -1
            : clearNoise < 0.12
              ? 0.22 + (clearNoise / 0.12) * 0.22
              : 0.48 + ((clearNoise - 0.12) / 0.88) * 0.28;
        } else if (r === 2) {
          // Row 3 starts ~74% black; sweeps cleanly to white across [0.36..0.68]
          const startsBlack = initBlackRnd < 0.74;
          startHex = startsBlack ? sourceHex : targetHex;
          clearAt = startsBlack ? 0.36 + clearNoise * 0.32 : -1;
        } else if (r === 3) {
          // Row 4 begins white expansion first from bottom [0.24..0.58] (max reach of black pixels)
          const startsBlack = initBlackRnd < 0.54;
          startHex = startsBlack ? sourceHex : targetHex;
          clearAt = startsBlack ? 0.24 + clearNoise * 0.34 : -1;
        }

        list.push({
          key: `${r}-${c}`,
          isOverlapRow,
          isSurvivor,
          isAccent: false,
          startHex,
          sourceHex,
          appearAt: 0,
          morph1At: 2,
          morph2At: 2,
          fadeWhiteAt: 2,
          morphTealAt,
          clearAt,
          exitAt,
          accentBaseHex: targetHex,
          accentAltHex: targetHex,
          targetHex,
        });
      }
    }

    return list;
  }, [cols, near, prefersReducedMotion, sourceHex, targetHex]);

  // All cells share the same scroll progress. Only repaint a cell at a
  // color or exit boundary, including when moving back through the grid.
  const gridRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid || !cells.length) return;
    const nodes = Array.from(grid.children) as HTMLElement[];
    // A seam depends on the four adjacent colors. Resolve the whole grid
    // first, then only build shadows for cells whose visible state changed.
    const colors = new Array<string | null>(cells.length);
    const previousColors = new Array<string | null>(cells.length);
    const previousMasks = new Uint8Array(cells.length);
    const draw = (progress: number) => {
      let changed = false;
      cells.forEach((cell, index) => {
        const color = !cell.isOverlapRow && progress >= cell.exitAt ? null : resolveCellHex(cell, progress);
        if (colors[index] !== color) changed = true;
        colors[index] = color;
      });
      if (!changed) return;
      cells.forEach((cell, index) => {
        const visibleColor = colors[index];
        const hidden = visibleColor === null;
        const color = visibleColor ?? cell.targetHex;
        const row = Math.floor(index / cols);
        const col = index % cols;
        const canSeamBridge =
          !hidden &&
          color !== TRANSPARENT_HEX &&
          color !== BLUE_HEX &&
          color !== TEAL_HEX;

        let seamMask = 0;
        if (canSeamBridge) {
          if (col > 0 && colors[index - 1] === color) seamMask |= 1;
          if (col < cols - 1 && colors[index + 1] === color) seamMask |= 2;
          if (row > 0 && colors[index - cols] === color) seamMask |= 4;
          if (row < FIXED_ROWS - 1 && colors[index + cols] === color) seamMask |= 8;
        }

        if (previousColors[index] === visibleColor && previousMasks[index] === seamMask) return;
        previousColors[index] = visibleColor;
        previousMasks[index] = seamMask;
        const shadows: string[] = [];
        if (seamMask & 1) shadows.push(`-1px 0 0 0 ${color}`);
        if (seamMask & 2) shadows.push(`1px 0 0 0 ${color}`);
        if (seamMask & 4) shadows.push(`0 -1px 0 0 ${color}`);
        if (seamMask & 8) shadows.push(`0 1px 0 0 ${color}`);
        const style = nodes[index].style;
        style.backgroundColor = color;
        style.opacity = hidden ? "0" : "1";
        style.boxShadow =
          color === BLUE_HEX
            ? BLUE_GLOW
            : color === TEAL_HEX
              ? TEAL_GLOW
              : shadows.join(", ") || "none";
        style.zIndex = color === BLUE_HEX || color === TEAL_HEX ? "10" : "0";
      });
    };
    draw(phaseProgress.get());
    return phaseProgress.on("change", draw);
  }, [cells, cols, phaseProgress]);

  const targetBgClass = isDark ? "bg-white" : "bg-[#08090c]";

  if (prefersReducedMotion) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "sticky top-0 z-10 h-44 w-full bg-gradient-to-b",
          isDark ? "from-neutral-950 to-white" : "from-white to-[#08090c]",
          className,
        )}
      />
    );
  }

  return (
    <>
      {/* Non-sticky 1-row flow anchor spanning from Row 1 top to Section 5 bottom edge */}
      <div
        ref={scrollAnchorRef}
        aria-hidden="true"
        style={{
          aspectRatio: `${cols} / 1`,
          marginTop: `calc(-100% / ${cols})`,
        }}
        className="pointer-events-none w-full"
      />
      <div
        aria-hidden="true"
        style={{ marginTop: `calc(-100% / ${cols})` }}
        className={cn(
          "pointer-events-none sticky top-0 z-10 w-full overflow-x-clip select-none [contain:layout_style_paint]",
          className,
        )}
      >
        {/* Solid target background strictly covers rows 1..4 so row 0 cleanly reveals Section 5 beneath */}
        <div
          aria-hidden="true"
          style={{ top: `${100 / FIXED_ROWS}%`, bottom: "-1px" }}
          className={cn(
            "absolute inset-x-0 transition-colors duration-300",
            targetBgClass,
          )}
        />
        <div
          ref={gridRef}
          className="relative grid w-full"
          style={{
            aspectRatio: cols + " / " + FIXED_ROWS,
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          }}
        >
          {cells.map((cell) => (
            <div key={cell.key} className="relative aspect-square w-full" />
          ))}
        </div>
      </div>
    </>
  );
}
