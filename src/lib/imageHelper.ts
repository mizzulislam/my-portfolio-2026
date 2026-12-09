import { supabase } from "./supabase";

/**
 * Mengembalikan URL gambar yang aman dari blokir ISP.
 * Jika URL masih menggunakan domain i.ibb.co (yang diblokir oleh ISP di Indonesia),
 * otomatis dialihkan lewat Cloudflare Image CDN (wsrv.nl).
 */
export function getSafeImageUrl(url?: string | null): string {
  if (!url) return "";
  if (url.includes("i.ibb.co") && !url.includes("wsrv.nl")) {
    return `https://wsrv.nl/?url=${encodeURIComponent(url)}`;
  }
  return url;
}

/**
 * Upload gambar langsung ke Supabase Storage.
 * Menghasilkan URL publik permanen yang aman dan cepat.
 */
export async function uploadImageToSupabase(
  file: File,
  bucket = "portfolio"
): Promise<string> {
  // Validasi ukuran (Maksimal 5MB)
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Ukuran gambar terlalu besar! Maksimal 5MB.");
  }

  // Bersihkan nama file dan buat path unik
  const fileExt = file.name.split(".").pop() || "png";
  const cleanName = file.name
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .substring(0, 30);
  const fileName = `${Date.now()}-${cleanName}.${fileExt}`;
  const filePath = `uploads/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    console.error("Supabase Storage upload error:", uploadError);
    if (uploadError.message?.toLowerCase().includes("bucket not found")) {
      throw new Error(
        `Bucket '${bucket}' belum dibuat di Supabase Storage. Silakan buat bucket '${bucket}' (Public) di Supabase Dashboard.`
      );
    }
    throw new Error(uploadError.message || "Gagal mengunggah gambar ke Supabase Storage.");
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  if (!data?.publicUrl) {
    throw new Error("Gagal mendapatkan Public URL dari Supabase Storage.");
  }

  return data.publicUrl;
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
