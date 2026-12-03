import React, { useState, useEffect } from "react";
import {
  GraduationCap,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  ExternalLink,
  BookOpen,
  Award,
} from "lucide-react";
import {
  AdminCard,
  AdminInput,
  AdminBtn,
  AdminTextArea,
  ImageUpload,
  AdminConfirmModal,
  AdminEmptyState,
  AdminSortDropdown,
  SortOption,
  AdminPageHeader,
} from "../AdminSharedUI";
import { EducationItem } from "@/src/types/education";
import { educationApi } from "@/src/lib/api/education";
import { toast } from "sonner";
import { getSafeImageUrl } from "@/src/lib/imageHelper";

const SORT_OPTIONS: SortOption[] = [
  { label: "Urutan Default", value: "order" },
  { label: "Nama Institusi", value: "institution" },
  { label: "Gelar / Program", value: "degree" },
  { label: "Periode Studi", value: "period" },
];

export default function EducationManager() {
  const [items, setItems] = useState<EducationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  // Sorting state (Adopsi Soematra Kost)
  const [sortBy, setSortBy] = useState<string>("order");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  // Form state
  const [form, setForm] = useState<EducationItem>({
    institution: "",
    institution_id: "",
    degree: "",
    degree_id: "",
    period: "",
    period_id: "",
    gpa: "",
    logo: "",
    details: [],
    details_id: [],
    courses: [],
  });

  const [detailsInput, setDetailsInput] = useState("");
  const [coursesInput, setCoursesInput] = useState("");

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const fetchItems = async () => {
    setIsLoading(true);
    try {
      const data = await educationApi.getAll();
      setItems(data);
    } catch {
      toast.error("Gagal memuat data pendidikan.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const resetForm = () => {
    setForm({
      institution: "",
      institution_id: "",
      degree: "",
      degree_id: "",
      period: "",
      period_id: "",
      gpa: "",
      logo: "",
      details: [],
      details_id: [],
      courses: [],
    });
    setDetailsInput("");
    setCoursesInput("");
    setEditId(null);
  };

  const handleEdit = (item: EducationItem) => {
    setForm(item);
    setDetailsInput(item.details ? item.details.join("\n") : "");
    setCoursesInput(item.courses ? item.courses.join("\n") : "");
    setEditId(item.id!);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Hapus Riwayat Pendidikan?",
      message: "Data institusi dan rincian studi ini akan dihapus secara permanen.",
      onConfirm: async () => {
        try {
          await educationApi.delete(id);
          toast.success("Riwayat pendidikan berhasil dihapus.");
          fetchItems();
        } catch {
          toast.error("Gagal menghapus data pendidikan.");
        }
        setConfirmModal(null);
      },
    });
  };

  const handleSave = async () => {
    if (!form.institution.trim()) {
      toast.error("Nama institusi wajib diisi!");
      return;
    }

    setIsSubmitting(true);
    try {
      const parsedDetails = detailsInput
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      const parsedCourses = coursesInput
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        ...form,
        institution_id: form.institution_id || form.institution,
        degree_id: form.degree_id || form.degree,
        period_id: form.period_id || form.period,
        details: parsedDetails,
        details_id: parsedDetails,
        courses: parsedCourses,
      };

      if (editId) {
        await educationApi.update(editId, payload);
        toast.success("Riwayat pendidikan berhasil diperbarui.");
      } else {
        const maxOrder = items.length > 0 ? Math.max(...items.map((i) => i.order || 0)) + 1 : 1;
        await educationApi.create({ ...payload, order: maxOrder });
        toast.success("Riwayat pendidikan baru berhasil ditambahkan.");
      }

      resetForm();
      fetchItems();
    } catch {
      toast.error("Gagal menyimpan data pendidikan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Sorting logic (Adopsi Soematra Kost)
  const sortedItems = [...items].sort((a, b) => {
    let comp = 0;
    if (sortBy === "order") {
      comp = (a.order || 0) - (b.order || 0);
    } else if (sortBy === "institution") {
      comp = a.institution.localeCompare(b.institution);
    } else if (sortBy === "degree") {
      comp = a.degree.localeCompare(b.degree);
    } else if (sortBy === "period") {
      comp = a.period.localeCompare(b.period);
    }
    return sortOrder === "asc" ? comp : -comp;
  });

  return (
    <div className="space-y-8 animate-fade-in">
      {/* ── Page Header ── */}
      <AdminPageHeader
        title="Education & Academics"
        subtitle="Kelola riwayat pendidikan formal, gelar akademis, dan sertifikasi profesi."
        icon={GraduationCap}
      />

      {/* ── Form Tambah / Edit Pendidikan ── */}
      <AdminCard
        title={editId ? "Edit Education Entry" : "Add Education Entry"}
        icon={GraduationCap}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-2 block px-2">
                Nama Institusi / Universitas
              </label>
              <AdminInput
                placeholder="UIN Sunan Kalijaga Yogyakarta / Piranha..."
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-2 block px-2">
                Gelar / Program Studi
              </label>
              <AdminInput
                placeholder="Bachelor of Islamic Accounting / Brevet Pajak..."
                value={form.degree}
                onChange={(e) => setForm({ ...form, degree: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-2 block px-2">
                  Periode Studi
                </label>
                <AdminInput
                  placeholder="Aug 2021 - Jun 2025"
                  value={form.period}
                  onChange={(e) => setForm({ ...form, period: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-2 block px-2">
                  IPK / Nilai Kelulusan (GPA)
                </label>
                <AdminInput
                  placeholder="3.74 / 4.00"
                  value={form.gpa}
                  onChange={(e) => setForm({ ...form, gpa: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-2 block px-2">
                Logo Institusi
              </label>
              <ImageUpload
                value={form.logo}
                onChange={(url) => setForm({ ...form, logo: url })}
                label="Upload Logo Institusi (Auto WebP)"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-2 block px-2">
                Pencapaian & Sorotan Studi (1 per baris)
              </label>
              <AdminTextArea
                rows={5}
                placeholder="Graduated with honors as Highest & Most Accelerated Graduate...&#10;Authored thesis on ESG disclosures...&#10;Mastered computerized accounting..."
                value={detailsInput}
                onChange={(e) => setDetailsInput(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-2 block px-2">
                Mata Kuliah / Kompetensi Relevan (1 per baris)
              </label>
              <AdminTextArea
                rows={4}
                placeholder="Financial Accounting&#10;Tax Accounting&#10;Public Sector Accounting&#10;Auditing..."
                value={coursesInput}
                onChange={(e) => setCoursesInput(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="flex gap-4 mt-6 pt-6 border-t border-white/5">
          <AdminBtn onClick={handleSave} disabled={isSubmitting}>
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : editId ? (
              <Check size={18} />
            ) : (
              <Plus size={18} />
            )}
            {editId ? "Simpan Perubahan Pendidikan" : "Publikasikan Pendidikan"}
          </AdminBtn>

          {editId && (
            <AdminBtn variant="secondary" onClick={resetForm}>
              <X size={18} /> Batal
            </AdminBtn>
          )}
        </div>
      </AdminCard>

      {/* ── Toolbar & Sort Bar (Adopsi Soematra Kost) ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h3 className="text-white font-black uppercase tracking-widest text-sm">
          {items.length} Riwayat Pendidikan
        </h3>

        <div className="flex items-center gap-3">
          <AdminSortDropdown
            options={SORT_OPTIONS}
            sortBy={sortBy}
            onSortByChange={setSortBy}
            sortOrder={sortOrder}
            onSortOrderChange={setSortOrder}
          />
        </div>
      </div>

      {/* ── Daftar Riwayat Pendidikan ── */}
      {sortedItems.length === 0 ? (
        <AdminEmptyState
          icon={GraduationCap}
          title="Belum Ada Riwayat Pendidikan"
          description="Tambahkan riwayat studi perguruan tinggi atau sertifikasi teknisi pendidikan melalui form di atas."
        />
      ) : (
        <div className="space-y-4">
          {sortedItems.map((item) => (
            <div
              key={item.id}
              className="p-6 rounded-3xl bg-slate-900/40 border border-white/5 hover:border-blue-500/30 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
            >
              <div className="flex items-start gap-4 min-w-0 flex-1">
                <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 p-2 shrink-0 flex items-center justify-center overflow-hidden">
                  {item.logo ? (
                    <img
                      src={getSafeImageUrl(item.logo)}
                      alt={item.institution}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <GraduationCap size={24} className="text-blue-400" />
                  )}
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-bold text-white text-base truncate">
                      {item.institution}
                    </h4>
                    {item.gpa && (
                      <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        IPK: {item.gpa}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-blue-400">
                    {item.degree}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {item.period} - {item.details?.length || 0} poin pencapaian - {item.courses?.length || 0} mata kuliah
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                <button
                  type="button"
                  onClick={() => handleEdit(item)}
                  className="p-2.5 rounded-xl bg-white/5 hover:bg-blue-600/20 text-slate-400 hover:text-blue-400 border border-white/5 transition-all cursor-pointer"
                  title="Edit Data"
                >
                  <Edit2 size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id!)}
                  className="p-2.5 rounded-xl bg-white/5 hover:bg-red-600/20 text-slate-400 hover:text-red-400 border border-white/5 transition-all cursor-pointer"
                  title="Hapus Data"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Confirmation Modal */}
      <AdminConfirmModal
        isOpen={confirmModal?.isOpen || false}
        title={confirmModal?.title || ""}
        message={confirmModal?.message || ""}
        onConfirm={confirmModal?.onConfirm || (() => {})}
        onCancel={() => setConfirmModal(null)}
      />
    </div>
  );
}
