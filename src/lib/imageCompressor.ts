/**
 * Client-Side WebP Image Compressor
 * Diadopsi dari arsitektur Riza Apparel UMKM untuk optimasi performa.
 * Mengompresi dan mengonversi gambar sebelum diunggah ke Supabase Storage,
 * menghemat kuota bandwidth, storage, dan mencegah timeout koneksi.
 */

export interface CompressOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number; // 0.0 - 1.0 (default 0.82)
}

export interface CompressResult {
  file: File;
  dataUrl: string;
  originalSize: number;
  compressedSize: number;
  savedPercent: number;
  width: number;
  height: number;
}

export async function compressImageToWebP(
  file: File,
  options: CompressOptions = {}
): Promise<CompressResult> {
  const maxWidth = options.maxWidth || 1600;
  const maxHeight = options.maxHeight || 1600;
  const quality = options.quality !== undefined ? options.quality : 0.82;
  const originalSize = file.size;

  // Jika file bukan image standar (misal SVG atau PDF), kembalikan file asli
  if (file.type === "image/svg+xml" || !file.type.startsWith("image/")) {
    return {
      file,
      dataUrl: URL.createObjectURL(file),
      originalSize,
      compressedSize: originalSize,
      savedPercent: 0,
      width: 0,
      height: 0,
    };
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);

    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;

      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Skala proporsional jika melebihi batas resolusi
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        if (height > maxHeight) {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          // Fallback ke file asli jika context canvas gagal
          resolve({
            file,
            dataUrl: img.src,
            originalSize,
            compressedSize: originalSize,
            savedPercent: 0,
            width: img.width,
            height: img.height,
          });
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Ekspor ke WebP blob
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve({
                file,
                dataUrl: img.src,
                originalSize,
                compressedSize: originalSize,
                savedPercent: 0,
                width,
                height,
              });
              return;
            }

            const cleanBaseName = file.name.replace(/\.[^/.]+$/, "");
            const compressedFileName = `${cleanBaseName}.webp`;
            const compressedFile = new File([blob], compressedFileName, {
              type: "image/webp",
              lastModified: Date.now(),
            });

            const compressedSize = compressedFile.size;
            const savedPercent = Math.max(
              0,
              Math.round(((originalSize - compressedSize) / originalSize) * 100)
            );

            const dataUrl = canvas.toDataURL("image/webp", quality);

            resolve({
              file: compressedFile,
              dataUrl,
              originalSize,
              compressedSize,
              savedPercent,
              width,
              height,
            });
          },
          "image/webp",
          quality
        );
      };

      img.onerror = () => {
        // Fallback jika decode gambar gagal
        resolve({
          file,
          dataUrl: "",
          originalSize,
          compressedSize: originalSize,
          savedPercent: 0,
          width: 0,
          height: 0,
        });
      };
    };

    reader.onerror = () => {
      resolve({
        file,
        dataUrl: "",
        originalSize,
        compressedSize: originalSize,
        savedPercent: 0,
        width: 0,
        height: 0,
      });
    };
  });
}
