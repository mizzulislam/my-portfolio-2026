import { validBlocks, validFrame } from "./blockValidation";
import { mediaUrl, videoEmbed } from "../../lib/mediaUrl";
import { validateMediaFieldValue } from "../../lib/mediaCarousel";
import type { BlockItem, BlockStyle } from "./editorBlockTypes";
import { isVideoMediaUrl } from "@/src/lib/mediaTypes";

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
    let parsed: unknown;
    try {
      parsed = JSON.parse(source);
    } catch {
      // Legacy prose can start with a bracket. Never treat a truncated Studio document as HTML.
      if (/^\[\s*\{|^\{\s*"(blocks|frame|specsLayout)"\s*:/.test(source)) {
        throw new Error("Dokumen proyek tidak lengkap.");
      }
    }
    if (parsed !== undefined) {
      const document = Array.isArray(parsed) ? { blocks: parsed } : parsed;
      if (!document || typeof document !== "object" || !("blocks" in document) || !validBlocks(document.blocks)) {
        throw new Error("Blok proyek tidak valid.");
      }
      const layout = "specsLayout" in document ? document.specsLayout : undefined;
      const frame = "frame" in document ? document.frame : undefined;
      if (frame != null && !validFrame(frame)) throw new Error("Frame proyek tidak valid.");
      return {
        blocks: document.blocks,
        specsLayout: layout === "left" || layout === "hidden" ? layout : "right",
        frame: frame as FrameConfig | undefined,
      };
    }
  }
  return { blocks: [{ id: "text-init", type: "text", data: { html: raw } }], specsLayout: "right" };
}

export function isProjectVideo(url: string) {
  return isVideoMediaUrl(url);
}

export function validProjectMedia(blocks: BlockItem[]) {
  return blocks.every(({ type, data }) => {
    if (type === "carousel") return !data?.images || (Array.isArray(data.images)
      && data.images.every((url: unknown) => !!mediaUrl(url)));
    if (type !== "media" && type !== "split-banner") return true;
    const value = type === "media" ? data?.url : data?.mediaUrl;
    if (!value) return true;
    if (data.mediaType === "audio") return !!mediaUrl(value);
    if (data.mediaType === "video") return !!mediaUrl(value) && (isProjectVideo(value) || !!videoEmbed(value));
    return !!validateMediaFieldValue(value, mediaUrl);
  });
}
