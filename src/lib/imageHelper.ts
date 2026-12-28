import { mediaUrl } from "./mediaUrl";
import {
  isImageFile,
  isSupportedVideoFile,
  isVideoFile,
  isVideoMediaUrl,
  resolveVideoContentType,
  resolveVideoExtension,
} from "./mediaTypes";
import { supabase } from "./supabase";
import { isMediaCarouselValue, parseMediaList, serializeMediaList } from "./mediaCarousel";
import { splitMediaUrlHash } from "./mediaFragments";

export { isVideoMediaUrl };

const DEFAULT_MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const DEFAULT_MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export interface UploadMediaOptions {
  bucket?: string;
  allowVideo?: boolean;
  maxImageBytes?: number;
  maxVideoBytes?: number;
}

/**
 * Mengembalikan URL gambar yang aman dari blokir ISP.
 * Jika URL masih menggunakan domain i.ibb.co (yang diblokir oleh ISP di Indonesia),
 * otomatis dialihkan lewat Cloudflare Image CDN (wsrv.nl).
 */
function safeSingleUrl(raw: string): string {
  const url = mediaUrl(raw);
  if (url && !url.startsWith("/") && new URL(url).hostname === "i.ibb.co") {
    const hashIdx = url.indexOf("#");
    const { baseUrl } = splitMediaUrlHash(url);
    const rawHash = hashIdx >= 0 ? url.slice(hashIdx) : "";
    return `https://wsrv.nl/?url=${encodeURIComponent(baseUrl)}${rawHash}`;
  }
  return url;
}

export function getSafeImageUrl(url?: string | null): string {
  if (!url) return "";
  if (isMediaCarouselValue(url)) {
    return serializeMediaList(parseMediaList(url).map(safeSingleUrl));
  }
  return safeSingleUrl(url);
}

/**
 * Upload foto atau video langsung ke Supabase Storage.
 * Menghasilkan URL publik permanen yang aman dan cepat.
 */
export async function uploadMediaToSupabase(
  file: File,
  {
    bucket = "portfolio",
    allowVideo = false,
    maxImageBytes = DEFAULT_MAX_IMAGE_BYTES,
    maxVideoBytes = DEFAULT_MAX_VIDEO_BYTES,
  }: UploadMediaOptions = {}
): Promise<string> {
  const video = isVideoFile(file);
  const image = isImageFile(file);

  if (video && !allowVideo) {
    throw new Error("Field ini hanya mendukung unggahan foto (PNG, JPG, WEBP).");
  }
  if (!video && !image) {
    throw new Error(
      allowVideo
        ? "Format file tidak didukung. Gunakan foto (PNG, JPG, WEBP) atau video (MP4, WEBM, MOV, OGG)."
        : "Format file tidak didukung. Gunakan file foto (PNG, JPG, WEBP)."
    );
  }
  if (video && !isSupportedVideoFile(file)) {
    throw new Error("Format video belum didukung untuk web. Gunakan MP4, WEBM, MOV, atau OGG.");
  }

  const limitBytes = video ? maxVideoBytes : maxImageBytes;
  if (file.size > limitBytes) {
    const limitMb = Math.round(limitBytes / (1024 * 1024));
    throw new Error(
      video
        ? `Ukuran video terlalu besar! Maksimal ${limitMb}MB.`
        : `Ukuran gambar terlalu besar! Maksimal ${limitMb}MB.`
    );
  }

  // Bersihkan nama file dan buat path unik dengan ekstensi yang pasti dikenali browser.
  const fileExt = video
    ? resolveVideoExtension(file)
    : file.name.split(".").pop()?.toLowerCase() || "png";
  const cleanName = file.name
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .substring(0, 30);
  const fileName = `${Date.now()}-${cleanName || "media"}.${fileExt}`;
  const filePath = `uploads/${fileName}`;
  const contentType = video
    ? resolveVideoContentType(file)
    : file.type || undefined;

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType,
    });

  if (uploadError) {
    console.error("Supabase Storage upload error:", uploadError);
    const msg = uploadError.message?.toLowerCase() || "";
    if (msg.includes("bucket not found")) {
      throw new Error(
        `Bucket '${bucket}' belum dibuat di Supabase Storage. Silakan buat bucket '${bucket}' (Public) di Supabase Dashboard.`
      );
    }
    if (msg.includes("maximum allowed size") || msg.includes("payload too large") || msg.includes("exceeded")) {
      throw new Error("Ukuran file melebihi batas maksimal yang diizinkan bucket Supabase Storage.");
    }
    if (msg.includes("mime") && (msg.includes("not supported") || msg.includes("not allowed"))) {
      throw new Error("Tipe file ditolak oleh pengaturan MIME bucket Supabase Storage.");
    }
    throw new Error(
      uploadError.message ||
        (video
          ? "Gagal mengunggah video ke Supabase Storage."
          : "Gagal mengunggah gambar ke Supabase Storage.")
    );
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  if (!data?.publicUrl) {
    throw new Error("Gagal mendapatkan Public URL dari Supabase Storage.");
  }

  return data.publicUrl;
}

/**
 * Upload gambar langsung ke Supabase Storage.
 * Menghasilkan URL publik permanen yang aman dan cepat.
 */
export async function uploadImageToSupabase(
  file: File,
  bucket = "portfolio"
): Promise<string> {
  return uploadMediaToSupabase(file, { bucket, allowVideo: false });
}

/**
 * Upload dokumen (mis. CV PDF) ke Supabase Storage.
 * Menghasilkan URL publik permanen.
 */
export async function uploadDocumentToSupabase(
  file: File,
  bucket = "portfolio"
): Promise<string> {
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Ukuran dokumen terlalu besar! Maksimal 10MB.");
  }

  const fileExt = file.name.split(".").pop() || "pdf";
  const cleanName = file.name
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .substring(0, 40);
  const filePath = `documents/${Date.now()}-${cleanName}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    console.error("Supabase Storage document upload error:", uploadError);
    if (uploadError.message?.toLowerCase().includes("bucket not found")) {
      throw new Error(
        `Bucket '${bucket}' belum dibuat di Supabase Storage. Silakan buat bucket '${bucket}' (Public) di Supabase Dashboard.`
      );
    }
    throw new Error(uploadError.message || "Gagal mengunggah dokumen ke Supabase Storage.");
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  if (!data?.publicUrl) {
    throw new Error("Gagal mendapatkan Public URL dari Supabase Storage.");
  }

  return data.publicUrl;
}
