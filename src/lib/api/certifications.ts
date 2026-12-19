import { supabase } from "../supabase";
import type { CertificationItem, CertificateCategoryRow, CertificateRows, CertificateRow } from "@/src/types";
import { auditLogger } from "../auditLogger";

const CERT_COLUMNS =
  "id, category_id, title, title_id, issuer, issue_month, issue_year, expiry_month, expiry_year, credential_id, image_url, link, order";
const CERT_CATEGORY_COLUMNS = "id, name, name_id, icon, description, description_id, order";

async function readPages<T>(table: "certifications" | "cert_categories", columns: string, signal?: AbortSignal) {
  const size = table === "certifications" ? 200 : 50;
  const rows: T[] = [];
  while (true) {
    const query = supabase.from(table).select(columns, { count: "exact" })
      .order("order").order("id").range(rows.length, rows.length + size - 1);
    const { data, error, count } = await (signal ? query.abortSignal(signal) : query);
    if (error) throw error;
    rows.push(...data as unknown as T[]);
    if (!data.length || (count != null ? rows.length >= count : data.length < size)) return rows;
  }
}

async function readCertificates(signal?: AbortSignal) {
  try {
    const certificates = await readPages<CertificateRow>("certifications", CERT_COLUMNS, signal);
    return { certificates, supportsExpiry: true };
  } catch (cause) {
    const error = cause as { code?: string; message?: string };
    if (!["42703", "PGRST204"].includes(error.code ?? "") || !/expiry_(month|year)/i.test(error.message ?? "")) throw cause;
    const rows = await readPages<Omit<CertificateRow, "expiry_month" | "expiry_year">>(
      "certifications", CERT_COLUMNS.replace("expiry_month, expiry_year, ", ""), signal,
    );
    return {
      certificates: rows.map(row => ({ ...row, expiry_month: "", expiry_year: "" })),
      supportsExpiry: false,
    };
  }
}

export const certificationsApi = {
  async readCollection(signal?: AbortSignal): Promise<CertificateRows & { supportsExpiry: boolean }> {
    const [categories, { certificates, supportsExpiry }] = await Promise.all([
      readPages<CertificateCategoryRow>("cert_categories", CERT_CATEGORY_COLUMNS, signal),
      readCertificates(signal),
    ]);
    return {
      supportsExpiry,
      categories: categories.map(c => ({ ...c, id: String(c.id) })),
      certificates: certificates.map(c => ({ ...c, id: String(c.id), category_id: String(c.category_id) })),
    };
  },

  // Tambah sertifikat baru
  create: async (cert: Omit<CertificationItem, "id" | "expiry_month" | "expiry_year"> &
    Partial<Pick<CertificationItem, "expiry_month" | "expiry_year">>) => {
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
  createCategory: async (cat: Omit<CertificateCategoryRow, "id">) => {
    const { data, error } = await supabase
      .from("cert_categories")
      .insert([cat])
      .select();
    if (error) throw error;
    return data[0];
  },
  updateCategory: async (id: string, updates: Partial<CertificateCategoryRow>) => {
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
