import { readCompleteList } from "./readCompleteList";
import { requireRow } from "./contentEvents";
import { supabase } from "../supabase";
import { AboutPhoto } from "@/src/types";
import { getSafeImageUrl } from "../imageHelper";
import { auditLogger } from "../auditLogger";

const ABOUT_PHOTO_COLUMNS = "id, image_url, alt, caption, order";

export const aboutPhotosApi = {
  getAll: async (limit = 50) => {
    const { data, error } = await supabase
      .from("about_photos")
      .select(ABOUT_PHOTO_COLUMNS)
      .order("order", { ascending: true })
      .limit(limit);
    if (error) throw error;
    return (data || []).map((p) => ({
      ...p,
      image_url: getSafeImageUrl(p.image_url),
    })) as AboutPhoto[];
  },

  getForEditing: async () => {
    const items = await readCompleteList<AboutPhoto>((from, to) =>
      supabase.from("about_photos").select(ABOUT_PHOTO_COLUMNS, { count: "exact" })
        .order("order").order("id").range(from, to));
    return items.map(photo => ({ ...photo, image_url: getSafeImageUrl(photo.image_url) }));
  },

  create: async (photo: Omit<AboutPhoto, "id">) => {
    const { data, error } = await supabase
      .from("about_photos")
      .insert([photo])
      .select();
    if (error) throw error;
    requireRow(data);
    auditLogger.log("Create About Photo", "about", `Foto profil/about baru "${photo.caption || "Untitled"}" ditambahkan.`);
    return data[0] as AboutPhoto;
  },

  update: async (id: string, updates: Partial<AboutPhoto>) => {
    const { data, error } = await supabase
      .from("about_photos")
      .update(updates)
      .eq("id", id)
      .select();
    if (error) throw error;
    requireRow(data, id);
    auditLogger.log("Update About Photo", "about", `Foto about ID ${id} diperbarui.`);
    return data[0] as AboutPhoto;
  },

  delete: async (id: string) => {
    const { data, error } = await supabase
      .from("about_photos")
      .delete()
      .eq("id", id).select("id");
    if (error) throw error;
    requireRow(data, id);
    auditLogger.log("Delete About Photo", "about", `Foto about ID ${id} dihapus.`, "warning");
  },

  updateOrder: async (id: string, order: number) => {
    const { data, error } = await supabase
      .from("about_photos")
      .update({ order })
      .eq("id", id).select("id");
    if (error) throw error;
    requireRow(data, id);
    auditLogger.log("Reorder About Photo", "about", `Urutan foto about ID ${id} diubah ke posisi ${order}.`);
  },
};
