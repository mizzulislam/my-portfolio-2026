import type { CSSProperties } from "react";

// Optional scans. The generated silhouettes, labels and interactions remain the same.
const skins = import.meta.glob<string>("./art/*.webp", { eager: true, import: "default", query: "?url" });

export const archiveArt = Object.fromEntries(
  ["folder", "summary", "notes", "ticket"].flatMap((name) => {
    const url = skins[`./art/${name}.webp`];
    return url ? [[`--archive-${name}`, `url("${url}")`]] : [];
  }),
) as CSSProperties;
export const clipArt = skins["./art/clip.webp"];
export const sealArt = skins["./art/seal.webp"];
