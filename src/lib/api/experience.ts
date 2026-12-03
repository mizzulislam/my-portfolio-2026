import { supabase } from "../supabase";
import { Experience } from "@/src/types";
import { getSafeImageUrl } from "../imageHelper";
import { auditLogger } from "../auditLogger";

const EXPERIENCE_COLUMNS =
  "id, company, role, type, start_date, end_date, location, logo_url, details, role_id, company_id, location_id, details_id, order";

export const experienceApi = {
  getAll: async (limit = 100) => {
    const { data, error } = await supabase
      .from("experience")
      .select(EXPERIENCE_COLUMNS)
      .order("start_date", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data || []).map((exp) => ({
      ...exp,
      logo_url: getSafeImageUrl(exp.logo_url),
    })) as Experience[];
  },

  create: async (exp: Omit<Experience, "id">) => {
    const { error } = await supabase.from("experience").insert([exp]);
    if (error) throw error;
    auditLogger.log("Create Experience", "experience", `Pengalaman baru "${exp.role} - ${exp.company}" ditambahkan.`);
  },

  delete: async (id: string) => {
    const { error } = await supabase.from("experience").delete().eq("id", id);
    if (error) throw error;
    auditLogger.log("Delete Experience", "experience", `Pengalaman dengan ID ${id} dihapus.`, "warning");
  },

  update: async (id: string, updates: Partial<Experience>) => {
    const { data, error } = await supabase
      .from("experience")
      .update(updates)
      .eq("id", id)
      .select();
    if (error) throw error;
    auditLogger.log("Update Experience", "experience", `Pengalaman "${updates.role || id}" diperbarui.`);
    return data[0];
  },

  updateOrder: async (id: string, order: number) => {
    const { error } = await supabase
      .from("experience")
      .update({ order })
      .eq("id", id);
    if (error) throw error;
    auditLogger.log("Reorder Experience", "experience", `Urutan pengalaman ID ${id} diubah ke posisi ${order}.`);
  },
};

