import { confirmRow, publishChange } from "./contentEvents";
import { readPortfolioRows } from "./readPortfolioRows";
import { supabase } from "../supabase";
import { Project } from "@/src/types";
import { getSafeImageUrl } from "../imageHelper";

const PROJECT_COLUMNS =
  "id, title, title_id, short_title, short_title_id, description, desc_id, category, category_id, image_url, github_url, live_url, tags, tags_id, order, detailed_content, detailed_content_id, gallery_images, created_at";

export const projectsApi = {
  getById: async (id: string, signal?: AbortSignal): Promise<Project | null> => {
    const query = supabase.from("projects").select(PROJECT_COLUMNS).eq("id", id);
    if (signal) query.abortSignal(signal);
    const { data, error } = await query.maybeSingle();
    if (error?.code === "22P02") return null;
    if (error) throw error;
    return data as Project | null;
  },
  // Ambil semua proyek terurut sesuai urutan map ("order")
  getAll: async () => {
    const data = await readPortfolioRows<Project>("projects", PROJECT_COLUMNS);
    return data.map((p) => ({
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
    return confirmRow(data, "projects");
  },

  // Update proyek
  update: async (id: string, updates: Partial<Project>) => {
    const { data, error } = await supabase
      .from("projects")
      .update(updates)
      .eq("id", id)
      .select();
    if (error) throw error;
    return confirmRow(data, "projects");
  },

  // Hapus proyek
  delete: async (id: string) => {
    const { data, error } = await supabase.from("projects").delete().eq("id", id).select("id");
    if (error) throw error;
    confirmRow(data, "projects");
  },

  updateOrder: async (pendingOrder: Project[]) => {
    const updates = pendingOrder.map((item, index) =>
      supabase
        .from("projects")
        .update({ order: index + 1 })
        .eq("id", item.id!).select("id").single()
    );
    const results = await Promise.all(updates);
    const failure = results.find(({ error }) => error);
    if (failure?.error) throw failure.error;
    publishChange("projects");
  },
};
