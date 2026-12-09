import React, { useEffect, useState } from "react";
import {
  BookOpen,
  Edit2,
  Trash2,
  Save,
  X,
  ArrowUp,
  ArrowDown,
  Award,
  MapPin,
  GraduationCap,
} from "lucide-react";
import {
  AdminCard,
  AdminFieldLabel,
  AdminInput,
  AdminBtn,
  AdminTextArea,
  ImageUpload,
  AdminConfirmModal,
  AdminEmptyState,
} from "../AdminSharedUI";
import {
  DEFAULT_EDUCATION_DESK,
  EducationDeskEntry,
  SiteSettings,
} from "@/src/types/siteSettings";
import { siteSettingsApi } from "@/src/lib/api/siteSettings";
import { getSafeImageUrl } from "@/src/lib/imageHelper";
import { toast } from "sonner";

const PRESET_BOOKS = [
  {
    label: "Rapor MIN 1",
    url: "/assets/creative-ledger/education/min1-rapor.webp?v=2",
    style: "book" as const,
  },
  {
    label: "Rapor MTsN 1",
    url: "/assets/creative-ledger/education/mtsn1-rapor.webp?v=2",
    style: "book" as const,
  },
  {
    label: "Rapor MAN 3",
    url: "/assets/creative-ledger/education/man3-rapor.webp?v=2",
    style: "book" as const,
  },
  {
    label: "Ijazah UIN",
    url: "/assets/creative-ledger/education/uin-ijazah.webp?v=2",
    style: "diploma" as const,
  },
];

interface FormState {
  levelId: string;
  levelEn: string;
  institution: string;
  location: string;
  period: string;
  majorId: string;
  majorEn: string;
  badge: string;
  focusId: string;
  focusEn: string;
  logo: string;
  image: string;
  bookStyle: "book" | "diploma";
  detailsId: string;
  detailsEn: string;
  coursesId: string;
  coursesEn: string;
}

const EMPTY_FORM: FormState = {
  levelId: "",
  levelEn: "",
  institution: "",
  location: "",
  period: "",
  majorId: "",
  majorEn: "",
  badge: "",
  focusId: "",
  focusEn: "",
  logo: "",
  image: PRESET_BOOKS[0].url,
  bookStyle: "book",
  detailsId: "",
  detailsEn: "",
  coursesId: "",
  coursesEn: "",
};

const parseLines = (raw: string): string[] =>
  raw
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

