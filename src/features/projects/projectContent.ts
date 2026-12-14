import type { BlockItem } from "./editorBlockTypes";

export type SpecsLayout = "right" | "left" | "hidden";
export type ProjectContent = { blocks: BlockItem[]; specsLayout: SpecsLayout };
export const canvasWidth = 800;

// Projects can contain legacy HTML, an array of blocks, or a document with layout settings.
export function readProjectContent(raw = ""): ProjectContent {
  const source = raw?.trim();
  if (!source) return { blocks: [], specsLayout: "right" };
  if (/^[\[{]/.test(source)) {
    try {
      const parsed = JSON.parse(source);
      const blocks = Array.isArray(parsed) ? parsed : parsed?.blocks;
      if (Array.isArray(blocks)) {
        return {
          blocks,
          specsLayout: parsed.specsLayout === "left" || parsed.specsLayout === "hidden" ? parsed.specsLayout : "right",
        };
      }
    } catch {
      // Text starting with a bracket can still be a valid legacy document.
    }
  }
  return { blocks: [{ id: "text-init", type: "text", data: { html: raw } }], specsLayout: "right" };
}

export function isProjectVideo(url: string) {
  return /\.(mp4|webm|ogg|mov)([?#].*)?$/i.test(url);
}
