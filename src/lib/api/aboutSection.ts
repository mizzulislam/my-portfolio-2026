import type { AboutPageContent } from "@/src/types/siteSettings";

export type AboutSection = "chapters" | "profile";

// Preserve the untouched section exactly as stored, including unrecognized keys.
export function mergeAboutSection(stored: unknown, next: AboutPageContent, section: AboutSection) {
  const previous = stored ?? {};
  if (typeof previous !== "object" || Array.isArray(previous)) {
    throw new Error("Konten Tentang Saya tidak valid. Periksa data sebelum menyimpan.");
  }
  const { chapters, ...profile } = next;
  return { ...previous, ...(section === "chapters" ? { chapters } : profile) };
}
