import type { BlockItem, BlockStyle } from "./editorBlockTypes";

export type SpecsLayout = "right" | "left" | "hidden";

export type LayoutGuidePreset = "none" | "grid-10" | "col-2" | "col-3" | "col-12";

export interface LayoutGuideConfig {
  enabled: boolean;
  preset: LayoutGuidePreset;
}

export interface FrameConfig {
  x: number;
  y: number;
  w: number;
  h?: number;
  isLocked?: boolean;
  isHidden?: boolean;
  style?: BlockStyle;
  layoutGuide?: LayoutGuideConfig;
}

export type ProjectContent = {
  blocks: BlockItem[];
  specsLayout: SpecsLayout;
  frame?: FrameConfig;
};

export const canvasWidth = 800;
export const liveSubpageWidth = 1168;
export const livePageGutterX = 56;
export const livePageGutterTop = 40;
export const livePageGutterBottom = 48;

// Projects can contain legacy HTML, an array of blocks, or a document with layout and frame settings.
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
          frame: parsed?.frame && typeof parsed.frame === "object" ? parsed.frame : undefined,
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