export default function EducationDeskManager() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [items, setItems] = useState<EducationDeskEntry[]>(DEFAULT_EDUCATION_DESK);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const s = await siteSettingsApi.get();
      setSettings(s);
      const list = s.landing_content.education_desk;
      setItems(list && list.length > 0 ? list : DEFAULT_EDUCATION_DESK);
    } catch {
      toast.error("Gagal memuat data Pendidikan Saya.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const persistList = async (nextList: EducationDeskEntry[], successMsg: string) => {
    setIsSaving(true);
    try {
      const base = settings ?? (await siteSettingsApi.get());
      const updated = await siteSettingsApi.update({
        ...base,
        landing_content: {
          ...base.landing_content,
          education_desk: nextList,
        },
      });
      setSettings(updated);
      setItems(updated.landing_content.education_desk ?? nextList);
      toast.success(successMsg);
    } catch (err: any) {
      toast.error(err?.message || "Gagal menyimpan data Pendidikan Saya.");
    } finally {
      setIsSaving(false);
    }
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditId(null);
  };

  const handleEdit = (entry: EducationDeskEntry) => {
    setEditId(entry.id);
    setForm({
      levelId: entry.level.id,
      levelEn: entry.level.en,
      institution: entry.institution,
      location: entry.location,
      period: entry.period,
      majorId: entry.major?.id ?? "",
      majorEn: entry.major?.en ?? "",
      badge: entry.badge ?? "",
      focusId: entry.focus.id,
      focusEn: entry.focus.en,
      logo: entry.logo ?? "",
      image: entry.image,
      bookStyle: entry.bookStyle ?? "book",
      detailsId: entry.details.id.join("\n"),
      detailsEn: entry.details.en.join("\n"),
      coursesId: entry.courses.id.join("\n"),
      coursesEn: entry.courses.en.join("\n"),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSave = async () => {
    if (!form.institution.trim() || !form.levelId.trim() || !form.period.trim()) {
      toast.error("Jenjang Pendidikan, Nama Instansi, dan Periode wajib diisi!");
      return;
    }

    const majorId = form.majorId.trim();
    const majorEn = form.majorEn.trim() || majorId;
    const detailsId = parseLines(form.detailsId);
    const detailsEn = parseLines(form.detailsEn);
    const coursesId = parseLines(form.coursesId);
    const coursesEn = parseLines(form.coursesEn);

    const entry: EducationDeskEntry = {
      id: editId ?? `edu-desk-${Date.now()}`,
      image: form.image.trim() || PRESET_BOOKS[0].url,
      bookStyle: form.bookStyle,
      logo: form.logo.trim() || undefined,
      level: {
        id: form.levelId.trim(),
        en: form.levelEn.trim() || form.levelId.trim(),
      },
      institution: form.institution.trim(),
      location: form.location.trim(),
      period: form.period.trim(),
      drawerSub: {
        id: majorId || form.location.trim(),
        en: majorEn || form.location.trim(),
      },
      ...(majorId ? { major: { id: majorId, en: majorEn } } : {}),
      focus: {
        id: form.focusId.trim() || form.institution.trim(),
        en: form.focusEn.trim() || form.focusId.trim() || form.institution.trim(),
      },
      ...(form.badge.trim() ? { badge: form.badge.trim() } : {}),
      details: {
        id: detailsId,
        en: detailsEn.length > 0 ? detailsEn : detailsId,
      },
      courses: {
        id: coursesId,
        en: coursesEn.length > 0 ? coursesEn : coursesId,
      },
    };

    const nextList = editId
      ? items.map((it) => (it.id === editId ? entry : it))
      : [...items, entry];

    await persistList(
      nextList,
      editId
        ? "Data Pendidikan Saya berhasil diperbarui."
        : "Jenjang Pendidikan Saya baru berhasil ditambahkan.",
    );
    resetForm();
  };

  const handleDelete = (entry: EducationDeskEntry) => {
    if (items.length <= 1) {
      toast.error("Minimal harus ada 1 jenjang pendidikan di meja.");
      return;
    }
    setConfirmModal({
      isOpen: true,
      title: `Hapus ${entry.institution}?`,
      message: "Jenjang ini akan dihapus dari section Pendidikan Saya (Meja Interaktif).",
      onConfirm: async () => {
        const nextList = items.filter((it) => it.id !== entry.id);
        await persistList(nextList, "Jenjang pendidikan berhasil dihapus.");
        if (editId === entry.id) resetForm();
        setConfirmModal(null);
      },
    });
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const nextList = [...items];
    [nextList[index], nextList[target]] = [nextList[target], nextList[index]];
    await persistList(nextList, "Urutan jenjang pendidikan diperbarui.");
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Form Tambah / Edit Jenjang Section 3 */}
      <AdminCard
        title={editId ? "Edit Pendidikan Saya (Section 3)" : "Tambah Pendidikan Saya (Section 3)"}
        description="Kelola jenjang pendidikan, buku/ijazah di meja, isi laci, dan dokumen lengkap pada modal."
        icon={BookOpen}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
          <div>
            <AdminFieldLabel required>Jenjang Pendidikan (ID)</AdminFieldLabel>
            <AdminInput
              placeholder="Contoh: Sarjana (S1), Pendidikan Dasar..."
              value={form.levelId}
              onChange={(e) => setForm({ ...form, levelId: e.target.value })}
            />
          </div>

          <div>
            <AdminFieldLabel>Jenjang Pendidikan (EN)</AdminFieldLabel>
            <AdminInput
              placeholder="Contoh: Bachelor's Degree, Elementary School..."
              value={form.levelEn}
              onChange={(e) => setForm({ ...form, levelEn: e.target.value })}
            />
          </div>

          <div>
            <AdminFieldLabel required>Nama Instansi</AdminFieldLabel>
            <AdminInput
              placeholder="Contoh: UIN Sunan Kalijaga Yogyakarta"
              value={form.institution}
              onChange={(e) => setForm({ ...form, institution: e.target.value })}
            />
          </div>

          <div>
            <AdminFieldLabel required>Periode Pendidikan</AdminFieldLabel>
            <AdminInput
              placeholder="Contoh: Agu 2021 – Jun 2025"
              value={form.period}
              onChange={(e) => setForm({ ...form, period: e.target.value })}
            />
          </div>

          <div>
            <AdminFieldLabel>Lokasi Instansi</AdminFieldLabel>
            <AdminInput
              placeholder="Contoh: Sleman, DI Yogyakarta"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>

          <div>
            <AdminFieldLabel>Nilai Akhir / IPK (Opsional)</AdminFieldLabel>
            <AdminInput
              placeholder="Contoh: 3.74 / 4.00 atau 85.43 / 100"
              value={form.badge}
              onChange={(e) => setForm({ ...form, badge: e.target.value })}
            />
          </div>

          <div>
            <AdminFieldLabel>Jurusan / Program Studi (Opsional - ID)</AdminFieldLabel>
            <AdminInput
              placeholder="Kosongkan untuk SD/SMP; isi untuk SMA/Kuliah"
              value={form.majorId}
              onChange={(e) => setForm({ ...form, majorId: e.target.value })}
            />
          </div>

          <div>
            <AdminFieldLabel>Jurusan / Program Studi (Opsional - EN)</AdminFieldLabel>
            <AdminInput
              placeholder="Opsional (otomatis ikut ID jika kosong)"
              value={form.majorEn}
              onChange={(e) => setForm({ ...form, majorEn: e.target.value })}
            />
          </div>

          <div>
            <AdminFieldLabel>Fokus / Keterangan Singkat (ID)</AdminFieldLabel>
            <AdminInput
              placeholder="Contoh: Sarjana Akuntansi Syariah (Lulusan Terbaik & Tercepat)"
              value={form.focusId}
              onChange={(e) => setForm({ ...form, focusId: e.target.value })}
            />
          </div>

          <div>
            <AdminFieldLabel>Fokus / Keterangan Singkat (EN)</AdminFieldLabel>
            <AdminInput
              placeholder="Opsional (otomatis ikut ID jika kosong)"
              value={form.focusEn}
              onChange={(e) => setForm({ ...form, focusEn: e.target.value })}
            />
          </div>

          <div>
            <AdminFieldLabel>Ringkasan & Pencapaian (ID, 1 per baris)</AdminFieldLabel>
            <AdminTextArea
              rows={4}
              placeholder="Tulis poin pencapaian, satu poin per baris..."
              value={form.detailsId}
              onChange={(e) => setForm({ ...form, detailsId: e.target.value })}
            />
          </div>

          <div>
            <AdminFieldLabel>Ringkasan & Pencapaian (EN, 1 per baris)</AdminFieldLabel>
            <AdminTextArea
              rows={4}
              placeholder="Opsional (otomatis ikut ID jika kosong)..."
              value={form.detailsEn}
              onChange={(e) => setForm({ ...form, detailsEn: e.target.value })}
            />
          </div>

          <div>
            <AdminFieldLabel>Mata Kuliah / Pelajaran Utama (ID, 1 per baris)</AdminFieldLabel>
            <AdminTextArea
              rows={4}
              placeholder="Akuntansi Perpajakan&#10;Perpajakan&#10;Pengauditan"
              value={form.coursesId}
              onChange={(e) => setForm({ ...form, coursesId: e.target.value })}
            />
          </div>

          <div>
            <AdminFieldLabel>Mata Kuliah / Pelajaran Utama (EN, 1 per baris)</AdminFieldLabel>
            <AdminTextArea
              rows={4}
              placeholder="Opsional (otomatis ikut ID jika kosong)..."
              value={form.coursesEn}
              onChange={(e) => setForm({ ...form, coursesEn: e.target.value })}
            />
          </div>

          <div>
            <AdminFieldLabel>Logo Instansi</AdminFieldLabel>
            <ImageUpload
              value={form.logo}
              onChange={(url) => setForm({ ...form, logo: url })}
              label="Unggah Logo Instansi"
            />
          </div>

          <div className="space-y-2.5">
            <AdminFieldLabel>Aset Buku / Ijazah di Meja</AdminFieldLabel>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_BOOKS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      image: preset.url,
                      bookStyle: preset.style,
                    })
                  }
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    form.image === preset.url
                      ? "bg-blue-600 text-white border-blue-500"
                      : "bg-[#0d1425] text-slate-300 border-white/10 hover:border-blue-500/40"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <ImageUpload
              value={form.image}
              onChange={(url) => setForm({ ...form, image: url })}
              label="Atau Unggah Aset Buku/Ijazah Baru"
            />
            <div className="flex items-center gap-2 pt-1">
              <span className="text-xs text-slate-400">Ukuran di Meja:</span>
              {(["book", "diploma"] as const).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setForm({ ...form, bookStyle: style })}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer ${
                    form.bookStyle === style
                      ? "bg-blue-600/20 text-blue-400 border-blue-500/50"
                      : "bg-[#0d1425] text-slate-400 border-white/10"
                  }`}
                >
                  {style === "book" ? "Buku Rapor (Standar)" : "Ijazah (Lebar)"}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-white/10">
          {editId && (
            <AdminBtn variant="secondary" onClick={resetForm} disabled={isSaving}>
              <X className="w-4 h-4" />
              Batal Edit
            </AdminBtn>
          )}
          <AdminBtn variant="primary" onClick={handleSave} disabled={isSaving}>
            <Save className="w-4 h-4" />
            {editId ? "Simpan Perubahan Pendidikan" : "Simpan Pendidikan Saya"}
          </AdminBtn>
        </div>
      </AdminCard>

      {/* Daftar Jenjang Pendidikan Section 3 */}
      <AdminCard
        title={`Daftar Pendidikan Saya (${items.length})`}
        description="Urutan dari atas ke bawah menentukan urutan buku saat pengunjung menekan tombol Sebelumnya / Selanjutnya."
        icon={GraduationCap}
      >
        {isLoading ? (
          <div className="py-10 text-center text-sm text-slate-400">
            Memuat data Pendidikan Saya...
          </div>
        ) : items.length === 0 ? (
          <AdminEmptyState
            icon={BookOpen}
            title="Belum ada jenjang pendidikan"
            description="Tambahkan jenjang pendidikan pertama menggunakan form di atas."
          />
        ) : (
          <div className="space-y-3">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#0d1425]/80 border border-white/10 hover:border-blue-500/30 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="size-14 rounded-lg bg-[#050914] border border-white/10 p-1.5 shrink-0 flex items-center justify-center overflow-hidden">
                    <img
                      src={getSafeImageUrl(item.image)}
                      alt={item.institution}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-blue-400">
                        {item.level.id}
                      </span>
                      <span className="text-xs text-slate-400">• {item.period}</span>
                      {item.badge && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                          <Award className="w-3 h-3" />
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm sm:text-base font-bold text-white truncate">
                      {item.institution}
                    </h4>
                    <div className="flex items-center gap-3 text-xs text-slate-400 flex-wrap">
                      {item.major?.id && <span>{item.major.id}</span>}
                      {item.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-blue-400" />
                          {item.location}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    disabled={idx === 0 || isSaving}
                    onClick={() => handleMove(idx, -1)}
                    title="Geser ke atas"
                    className="p-2 rounded-lg bg-white/5 text-slate-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1 || isSaving}
                    onClick={() => handleMove(idx, 1)}
                    title="Geser ke bawah"
                    className="p-2 rounded-lg bg-white/5 text-slate-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    title="Edit"
                    className="p-2 rounded-lg bg-blue-500/15 text-blue-400 hover:bg-blue-500/25 cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    title="Hapus"
                    className="p-2 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </AdminCard>

      {confirmModal && (
        <AdminConfirmModal
          isOpen={confirmModal.isOpen}
          title={confirmModal.title}
          message={confirmModal.message}
          onConfirm={confirmModal.onConfirm}
          onCancel={() => setConfirmModal(null)}
        />
      )}
    </div>
  );
}
