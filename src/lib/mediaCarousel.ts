export const MEDIA_CAROUSEL_PREFIX = "carousel:";

export function isMediaCarouselValue(raw?: unknown): boolean {
  return typeof raw === "string" && raw.trim().startsWith(MEDIA_CAROUSEL_PREFIX);
}

export function parseMediaList(raw?: unknown): string[] {
  if (typeof raw !== "string") return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith(MEDIA_CAROUSEL_PREFIX)) {
    try {
      const parsed = JSON.parse(trimmed.slice(MEDIA_CAROUSEL_PREFIX.length));
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean);
    } catch {
      return [];
    }
  }
  return [trimmed];
}

export function serializeMediaList(items: string[]): string {
  const clean = items.map((item) => item.trim()).filter(Boolean);
  if (clean.length === 0) return "";
  if (clean.length === 1) return clean[0];
  return `${MEDIA_CAROUSEL_PREFIX}${JSON.stringify(clean)}`;
}

export function validateMediaFieldValue(
  raw: unknown,
  validateSingle: (item: string) => string,
): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (!isMediaCarouselValue(trimmed)) {
    return validateSingle(trimmed);
  }
  const parsed = parseMediaList(trimmed);
  if (!parsed.length) return "";
  const valid = parsed.map((item) => validateSingle(item));
  if (valid.some((item) => !item)) return "";
  return serializeMediaList(valid);
}
