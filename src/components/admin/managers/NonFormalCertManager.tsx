import React, { useEffect, useState } from "react";
import {
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  AdminCard,
  AdminConfirmModal,
  AdminFieldLabel,
  AdminInput,
  ImageUpload,
} from "../AdminSharedUI";

function FormField({
  label,
  value,
  onChange,
  placeholder,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div>
      <AdminFieldLabel>{label}</AdminFieldLabel>
      <AdminInput
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
      />
    </div>
  );
}
import { siteSettingsApi } from "@/src/lib/api/siteSettings";
import {
  DEFAULT_NON_FORMAL_CERTS,
  DEFAULT_NON_FORMAL_PROMPT_TEMPLATE,
  NonFormalCertEntry,
  SiteSettings,
} from "@/src/types/siteSettings";

interface FormState {
  id: string;
  categoryId: string;
  categoryEn: string;
  titleId: string;
  titleEn: string;
  issuer: string;
  fieldId: string;
  fieldEn: string;
  date: string;
  location: string;
  credentialNo: string;
  detailsId: string;
  detailsEn: string;
  competenciesId: string;
  competenciesEn: string;
  shelfImage: string;
  fullImage: string;
  stackedLeft: string;
  stackedTop: string;
  stackedWidth: string;
  stackedZ: number;
  spreadLeft: string;
  spreadTop: string;
  spreadWidth: string;
  spreadZ: number;
}

const EMPTY_FORM: FormState = {
  id: "",
  categoryId: "Sertifikasi & Pelatihan",
  categoryEn: "Certification & Training",
  titleId: "",
  titleEn: "",
  issuer: "",
  fieldId: "",
  fieldEn: "",
  date: "",
  location: "",
  credentialNo: "",
  detailsId: "",
  detailsEn: "",
  competenciesId: "",
  competenciesEn: "",
  shelfImage: "/assets/creative-ledger/certificates/cert-bnsp.webp",
  fullImage: "/assets/creative-ledger/certificates/cert-bnsp-full.webp",
  stackedLeft: "22%",
  stackedTop: "10%",
  stackedWidth: "12%",
  stackedZ: 30,
  spreadLeft: "55%",
  spreadTop: "10%",
  spreadWidth: "13.5%",
  spreadZ: 30,
};

const linesToArray = (text: string): string[] =>
  text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

