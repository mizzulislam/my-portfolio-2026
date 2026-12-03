import { supabase } from "../supabase";
import { Project } from "@/src/types";
import { getSafeImageUrl } from "../imageHelper";

const PROJECT_COLUMNS =
  "id, title, title_id, description, desc_id, category, category_id, image_url, github_url, live_url, tags, tags_id, order, detailed_content, detailed_content_id, gallery_images, created_at";

export const projectsApi = {
  // Ambil semua proyek
  getAll: async (limit = 100) => {
    const { data, error } = await supabase
      .from("projects")
      .select(PROJECT_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data || []).map((p) => ({
      ...p,
      image_url: getSafeImageUrl(p.image_url),
    })) as Project[];
  },

  // Tambah proyek baru
  create: async (project: Omit<Project, "id">) => {
    const { data, error } = await supabase
      .from("projects")
      .insert([project])
      .select();
    if (error) throw error;
    return data[0];
  },

  // Update proyek
  update: async (id: string, updates: Partial<Project>) => {
    const { data, error } = await supabase
      .from("projects")
      .update(updates)
      .eq("id", id)
      .select();
    if (error) throw error;
    return data[0];
  },

  // Hapus proyek
  delete: async (id: string) => {
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) throw error;
  },

  updateOrder: async (pendingOrder: Project[]) => {
    const updates = pendingOrder.map((item, index) =>
      supabase
        .from("projects")
        .update({ order: index + 1 })
        .eq("id", item.id!)
    );
    await Promise.all(updates);
  },
};
