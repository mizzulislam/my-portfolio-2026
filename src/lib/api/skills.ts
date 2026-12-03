import { supabase } from "../supabase";
import { getSafeImageUrl } from "../imageHelper";
import { auditLogger } from "../auditLogger";

const SOFT_HARD_SKILL_COLUMNS = "id, name, name_id, level, category, order";
const TECHNICAL_SKILL_COLUMNS = "id, name, category, logo_url, icon_url, order";

export const skillsApi = {
  // Ambil Soft Skills
  getSoftSkills: async (limit = 100) => {
    const { data, error } = await supabase
      .from("soft_skills")
      .select(SOFT_HARD_SKILL_COLUMNS)
      .order("order")
      .limit(limit);
    if (error) throw error;
    return data;
  },

  // Ambil Hard Skills
  getHardSkills: async (limit = 100) => {
    const { data, error } = await supabase
      .from("hard_skills")
      .select(SOFT_HARD_SKILL_COLUMNS)
      .order("order")
      .limit(limit);
    if (error) throw error;
    return data;
  },

  // Ambil Technical/Tools
  getTechnicalSkills: async (limit = 100) => {
    const { data, error } = await supabase
      .from("skills")
      .select(TECHNICAL_SKILL_COLUMNS)
      .order("order")
      .limit(limit);
    if (error) throw error;
    return (data || []).map((s: any) => ({
      ...s,
      logo_url: getSafeImageUrl(s.logo_url),
      icon_url: getSafeImageUrl(s.icon_url),
    }));
  },

  // Fungsi Tambah (Generic)
  create: async (table: "soft_skills" | "hard_skills" | "skills", item: any) => {
    const { data, error } = await supabase.from(table).insert([item]).select();
    if (error) throw error;
    auditLogger.log("Create Skill", "skills", `Item baru ditambahkan ke ${table}: "${item.name || item.title || "Skill"}".`);
    return data[0];
  },

  // Fungsi Hapus (Generic)
  delete: async (table: "soft_skills" | "hard_skills" | "skills", id: string) => {
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) throw error;
    auditLogger.log("Delete Skill", "skills", `Item ID ${id} dihapus dari ${table}.`, "warning");
  },

  update: async (table: "skills" | "soft_skills" | "hard_skills", id: string, item: any) => {
    const { data, error } = await supabase.from(table).update(item).eq("id", id).select();
    if (error) throw error;
    auditLogger.log("Update Skill", "skills", `Item ID ${id} pada ${table} diperbarui.`);
    return data[0];
  }
};