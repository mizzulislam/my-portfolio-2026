const base = "id,title,title_id,description,desc_id,category,category_id,image_url,github_url,live_url,tags,tags_id,order,detailed_content,detailed_content_id,created_at";
const optional = ["short_title", "short_title_id", "gallery_images", "revision"];

// Upgrade old installations without hiding errors on required columns or permissions.
export async function readProjectColumns<T>(read: (columns: string) => Promise<T>): Promise<T> {
  let remaining = optional;
  while (true) {
    try {
      return await read([base, ...remaining].join(","));
    } catch (error) {
      const { code, message } = error as { code?: string; message?: string };
      if (code !== "42703" && code !== "PGRST204") throw error;
      const missing = remaining.filter(name => new RegExp("\\b" + name + "\\b").test(message || ""));
      if (!missing.length) throw error;
      remaining = remaining.filter(name => !missing.includes(name));
    }
  }
}

export class ProjectConflict extends Error {
  constructor() { super("Revisi proyek berubah atau belum tersedia."); }
}
