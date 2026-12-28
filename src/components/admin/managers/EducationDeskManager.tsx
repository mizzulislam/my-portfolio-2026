import { AdminDraftActions, translateDraftFields } from "../AdminDraftActions";
import { AdminDraftPreview } from "../AdminDraftPreview";
import { BilingualInput } from "../AdminBilingualInput";
import { Button } from "@/src/components/ui/button";
import { Field, FieldLabel } from "@/src/components/ui/field";
import React, { useEffect, useState } from "react";
import {
  BookOpen,
  Edit2,
  Trash2,
  Save,
  Award,
  MapPin,
} from "lucide-react";
import {
  AdminCard,
  AdminInput,
  AdminBtn,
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
import { AssetImage } from "@/src/components/ui/creative-ledger/AssetImage";
import { toast } from "sonner";
import { localizedEducationPeriod, newestEducationFirst } from "@/src/features/education/educationPeriod";
import { AdminListSearch, matchesListSearch } from "../AdminListControls";
import { EducationPeriodField } from "./EducationPeriodField";
import { EducationDeskPreviewScene } from "./EducationDeskPreviewScene";

interface FormState {
  levelId: string;
  levelEn: string;
  institution: string;
  institutionEn: string;
  location: string;
  locationEn: string;
  period: string;
  majorId: string;
  majorEn: string;
  badge: string;
  focusId: string;
  focusEn: string;
  logo: string;
  image: string;
  detailsId: string;
  detailsEn: string;
  coursesId: string;
  coursesEn: string;
}

const EMPTY_FORM: FormState = {
  levelId: "",
  levelEn: "",
  institution: "",
  institutionEn: "",
  location: "",
  locationEn: "",
  period: "",
  majorId: "",
  majorEn: "",
  badge: "",
  focusId: "",
  focusEn: "",
  logo: "",
  image: "",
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
  const [searchQuery, setSearchQuery] = useState("");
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
      setItems(list ?? DEFAULT_EDUCATION_DESK);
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
      institutionEn: entry.institutionEn ?? "",
      location: entry.location,
      locationEn: entry.locationEn ?? "",
      period: entry.period,
      majorId: entry.major?.id ?? "",
      majorEn: entry.major?.en ?? "",
      badge: entry.badge ?? "",
      focusId: entry.focus.id,
      focusEn: entry.focus.en,
      logo: entry.logo ?? "",
      image: entry.image,
      detailsId: entry.details.id.join("\n"),
      detailsEn: entry.details.en.join("\n"),
      coursesId: entry.courses.id.join("\n"),
      coursesEn: entry.courses.en.join("\n"),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const period = form.period;
  const bookStyle = items.find((item) => item.id === editId)?.bookStyle ?? "book";
  const handleSave = async () => {
    if (!form.institution.trim() || !form.levelId.trim() || !period.trim()) {
      toast.error("Jenjang Pendidikan, Nama Instansi, dan Periode wajib diisi!");
      return;
    }
    if (!form.image.trim()) {
      toast.error("Unggah gambar buku atau ijazah terlebih dahulu.");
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
      image: form.image.trim(),
      bookStyle,
      logo: form.logo.trim() || undefined,
      level: {
        id: form.levelId.trim(),
        en: form.levelEn.trim() || form.levelId.trim(),
      },
      institution: form.institution.trim(),
      institutionEn: form.institutionEn.trim(),
      location: form.location.trim(),
      locationEn: form.locationEn.trim(),
      period: period.trim(),
      drawerSub: {
        id: majorId || form.location.trim(),
        en: majorEn || form.locationEn.trim() || form.location.trim(),
      },
      ...(majorId ? { major: { id: majorId, en: majorEn } } : {}),
      focus: {
        id: form.focusId.trim() || form.institution.trim(),
        en: form.focusEn.trim() || form.focusId.trim() || form.institutionEn.trim() || form.institution.trim(),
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

  const query = searchQuery.trim().toLocaleLowerCase();
  const visibleItems = newestEducationFirst(items.filter((item) => !query || matchesListSearch(
    query, item.institution, item.institutionEn, item.level.id, item.level.en, item.location, item.locationEn, item.major?.id, item.major?.en, item.period,
  )));

  return (
    <div className="flex flex-col gap-6">
      {/* Form Tambah / Edit Jenjang Section 3 */}
      <AdminCard
        title="Section 3 — Pendidikan Formal"
        compactHeader
        bilingual
        actions={<AdminDraftActions
            onTranslate={translateDraftFields(form, setForm, [["levelId", "levelEn"], ["institution", "institutionEn"], ["location", "locationEn"], ["majorId", "majorEn"], ["focusId", "focusEn"], ["detailsId", "detailsEn"], ["coursesId", "coursesEn"]])}
            onReset={resetForm}
            disabled={isSaving}
          />}
        preview={
          <AdminDraftPreview bilingual fill controls={
            <div className="grid gap-3 sm:grid-cols-2 [&>div]:mb-0">
              <ImageUpload
                value={form.image}
                onChange={(url) => setForm((current) => ({ ...current, image: url }))}
                label="Unggah Media Buku / Ijazah"
                previewClassName="h-[3.875rem]"
              />
              <ImageUpload
                value={form.logo}
                onChange={(url) => setForm((current) => ({ ...current, logo: url }))}
                label="Unggah Logo / Media Instansi"
                previewClassName="h-[3.875rem]"
              />
            </div>
          }>
            {(lang) => {
              const institution = (lang === "en" && form.institutionEn.trim()) || form.institution.trim();
              const location = (lang === "en" && form.locationEn.trim()) || form.location.trim();
              const level = (lang === "en" && form.levelEn.trim()) || form.levelId.trim();
              const major = (lang === "en" && form.majorEn.trim()) || form.majorId.trim();
              const details = [localizedEducationPeriod(period, lang), major, location, form.badge.trim()].filter(Boolean);
              const hasDetails = institution || level || form.logo || details.length > 0;
              return (
                <>
                  <EducationDeskPreviewScene image={getSafeImageUrl(form.image)} institution={institution} language={lang} bookStyle={bookStyle} />
                  {hasDetails && (
                    <div className="flex min-w-0 items-center gap-3 border-t border-border p-3">
                      {form.logo && <AssetImage src={getSafeImageUrl(form.logo)} alt="Logo instansi" className="size-9 shrink-0 rounded-md bg-background object-contain p-0.5" />}
                      <div className="min-w-0 space-y-1 break-words">
                        {level && <p className="text-xs font-medium text-primary">{level}</p>}
                        {institution && <h5 className="text-base font-semibold">{institution}</h5>}
                        {details.length > 0 && <p className="text-xs text-muted-foreground">{details.join(" · ")}</p>}
                      </div>
                    </div>
                  )}
                </>
              );
            }}
          </AdminDraftPreview>
        }
        footer={<>
          <AdminBtn variant="primary" onClick={handleSave} disabled={isSaving}>
            <Save className="w-4 h-4" />
            {editId ? "Simpan Perubahan Pendidikan" : "Simpan Pendidikan Saya"}
          </AdminBtn>
        </>}
      >
        {editId && <p role="status" className="sr-only">Sedang mengedit jenjang pendidikan</p>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <BilingualInput
            id="education-level"
            label="Jenjang Pendidikan"
            required
            value={{ id: form.levelId, en: form.levelEn }}
            onChange={({ id, en }) => setForm({ ...form, levelId: id, levelEn: en })}
            placeholder={{ id: "Contoh: Sarjana (S1)", en: "Example: Bachelor's degree" }}
          />

          <BilingualInput
            id="education-institution"
            label="Nama Instansi"
            required
            value={{ id: form.institution, en: form.institutionEn }}
            onChange={({ id, en }) => setForm({ ...form, institution: id, institutionEn: en })}
            placeholder={{ id: "Contoh: UIN Sunan Kalijaga", en: "Mengikuti ID jika kosong" }}
          />

          <BilingualInput
            id="education-location"
            label="Lokasi Instansi"
            value={{ id: form.location, en: form.locationEn }}
            onChange={({ id, en }) => setForm({ ...form, location: id, locationEn: en })}
            placeholder={{ id: "Contoh: Sleman, DI Yogyakarta", en: "Mengikuti ID jika kosong" }}
          />

          <EducationPeriodField value={period} onChange={(value) => setForm({ ...form, period: value })} />

          <Field>
            <FieldLabel htmlFor="education-grade">Nilai Akhir / IPK (Opsional)</FieldLabel>
            <AdminInput
              id="education-grade"
              placeholder="Contoh: 3.74 / 4.00 atau 85.43 / 100"
              value={form.badge}
              onChange={(e) => setForm({ ...form, badge: e.target.value })}
            />
          </Field>

          <BilingualInput
            id="education-major"
            label="Jurusan / Program Studi (Opsional)"
            value={{ id: form.majorId, en: form.majorEn }}
            onChange={({ id, en }) => setForm({ ...form, majorId: id, majorEn: en })}
            placeholder={{ id: "Kosongkan untuk SD/SMP", en: "Mengikuti ID jika kosong" }}
          />

          <BilingualInput
            id="education-focus"
            className="sm:col-span-2"
            label="Fokus / Keterangan Singkat"
            value={{ id: form.focusId, en: form.focusEn }}
            onChange={({ id, en }) => setForm({ ...form, focusId: id, focusEn: en })}
            placeholder={{ id: "Contoh: Lulusan Terbaik", en: "Mengikuti ID jika kosong" }}
          />

        </div>

        <div className="mt-4 grid gap-4">
          <BilingualInput
            id="education-details"
            label="Ringkasan & Pencapaian (satu poin per baris)"
            value={{ id: form.detailsId, en: form.detailsEn }}
            onChange={({ id, en }) => setForm({ ...form, detailsId: id, detailsEn: en })}
            placeholder={{ id: "Tulis poin pencapaian", en: "Mengikuti ID jika kosong" }}
            multiline
            rows={4}
          />

          <BilingualInput
            id="education-courses"
            label="Mata Kuliah / Pelajaran Utama (satu per baris)"
            value={{ id: form.coursesId, en: form.coursesEn }}
            onChange={({ id, en }) => setForm({ ...form, coursesId: id, coursesEn: en })}
            placeholder={{ id: "Akuntansi Perpajakan\nPerpajakan\nPengauditan", en: "Mengikuti ID jika kosong" }}
            multiline
            rows={4}
          />
        </div>
      </AdminCard>

      {/* Daftar Jenjang Pendidikan Section 3 */}
      <AdminCard
        title={`Daftar Pendidikan Formal (${visibleItems.length})`}
        compactHeader
        actions={<AdminListSearch label="Cari pendidikan formal" placeholder="Cari instansi, jenjang, atau jurusan…" value={searchQuery} onChange={setSearchQuery} className="sm:w-64 sm:flex-none" />}
      >
        {items.length > 1 && (
          <p className="mb-4 text-xs text-muted-foreground">
            Diurutkan dari periode selesai terbaru ke terlama.
          </p>
        )}
        {isLoading ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            Memuat data Pendidikan Saya...
          </div>
        ) : visibleItems.length === 0 ? (
          <AdminEmptyState
            icon={BookOpen}
            title={items.length ? "Pendidikan tidak ditemukan" : "Belum ada jenjang pendidikan"}
            description={items.length ? "Coba kata kunci lain." : "Tambahkan jenjang pendidikan melalui formulir di atas."}
          />
        ) : (
          <ol className="space-y-2.5">
            {visibleItems.map((item) => (
              <li
                key={item.id}
                className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 rounded-xl border p-3 transition-colors sm:px-4 lg:grid-cols-[minmax(0,1fr)_minmax(11rem,14rem)_auto] lg:gap-x-5 ${
                  editId === item.id ? "border-primary/50 bg-primary/5" : "border-border bg-muted/20 hover:border-primary/25 hover:bg-muted/40"
                }`}
              >
                <div className="col-span-2 flex min-w-0 items-center gap-3 sm:gap-4 lg:col-span-1 lg:self-start">
                  <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-background p-1.5 sm:size-14">
                    <AssetImage
                      src={getSafeImageUrl(item.image)}
                      alt=""
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="break-words text-[11px] font-semibold uppercase leading-4 tracking-wide text-primary lg:truncate" title={item.level.id}>{item.level.id}</div>
                    <h4 className="break-words text-sm font-semibold leading-snug text-foreground sm:text-base lg:truncate" title={item.institution}>
                      {item.institution}
                    </h4>
                    <div className="flex flex-wrap items-center gap-3 text-xs leading-4 text-muted-foreground">
                      {item.major?.id && <span>{item.major.id}</span>}
                      {item.location && (
                        <span className="inline-flex min-w-0 items-center gap-1">
                          <MapPin aria-hidden="true" className="size-3 shrink-0 text-primary" />
                          <span className="break-words">{item.location}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="relative min-w-0 space-y-1 lg:self-start lg:pl-5 lg:pt-5 lg:before:absolute lg:before:top-3 lg:before:left-0 lg:before:h-10 lg:before:w-px lg:before:bg-border">
                  <div className="text-sm font-semibold leading-snug tabular-nums text-emerald-700 sm:text-base lg:min-h-[1.375rem] dark:text-emerald-400">
                    {item.badge && <span className="flex items-center gap-1.5"><Award aria-hidden="true" className="size-4 shrink-0" /> <span className="break-words">{item.badge}</span></span>}
                  </div>
                  <p className="break-words text-xs leading-4 tabular-nums text-muted-foreground">{item.period}</p>
                </div>

                <div role="group" aria-label={`Aksi untuk ${item.institution}`} className="flex items-center justify-end gap-1 sm:gap-1.5">
                  <Button
                    type="button"
                    onClick={() => handleEdit(item)}
                    title="Edit" aria-label="Edit"
                    variant="ghost" size="table-action" className="text-primary hover:bg-primary/10 hover:text-primary"
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    onClick={() => handleDelete(item)}
                    title="Hapus" aria-label="Hapus"
                    variant="ghost" size="table-action" className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ol>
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
