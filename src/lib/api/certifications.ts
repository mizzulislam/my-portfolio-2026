import { supabase } from "../supabase";
import { CertificationItem } from "@/src/types";
import { getSafeImageUrl } from "../imageHelper";
import { auditLogger } from "../auditLogger";

const CERT_COLUMNS =
  "id, category_id, title, title_id, issuer, issue_month, issue_year, expiry_month, expiry_year, credential_id, image_url, link, order";
const CERT_CATEGORY_COLUMNS = "id, name, name_id, icon, description, description_id";

export const certificationsApi = {
  // Ambil semua sertifikat
  getAll: async (limit = 200) => {
    const { data, error } = await supabase
      .from("certifications")
      .select(CERT_COLUMNS)
      .order("order", { ascending: true })
      .limit(limit);
    if (error) throw error;
    return (data || []).map((c) => ({
      ...c,
      image_url: getSafeImageUrl(c.image_url),
    })) as CertificationItem[];
  },

  // Ambil kategori sertifikat (untuk carousel)
  getCategories: async (limit = 50) => {
    const { data, error } = await supabase
      .from("cert_categories")
      .select(CERT_CATEGORY_COLUMNS)
      .order("id")
      .limit(limit);
    if (error) throw error;
    return data;
  },

  // Tambah sertifikat baru
  create: async (cert: Omit<CertificationItem, "id">) => {
    const { data, error } = await supabase
      .from("certifications")
      .insert([cert])
      .select();
    if (error) throw error;
    auditLogger.log("Create Certificate", "certificates", `Sertifikat baru "${cert.title || data[0]?.id || ""}" ditambahkan.`);
    return data[0];
  },

  // Update sertifikat
  update: async (id: string, updates: Partial<CertificationItem>) => {
    const { data, error } = await supabase
      .from("certifications")
      .update(updates)
      .eq("id", id)
      .select();
    if (error) throw error;
    auditLogger.log("Update Certificate", "certificates", `Sertifikat "${updates.title || id}" diperbarui.`);
    return data[0];
  },

  deleteCertification: async (id: string) => {
    const { error } = await supabase
      .from("certifications")
      .delete()
      .eq("id", id);
    if (error) throw error;
    auditLogger.log("Delete Certificate", "certificates", `Sertifikat dengan ID ${id} dihapus.`, "warning");
  },

  // Update urutan sertifikat
  updateOrder: async (id: string, order: number) => {
    const { error } = await supabase
      .from("certifications")
      .update({ order })
      .eq("id", id);
    if (error) throw error;
    auditLogger.log("Reorder Certificate", "certificates", `Urutan sertifikat ID ${id} diubah ke posisi ${order}.`);
  },
  // Tambahkan di certificationsApi
  createCategory: async (cat: any) => {
    const { data, error } = await supabase
      .from("cert_categories")
      .insert([cat])
      .select();
    if (error) throw error;
    return data[0];
  },
  updateCategory: async (id: string, updates: any) => {
    const { data, error } = await supabase
      .from("cert_categories")
      .update(updates)
      .eq("id", id)
      .select();
    if (error) throw error;
    return data[0];
  },
  deleteCategory: async (id: string) => {
    const { error } = await supabase
      .from("cert_categories")
      .delete()
      .eq("id", id);
    if (error) throw error;
  },
};
