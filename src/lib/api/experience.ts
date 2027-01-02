import { readCompleteList } from "./readCompleteList";
import { supabase } from "../supabase";
import { Experience } from "@/src/types";
import { getSafeImageUrl } from "../imageHelper";
import { auditLogger } from "../auditLogger";

const EXPERIENCE_COLUMNS =
  "id, company, role, type, start_date, end_date, location, logo_url, details, role_id, company_id, location_id, details_id, order";

export const EXPERIENCE_UPDATED_EVENT = "portfolio-experience-updated";

function notifyExperienceUpdated() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(EXPERIENCE_UPDATED_EVENT));
  try {
    localStorage.setItem(EXPERIENCE_UPDATED_EVENT, crypto.randomUUID());
  } catch {}
}

export const experienceApi = {
  getPublic: async () => {
    const { data, error } = await supabase.from("experience").select(EXPERIENCE_COLUMNS)
      .order("order", { ascending: true }).order("id", { ascending: true });
    if (error) throw error;
    return (data ?? []) as (Experience & { id: string })[];
  },

  getAll: async (type: Experience["type"]) => {
    const items = await readCompleteList<Experience>((from, to) =>
      supabase.from("experience").select(EXPERIENCE_COLUMNS, { count: "exact" }).eq("type", type)
        .order("order").order("id").range(from, to));
    return items.map(exp => ({ ...exp, logo_url: getSafeImageUrl(exp.logo_url) }));
  },

  create: async (exp: Omit<Experience, "id">) => {
    const { data, error } = await supabase.from("experience").insert(exp).select("id").single();
    if (error || !data) throw error ?? new Error("Data pengalaman belum tersimpan.");
    notifyExperienceUpdated();
    auditLogger.log("Create Experience", "experience", `Pengalaman baru "${exp.role} - ${exp.company}" ditambahkan.`);
  },

  delete: async (id: string) => {
    const { data, error } = await supabase.from("experience").delete().eq("id", id).select("id").single();
    if (error || !data) throw error ?? new Error("Data pengalaman belum terhapus.");
    notifyExperienceUpdated();
    auditLogger.log("Delete Experience", "experience", `Pengalaman dengan ID ${id} dihapus.`, "warning");
  },

  update: async (id: string, updates: Partial<Experience>) => {
    const { data, error } = await supabase
      .from("experience")
      .update(updates)
      .eq("id", id)
      .select().single();
    if (error || !data) throw error ?? new Error("Perubahan pengalaman belum tersimpan.");
    notifyExperienceUpdated();
    auditLogger.log("Update Experience", "experience", `Pengalaman "${updates.role || id}" diperbarui.`);
    return data;
  },

  updateOrder: async (type: Experience["type"], items: Experience[]) => {
    const { data, error } = await supabase.rpc("portfolio_reorder_experience", {
      p_type: type,
      p_rows: items.map(({ id, order }) => ({ id, previous: order ?? null })),
    });
    if (error?.code === "PGRST202") throw new Error("Migrasi pengurutan pengalaman belum tersedia.");
    if (error?.code === "PT409") throw new Error("Urutan pengalaman sudah berubah. Periksa daftar terbaru.");
    if (error || data !== items.length) throw new Error("Penyimpanan urutan belum terkonfirmasi. Periksa daftar terbaru.");
    notifyExperienceUpdated();
    auditLogger.log("Reorder Experience", "experience", `Urutan ${items.length} pengalaman (${type}) diperbarui.`);
  },
};

