import type { BlockItem } from "./editorBlockTypes";

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const stringList = (value: unknown) => Array.isArray(value) && value.every(item => typeof item === "string");
const optionalText = (value: unknown) => value == null || typeof value === "string";
const dimension = (value: unknown) => optionalText(value) || Number.isFinite(value);

export function validFrame(frame: unknown) {
  return record(frame) && Number.isFinite(frame.x) && Number.isFinite(frame.y)
    && typeof frame.w === "number" && Number.isFinite(frame.w) && frame.w > 0
    && (frame.h == null || Number.isFinite(frame.h))
    && (frame.style == null || record(frame.style));
}

function validBlock(block: unknown): block is BlockItem {
  if (!record(block) || typeof block.id !== "string" || !block.id.trim() || !record(block.data)) return false;
  if (block.position != null && (!validFrame(block.position) || !record(block.position) ||
    !Number.isFinite(block.position.h) || (block.position.rotation != null && !Number.isFinite(block.position.rotation)))) return false;
  if (block.style != null && !record(block.style)) return false;
  const data = block.data;
  if (block.container != null && block.container !== "frame" && block.container !== "canvas") return false;
  if (!optionalText(block.groupName) || !optionalText(block.groupId)) return false;
  if (["mediaType", "aspectRatio", "objectFit", "color", "layout", "headerBg",
    "viewBox", "stroke", "fill", "kind"].some(key => !optionalText(data[key]))) return false;
  switch (block.type) {
    case "text": return typeof data.html === "string";
    case "media": return optionalText(data.url) && optionalText(data.caption);
    case "split-banner": return optionalText(data.mediaUrl) && optionalText(data.title) && optionalText(data.content);
    case "table": return stringList(data.headers) && Array.isArray(data.rows) && data.rows.every(stringList)
      && (data.columnWidths == null || stringList(data.columnWidths))
      && dimension(data.rowHeight)
      && (data.rowHeights == null || (Array.isArray(data.rowHeights) && data.rowHeights.every(dimension)));
    case "carousel": return stringList(data.images);
    case "grid":
    case "accordion": return Array.isArray(data.items) && data.items.every(item =>
      record(item) && optionalText(item.title) && optionalText(item.content));
    case "shape": return optionalText(data.label) && optionalText(data.pathData);
    case "divider": return true;
    default: return false;
  }
}

// Reject a whole malformed document instead of dropping blocks during the next save.
export function validBlocks(input: unknown): input is BlockItem[] {
  if (!Array.isArray(input)) return false;
  const ids = new Set<string>();
  for (const block of input) {
    if (!validBlock(block) || ids.has(block.id)) return false;
    ids.add(block.id);
  }
  return true;
}
