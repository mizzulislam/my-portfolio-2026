import { getSafeImageUrl } from "@/src/lib/imageHelper";
import { parseMediaList } from "@/src/lib/mediaCarousel";
import type { ProjectsOverview, Localized } from "@/src/types/portfolioContent";
import type { BlockItem } from "./editorBlockTypes";
import { isProjectVideo } from "./projectContent";

export type GalleryMedia = { src: string; caption?: string };

export type ProjectGalleryData = {
  title: string;
  category: string;
  description: string;
  detailId?: string;
  liveUrl?: string;
  copy?: Localized<ProjectsOverview>;
  media: GalleryMedia[];
};

// The CMS can store the same photo on the cover, in the gallery and in an
// article block. Preserve the first position and any caption from the article.
export function collectProjectMedia(cover: string, gallery: string[], blocks: BlockItem[]) {
  const items = new Map<string, GalleryMedia>();
  function add(url: unknown, caption?: string) {
    if (typeof url !== "string" || !url.trim()) return;
    for (const entry of parseMediaList(url)) {
      const src = getSafeImageUrl(entry);
      if (!src) continue;
      const item = items.get(src);
      if (!item) items.set(src, { src, caption });
      else if (!item.caption && caption) item.caption = caption;
    }
  }

  add(cover);
  for (const src of gallery) add(src);
  for (const { type, data, isHidden, container } of blocks) {
    if (isHidden || container === "canvas" || !data) continue;
    if (type === "carousel" && Array.isArray(data.images)) {
      for (const src of data.images) add(src);
    } else if (type === "media" || type === "split-banner") {
      const url = type === "media" ? data.url : data.mediaUrl;
      // Audio and embedded players stay in the article.
      if (data.mediaType === "audio" || (data.mediaType === "video" && !isProjectVideo(url))) continue;
      add(url, type === "media" ? data.caption : data.title);
    }
  }
  return Array.from(items.values());
}
