import { useFormFeedback, useEditFocus } from "../useFormFeedback";
import { useSettingsForEditing } from "../useSettingsForEditing";
import { confirmDiscard, useDraftForm } from "../useDraftGuard";
import { BilingualInput } from "../AdminBilingualInput";
import { AdminDraftActions, translateDraftFields } from "../AdminDraftActions";
import { AdminDraftPreview } from "../AdminDraftPreview";
import { AdminListSearch, matchesListSearch } from "../AdminListControls";
import React, { useState } from "react";
import {
  Award,
  Edit3,
  MapPin,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  AdminCard,
  AdminConfirmModal,
  AdminEmptyState,
  AdminFieldLabel,
  AdminInput,
  ImageUpload,
} from "../AdminSharedUI";
import { Button } from "@/src/components/ui/button";
import { AssetImage } from "@/src/components/ui/creative-ledger/AssetImage";
import { educationDateBoundary, formatEducationDate, parseEducationDate } from "@/src/features/education/educationPeriod";
import { educationDeskAssets, openEducationAlbumPosition } from "@/src/features/education/educationScene";
import { getSafeImageUrl } from "@/src/lib/imageHelper";
import { cn } from "@/src/lib/utils";
import { EducationDeskPreviewScene } from "./EducationDeskPreviewScene";
import { EducationPeriodField } from "./EducationPeriodField";
import { siteSettingsApi } from "@/src/lib/api/siteSettings";
import {
  DEFAULT_NON_FORMAL_CERTS,
  NonFormalCertEntry,
  SiteSettings,
} from "@/src/types/siteSettings";