const commaToArray = (text: string): string[] =>
  text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export default function NonFormalCertManager() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [items, setItems] = useState<NonFormalCertEntry[]>(
    DEFAULT_NON_FORMAL_CERTS,
  );
  const [promptTemplate, setPromptTemplate] = useState<string>(
    DEFAULT_NON_FORMAL_PROMPT_TEMPLATE,
  );
  const [copiedPrompt, setCopiedPrompt] = useState(false);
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
      const list = s.landing_content.non_formal_certs;
      setItems(list && list.length > 0 ? list : DEFAULT_NON_FORMAL_CERTS);
      setPromptTemplate(
        s.landing_content.non_formal_prompt_template ||
          DEFAULT_NON_FORMAL_PROMPT_TEMPLATE,
      );
    } catch {
      toast.error("Gagal memuat data Pendidikan Non-Formal.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const persistUpdate = async (
    patch: Partial<{
      non_formal_certs: NonFormalCertEntry[];
      non_formal_prompt_template: string;
    }>,
    successMsg: string,
  ) => {
    setIsSaving(true);
    try {
      const base = settings ?? (await siteSettingsApi.get());
      const updated = await siteSettingsApi.update({
        ...base,
        landing_content: {
          ...base.landing_content,
          ...patch,
        },
      });
      setSettings(updated);
      if (updated.landing_content.non_formal_certs) {
        setItems(updated.landing_content.non_formal_certs);
      }
      if (updated.landing_content.non_formal_prompt_template) {
        setPromptTemplate(updated.landing_content.non_formal_prompt_template);
      }
      toast.success(successMsg);
    } catch (err: any) {
      toast.error(err?.message || "Gagal menyimpan data Pendidikan Non-Formal.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(promptTemplate);
      setCopiedPrompt(true);
      toast.success("Template prompt berhasil disalin ke clipboard.");
      window.setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      toast.error("Gagal menyalin ke clipboard.");
    }
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditId(null);
  };

  const handleEdit = (entry: NonFormalCertEntry) => {
    setEditId(entry.id);
    setForm({
      id: entry.id,
      categoryId: entry.category.id,
      categoryEn: entry.category.en,
      titleId: entry.title.id,
      titleEn: entry.title.en,
      issuer: entry.issuer,
      fieldId: entry.field.id,
      fieldEn: entry.field.en,
      date: entry.date,
      location: entry.location,
      credentialNo: entry.credentialNo,
      detailsId: entry.details.id.join("\n"),
      detailsEn: entry.details.en.join("\n"),
      competenciesId: entry.competencies.id.join(", "),
      competenciesEn: entry.competencies.en.join(", "),
      shelfImage: entry.shelfImage,
      fullImage: entry.fullImage,
      stackedLeft: entry.stackedPos.left,
      stackedTop: entry.stackedPos.top,
      stackedWidth: entry.stackedPos.width,
      stackedZ: entry.stackedPos.zIndex,
      spreadLeft: entry.spreadPos.left,
      spreadTop: entry.spreadPos.top,
      spreadWidth: entry.spreadPos.width,
      spreadZ: entry.spreadPos.zIndex,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titleId.trim() || !form.issuer.trim()) {
      toast.error("Judul sertifikat (ID) dan penerbit wajib diisi.");
      return;
    }

    const entryId =
      editId ??
      (form.id.trim() ||
        `cert-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`);

    const entry: NonFormalCertEntry = {
      id: entryId,
      category: {
        id: form.categoryId.trim() || "Sertifikasi & Pelatihan",
        en: form.categoryEn.trim() || form.categoryId.trim() || "Certification",
      },
      title: {
        id: form.titleId.trim(),
        en: form.titleEn.trim() || form.titleId.trim(),
      },
      issuer: form.issuer.trim(),
      field: {
        id: form.fieldId.trim() || "-",
        en: form.fieldEn.trim() || form.fieldId.trim() || "-",
      },
      date: form.date.trim(),
      location: form.location.trim(),
      credentialNo: form.credentialNo.trim(),
      details: {
        id: linesToArray(form.detailsId),
        en:
          linesToArray(form.detailsEn).length > 0
            ? linesToArray(form.detailsEn)
            : linesToArray(form.detailsId),
      },
      competencies: {
        id: commaToArray(form.competenciesId),
        en:
          commaToArray(form.competenciesEn).length > 0
            ? commaToArray(form.competenciesEn)
            : commaToArray(form.competenciesId),
      },
      shelfImage:
        form.shelfImage.trim() ||
        "/assets/creative-ledger/certificates/cert-bnsp.webp",
      fullImage:
        form.fullImage.trim() ||
        form.shelfImage.trim() ||
        "/assets/creative-ledger/certificates/cert-bnsp-full.webp",
      stackedPos: {
        left: form.stackedLeft.trim() || "22%",
        top: form.stackedTop.trim() || "10%",
        width: form.stackedWidth.trim() || "12%",
        zIndex: Number(form.stackedZ) || 28,
      },
      spreadPos: {
        left: form.spreadLeft.trim() || "55%",
        top: form.spreadTop.trim() || "10%",
        width: form.spreadWidth.trim() || "13.5%",
        zIndex: Number(form.spreadZ) || 28,
      },
    };

    const nextList = editId
      ? items.map((it) => (it.id === editId ? entry : it))
      : [...items, entry];

    await persistUpdate(
      { non_formal_certs: nextList },
      editId
        ? "Sertifikat non-formal berhasil diperbarui."
        : "Sertifikat non-formal baru berhasil ditambahkan.",
    );
    resetForm();
  };

  const handleDelete = (entry: NonFormalCertEntry) => {
    setConfirmModal({
      isOpen: true,
      title: "Hapus Sertifikat",
      message: `Hapus "${entry.title.id}" dari galeri sertifikat rak meja?`,
      onConfirm: async () => {
        setConfirmModal(null);
        const nextList = items.filter((it) => it.id !== entry.id);
        await persistUpdate(
          { non_formal_certs: nextList },
          "Sertifikat berhasil dihapus.",
        );
        if (editId === entry.id) resetForm();
      },
    });
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const nextList = [...items];
    const [moved] = nextList.splice(index, 1);
    nextList.splice(target, 0, moved);
    await persistUpdate(
      { non_formal_certs: nextList },
      "Urutan sertifikat diperbarui.",
    );
  };

  const handleResetDefaults = () => {
    setConfirmModal({
      isOpen: true,
      title: "Reset ke Data Default",
      message:
        "Kembalikan seluruh daftar sertifikat non-formal & template prompt ke bawaan awal?",
      onConfirm: async () => {
        setConfirmModal(null);
        await persistUpdate(
          {
            non_formal_certs: DEFAULT_NON_FORMAL_CERTS,
            non_formal_prompt_template: DEFAULT_NON_FORMAL_PROMPT_TEMPLATE,
          },
          "Data Pendidikan Non-Formal dikembalikan ke default.",
        );
        resetForm();
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* ── Field Khusus: Template Prompt AI Asset Generator ── */}
      <AdminCard
        title="Template Prompt Generator Aset (Mood, Style & Angle Konsisten)"
        description="Gunakan template prompt ini saat men-generate aset sertifikat/dokumen baru agar warna, ketebalan outline, mood cel-shaded 2D, dan sudut perspektif rak meja tetap 100% konsisten."
        icon={Sparkles}
      >
        <div className="space-y-3">
          <textarea
            rows={4}
            value={promptTemplate}
            onChange={(e) => setPromptTemplate(e.target.value)}
            placeholder="Masukkan template prompt..."
            className="w-full rounded-xl bg-[#070b15] border border-white/10 px-4 py-3 text-xs sm:text-sm font-mono text-slate-200 leading-relaxed focus:outline-none focus:border-blue-500/60"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-slate-400">
              Tips: Lampirkan gambar trapesium referensi + gambar dokumen asli saat generate, lalu ganti{" "}
              <code className="text-blue-400">[NAMA DOKUMEN / SERTIFIKAT]</code>.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                {copiedPrompt ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedPrompt ? "Tersalin!" : "Salin Prompt"}
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() =>
                  persistUpdate(
                    { non_formal_prompt_template: promptTemplate },
                    "Template prompt berhasil disimpan.",
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-slate-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                Simpan Template
              </button>
              <button
                type="button"
                onClick={() =>
                  setPromptTemplate(DEFAULT_NON_FORMAL_PROMPT_TEMPLATE)
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-slate-200 text-xs transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Default
              </button>
            </div>
          </div>
        </div>
      </AdminCard>

      {/* ── Form Tambah / Edit Sertifikat Non-Formal ── */}
      <AdminCard
        title={
          editId
            ? "Edit Sertifikat Non-Formal"
            : "Tambah Sertifikat Non-Formal"
        }
        description="Kelola sertifikat yang tampil di galeri buku rak atas meja beserta detail informasinya di modal sebelah kanan."
        icon={Award}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Kategori Sertifikasi (ID)"
              value={form.categoryId}
              onChange={(v) => setForm({ ...form, categoryId: v })}
              placeholder="Sertifikasi Kompetensi Nasional"
            />
            <FormField
              label="Certification Category (EN)"
              value={form.categoryEn}
              onChange={(v) => setForm({ ...form, categoryEn: v })}
              placeholder="National Competency Certification"
            />
            <FormField
              label="Judul Sertifikat (ID)"
              value={form.titleId}
              onChange={(v) => setForm({ ...form, titleId: v })}
              placeholder="Sertifikat Kompetensi Teknisi Akuntansi"
              required
            />
            <FormField
              label="Certificate Title (EN)"
              value={form.titleEn}
              onChange={(v) => setForm({ ...form, titleEn: v })}
              placeholder="Certificate of Competence"
            />
            <FormField
              label="Instansi / Penerbit"
              value={form.issuer}
              onChange={(v) => setForm({ ...form, issuer: v })}
              placeholder="Badan Nasional Sertifikasi Profesi (BNSP)"
              required
            />
            <FormField
              label="Nomor Kredensial"
              value={form.credentialNo}
              onChange={(v) => setForm({ ...form, credentialNo: v })}
              placeholder="0000.N69.0.3..."
            />
            <FormField
              label="Bidang / Program (ID)"
              value={form.fieldId}
              onChange={(v) => setForm({ ...form, fieldId: v })}
              placeholder="Menyusun Laporan Keuangan"
            />
            <FormField
              label="Field / Program (EN)"
              value={form.fieldEn}
              onChange={(v) => setForm({ ...form, fieldEn: v })}
              placeholder="Preparing Financial Statements"
            />
            <FormField
              label="Tanggal Terbit"
              value={form.date}
              onChange={(v) => setForm({ ...form, date: v })}
              placeholder="Jul 2026"
            />
            <FormField
              label="Lokasi / Platform"
              value={form.location}
              onChange={(v) => setForm({ ...form, location: v })}
              placeholder="Surakarta, Jawa Tengah / Coursera"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <AdminFieldLabel>
                Aset Perspektif di Rak & Buku (shelfImage)
              </AdminFieldLabel>
              <ImageUpload
                label="Unggah Aset Perspektif"
                value={form.shelfImage}
                onChange={(url) => setForm({ ...form, shelfImage: url })}
              />
            </div>
            <div>
              <AdminFieldLabel>
                Aset Datar Resolusi Penuh di Modal (fullImage)
              </AdminFieldLabel>
              <ImageUpload
                label="Unggah Aset Modal"
                value={form.fullImage}
                onChange={(url) => setForm({ ...form, fullImage: url })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Ringkasan & Pencapaian (ID — 1 poin per baris)
              </label>
              <textarea
                rows={4}
                value={form.detailsId}
                onChange={(e) => setForm({ ...form, detailsId: e.target.value })}
                placeholder="Poin pencapaian pertama&#10;Poin pencapaian kedua"
                className="w-full rounded-xl bg-[#070b15] border border-white/10 px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500/60"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Highlights & Achievements (EN — 1 bullet per line)
              </label>
              <textarea
                rows={4}
                value={form.detailsEn}
                onChange={(e) => setForm({ ...form, detailsEn: e.target.value })}
                placeholder="First highlight&#10;Second highlight"
                className="w-full rounded-xl bg-[#070b15] border border-white/10 px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500/60"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Materi & Kompetensi Utama (ID — pisahkan koma)"
              value={form.competenciesId}
              onChange={(v) => setForm({ ...form, competenciesId: v })}
              placeholder="Siklus Akuntansi, Jurnal, Rekonsiliasi Bank"
            />
            <FormField
              label="Key Competencies (EN — comma-separated)"
              value={form.competenciesEn}
              onChange={(v) => setForm({ ...form, competenciesEn: v })}
              placeholder="Accounting Cycle, Journal, Bank Reconciliation"
            />
          </div>

          {/* Koordinat Rak & Buku */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-3">
            <p className="text-xs font-semibold text-slate-300">
              Koordinat di Buku Terbuka & Rak Atas Meja (%)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <FormField
                label="Stacked Left"
                value={form.stackedLeft}
                onChange={(v) => setForm({ ...form, stackedLeft: v })}
              />
              <FormField
                label="Stacked Top"
                value={form.stackedTop}
                onChange={(v) => setForm({ ...form, stackedTop: v })}
              />
              <FormField
                label="Stacked Width"
                value={form.stackedWidth}
                onChange={(v) => setForm({ ...form, stackedWidth: v })}
              />
              <FormField
                label="Stacked z-index"
                value={String(form.stackedZ)}
                onChange={(v) =>
                  setForm({ ...form, stackedZ: Number(v) || 28 })
                }
              />
              <FormField
                label="Spread Left"
                value={form.spreadLeft}
                onChange={(v) => setForm({ ...form, spreadLeft: v })}
              />
              <FormField
                label="Spread Top"
                value={form.spreadTop}
                onChange={(v) => setForm({ ...form, spreadTop: v })}
              />
              <FormField
                label="Spread Width"
                value={form.spreadWidth}
                onChange={(v) => setForm({ ...form, spreadWidth: v })}
              />
              <FormField
                label="Spread z-index"
                value={String(form.spreadZ)}
                onChange={(v) =>
                  setForm({ ...form, spreadZ: Number(v) || 28 })
                }
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {editId ? (
                <Save className="w-4 h-4" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              {isSaving
                ? "Menyimpan..."
                : editId
                  ? "Simpan Perubahan"
                  : "Tambah Sertifikat"}
            </button>
            {editId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                Batal Edit
              </button>
            )}
          </div>
        </form>
      </AdminCard>

      {/* ── Daftar Sertifikat Non-Formal ── */}
      <AdminCard
        title={`Daftar Sertifikat Non-Formal (${items.length})`}
        description="Atur urutan, edit detail, atau hapus sertifikat yang tampil di galeri rak meja."
        icon={Award}
      >
        <div className="flex justify-end mb-3">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-300 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Default
          </button>
        </div>
        {isLoading ? (
          <p className="text-xs text-slate-400 py-4">Memuat data...</p>
        ) : (
          <div className="space-y-3">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-3.5"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={item.fullImage || item.shelfImage}
                    alt={item.title.id}
                    className="w-16 h-12 object-contain rounded-lg bg-black/40 border border-white/10 p-1 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-400 truncate">
                      {item.issuer} • {item.date}
                    </p>
                    <h4 className="text-sm font-bold text-white truncate">
                      {item.title.id}
                    </h4>
                    <p className="text-[11px] font-mono text-slate-400 truncate">
                      {item.credentialNo}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0 || isSaving}
                    onClick={() => handleMove(idx, -1)}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 disabled:opacity-30 cursor-pointer"
                    title="Pindah ke atas"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1 || isSaving}
                    onClick={() => handleMove(idx, 1)}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 disabled:opacity-30 cursor-pointer"
                    title="Pindah ke bawah"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    className="p-2 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 text-blue-400 cursor-pointer"
                    title="Edit"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="p-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 cursor-pointer"
                    title="Hapus"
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
