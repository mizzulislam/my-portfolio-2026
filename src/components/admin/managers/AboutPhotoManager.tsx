import React, { useEffect, useState } from "react";
import {
  Image,
  Trash2,
  Edit2,
  Save,
  X,
  BookOpen,
  UserCheck,
  Plus,
  Languages,
  ArrowUp,
  ArrowDown,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import {
  AdminCard,
  AdminFieldLabel,
  AdminInput,
  AdminBtn,
  AdminTextArea,
  ImageUpload,
  AdminConfirmModal,
  AdminEmptyState,
  AdminPageHeader,
} from "../AdminSharedUI";
import { useAboutPhotos } from "@/src/hooks/useAboutPhotos";
import { aboutPhotosApi } from "@/src/lib/api/aboutPhotos";
import { siteSettingsApi } from "@/src/lib/api/siteSettings";
import { getSafeImageUrl } from "@/src/lib/imageHelper";
import { translateText, TranslateLang } from "@/src/lib/translate";
import { Tooltip } from "@/src/components/ui/Tooltip";
import {
  SiteSettings,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_ABOUT_PAGE_CONTENT,
  AboutChapterItem,
  AboutMetricItem,
  AboutPageContent,
  Bilingual,
} from "@/src/types/siteSettings";
import type { AboutPhoto } from "@/src/types";

type AboutTab = "photos" | "chapters" | "profile";

function BilingualInline({
  label,
  required,
  value,
  onChange,
  multiline = false,
  rows = 3,
}: {
  label: string;
  required?: boolean;
  value: Bilingual;
  onChange: (next: Bilingual) => void;
  multiline?: boolean;
  rows?: number;
}) {
  return (
    <div>
      <AdminFieldLabel required={required}>{label}</AdminFieldLabel>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {(["id", "en"] as const).map((lng) => (
          <div key={lng} className="relative">
            <span className="pointer-events-none absolute right-2.5 top-2.5 z-10 text-[9px] font-bold uppercase tracking-widest text-muted-foreground/70">
              {lng}
            </span>
            {multiline ? (
              <AdminTextArea
                rows={rows}
                value={value[lng]}
                onChange={(e) => onChange({ ...value, [lng]: e.target.value })}
                className="pr-9"
              />
            ) : (
              <AdminInput
                value={value[lng]}
                onChange={(e) => onChange({ ...value, [lng]: e.target.value })}
                className="pr-9"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AboutPhotoManager() {
  const [activeTab, setActiveTab] = useState<AboutTab>("photos");

  // ── 1. About Photos CRUD ────────────────────────────────────────────────
  const { items, fetchItems } = useAboutPhotos();
  const [photoForm, setPhotoForm] = useState<AboutPhoto>({
    image_url: "",
    alt: "",
    caption: "",
    order: 0,
  });
  const [editPhotoId, setEditPhotoId] = useState<string | null>(null);
  const [isSubmittingPhoto, setIsSubmittingPhoto] = useState(false);

  // ── 2. About Page Content (Chapters + Profile/Metrics/Tags) ─────────────
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [aboutContent, setAboutContent] = useState<AboutPageContent>(
    DEFAULT_ABOUT_PAGE_CONTENT,
  );
  const [isSavingContent, setIsSavingContent] = useState(false);
  const [translatingKey, setTranslatingKey] = useState<string | null>(null);

  // Chapter draft form
  const [editChapterIdx, setEditChapterIdx] = useState<number | null>(null);
  const [chapterForm, setChapterForm] = useState<AboutChapterItem>({
    id: "",
    title: { id: "", en: "" },
    story: { id: "", en: "" },
    year_range: "",
  });

  // Metric draft form
  const [editMetricIdx, setEditMetricIdx] = useState<number | null>(null);
  const [metricForm, setMetricForm] = useState<AboutMetricItem>({
    id: "",
    value: "",
    label: { id: "", en: "" },
  });

  // Tag draft input
  const [newTag, setNewTag] = useState("");
  const [editTagIdx, setEditTagIdx] = useState<number | null>(null);

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  useEffect(() => {
    siteSettingsApi.get().then((data) => {
      setSettings(data);
      setAboutContent(data.about_page_content);
    });
  }, []);

  // ── Photo handlers ──────────────────────────────────────────────────────
  const resetPhotoForm = () => {
    setPhotoForm({ image_url: "", alt: "", caption: "", order: 0 });
    setEditPhotoId(null);
  };

  const handleSavePhoto = async () => {
    if (!photoForm.image_url.trim() || !photoForm.alt.trim()) {
      toast.error("Foto dan Alt Text wajib diisi");
      return;
    }
    setIsSubmittingPhoto(true);
    try {
      const nextOrder =
        items.length > 0
          ? Math.max(...items.map((item) => item.order || 0)) + 1
          : 1;
      const dataToSave = {
        image_url: photoForm.image_url,
        alt: photoForm.alt,
        caption: photoForm.caption,
        order: editPhotoId ? photoForm.order || nextOrder : nextOrder,
      };
      if (editPhotoId) {
        await aboutPhotosApi.update(editPhotoId, dataToSave);
        toast.success("Foto About berhasil diperbarui");
      } else {
        await aboutPhotosApi.create({ ...dataToSave, order: nextOrder });
        toast.success("Foto About berhasil ditambahkan");
      }
      resetPhotoForm();
      fetchItems();
    } catch (err) {
      console.error(err);
      toast.error("Gagal menyimpan foto About");
    } finally {
      setIsSubmittingPhoto(false);
    }
  };

  const handleDeletePhoto = (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Hapus Foto About?",
      message: "Apakah Anda yakin ingin menghapus foto ini dari galeri Tentang Saya?",
      onConfirm: async () => {
        try {
          await aboutPhotosApi.delete(id);
          toast.success("Foto About berhasil dihapus");
          fetchItems();
        } catch (err) {
          console.error(err);
          toast.error("Gagal menghapus foto");
        }
        setConfirmModal(null);
      },
    });
  };

  // ── Persist about_page_content to Supabase ──────────────────────────────
  const persistAboutContent = async (nextContent: AboutPageContent, msg: string) => {
    setIsSavingContent(true);
    try {
      const saved = await siteSettingsApi.update({
        ...settings,
        about_page_content: nextContent,
      });
      setSettings(saved);
      setAboutContent(saved.about_page_content);
      toast.success(msg);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menyimpan konten Tentang Saya.",
      );
    } finally {
      setIsSavingContent(false);
    }
  };

  // ── Chapter handlers ────────────────────────────────────────────────────
  const resetChapterForm = () => {
    setEditChapterIdx(null);
    setChapterForm({
      id: "",
      title: { id: "", en: "" },
      story: { id: "", en: "" },
      year_range: "",
    });
  };

  const handleSaveChapter = async () => {
    if (!chapterForm.title.id.trim() || !chapterForm.story.id.trim()) {
      toast.error("Judul dan Cerita (ID) wajib diisi");
      return;
    }
    const item: AboutChapterItem = {
      id: chapterForm.id || `ch-${Date.now()}`,
      title: {
        id: chapterForm.title.id.trim(),
        en: chapterForm.title.en.trim() || chapterForm.title.id.trim(),
      },
      story: {
        id: chapterForm.story.id.trim(),
        en: chapterForm.story.en.trim() || chapterForm.story.id.trim(),
      },
      year_range: chapterForm.year_range.trim(),
    };
    const nextChapters = [...aboutContent.chapters];
    if (editChapterIdx !== null) {
      nextChapters[editChapterIdx] = item;
    } else {
      nextChapters.push(item);
    }
    const nextContent = { ...aboutContent, chapters: nextChapters };
    setAboutContent(nextContent);
    resetChapterForm();
    await persistAboutContent(nextContent, "Bab cerita berhasil disimpan!");
  };

  const handleMoveChapter = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= aboutContent.chapters.length) return;
    const nextChapters = [...aboutContent.chapters];
    const [moved] = nextChapters.splice(idx, 1);
    nextChapters.splice(target, 0, moved);
    const nextContent = { ...aboutContent, chapters: nextChapters };
    setAboutContent(nextContent);
    await persistAboutContent(nextContent, "Urutan bab cerita diperbarui!");
  };

  const handleDeleteChapter = (idx: number) => {
    if (aboutContent.chapters.length <= 1) {
      toast.error("Minimal harus ada 1 bab cerita.");
      return;
    }
    setConfirmModal({
      isOpen: true,
      title: "Hapus Bab Cerita?",
      message: "Bab ini akan dihapus dari galeri 3D di sub halaman Tentang Saya.",
      onConfirm: async () => {
        const nextChapters = aboutContent.chapters.filter((_, i) => i !== idx);
        const nextContent = { ...aboutContent, chapters: nextChapters };
        setAboutContent(nextContent);
        setConfirmModal(null);
        await persistAboutContent(nextContent, "Bab cerita berhasil dihapus!");
      },
    });
  };

  // ── Metric handlers ─────────────────────────────────────────────────────
  const resetMetricForm = () => {
    setEditMetricIdx(null);
    setMetricForm({ id: "", value: "", label: { id: "", en: "" } });
  };

  const handleAddOrUpdateMetric = () => {
    if (!metricForm.value.trim() || !metricForm.label.id.trim()) {
      toast.error("Angka metrik dan label (ID) wajib diisi");
      return;
    }
    const item: AboutMetricItem = {
      id: metricForm.id || `m-${Date.now()}`,
      value: metricForm.value.trim(),
      label: {
        id: metricForm.label.id.trim(),
        en: metricForm.label.en.trim() || metricForm.label.id.trim(),
      },
    };
    const nextMetrics = [...aboutContent.metrics];
    if (editMetricIdx !== null) {
      nextMetrics[editMetricIdx] = item;
    } else {
      nextMetrics.push(item);
    }
    setAboutContent({ ...aboutContent, metrics: nextMetrics });
    resetMetricForm();
  };

  // ── Tag handlers ────────────────────────────────────────────────────────
  const handleAddOrUpdateTag = () => {
    const clean = newTag.trim();
    if (!clean) return;
    const nextTags = [...aboutContent.tags];
    if (editTagIdx !== null) {
      nextTags[editTagIdx] = clean;
    } else {
      nextTags.push(clean);
    }
    setAboutContent({ ...aboutContent, tags: nextTags });
    setNewTag("");
    setEditTagIdx(null);
  };

  // ── Auto-translate helpers ──────────────────────────────────────────────
  const translateChapterForm = async (from: TranslateLang, to: TranslateLang) => {
    setTranslatingKey(`ch-${from}-${to}`);
    try {
      const [t, s] = await Promise.all([
        translateText(chapterForm.title[from], from, to),
        translateText(chapterForm.story[from], from, to),
      ]);
      setChapterForm((f) => ({
        ...f,
        title: { ...f.title, [to]: t || f.title[to] },
        story: { ...f.story, [to]: s || f.story[to] },
      }));
      toast.success(`Terjemahan ${from.toUpperCase()} → ${to.toUpperCase()} selesai!`);
    } catch {
      toast.error("Gagal menerjemahkan teks.");
    } finally {
      setTranslatingKey(null);
    }
  };

  const translateProfile = async (from: TranslateLang, to: TranslateLang) => {
    setTranslatingKey(`prof-${from}-${to}`);
    try {
      const [k, h, b, ...metricLabels] = await Promise.all([
        translateText(aboutContent.profile_kicker[from], from, to),
        translateText(aboutContent.profile_heading[from], from, to),
        translateText(aboutContent.bio[from], from, to),
        ...aboutContent.metrics.map((m) => translateText(m.label[from], from, to)),
      ]);
      setAboutContent((c) => ({
        ...c,
        profile_kicker: { ...c.profile_kicker, [to]: k || c.profile_kicker[to] },
        profile_heading: { ...c.profile_heading, [to]: h || c.profile_heading[to] },
        bio: { ...c.bio, [to]: b || c.bio[to] },
        metrics: c.metrics.map((m, idx) => ({
          ...m,
          label: { ...m.label, [to]: metricLabels[idx] || m.label[to] },
        })),
      }));
      toast.success(`Terjemahan ${from.toUpperCase()} → ${to.toUpperCase()} selesai!`);
    } catch {
      toast.error("Gagal menerjemahkan teks.");
    } finally {
      setTranslatingKey(null);
    }
  };

  const tabs: { key: AboutTab; label: string; icon: React.ElementType }[] = [
    { key: "photos", label: "Galeri Foto", icon: Image },
    { key: "chapters", label: "Bab Cerita 3D", icon: BookOpen },
    { key: "profile", label: "Profil, Metrik & Tag", icon: UserCheck },
  ];

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="About Me & Photo Gallery"
        subtitle="Kelola seluruh konten sub halaman Tentang Saya (/about-me): galeri foto, bab cerita 3D, profil ringkas, metrik, dan tag."
      />

      {/* Tab Header */}
      <div className="flex flex-wrap gap-2 bg-card border border-border rounded-2xl p-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === tab.key
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
            }`}
          >
            <tab.icon size={15} />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* ===================== TAB 1: PHOTO GALLERY ===================== */}
      {activeTab === "photos" && (
        <>
          <AdminCard
            title={editPhotoId ? "Edit Photo Entry" : "Add New Photo"}
            description="Unggah foto dokumentasi dan lengkapi teks alternatif untuk galeri Tentang Saya."
            icon={Image}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
              <div>
                <AdminFieldLabel required>Alt Text</AdminFieldLabel>
                <AdminInput
                  placeholder="A photo of Izzul working or presenting"
                  value={photoForm.alt}
                  onChange={(e) =>
                    setPhotoForm({ ...photoForm, alt: e.target.value })
                  }
                />
              </div>
              <div>
                <AdminFieldLabel>Caption (Optional)</AdminFieldLabel>
                <AdminInput
                  placeholder="Izzul presenting financial insights"
                  value={photoForm.caption}
                  onChange={(e) =>
                    setPhotoForm({ ...photoForm, caption: e.target.value })
                  }
                />
              </div>

              <div className="col-span-full">
                <AdminFieldLabel required>Image URL</AdminFieldLabel>
                <ImageUpload
                  value={photoForm.image_url}
                  onChange={(url) =>
                    setPhotoForm({ ...photoForm, image_url: url })
                  }
                  label="Upload About Photo"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-border/70">
              {editPhotoId && (
                <AdminBtn variant="secondary" onClick={resetPhotoForm}>
                  <X size={16} /> Batal
                </AdminBtn>
              )}
              <AdminBtn onClick={handleSavePhoto} disabled={isSubmittingPhoto}>
                {isSubmittingPhoto ? (
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                Simpan Foto
              </AdminBtn>
            </div>
          </AdminCard>

          <AdminCard
            title="Saved About Photos"
            description="Daftar foto yang sudah tersimpan dan tampil pada halaman Tentang Saya."
            icon={Image}
          >
            <div className="grid gap-3">
              {items.length === 0 ? (
                <AdminEmptyState
                  icon={Image}
                  title="Belum Ada Foto About"
                  description="Unggah foto profil dan dokumentasi terbaik Anda untuk ditampilkan pada galeri sub halaman Tentang Saya."
                />
              ) : (
                items.map((item, index) => (
                  <div
                    key={item.id || `${item.image_url}-${index}`}
                    className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-2xl border border-border/80 bg-muted/20 hover:border-primary/40 transition-colors"
                  >
                    <div className="w-full sm:w-28 h-20 rounded-xl overflow-hidden bg-muted border border-border shrink-0">
                      <img
                        src={getSafeImageUrl(item.image_url)}
                        alt={item.alt}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <p className="text-sm font-bold text-foreground truncate">
                        {item.alt}
                      </p>
                      {item.caption && (
                        <p className="text-muted-foreground text-xs line-clamp-1">
                          {item.caption}
                        </p>
                      )}
                      <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                        Order: {item.order}
                      </p>
                    </div>
                    <div className="flex gap-1.5 self-end sm:self-center shrink-0">
                      <Tooltip label="Edit Foto" side="top">
                        <button
                          type="button"
                          onClick={() => {
                            setEditPhotoId(item.id ?? null);
                            setPhotoForm({ ...item });
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          aria-label="Edit Foto"
                          className="size-8 rounded-xl bg-background border border-border text-muted-foreground hover:text-primary hover:border-primary/40 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Edit2 size={14} />
                        </button>
                      </Tooltip>
                      <Tooltip label="Hapus Foto" side="top">
                        <button
                          type="button"
                          onClick={() => item.id && handleDeletePhoto(item.id)}
                          aria-label="Hapus Foto"
                          className="size-8 rounded-xl bg-background border border-border text-muted-foreground hover:text-destructive hover:border-destructive/40 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                ))
              )}
            </div>
          </AdminCard>
        </>
      )}

      {/* ===================== TAB 2: 3D LIFE CHAPTERS ===================== */}
      {activeTab === "chapters" && (
        <>
          <AdminCard
            title={editChapterIdx !== null ? "Edit Bab Cerita" : "Tambah Bab Cerita"}
            description="Atur judul navigasi bawah, rentang tahun, dan kalimat cerita utama pada galeri 3D."
            icon={BookOpen}
          >
            <div className="space-y-4">
              <div>
                <AdminFieldLabel>Rentang Tahun / Kicker</AdminFieldLabel>
                <AdminInput
                  placeholder="2002 – 2014 / ROOTS / EXPLORATION"
                  value={chapterForm.year_range}
                  onChange={(e) =>
                    setChapterForm({ ...chapterForm, year_range: e.target.value })
                  }
                />
              </div>

              <BilingualInline
                label="Judul Bab (Navigasi Bawah)"
                required
                value={chapterForm.title}
                onChange={(title) => setChapterForm({ ...chapterForm, title })}
              />

              <BilingualInline
                label="Kalimat Cerita Utama"
                required
                value={chapterForm.story}
                onChange={(story) => setChapterForm({ ...chapterForm, story })}
                multiline
                rows={2}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-border/70">
              <div className="flex items-center gap-2">
                <AdminBtn
                  variant="secondary"
                  disabled={translatingKey !== null}
                  onClick={() => translateChapterForm("en", "id")}
                >
                  <Languages size={15} /> EN → ID
                </AdminBtn>
                <AdminBtn
                  variant="secondary"
                  disabled={translatingKey !== null}
                  onClick={() => translateChapterForm("id", "en")}
                >
                  <Languages size={15} /> ID → EN
                </AdminBtn>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                {editChapterIdx !== null && (
                  <AdminBtn variant="secondary" onClick={resetChapterForm}>
                    <X size={16} /> Batal
                  </AdminBtn>
                )}
                <AdminBtn onClick={handleSaveChapter} disabled={isSavingContent}>
                  <Save size={16} /> Simpan Bab Cerita
                </AdminBtn>
              </div>
            </div>
          </AdminCard>

          <AdminCard
            title={`Daftar Bab Cerita (${aboutContent.chapters.length})`}
            description="Urutan bab menentukan urutan tampil saat pengunjung menggulir sub halaman Tentang Saya."
            icon={BookOpen}
          >
            <div className="space-y-3">
              {aboutContent.chapters.map((ch, idx) => (
                <div
                  key={ch.id}
                  className="p-4 rounded-2xl border border-border/80 bg-muted/20 hover:border-primary/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 tabular-nums">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="text-sm font-bold text-foreground">
                        {ch.title.id}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        / {ch.title.en}
                      </span>
                      {ch.year_range && (
                        <span className="text-[11px] font-mono text-muted-foreground">
                          · {ch.year_range}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-1">
                      {ch.story.id}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    <Tooltip label="Geser Naik" side="top">
                      <button
                        type="button"
                        disabled={idx === 0 || isSavingContent}
                        onClick={() => handleMoveChapter(idx, -1)}
                        aria-label="Geser Naik"
                        className="size-8 rounded-xl bg-background border border-border text-muted-foreground hover:text-foreground disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowUp size={14} />
                      </button>
                    </Tooltip>
                    <Tooltip label="Geser Turun" side="top">
                      <button
                        type="button"
                        disabled={
                          idx === aboutContent.chapters.length - 1 || isSavingContent
                        }
                        onClick={() => handleMoveChapter(idx, 1)}
                        aria-label="Geser Turun"
                        className="size-8 rounded-xl bg-background border border-border text-muted-foreground hover:text-foreground disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowDown size={14} />
                      </button>
                    </Tooltip>
                    <Tooltip label="Edit Bab" side="top">
                      <button
                        type="button"
                        onClick={() => {
                          setEditChapterIdx(idx);
                          setChapterForm(ch);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        aria-label="Edit Bab"
                        className="size-8 rounded-xl bg-background border border-border text-muted-foreground hover:text-primary flex items-center justify-center cursor-pointer"
                      >
                        <Edit2 size={14} />
                      </button>
                    </Tooltip>
                    <Tooltip label="Hapus Bab" side="top">
                      <button
                        type="button"
                        onClick={() => handleDeleteChapter(idx)}
                        aria-label="Hapus Bab"
                        className="size-8 rounded-xl bg-background border border-border text-muted-foreground hover:text-destructive flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </Tooltip>
                  </div>
                </div>
              ))}
            </div>
          </AdminCard>
        </>
      )}

      {/* ===================== TAB 3: SECTION 2 PROFILE, METRICS & TAGS ===================== */}
      {activeTab === "profile" && (
        <>
          <AdminCard
            title="Profil Ringkas & Bio"
            description="Ubah label kecil, judul utama, dan paragraf bio pada Section 2 sub halaman Tentang Saya."
            icon={UserCheck}
          >
            <div className="space-y-4">
              <BilingualInline
                label="Label Kecil (Kicker)"
                required
                value={aboutContent.profile_kicker}
                onChange={(profile_kicker) =>
                  setAboutContent({ ...aboutContent, profile_kicker })
                }
              />
              <BilingualInline
                label="Judul Utama"
                required
                value={aboutContent.profile_heading}
                onChange={(profile_heading) =>
                  setAboutContent({ ...aboutContent, profile_heading })
                }
              />
              <BilingualInline
                label="Paragraf Bio Lengkap"
                required
                value={aboutContent.bio}
                onChange={(bio) => setAboutContent({ ...aboutContent, bio })}
                multiline
                rows={4}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-border/70">
              <div className="flex items-center gap-2">
                <AdminBtn
                  variant="secondary"
                  disabled={translatingKey !== null}
                  onClick={() => translateProfile("en", "id")}
                >
                  <Languages size={15} /> EN → ID
                </AdminBtn>
                <AdminBtn
                  variant="secondary"
                  disabled={translatingKey !== null}
                  onClick={() => translateProfile("id", "en")}
                >
                  <Languages size={15} /> ID → EN
                </AdminBtn>
              </div>
              <AdminBtn
                variant="ghost"
                onClick={() => setAboutContent(DEFAULT_ABOUT_PAGE_CONTENT)}
              >
                <RotateCcw size={15} /> Reset Default
              </AdminBtn>
            </div>
          </AdminCard>

          <AdminCard
            title="Metrik Angka"
            description="Tambah, ubah, atau hapus metrik pencapaian yang tampil di sisi kiri Section 2."
            icon={UserCheck}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-2 mb-4">
              <div>
                <AdminFieldLabel required>Angka / Nilai</AdminFieldLabel>
                <AdminInput
                  placeholder="3.74 / 200+ / 3.000+"
                  value={metricForm.value}
                  onChange={(e) =>
                    setMetricForm({ ...metricForm, value: e.target.value })
                  }
                />
              </div>
              <div>
                <AdminFieldLabel required>Label (ID)</AdminFieldLabel>
                <AdminInput
                  placeholder="Retur Faktur Pajak"
                  value={metricForm.label.id}
                  onChange={(e) =>
                    setMetricForm({
                      ...metricForm,
                      label: { ...metricForm.label, id: e.target.value },
                    })
                  }
                />
              </div>
              <div>
                <AdminFieldLabel>Label (EN)</AdminFieldLabel>
                <AdminInput
                  placeholder="Tax Invoice Returns"
                  value={metricForm.label.en}
                  onChange={(e) =>
                    setMetricForm({
                      ...metricForm,
                      label: { ...metricForm.label, en: e.target.value },
                    })
                  }
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 mb-5">
              {editMetricIdx !== null && (
                <AdminBtn variant="secondary" onClick={resetMetricForm}>
                  <X size={15} /> Batal
                </AdminBtn>
              )}
              <AdminBtn variant="secondary" onClick={handleAddOrUpdateMetric}>
                <Plus size={15} />
                {editMetricIdx !== null ? "Perbarui Baris Metrik" : "Tambah Metrik"}
              </AdminBtn>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {aboutContent.metrics.map((m, idx) => (
                <div
                  key={m.id}
                  className="p-3.5 rounded-2xl border border-border/80 bg-muted/20 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-lg font-extrabold text-primary tabular-nums leading-tight">
                      {m.value}
                    </p>
                    <p className="text-xs font-medium text-foreground truncate">
                      {m.label.id}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {m.label.en}
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Tooltip label="Edit Metrik" side="top">
                      <button
                        type="button"
                        onClick={() => {
                          setEditMetricIdx(idx);
                          setMetricForm(m);
                        }}
                        aria-label="Edit Metrik"
                        className="size-7 rounded-lg bg-background border border-border text-muted-foreground hover:text-primary flex items-center justify-center cursor-pointer"
                      >
                        <Edit2 size={12} />
                      </button>
                    </Tooltip>
                    <Tooltip label="Hapus Metrik" side="top">
                      <button
                        type="button"
                        onClick={() =>
                          setAboutContent({
                            ...aboutContent,
                            metrics: aboutContent.metrics.filter(
                              (_, i) => i !== idx,
                            ),
                          })
                        }
                        aria-label="Hapus Metrik"
                        className="size-7 rounded-lg bg-background border border-border text-muted-foreground hover:text-destructive flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>
                    </Tooltip>
                  </div>
                </div>
              ))}
            </div>
          </AdminCard>

          <AdminCard
            title="Tag Keahlian"
            description="Tambah, ubah, atau hapus tag yang tampil di bawah paragraf bio Section 2."
            icon={UserCheck}
          >
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <div className="flex-1">
                <AdminFieldLabel>Nama Tag</AdminFieldLabel>
                <AdminInput
                  placeholder="Akuntansi Syariah / CTT / Finance, Accounting & Tax"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                />
              </div>
              <div className="flex items-end gap-2 pb-3">
                {editTagIdx !== null && (
                  <AdminBtn
                    variant="secondary"
                    onClick={() => {
                      setEditTagIdx(null);
                      setNewTag("");
                    }}
                  >
                    <X size={15} /> Batal
                  </AdminBtn>
                )}
                <AdminBtn variant="secondary" onClick={handleAddOrUpdateTag}>
                  <Plus size={15} />
                  {editTagIdx !== null ? "Perbarui Tag" : "Tambah Tag"}
                </AdminBtn>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {aboutContent.tags.map((tag, idx) => (
                <div
                  key={`${tag}-${idx}`}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-primary/25 bg-primary/10 text-primary text-xs font-bold italic"
                >
                  <span>{tag}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditTagIdx(idx);
                      setNewTag(tag);
                    }}
                    aria-label="Edit Tag"
                    className="hover:text-foreground cursor-pointer"
                  >
                    <Edit2 size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setAboutContent({
                        ...aboutContent,
                        tags: aboutContent.tags.filter((_, i) => i !== idx),
                      })
                    }
                    aria-label="Hapus Tag"
                    className="hover:text-destructive cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end mt-6 pt-4 border-t border-border/70">
              <AdminBtn
                onClick={() =>
                  persistAboutContent(
                    aboutContent,
                    "Profil, metrik & tag Tentang Saya berhasil disimpan!",
                  )
                }
                disabled={isSavingContent}
              >
                {isSavingContent ? (
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                Simpan Profil
              </AdminBtn>
            </div>
          </AdminCard>
        </>
      )}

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