function FormField({
  id,
  label,
  value,
  onChange,
  placeholder,
  required,
  invalid,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  invalid?: boolean;
}) {
  return (
    <div>
      <AdminFieldLabel htmlFor={id} required={required}>{label}</AdminFieldLabel>
      <AdminInput
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        aria-invalid={invalid || undefined} aria-describedby={invalid ? id + "-error" : undefined}
      />
    </div>
  );
}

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
  shelfImage: "",
  fullImage: "",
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
  const items = settings?.landing_content.non_formal_certs ?? [];
  const [isSaving, setIsSaving] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm, replaceForm, dirty] = useDraftForm<FormState>(EMPTY_FORM);
  const feedback = useFormFeedback(form, !form.titleId.trim() ? "id" : undefined);
  useEditFocus(editId, "nonformal-title");
  const [searchQuery, setSearchQuery] = useState("");
  const [previewMode, setPreviewMode] = useState<"shelf" | "detail">("shelf");
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    confirmText?: string;
  } | null>(null);

  const loadingNotice = useSettingsForEditing(setSettings);

  const persistUpdate = async (
    patch: { non_formal_certs: NonFormalCertEntry[] },
    successMsg: string,
  ) => {
    if (!settings || isSaving) return false;
    setIsSaving(true);
    try {
      const base = settings;
      const updated = await siteSettingsApi.update({
        ...base,
        landing_content: {
          ...base.landing_content,
          ...patch,
        },
      }, "Daftar pendidikan nonformal diperbarui.", "non_formal_certs");
      setSettings(updated);
      toast.success(successMsg);
      return true;
    } catch (err: any) {
      toast.error(err?.message || "Gagal menyimpan data Pendidikan nonformal.");
      return false;
    } finally {
      setIsSaving(false);
    }
  };


  const resetForm = () => {
    replaceForm(EMPTY_FORM);
    setEditId(null);
    setPreviewMode("shelf");
  };

  const handleEdit = (entry: NonFormalCertEntry) => {
    if (isSaving || !confirmDiscard(dirty)) return;
    setEditId(entry.id);
    setPreviewMode("shelf");
    replaceForm({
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
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titleId.trim()) return feedback.fail("nonformal-title-id", "Isi judul sertifikat dalam bahasa Indonesia (ID).", "id");
    if (!form.issuer.trim()) return feedback.fail("nonformal-issuer", "Isi nama instansi atau penerbit.");
    if (!form.shelfImage.trim()) {
      feedback.fail("nonformal-media", "Unggah gambar sertifikat untuk rak meja.");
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
      shelfImage: form.shelfImage.trim(),
      fullImage: form.fullImage.trim() || form.shelfImage.trim(),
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

    const saved = await persistUpdate(
      { non_formal_certs: nextList },
      editId
        ? "Sertifikat non-formal berhasil diperbarui."
        : "Sertifikat non-formal baru berhasil ditambahkan.",
    );
    if (saved) resetForm();
  };

  const handleDelete = (entry: NonFormalCertEntry) => {
    setConfirmModal({
      isOpen: true,
      title: "Hapus Sertifikat",
      message: `Hapus "${entry.title.id}" dari galeri sertifikat rak meja?`,
      onConfirm: async () => {
        setConfirmModal(null);
        const nextList = items.filter((it) => it.id !== entry.id);
        const deleted = await persistUpdate(
          { non_formal_certs: nextList },
          "Sertifikat berhasil dihapus.",
        );
        if (deleted && editId === entry.id) resetForm();
      },
    });
  };

  const handleResetDefaults = () => {
    setConfirmModal({
      isOpen: true,
      title: "Pulihkan daftar sertifikat bawaan?",
      confirmText: "Pulihkan daftar bawaan",
      message: `Seluruh ${items.length} entri akan diganti dengan ${DEFAULT_NON_FORMAL_CERTS.length} entri bawaan. Entri tambahan dan isian yang belum disimpan akan hilang. Posisi entri dengan ID yang sama dipertahankan.`,
      onConfirm: async () => {
        setConfirmModal(null);
        const restored = await persistUpdate(
          {
            non_formal_certs: DEFAULT_NON_FORMAL_CERTS.map((entry) => {
              const existing = items.find((item) => item.id === entry.id);
              return existing ? { ...entry, stackedPos: existing.stackedPos, spreadPos: existing.spreadPos } : entry;
            }),
          },
          "Data Pendidikan Non-Formal dikembalikan ke default.",
        );
        if (restored) resetForm();
      },
    });
  };

  if (loadingNotice) return loadingNotice;

  const query = searchQuery.trim().toLocaleLowerCase();
  const sortedItems = items
    .filter((item) => !query || matchesListSearch(query, item.title.id, item.title.en, item.issuer, item.category.id, item.category.en, item.credentialNo))
    .map((item) => ({ item, date: educationDateBoundary(parseEducationDate(item.date), true) }))
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-6" inert={isSaving} aria-busy={isSaving}>
      <AdminCard
        feedback={feedback}
        title={editId ? `Edit sertifikat · ${items.find(item => item.id === editId)?.title.id || form.titleId}` : "Tambah sertifikat pendidikan nonformal"}
        compactHeader
        bilingual
        actions={
          <AdminDraftActions resetLabel={editId ? "Batalkan edit" : "Kosongkan formulir"}
            onTranslate={translateDraftFields(form, setForm, [
              ["categoryId", "categoryEn"],
              ["titleId", "titleEn"],
              ["fieldId", "fieldEn"],
              ["detailsId", "detailsEn"],
              ["competenciesId", "competenciesEn"],
            ])}
            onReset={() => { if (confirmDiscard(dirty)) resetForm(); }}
            disabled={isSaving}
          />
        }
        preview={
          <AdminDraftPreview
            bilingual
            fill
            controls={
              <div className="grid gap-3 sm:grid-cols-2 [&>div]:mb-0">
                <ImageUpload id="nonformal-media" label="Unggah media rak (wajib)" value={form.shelfImage} previewClassName="h-[3.875rem]" onChange={(shelfImage) => {
                  setForm((current) => ({ ...current, shelfImage }));
                  setPreviewMode("shelf");
                }} />
                <ImageUpload label="Unggah Aset Modal (Foto / Video)" value={form.fullImage} previewClassName="h-[3.875rem]" onChange={(fullImage) => {
                  setForm((current) => ({ ...current, fullImage }));
                  setPreviewMode("detail");
                }} />
              </div>
            }
          >
            {(language) => {
              const title = language === "en" ? form.titleEn || form.titleId : form.titleId;
              const alt = title || (language === "en" ? "Certificate" : "Sertifikat");
              const detailImage = form.fullImage || form.shelfImage;
              const showDetail = previewMode === "detail";
              const date = parseEducationDate(form.date);
              const metadata = [date ? formatEducationDate(date, language) : form.date, form.location, form.credentialNo].filter(Boolean);

              return (
                <div className="isolate grid flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)_auto] bg-background">
                  {showDetail ? (
                    <div className="col-start-1 row-start-1 flex flex-col">
                      <div className="relative grid min-h-48 flex-1 place-items-center p-4 lg:contain-size">
                        {detailImage ? (
                          <AssetImage src={getSafeImageUrl(detailImage)} alt={alt} className="h-auto max-h-80 w-full object-contain lg:absolute lg:inset-0 lg:h-full lg:max-h-none lg:p-4" />
                        ) : (
                          <p className="text-center text-sm text-muted-foreground">Unggah foto atau video untuk melihat detail sertifikat.</p>
                        )}
                      </div>
                      {(title || form.issuer || metadata.length > 0) && (
                        <div className="space-y-1 break-words border-t border-border px-4 py-3">
                          {title && <h5 className="text-sm font-semibold">{title}</h5>}
                          {form.issuer && <p className="text-xs text-foreground">{form.issuer}</p>}
                          {metadata.length > 0 && <p className="text-xs text-muted-foreground">{metadata.join(" · ")}</p>}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="col-start-1 row-span-2 row-start-1 flex">
                      <EducationDeskPreviewScene
                        language={language}
                        shelf={
                          <>
                            <AssetImage src={educationDeskAssets.openAlbum} alt="" className={cn(openEducationAlbumPosition, "drop-shadow-lg")} />
                            {form.shelfImage && (
                              <AssetImage
                                src={getSafeImageUrl(form.shelfImage)}
                                alt={alt}
                                className="absolute h-auto drop-shadow-md"
                                style={{ left: form.spreadLeft, top: form.spreadTop, width: form.spreadWidth, zIndex: form.spreadZ }}
                              />
                            )}
                          </>
                        }
                      />
                    </div>
                  )}
                  <div role="group" aria-label="Tampilan sertifikat" className="z-10 col-start-1 row-start-2 flex flex-wrap justify-end gap-2 p-3">
                    <Button type="button" size="sm" variant={showDetail ? "outline" : "default"} aria-pressed={!showDetail} onClick={() => setPreviewMode("shelf")}>
                      Di Rak
                    </Button>
                    <Button type="button" size="sm" variant={showDetail ? "default" : "outline"} aria-pressed={showDetail} onClick={() => setPreviewMode("detail")}>
                      Detail Sertifikat
                    </Button>
                  </div>
                </div>
              );
            }}
          </AdminDraftPreview>
        }
        footer={
          <Button form="nonformal-content-form" type="submit" disabled={isSaving}>
            <Save aria-hidden="true" />
            {isSaving ? "Menyimpan..." : editId ? "Simpan Perubahan" : "Tambah Sertifikat"}
          </Button>
        }
      >
        <form noValidate id="nonformal-content-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <BilingualInput id="nonformal-category" label="Kategori Sertifikasi" value={{ id: form.categoryId, en: form.categoryEn }} onChange={({ id, en }) => setForm({ ...form, categoryId: id, categoryEn: en })} />
            <BilingualInput id="nonformal-title" label="Judul Sertifikat" required value={{ id: form.titleId, en: form.titleEn }} onChange={({ id, en }) => setForm({ ...form, titleId: id, titleEn: en })} />
            <FormField id="nonformal-issuer" invalid={feedback.issue?.id === "nonformal-issuer"} label="Instansi / Penerbit" value={form.issuer} onChange={(issuer) => setForm({ ...form, issuer })} placeholder="Contoh: BNSP" required />
            <EducationPeriodField single value={form.date} onChange={(date) => setForm({ ...form, date })} />
            <FormField id="nonformal-location" label="Lokasi / Platform" value={form.location} onChange={(location) => setForm({ ...form, location })} placeholder="Contoh: Surakarta / Coursera" />
            <FormField id="nonformal-credential" label="Nomor Kredensial" value={form.credentialNo} onChange={(credentialNo) => setForm({ ...form, credentialNo })} placeholder="Contoh: 0000.N69.0.3" />
          </div>
          <BilingualInput id="nonformal-field" label="Bidang / Program" value={{ id: form.fieldId, en: form.fieldEn }} onChange={({ id, en }) => setForm({ ...form, fieldId: id, fieldEn: en })} />
          <BilingualInput id="nonformal-details" label="Ringkasan & Pencapaian" hint="Satu poin per baris." multiline rows={4} value={{ id: form.detailsId, en: form.detailsEn }} onChange={({ id, en }) => setForm({ ...form, detailsId: id, detailsEn: en })} />
          <BilingualInput id="nonformal-competencies" label="Materi & Kompetensi Utama" hint="Pisahkan dengan koma." value={{ id: form.competenciesId, en: form.competenciesEn }} onChange={({ id, en }) => setForm({ ...form, competenciesId: id, competenciesEn: en })} />
        </form>
      </AdminCard>

      <AdminCard
        title={`Daftar Sertifikat Non-Formal (${sortedItems.length})`}
        info={items.length > 1 ? "Diurutkan dari tanggal terbit terbaru ke terlama." : undefined}
        compactHeader
        actions={
          <div className="flex w-full min-w-0 flex-wrap items-center justify-end gap-2 md:w-auto md:flex-1">
            <AdminListSearch label="Cari sertifikat nonformal" placeholder="Cari sertifikat, penerbit, atau kredensial…" value={searchQuery} onChange={setSearchQuery} className="sm:min-w-40 lg:max-w-xs" />
            <Button type="button" variant="outline" disabled={isSaving} onClick={handleResetDefaults}>
              <RotateCcw aria-hidden="true" />
              Pulihkan daftar bawaan
            </Button>
          </div>
        }
      >
        {sortedItems.length === 0 ? (
          <AdminEmptyState icon={Award} actionLabel={items.length ? "Hapus pencarian" : undefined} onAction={() => setSearchQuery("")} title={items.length ? "Sertifikat nonformal tidak ditemukan" : "Belum ada sertifikat nonformal"} description={items.length ? "Coba kata kunci lain." : "Gunakan formulir di atas untuk menambahkan sertifikat."} />
        ) : (
          <ol className="space-y-2.5">
            {sortedItems.map(({ item }) => (
              <li
                key={item.id}
                className={cn(
                  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 rounded-xl border p-3 transition-colors sm:px-4 lg:grid-cols-[minmax(0,1fr)_20rem_auto] lg:gap-x-5",
                  editId === item.id ? "border-primary/50 bg-primary/5" : "border-border bg-muted/20 hover:border-primary/25 hover:bg-muted/40",
                )}
              >
                <div className="col-span-2 flex min-w-0 items-center gap-3 sm:gap-4 lg:col-span-1 lg:self-start">
                  <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-background p-1.5 sm:size-14">
                    <AssetImage src={getSafeImageUrl(item.fullImage || item.shelfImage)} alt="" className="size-full object-contain" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="break-words text-[11px] font-semibold uppercase leading-4 tracking-wide text-primary lg:truncate" title={item.category.id}>{item.category.id}</p>
                    <h4 className="break-words text-sm font-semibold leading-snug sm:text-base lg:truncate" title={item.title.id}>{item.title.id}</h4>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-4 text-muted-foreground">
                      <span>{item.issuer}</span>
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
                  <p title={item.credentialNo} className="truncate text-sm font-semibold leading-snug tabular-nums sm:text-base lg:min-h-[1.375rem]">{item.credentialNo}</p>
                  <p className="break-words text-xs leading-4 tabular-nums text-muted-foreground">{item.date}</p>
                </div>
                <div role="group" aria-label={`Aksi untuk ${item.title.id}`} className="flex items-center justify-end gap-1 sm:gap-1.5">
                  <Button type="button" variant="ghost" size="table-action" title="Edit" aria-label={`Edit ${item.title.id}`} disabled={isSaving} onClick={() => handleEdit(item)} className="text-primary hover:bg-primary/10 hover:text-primary">
                    <Edit3 aria-hidden="true" />
                  </Button>
                  <Button type="button" variant="ghost" size="table-action" title="Hapus" aria-label={`Hapus ${item.title.id}`} disabled={isSaving} onClick={() => handleDelete(item)} className="text-destructive hover:bg-destructive/10 hover:text-destructive">
                    <Trash2 aria-hidden="true" />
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
          confirmText={confirmModal.confirmText}
          message={confirmModal.message}
          onConfirm={confirmModal.onConfirm}
          onCancel={() => setConfirmModal(null)}
        />
      )}
    </div>
  );
}
