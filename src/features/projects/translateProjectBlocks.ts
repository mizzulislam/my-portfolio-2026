import { translateText, type TranslateLang } from "@/src/lib/translate";
import type { BlockItem } from "./editorBlockTypes";

export async function translateProjectBlocks(blocks: BlockItem[], from: TranslateLang, to: TranslateLang): Promise<BlockItem[]> {
  const cloned: BlockItem[] = JSON.parse(JSON.stringify(blocks));
  const textsToTranslate: { text: string; apply: (translated: string) => void }[] = [];

  for (const block of cloned) {
    if (block.type === "text") {
      if (block.data.html && block.data.html.trim() !== "") {
        textsToTranslate.push({
          text: block.data.html,
          apply: (translated) => { block.data.html = translated; }
        });
      }
    } else if (block.type === "media") {
      if (block.data.caption && block.data.caption.trim() !== "") {
        textsToTranslate.push({
          text: block.data.caption,
          apply: (translated) => { block.data.caption = translated; }
        });
      }
    } else if (block.type === "table") {
      if (block.data.headers) {
        block.data.headers.forEach((h: string, idx: number) => {
          if (h && h.trim() !== "") {
            textsToTranslate.push({
              text: h,
              apply: (translated) => { block.data.headers[idx] = translated; }
            });
          }
        });
      }
      if (block.data.rows) {
        block.data.rows.forEach((row: string[], rowIdx: number) => {
          row.forEach((cell: string, cellIdx: number) => {
            if (cell && cell.trim() !== "") {
              textsToTranslate.push({
                text: cell,
                apply: (translated) => { block.data.rows[rowIdx][cellIdx] = translated; }
              });
            }
          });
        });
      }
    } else if (block.type === "grid") {
      if (block.data.items) {
        block.data.items.forEach((item: any, idx: number) => {
          if (item.title && item.title.trim() !== "") {
            textsToTranslate.push({
              text: item.title,
              apply: (translated) => { block.data.items[idx].title = translated; }
            });
          }
          if (item.content && item.content.trim() !== "") {
            textsToTranslate.push({
              text: item.content,
              apply: (translated) => { block.data.items[idx].content = translated; }
            });
          }
        });
      }
    } else if (block.type === "accordion") {
      if (block.data.items) {
        block.data.items.forEach((item: any, idx: number) => {
          if (item.title && item.title.trim() !== "") {
            textsToTranslate.push({
              text: item.title,
              apply: (translated) => { block.data.items[idx].title = translated; }
            });
          }
          if (item.content && item.content.trim() !== "") {
            textsToTranslate.push({
              text: item.content,
              apply: (translated) => { block.data.items[idx].content = translated; }
            });
          }
        });
      }
    } else if (block.type === "split-banner") {
      if (block.data.title && block.data.title.trim() !== "") {
        textsToTranslate.push({
          text: block.data.title,
          apply: (translated) => { block.data.title = translated; }
        });
      }
      if (block.data.content && block.data.content.trim() !== "") {
        textsToTranslate.push({
          text: block.data.content,
          apply: (translated) => { block.data.content = translated; }
        });
      }
    }
  }

  if (textsToTranslate.length === 0) return cloned;

  const rawTexts = textsToTranslate.map(t => t.text);
  try {
    const translatedTexts = await Promise.all(rawTexts.map((text) => translateText(text, from, to)));
    textsToTranslate.forEach((t, idx) => {
      if (translatedTexts[idx]) {
        t.apply(translatedTexts[idx]);
      }
    });
  } catch (err) {
    console.error("Failed to translate block contents", err);
  }

  return cloned;
}
