const VIDEO_EXTENSION_PATTERN = /\.(mp4|webm|ogg|ogv|mov|m4v)([?#].*)?$/i;
const IMAGE_EXTENSION_PATTERN = /\.(png|jpe?g|webp|gif|svg|avif|bmp|ico)([?#].*)?$/i;

const VIDEO_MIME_EXTENSIONS = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
  "video/ogg": "ogg",
  "video/x-m4v": "m4v",
} as const;

export const MEDIA_FILE_ACCEPT =
  "image/*,video/mp4,video/webm,video/quicktime,video/ogg,video/x-m4v,.mp4,.webm,.mov,.m4v,.ogg,.ogv";

export function isVideoMediaUrl(url?: string | null): boolean {
  return typeof url === "string" && VIDEO_EXTENSION_PATTERN.test(url.trim());
}

export function isVideoFile(file: Pick<File, "name" | "type">): boolean {
  return file.type.startsWith("video/") || (!file.type && VIDEO_EXTENSION_PATTERN.test(file.name));
}

export function isSupportedVideoFile(file: Pick<File, "name" | "type">): boolean {
  return Object.hasOwn(VIDEO_MIME_EXTENSIONS, file.type) || VIDEO_EXTENSION_PATTERN.test(file.name);
}

export function isImageFile(file: Pick<File, "name" | "type">): boolean {
  return file.type.startsWith("image/") || (!file.type && IMAGE_EXTENSION_PATTERN.test(file.name));
}

export function resolveVideoExtension(file: Pick<File, "name" | "type">): string {
  const fromName = file.name.split(".").pop()?.toLowerCase();
  if (fromName && /^(mp4|webm|ogg|ogv|mov|m4v)$/.test(fromName)) return fromName;
  return VIDEO_MIME_EXTENSIONS[file.type as keyof typeof VIDEO_MIME_EXTENSIONS] ?? "mp4";
}

export function resolveVideoContentType(file: Pick<File, "name" | "type">): string {
  if (Object.hasOwn(VIDEO_MIME_EXTENSIONS, file.type)) return file.type;
  const ext = resolveVideoExtension(file);
  if (ext === "webm") return "video/webm";
  if (ext === "mov") return "video/quicktime";
  if (ext === "ogg" || ext === "ogv") return "video/ogg";
  if (ext === "m4v") return "video/x-m4v";
  return "video/mp4";
}
