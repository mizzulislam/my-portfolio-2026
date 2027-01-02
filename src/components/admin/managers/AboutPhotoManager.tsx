import { useFormFeedback, useEditFocus } from "../useFormFeedback";
import { adminLabels } from "../adminLabels";
import { useSettingsForEditing } from "../useSettingsForEditing";
import { mediaFieldUrl } from "@/src/types/portfolioContent";
import { BilingualInput } from "../AdminBilingualInput";
import { AdminDraftActions, translateBilingual } from "../AdminDraftActions";
import { AdminListStatus, AdminListSearch, matchesListSearch } from "../AdminListControls";
import { AdminDraftPreview, DraftContentCard } from "../AdminDraftPreview";
import React, { useState } from "react";
import {
  Image,
  Trash2,
  Edit2,
  Save,
  X,
  BookOpen,
  UserCheck,
  Plus,
  ArrowUp,
  ArrowDown,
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
import type { AboutSection } from "@/src/lib/api/aboutSection";
import { siteSettingsApi } from "@/src/lib/api/siteSettings";
import { getSafeImageUrl } from "@/src/lib/imageHelper";
import { AssetImage } from "@/src/components/ui/creative-ledger/AssetImage";
import { confirmDiscard, useDraftForm } from "../useDraftGuard";
import { profileDraft, withProfile, upsertDraftItem } from "./aboutDraft";
import type { TranslateLang } from "@/src/lib/translate";
import { Tooltip } from "@/src/components/ui/Tooltip";
import { Button } from "@/src/components/ui/button";
import {
  SiteSettings,
  DEFAULT_ABOUT_PAGE_CONTENT,
  AboutChapterItem,
  AboutMetricItem,
  AboutPageContent,
} from "@/src/types/siteSettings";
import type { AboutPhoto } from "@/src/types";

type AboutTab = "photos" | "chapters" | "profile";

export default function AboutPhotoManager() {
  const [photoSearch, setPhotoSearch] = useState("");
  const [activeTab, setActiveTab] = useState<AboutTab>("photos");

  // ── 1. About Photos CRUD ────────────────────────────────────────────────
  const { items, fetchItems, isLoading, loadFailed } = useAboutPhotos(true);
  const [photoForm, setPhotoForm, replacePhoto, photoDirty] = useDraftForm<AboutPhoto>({
    image_url: "",
    alt: "",
    caption: "",
    order: 0,
  });
  const [editPhotoId, setEditPhotoId] = useState<string | null>(null);
  const [isSubmittingPhoto, setIsSubmittingPhoto] = useState(false);

  // ── 2. About Page Content (Chapters + Profile/Metrics/Tags) ─────────────
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const chapters = settings?.about_page_content.chapters ?? [];
  const [initialProfile] = useState(() => profileDraft(DEFAULT_ABOUT_PAGE_CONTENT));
  const [aboutContent, setAboutContent, replaceProfile, profileDirty] = useDraftForm(initialProfile);
  const [isSavingContent, setIsSavingContent] = useState(false);

  // Chapter draft form
  const [chapterForm, setChapterForm, replaceChapter, chapterDirty] = useDraftForm<AboutChapterItem>({
    id: "",
    title: { id: "", en: "" },
    story: { id: "", en: "" },
    year_range: "",
  });

  // Metric draft form
  const [metricForm, setMetricForm, replaceMetric, metricDirty] = useDraftForm<AboutMetricItem>({
    id: "",
    value: "",
    label: { id: "", en: "" },
  });

  // Tag draft input
  const [newTag, setNewTag, replaceTag, tagDirty] = useDraftForm("");
  const [editTagId, setEditTagId] = useState<string | null>(null);

  const photoFeedback = useFormFeedback(photoForm);
  const chapterFeedback = useFormFeedback(chapterForm, !chapterForm.title.id.trim() || !chapterForm.story.id.trim() ? "id" : undefined);
  const metricFeedback = useFormFeedback(metricForm, !metricForm.label.id.trim() ? "id" : undefined);
  const profileFields = [
    ["about-profile-kicker", "label kecil", aboutContent.profile_kicker.id],
    ["about-profile-title", "judul utama", aboutContent.profile_heading.id],
    ["about-profile-bio", "bio", aboutContent.bio.id],
  ];
  const missingProfile = profileFields.find(([, , value]) => !value.trim());
  const profileFeedback = useFormFeedback(aboutContent, missingProfile ? "id" : undefined);
  useEditFocus(editPhotoId, "about-photo-alt", isLoading);
  useEditFocus(chapterForm.id, "about-chapter-title");
  useEditFocus(metricForm.id, "about-metric-value");
  useEditFocus(editTagId, "about-tag");
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const loadingNotice = useSettingsForEditing(data => {
    setSettings(data);
    replaceProfile(profileDraft(data.about_page_content));
  });

  // ── Photo handlers ──────────────────────────────────────────────────────
  const resetPhotoForm = () => {
    replacePhoto({ image_url: "", alt: "", caption: "", order: 0 });
    setEditPhotoId(null);
  };

  const handleSavePhoto = async () => {
    if (photoForm.image_url.trim() && !mediaFieldUrl(photoForm.image_url)) {
      toast.error("Gunakan alamat media HTTPS atau jalur lokal yang diawali /.");
      return;
    }
    if (!photoForm.image_url.trim()) return photoFeedback.fail("about-photo-upload", "Unggah foto atau video terlebih dahulu.");
    if (!photoForm.alt.trim()) return photoFeedback.fail("about-photo-alt", "Isi teks alternatif foto atau video.");
    setIsSubmittingPhoto(true);
    try {
      const nextOrder =
        items.length > 0
          ? Math.max(...items.map((item) => item.order || 0)) + 1
          : 1;
      const dataToSave = {
        image_url: mediaFieldUrl(photoForm.image_url),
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
      await fetchItems();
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
        setConfirmModal(null);
        setIsSubmittingPhoto(true);
        try {
          await aboutPhotosApi.delete(id);
          if (editPhotoId === id) resetPhotoForm();
          toast.success("Foto About berhasil dihapus");
          fetchItems();
        } catch (err) {
          console.error(err);
          await fetchItems();
          toast.error("Penghapusan tidak terkonfirmasi. Galeri dimuat ulang.");
        } finally {
          setIsSubmittingPhoto(false);
        }
      },
    });
  };

  // ── Persist about_page_content to Supabase ──────────────────────────────
  const persistAboutContent = async (section: AboutSection, nextContent: AboutPageContent, msg: string) => {
    if (!settings || isSavingContent) return false;
    setIsSavingContent(true);
    try {
      const saved = await siteSettingsApi.update({
        ...settings,
        about_page_content: nextContent,
      }, msg, { about: section });
      setSettings(saved);
      toast.success(msg);
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menyimpan konten Tentang Saya.",
      );
      return false;
    } finally {
      setIsSavingContent(false);
    }
  };

  // ── Chapter handlers ────────────────────────────────────────────────────
  const resetChapterForm = () => {
    replaceChapter({
      id: "",
      title: { id: "", en: "" },
      story: { id: "", en: "" },
      year_range: "",
    });
  };

  const handleSaveChapter = async () => {
    if (!chapterForm.title.id.trim()) return chapterFeedback.fail("about-chapter-title-id", "Isi judul bab dalam bahasa Indonesia (ID).", "id");
    if (!chapterForm.story.id.trim()) return chapterFeedback.fail("about-chapter-story-id", "Isi cerita dalam bahasa Indonesia (ID).", "id");
    const item: AboutChapterItem = {
      id: chapterForm.id,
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
    if (!settings) return;
    const nextChapters = upsertDraftItem(chapters, item);
    if (!nextChapters) return toast.error("Bab yang diedit tidak ditemukan atau ID tidak unik.");
    if (await persistAboutContent("chapters", { ...settings.about_page_content, chapters: nextChapters }, "Bab cerita berhasil disimpan!")) {
      resetChapterForm();
    }
  };

  const handleMoveChapter = async (id: string, dir: -1 | 1) => {
    const index = chapters.findIndex(ch => ch.id === id);
    const target = index + dir;
    if (!settings || index < 0 || target < 0 || target >= chapters.length) return;
    if (chapters.filter(ch => ch.id === id).length !== 1) return toast.error("ID bab tidak unik.");
    const nextChapters = [...chapters];
    const [moved] = nextChapters.splice(index, 1);
    nextChapters.splice(target, 0, moved);
    await persistAboutContent("chapters", { ...settings.about_page_content, chapters: nextChapters }, "Urutan bab cerita diperbarui!");
  };

  const handleDeleteChapter = (id: string) => {
    if (!settings || chapters.filter(ch => ch.id === id).length !== 1) return;
    if (chapters.length <= 1) {
      toast.error("Minimal harus ada 1 bab cerita.");
      return;
    }
    setConfirmModal({
      isOpen: true,
      title: "Hapus Bab Cerita?",
      message: "Bab ini beserta drafnya akan dihapus dari galeri 3D di halaman Tentang Saya.",
      onConfirm: async () => {
        setConfirmModal(null);
        const next = { ...settings.about_page_content, chapters: chapters.filter(ch => ch.id !== id) };
        if (await persistAboutContent("chapters", next, "Bab cerita berhasil dihapus!") && chapterForm.id === id) {
          resetChapterForm();
        }
      },
    });
  };

  // ── Metric handlers ─────────────────────────────────────────────────────
  const resetMetricForm = () => {
    replaceMetric({ id: "", value: "", label: { id: "", en: "" } });
  };

  const handleAddOrUpdateMetric = () => {
    if (!metricForm.value.trim()) return metricFeedback.fail("about-metric-value", "Isi nilai metrik.");
    if (!metricForm.label.id.trim()) return metricFeedback.fail("about-metric-label-id", "Isi label metrik dalam bahasa Indonesia (ID).", "id");
    const item: AboutMetricItem = {
      id: metricForm.id,
      value: metricForm.value.trim(),
      label: {
        id: metricForm.label.id.trim(),
        en: metricForm.label.en.trim() || metricForm.label.id.trim(),
      },
    };
    const metrics = upsertDraftItem(aboutContent.metrics, item);
    if (!metrics) return toast.error("Metrik yang diedit tidak ditemukan atau ID tidak unik.");
    setAboutContent({ ...aboutContent, metrics });
    resetMetricForm();
  };

  const resetTag = () => {
    replaceTag("");
    setEditTagId(null);
  };

  const handleAddOrUpdateTag = () => {
    const label = newTag.trim();
    if (!label) return;
    const tags = upsertDraftItem(aboutContent.tags, { id: editTagId ?? "", label });
    if (!tags) return toast.error("Tag yang diedit tidak ditemukan.");
    setAboutContent({ ...aboutContent, tags });
    resetTag();
  };

  const translateChapterForm = async (from: TranslateLang, to: TranslateLang) => {
    const [title, story] = await Promise.all([
      translateBilingual(chapterForm.title, from, to),
      translateBilingual(chapterForm.story, from, to),
    ]);
    if (title === chapterForm.title && story === chapterForm.story) return false;
    setChapterForm(current => current === chapterForm ? { ...current, title, story } : current);
  };

  const translateProfile = async (from: TranslateLang, to: TranslateLang) => {
    const [profile_kicker, profile_heading, bio] = await Promise.all([
      translateBilingual(aboutContent.profile_kicker, from, to),
      translateBilingual(aboutContent.profile_heading, from, to),
      translateBilingual(aboutContent.bio, from, to),
    ]);
    if (profile_kicker === aboutContent.profile_kicker && profile_heading === aboutContent.profile_heading && bio === aboutContent.bio) return false;
    setAboutContent(current => current === aboutContent ? { ...current, profile_kicker, profile_heading, bio } : current);
  };

  const saveProfile = async () => {
    if (!settings) return;
    if (missingProfile) return profileFeedback.fail(missingProfile[0] + "-id", `Isi ${missingProfile[1]} dalam bahasa Indonesia (ID).`, "id");
    if (metricDirty || tagDirty) {
      toast.info("Tambahkan, perbarui, atau batalkan isian metrik dan tag sebelum menyimpan profil.");
      return;
    }
    const next = withProfile(settings.about_page_content, aboutContent);
    if (await persistAboutContent("profile", next, "Profil, metrik & tag Tentang Saya berhasil disimpan!")) {
      replaceProfile(aboutContent);
    }
  };

  const tabs: { key: AboutTab; label: string; icon: React.ElementType }[] = [
    { key: "photos", label: "Galeri Foto", icon: Image },
    { key: "chapters", label: "Bab Cerita 3D", icon: BookOpen },
    { key: "profile", label: "Profil, Metrik & Tag", icon: UserCheck },
  ];

  const photoQuery = photoSearch.trim().toLocaleLowerCase();
  const visiblePhotos = items.filter((item) => !photoQuery || matchesListSearch(photoQuery, item.alt, item.caption));

  if (!settings) return loadingNotice;

  return (
    <div className="flex flex-col gap-6" inert={isSavingContent || isSubmittingPhoto}>
      <AdminPageHeader
        title={adminLabels.about}
        info="Kelola galeri foto, bab cerita 3D, profil, metrik, dan tag di halaman Tentang Saya."
      />

      {/* Tab Header */}
      <div className="flex flex-wrap gap-2 bg-card border border-border rounded-2xl p-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            aria-pressed={activeTab === tab.key}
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
          <AdminListStatus loading={isLoading} failed={loadFailed} name="galeri" hasData={!!items.length} retry={fetchItems} />
          <div className="flex flex-col gap-6" inert={loadFailed || isLoading}>
          <AdminCard
            feedback={photoFeedback}
            title={editPhotoId ? `Edit foto · ${items.find(item => item.id === editPhotoId)?.alt || photoForm.alt}` : "Tambah foto atau video"}
            compactHeader
            preview={
              <AdminDraftPreview
                fill
                controls={
                  <ImageUpload
                    value={photoForm.image_url}
                    onChange={(url) =>
                      setPhotoForm({ ...photoForm, image_url: url })
                    }
                    id="about-photo-upload" label="Unggah foto atau video (wajib)"
                    previewClassName="h-[3.875rem]"
                  />
                }
              >
                <DraftContentCard title={photoForm.alt} detail={photoForm.caption} image={photoForm.image_url} imagePlaceholder="Unggah foto atau video untuk melihat tampilan galeri." />
              </AdminDraftPreview>
            }
            actions={<AdminDraftActions resetLabel={editPhotoId ? "Batalkan edit foto" : "Kosongkan formulir foto"} onReset={() => { if (confirmDiscard(photoDirty)) resetPhotoForm(); }} disabled={isSubmittingPhoto} />}
            footer={<>
              <AdminBtn onClick={handleSavePhoto} disabled={isSubmittingPhoto}>
                {isSubmittingPhoto ? (
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                Simpan Foto
              </AdminBtn>
            </>}
          >
            <div className="grid gap-4">
              <div>
                <AdminFieldLabel htmlFor="about-photo-alt" required>Teks alternatif</AdminFieldLabel>
                <AdminInput id="about-photo-alt" required {...photoFeedback.field("about-photo-alt")}
                  placeholder="Contoh: Izzul sedang menyampaikan presentasi"
                  value={photoForm.alt}
                  onChange={(e) =>
                    setPhotoForm({ ...photoForm, alt: e.target.value })
                  }
                />
              </div>
              <div>
                <AdminFieldLabel htmlFor="about-photo-caption">Keterangan (opsional)</AdminFieldLabel>
                <AdminInput id="about-photo-caption"
                  placeholder="Contoh: Presentasi analisis keuangan"
                  value={photoForm.caption}
                  onChange={(e) =>
                    setPhotoForm({ ...photoForm, caption: e.target.value })
                  }
                />
              </div>

            </div>

          </AdminCard>

          <AdminCard
            title={`Daftar foto dan video (${visiblePhotos.length})`}
            compactHeader
            actions={<AdminListSearch label="Cari foto dan video" placeholder="Cari teks alternatif atau keterangan" value={photoSearch} onChange={setPhotoSearch} className="sm:w-64 sm:flex-none" />}
          >
            <div className="grid gap-3">
              {visiblePhotos.length === 0 ? isLoading || loadFailed ? null : (
                <AdminEmptyState
                  icon={Image}
                  actionLabel={items.length ? "Hapus pencarian" : undefined} onAction={() => setPhotoSearch("")}
                  title={items.length ? "Foto tidak ditemukan" : "Belum ada foto atau video"}
                  description={items.length ? "Coba kata kunci lain." : "Unggah foto melalui formulir di atas."}
                />
              ) : (
                visiblePhotos.map((item, index) => (
                  <div
                    key={item.id || `${item.image_url}-${index}`}
                    className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-2xl border border-border/80 bg-muted/20 hover:border-primary/40 transition-colors"
                  >
                    <div className="w-full sm:w-28 h-20 rounded-xl overflow-hidden bg-muted border border-border shrink-0">
                      <AssetImage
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
                        <Button variant="outline" size="table-action"
                          type="button"
                          onClick={() => {
                            if (!confirmDiscard(photoDirty)) return;
                            setEditPhotoId(item.id ?? null);
                            replacePhoto({ ...item });
                          }}
                          aria-label={`Edit foto ${item.alt}`}
                          className="text-muted-foreground"
                        >
                          <Edit2 size={14} />
                        </Button>
                      </Tooltip>
                      <Tooltip label="Hapus Foto" side="top">
                        <Button variant="outline" size="table-action"
                          type="button"
                          onClick={() => item.id && handleDeletePhoto(item.id)}
                          aria-label={`Hapus foto ${item.alt}`}
                          className="text-muted-foreground hover:bg-status-danger-bg hover:text-status-danger-fg"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </Tooltip>
                    </div>
                  </div>
                ))
              )}
            </div>
          </AdminCard>
          </div>
        </>
      )}

      {/* ===================== TAB 2: 3D LIFE CHAPTERS ===================== */}
      {activeTab === "chapters" && (
        <>
          <AdminCard
            feedback={chapterFeedback}
            title={chapterForm.id ? `Edit bab · ${chapterForm.title.id}` : "Tambah bab cerita"}
            compactHeader
            preview={<AdminDraftPreview fill bilingual>{(lang) => <DraftContentCard title={chapterForm.title[lang] || chapterForm.title.id} subtitle={chapterForm.year_range} detail={chapterForm.story[lang] || chapterForm.story.id} />}</AdminDraftPreview>}
            bilingual
            actions={<AdminDraftActions resetLabel={chapterForm.id ? "Batalkan edit bab" : "Kosongkan formulir bab"} onTranslate={translateChapterForm} onReset={() => { if (confirmDiscard(chapterDirty)) resetChapterForm(); }} disabled={isSavingContent} />}
            footer={<>
              <AdminBtn onClick={handleSaveChapter} disabled={isSavingContent}>
                <Save size={16} /> Simpan Bab Cerita
              </AdminBtn>
            </>}
          >
            <div className="space-y-4">
              <div>
                <AdminFieldLabel htmlFor="about-chapter-year">Rentang tahun atau label</AdminFieldLabel>
                <AdminInput id="about-chapter-year"
                  placeholder="2002 – 2014 / ROOTS / EXPLORATION"
                  value={chapterForm.year_range}
                  onChange={(e) =>
                    setChapterForm({ ...chapterForm, year_range: e.target.value })
                  }
                />
              </div>

              <BilingualInput
                id="about-chapter-title"
                label="Judul Bab (Navigasi Bawah)"
                required
                value={chapterForm.title}
                onChange={(title) => setChapterForm({ ...chapterForm, title })}
              />

              <BilingualInput
                id="about-chapter-story"
                label="Kalimat Cerita Utama"
                required
                value={chapterForm.story}
                onChange={(story) => setChapterForm({ ...chapterForm, story })}
                multiline
                rows={2}
              />
            </div>

          </AdminCard>

          <AdminCard
            title={`Daftar Bab Cerita (${chapters.length})`}
            info="Urutan bab menentukan urutan tampil saat pengunjung menggulir sub halaman Tentang Saya."
            icon={BookOpen}
          >
            <div className="space-y-3">
              {chapters.map((ch, idx) => (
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
                      <Button variant="outline" size="table-action"
                        type="button"
                        disabled={idx === 0 || isSavingContent}
                        onClick={() => handleMoveChapter(ch.id, -1)}
                        aria-label={`Naik · ${ch.title.id}`}
                        className="text-muted-foreground"
                      >
                        <ArrowUp size={14} />
                      </Button>
                    </Tooltip>
                    <Tooltip label="Geser Turun" side="top">
                      <Button variant="outline" size="table-action"
                        type="button"
                        disabled={
                          idx === chapters.length - 1 || isSavingContent
                        }
                        onClick={() => handleMoveChapter(ch.id, 1)}
                        aria-label={`Turun · ${ch.title.id}`}
                        className="text-muted-foreground"
                      >
                        <ArrowDown size={14} />
                      </Button>
                    </Tooltip>
                    <Tooltip label="Edit Bab" side="top">
                      <Button variant="outline" size="table-action"
                        type="button"
                        onClick={() => {
                          if (!confirmDiscard(chapterDirty)) return;
                          replaceChapter(ch);
                        }}
                        aria-label={`Edit bab ${ch.title.id}`}
                        className="text-muted-foreground"
                      >
                        <Edit2 size={14} />
                      </Button>
                    </Tooltip>
                    <Tooltip label="Hapus Bab" side="top">
                      <Button variant="outline" size="table-action"
                        type="button"
                        onClick={() => handleDeleteChapter(ch.id)}
                        aria-label={`Hapus bab ${ch.title.id}`}
                        className="text-muted-foreground hover:bg-status-danger-bg hover:text-status-danger-fg"
                      >
                        <Trash2 size={14} />
                      </Button>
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
            feedback={profileFeedback} title="Profil ringkas dan bio"
            compactHeader
            preview={<AdminDraftPreview fill bilingual>{(lang) => <DraftContentCard subtitle={aboutContent.profile_kicker[lang]} title={aboutContent.profile_heading[lang]} detail={aboutContent.bio[lang]} />}</AdminDraftPreview>}
            bilingual
            actions={<AdminDraftActions
              onTranslate={translateProfile} resetLabel="Pulihkan profil bawaan"
              onReset={() => confirmDiscard(profileDirty) && setAboutContent((current) => ({
                ...current,
                profile_kicker: DEFAULT_ABOUT_PAGE_CONTENT.profile_kicker,
                profile_heading: DEFAULT_ABOUT_PAGE_CONTENT.profile_heading,
                bio: DEFAULT_ABOUT_PAGE_CONTENT.bio,
              }))}
              disabled={isSavingContent}
            />}
            footer={<AdminBtn onClick={saveProfile} disabled={isSavingContent}><Save size={16} /> Simpan Profil</AdminBtn>}
          >
            <div className="space-y-4">
              <BilingualInput
                id="about-profile-kicker"
                label="Label Kecil (Kicker)"
                required
                value={aboutContent.profile_kicker}
                onChange={(profile_kicker) =>
                  setAboutContent({ ...aboutContent, profile_kicker })
                }
              />
              <BilingualInput
                id="about-profile-title"
                label="Judul Utama"
                required
                value={aboutContent.profile_heading}
                onChange={(profile_heading) =>
                  setAboutContent({ ...aboutContent, profile_heading })
                }
              />
              <BilingualInput
                id="about-profile-bio"
                label="Paragraf Bio Lengkap"
                required
                value={aboutContent.bio}
                onChange={(bio) => setAboutContent({ ...aboutContent, bio })}
                multiline
                rows={4}
              />
            </div>

          </AdminCard>

          <AdminCard
            feedback={metricFeedback} title={metricForm.id ? `Edit metrik · ${metricForm.label.id}` : "Tambah metrik"}
            compactHeader
            preview={<AdminDraftPreview fill bilingual>{(lang) => <DraftContentCard title={metricForm.value} detail={metricForm.label[lang] || metricForm.label.id} />}</AdminDraftPreview>}
            bilingual
            actions={<AdminDraftActions resetLabel={metricForm.id ? "Batalkan edit metrik" : "Kosongkan formulir metrik"} onReset={() => { if (confirmDiscard(metricDirty)) resetMetricForm(); }} onTranslate={async (from, to) => {
              const label = await translateBilingual(metricForm.label, from, to);
              if (label === metricForm.label) return false;
              setMetricForm((current) => current === metricForm ? { ...current, label } : current);
            }} disabled={isSavingContent} />}
            footer={<AdminBtn onClick={handleAddOrUpdateMetric} disabled={isSavingContent}>
              <Plus size={15} /> {metricForm.id ? "Perbarui Baris Metrik" : "Tambah Metrik"}
            </AdminBtn>}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <AdminFieldLabel htmlFor="about-metric-value" required>Angka atau nilai</AdminFieldLabel>
                <AdminInput id="about-metric-value" required {...metricFeedback.field("about-metric-value")}
                  placeholder="3.74 / 200+ / 3.000+"
                  value={metricForm.value}
                  onChange={(e) =>
                    setMetricForm({ ...metricForm, value: e.target.value })
                  }
                />
              </div>
              <BilingualInput id="about-metric-label" label="Label Metrik" required value={metricForm.label} onChange={(label) => setMetricForm({ ...metricForm, label })} />
            </div>

          </AdminCard>

          <AdminCard title="Daftar Metrik" compactHeader>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {aboutContent.metrics.map((m) => (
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
                      <Button variant="outline" size="table-action"
                        type="button"
                        onClick={() => {
                          if (confirmDiscard(metricDirty)) replaceMetric(m);
                        }}
                        aria-label={`Edit metrik ${m.label.id}`}
                        className="text-muted-foreground"
                      >
                        <Edit2 size={12} />
                      </Button>
                    </Tooltip>
                    <Tooltip label="Hapus Metrik" side="top">
                      <Button variant="outline" size="table-action"
                        type="button"
                        onClick={() => {
                          if (aboutContent.metrics.filter(item => item.id === m.id).length !== 1) {
                            toast.error("ID metrik tidak unik.");
                            return;
                          }
                          if (metricForm.id === m.id) {
                            if (!confirmDiscard(metricDirty)) return;
                            resetMetricForm();
                          }
                          setAboutContent({ ...aboutContent, metrics: aboutContent.metrics.filter(item => item.id !== m.id) });
                        }}
                        aria-label={`Hapus metrik ${m.label.id}`}
                        className="text-muted-foreground hover:bg-status-danger-bg hover:text-status-danger-fg"
                      >
                        <Trash2 size={12} />
                      </Button>
                    </Tooltip>
                  </div>
                </div>
              ))}
            </div>
          </AdminCard>

          <AdminCard
            title="Tag Keahlian"
            compactHeader
            preview={<AdminDraftPreview fill><div className="flex flex-wrap gap-2 p-4">{[...aboutContent.tags, ...(newTag.trim() && editTagId === null ? [{ id: "new", label: newTag }] : [])].map((tag) => <span className="rounded-md border border-primary/25 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary" key={tag.id}>{editTagId === tag.id && newTag.trim() ? newTag : tag.label}</span>)}</div></AdminDraftPreview>}
            actions={<AdminDraftActions
              resetLabel="Pulihkan tag bawaan"
              onReset={() => {
                if (!confirmDiscard(tagDirty || profileDirty)) return;
                setAboutContent((current) => ({ ...current, tags: profileDraft(DEFAULT_ABOUT_PAGE_CONTENT).tags }));
                resetTag();
              }}
              disabled={isSavingContent}
            />}
            footer={<>
              <AdminBtn
                onClick={saveProfile}
                disabled={isSavingContent}
              >
                {isSavingContent ? (
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                Simpan Profil
              </AdminBtn>
            </>}
          >
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <div className="flex-1">
                <AdminFieldLabel htmlFor="about-tag">Nama tag</AdminFieldLabel>
                <AdminInput id="about-tag"
                  placeholder="Akuntansi Syariah / CTT / Finance, Accounting & Tax"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                />
              </div>
              <div className="flex items-end justify-end gap-2 pb-3">
                {editTagId !== null && (
                  <AdminBtn
                    variant="secondary"
                    onClick={() => {
                      if (confirmDiscard(tagDirty)) resetTag();
                    }}
                  >
                    <X size={15} /> Batal
                  </AdminBtn>
                )}
                <AdminBtn variant="secondary" onClick={handleAddOrUpdateTag}>
                  <Plus size={15} />
                  {editTagId !== null ? "Perbarui Tag" : "Tambah Tag"}
                </AdminBtn>
              </div>
            </div>

          </AdminCard>

          <AdminCard title="Daftar Tag Keahlian" compactHeader>
            <div className="flex flex-wrap gap-2">
              {aboutContent.tags.map((tag) => (
                <div
                  key={tag.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-primary/25 bg-primary/10 text-primary text-xs font-bold italic"
                >
                  <span>{tag.label}</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirmDiscard(tagDirty)) return;
                      setEditTagId(tag.id);
                      replaceTag(tag.label);
                    }}
                    aria-label={`Edit tag ${tag.label}`}
                    className="hover:text-foreground cursor-pointer"
                  >
                    <Edit2 size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editTagId === tag.id) {
                        if (!confirmDiscard(tagDirty)) return;
                        resetTag();
                      }
                      setAboutContent({ ...aboutContent, tags: aboutContent.tags.filter(item => item.id !== tag.id) });
                    }}
                    aria-label={`Hapus tag ${tag.label}`}
                    className="hover:text-destructive cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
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
