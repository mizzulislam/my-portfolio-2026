import type { BlockItem } from "./editorBlockTypes";
import { liveSubpageWidth } from "./projectContent";

const DEFAULT_BLOCK_HEIGHTS: Record<string, number> = {
  text: 48,
  divider: 25,
  media: 240,
  "split-banner": 220,
  table: 180,
  grid: 160,
  carousel: 220,
  accordion: 160,
  shape: 120,
};

export function migrateBlocks(loaded: BlockItem[], targetWidth = liveSubpageWidth) {
  let nextY = 44;
  return loaded.map((block) => {
    const pos = block.position ?? { x: 0, y: nextY, w: targetWidth, h: DEFAULT_BLOCK_HEIGHTS[block.type] ?? 160 };
    const position = {
      x: Number(pos.x),
      y: Number(pos.y),
      w: Number(pos.w),
      h: Number(pos.h),
      ...(typeof pos.rotation === "number" && pos.rotation !== 0 ? { rotation: Number(pos.rotation) } : {}),
    };
    if (block.container !== "canvas") {
      nextY = Math.max(nextY, position.y + position.h + 20);
    }
    return { ...block, position };
  });
}

export function normalizeLegacyBlocks(list: BlockItem[], targetWidth: number): BlockItem[] {
  const isLegacyUnpositionedOrCramped =
    list.length > 0 &&
    list.every(
      (b) =>
        b.container !== "canvas" &&
        (!b.position || (b.position.x === 50 && b.position.w <= 700)),
    );
  if (!isLegacyUnpositionedOrCramped) return list;
  let nextY = 44;
  return list.map((b) => {
    const prevH = b.position?.h ?? DEFAULT_BLOCK_HEIGHTS[b.type] ?? 160;
    const pos = { x: 0, y: nextY, w: targetWidth, h: prevH };
    nextY += prevH + 20;
    return { ...b, position: pos };
  });
}
