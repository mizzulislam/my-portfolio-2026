import type { SoftSkillDB, HardSkillDB, TechnicalSkillDB } from "../../types/skill";
import { confirmRow } from "./contentEvents";
import { readPortfolioRows } from "./readPortfolioRows";
import { supabase } from "../supabase";
import { getSafeImageUrl } from "../imageHelper";
import { auditLogger } from "../auditLogger";

type SkillInput = SoftSkillDB | HardSkillDB | TechnicalSkillDB;

const SOFT_HARD_SKILL_COLUMNS = "id, name, name_id, order";
const TECHNICAL_SKILL_COLUMNS = "id, name, category, logo_url, icon_url, order";

export const skillsApi = {
  getSoftSkills: (signal?: AbortSignal) => readPortfolioRows("soft_skills", SOFT_HARD_SKILL_COLUMNS, signal),
  getHardSkills: (signal?: AbortSignal) => readPortfolioRows("hard_skills", SOFT_HARD_SKILL_COLUMNS, signal),
  getTechnicalSkills: async (signal?: AbortSignal) => {
    const data = await readPortfolioRows("skills", TECHNICAL_SKILL_COLUMNS, signal);
    return data.map(item => ({ ...item, logo_url: getSafeImageUrl(item.logo_url) }));
  },

  // Fungsi Tambah (Generic)
  create: async (table: "soft_skills" | "hard_skills" | "skills", item: SkillInput) => {
    const { data, error } = await supabase.from(table).insert([item]).select();
    if (error) throw error;
    confirmRow(data, "skills");
    auditLogger.log("Create Skill", "skills", `Item baru ditambahkan ke ${table}: "${item.name || "Skill"}".`);
    return data[0];
  },

  // Fungsi Hapus (Generic)
  delete: async (table: "soft_skills" | "hard_skills" | "skills", id: string) => {
    const { data, error } = await supabase.from(table).delete().eq("id", id).select("id");
    if (error) throw error;
    confirmRow(data, "skills");
    auditLogger.log("Delete Skill", "skills", `Item ID ${id} dihapus dari ${table}.`, "warning");
  },

  update: async (table: "skills" | "soft_skills" | "hard_skills", id: string, item: SkillInput) => {
    const { data, error } = await supabase.from(table).update(item).eq("id", id).select();
    if (error) throw error;
    confirmRow(data, "skills");
    auditLogger.log("Update Skill", "skills", `Item ID ${id} pada ${table} diperbarui.`);
    return data[0];
  }
};
