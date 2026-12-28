import { parsePortfolioRows, validateProjectDocuments } from "./portfolioRows";
import { saveOrder } from "./saveOrder";
import { confirmRow, subscribeToChanges } from "./contentEvents";
import { readPortfolioRows } from "./readPortfolioRows";
import { supabase } from "../supabase";
import { Project } from "@/src/types";
import { getSafeImageUrl } from "../imageHelper";
import { ProjectConflict, readProjectColumns } from "./projectColumns";

let cachedProjects: Project[] | null = null;

export function getCachedProjects(): Project[] | null {
  return cachedProjects;
}

subscribeToChanges("projects", () => {
  cachedProjects = null;
});

export const projectsApi = {
  getArchive: async () => {
    const data = await readProjectColumns(columns => readPortfolioRows("projects",
      columns.split(",").filter(key => !["detailed_content", "detailed_content_id", "gallery_images", "github_url"].includes(key)).join(",")
    ));
    cachedProjects = data;
    return data;
  },
  getById: async (id: string, signal?: AbortSignal): Promise<Project | null> =>
    readProjectColumns(async columns => {
      const query = supabase.from("projects").select(columns).eq("id", id);
      if (signal) query.abortSignal(signal);
      const { data, error } = await query.maybeSingle();
      if (error?.code === "22P02") return null;
      if (error) throw error;
      return data === null ? null : parsePortfolioRows("projects", [data])[0];
    }),
  // Ambil semua proyek terurut sesuai urutan map ("order")
  getAll: async () => {
    const data = await readProjectColumns(columns => readPortfolioRows("projects", columns));
    const normalized = data.map((p) => ({
      ...p,
      image_url: getSafeImageUrl(p.image_url),
    }));
    cachedProjects = normalized;
    return normalized;
  },

  // Tambah proyek baru
  create: async (project: Omit<Project, "id">) => {
    validateProjectDocuments(project);
    const { data, error } = await supabase
      .from("projects")
      .insert([project])
      .select();
    if (error) throw error;
    return confirmRow(data, "projects");
  },

  // Update proyek
  update: async (id: string, updates: Partial<Omit<Project, "id" | "revision">>, revision: number | undefined) => {
    if (!revision || !Number.isSafeInteger(revision)) throw new ProjectConflict();
    validateProjectDocuments(updates);
    const { data, error } = await supabase
      .from("projects")
      .update(updates)
      .eq("id", id)
      .eq("revision", revision)
      .select();
    if (error) throw error;
    if (data?.length !== 1 || data[0].id !== id || data[0].revision !== revision + 1) throw new ProjectConflict();
    return confirmRow(data, "projects") as Project;
  },

  // Hapus proyek
  delete: async (id: string) => {
    const { data, error } = await supabase.from("projects").delete().eq("id", id).select("id");
    if (error) throw error;
    confirmRow(data, "projects");
  },

  updateOrder: (items: Project[]) => saveOrder("projects", items),
};
