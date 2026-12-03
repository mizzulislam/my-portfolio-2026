import { supabase } from "../supabase";
import { EducationItem } from "@/src/types/education";
import { getSafeImageUrl } from "../imageHelper";
import { auditLogger } from "../auditLogger";

const LOCAL_STORAGE_KEY = "portfolio_education_items_v1";

const DEFAULT_EDUCATION: EducationItem[] = [
  {
    id: "edu-1",
    institution: "State Islamic University Sunan Kalijaga Yogyakarta",
    institution_id: "Universitas Islam Negeri Sunan Kalijaga Yogyakarta",
    degree: "Bachelor of Islamic Accounting",
    degree_id: "Sarjana Akuntansi Syariah",
    period: "Aug 2021 - Jun 2025",
    period_id: "Agu 2021 - Jun 2025",
    gpa: "3.74 / 4.00",
    logo: "/assets/logos/uin-logo.webp",
    order: 1,
    details: [
      "Graduated with honors as the Highest & Most Accelerated Graduate of the Sharia Accounting Department.",
      "Authored an undergraduate thesis analyzing the correlation between ESG disclosures, board characteristics, and firm performance.",
      "Mastered computerized accounting systems and financial reporting standards to ensure high-accuracy data management.",
    ],
    details_id: [
      "Lulus dengan predikat cumlaude sebagai Wisudawan Terbaik & Tercepat Jurusan Akuntansi Syariah.",
      "Menyusun skripsi sarjana yang menganalisis korelasi antara pengungkapan ESG, karakteristik dewan, dan kinerja perusahaan.",
      "Menguasai sistem akuntansi terkomputerisasi dan standar pelaporan keuangan untuk memastikan pengelolaan data berakurasi tinggi.",
    ],
    courses: [
      "Cost Accounting",
      "Financial Accounting",
      "Tax Accounting",
      "Public Sector Accounting",
      "Information Systems Analysis and Design",
      "Financial Statement Analysis",
      "Economics",
      "Islamic Financial Management",
      "Risk Management",
      "Business and Economic Mathematics",
      "Auditing",
      "Taxation",
      "Accounting Information Systems",
      "Corporate Governance",
    ],
  },
  {
    id: "edu-2",
    institution: "Piranha Smart Center",
    institution_id: "Piranha Smart Center",
    degree: "Certificate in Tax Technician",
    degree_id: "Sertifikasi Teknisi Pajak",
    period: "Jul 2023 - Sep 2023",
    period_id: "Jul 2023 - Sep 2023",
    gpa: "83.20 / 100.00",
    logo: "/assets/logos/psc-logo.webp",
    order: 2,
    details: [
      "Completed intensive certification in Indonesian taxation covering PPh, VAT, tax planning, and General Tax Provisions (KUP).",
      "Executed hands-on simulations for the preparation and reporting of monthly and annual tax returns (SPT).",
      "Developed technical proficiency in tax calculations and compliance procedures according to national regulations.",
    ],
    details_id: [
      "Menyelesaikan sertifikasi intensif perpajakan Indonesia mencakup PPh, PPN, tax planning, dan Ketentuan Umum Perpajakan (KUP).",
      "Melaksanakan simulasi langsung penyusunan dan pelaporan SPT Masa dan Tahunan.",
      "Mengembangkan kecakapan teknis perhitungan pajak dan prosedur kepatuhan sesuai regulasi nasional.",
    ],
    courses: [
      "Tax Accounting",
      "Stamp Duty, Land and Building Tax (PBB), & Land and Building Rights Acquisition Duty (BPHTB)",
      "General Tax Provisions and Procedures",
      "Tax Planning",
    ],
  },
];

const EDUCATION_COLUMNS =
  "id, institution, institution_id, degree, degree_id, period, period_id, gpa, logo, order, details, details_id, courses";

export const educationApi = {
  getAll: async (limit = 50): Promise<EducationItem[]> => {
    try {
      const { data, error } = await supabase
        .from("education")
        .select(EDUCATION_COLUMNS)
        .order("order", { ascending: true })
        .limit(limit);

      if (!error && data && data.length > 0) {
        const formatted = data.map((item) => ({
          ...item,
          logo: getSafeImageUrl(item.logo),
        }));
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(formatted));
        return formatted;
      }
    } catch (e) {
      console.warn("Gagal mengambil data pendidikan dari Supabase, fallback ke cache lokal:", e);
    }

    try {
      const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch {}

    return DEFAULT_EDUCATION;
  },

  create: async (item: Omit<EducationItem, "id">): Promise<EducationItem> => {
    const newItem: EducationItem = {
      ...item,
      id: `edu-${Date.now()}`,
      logo: getSafeImageUrl(item.logo),
    };

    try {
      const { data, error } = await supabase
        .from("education")
        .insert([item])
        .select()
        .single();

      if (!error && data) {
        newItem.id = data.id;
      }
    } catch (e) {
      console.warn("Gagal insert ke Supabase (menggunakan cache lokal):", e);
    }

    try {
      const current = await educationApi.getAll();
      const updated = [...current, newItem];
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    } catch {}

    auditLogger.log(
      "Create Education",
      "settings",
      `Riwayat pendidikan "${newItem.institution}" berhasil ditambahkan.`
    );

    return newItem;
  },

  update: async (id: string, updates: Partial<EducationItem>): Promise<EducationItem> => {
    try {
      await supabase
        .from("education")
        .update(updates)
        .eq("id", id);
    } catch (e) {
      console.warn("Gagal update ke Supabase (menggunakan cache lokal):", e);
    }

    const current = await educationApi.getAll();
    const updated = current.map((i) => (i.id === id ? { ...i, ...updates } : i));
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));

    auditLogger.log(
      "Update Education",
      "settings",
      `Riwayat pendidikan "${updates.institution || id}" diperbarui.`
    );

    return updated.find((i) => i.id === id)!;
  },

  delete: async (id: string): Promise<void> => {
    try {
      await supabase
        .from("education")
        .delete()
        .eq("id", id);
    } catch (e) {
      console.warn("Gagal delete di Supabase:", e);
    }

    const current = await educationApi.getAll();
    const updated = current.filter((i) => i.id !== id);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));

    auditLogger.log(
      "Delete Education",
      "settings",
      `Riwayat pendidikan dengan ID ${id} dihapus.`,
      "warning"
    );
  },

  updateOrder: async (items: EducationItem[]): Promise<void> => {
    try {
      for (let i = 0; i < items.length; i++) {
        await supabase
          .from("education")
          .update({ order: i + 1 })
          .eq("id", items[i].id);
      }
    } catch (e) {
      console.warn("Gagal update urutan di Supabase:", e);
    }

    const updated = items.map((item, idx) => ({ ...item, order: idx + 1 }));
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));

    auditLogger.log(
      "Reorder Education",
      "settings",
      "Urutan riwayat pendidikan berhasil diperbarui."
    );
  },
};
