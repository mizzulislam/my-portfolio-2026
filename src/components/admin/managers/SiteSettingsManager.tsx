import React, { useState, useEffect, useRef } from "react";
import {
  Save,
  Eye,
  Sparkles,
  Clapperboard,
  Share2,
  IdCard,
  FileText,
  Upload,
  Trash2,
  ExternalLink,
  Sliders,
} from "lucide-react";
import {
  SiteSettings,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_LANDING_CONTENT,
  DEFAULT_NON_FORMAL_PROMPT_TEMPLATE,
  Bilingual,
  HeroContent,
  ShowcaseContent,
  NonFormalCertPos,
} from "@/src/types/siteSettings";
import { mediaUrl, mediaFieldUrl, validateContactChannels } from "@/src/types/portfolioContent";
import { siteSettingsApi, SITE_SETTINGS_UPDATED_EVENT } from "@/src/lib/api/siteSettings";
import { getSafeImageUrl, isVideoMediaUrl, uploadDocumentToSupabase } from "@/src/lib/imageHelper";
import { isMediaCarouselValue, parseMediaList } from "@/src/lib/mediaCarousel";
import { AssetImage } from "@/src/components/ui/creative-ledger/AssetImage";
import { PortfolioVideo } from "@/src/components/ui/creative-ledger/PortfolioVideo";
import { translateText, TranslateLang } from "@/src/lib/translate";
import { toast } from "sonner";
import { PageHeader } from "@/src/components/shared/page-header";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { Textarea } from "@/src/components/ui/textarea";
import { Spinner } from "@/src/components/ui/empty";
import { ImageUpload } from "../AdminSharedUI";
import { BilingualInput } from "../AdminBilingualInput";
import { AdminEditorLanguage } from "../AdminEditorLanguage";
import { AdminDraftActions, translateBilingual } from "../AdminDraftActions";
import { Tooltip } from "@/src/components/ui/Tooltip";
import { WorkDeskContentEditor, WorkDeskImageField } from "./WorkDeskContentEditor";
import { lanyardImageUrl, workImageUrl } from "@/src/features/work-experience/workDeskContent";
import { LanyardDesignPreview } from "@/src/features/work-experience/WorkBadge";
import { applySiteEditorScope, experienceCopyKeys, getSiteEditorScope, hasSiteEditorChanges, siteEditorScopes, type SiteEditorMode, type SiteEditorScope } from "./siteEditorScope";
import { WorkDeskPreview } from "./WorkDeskPreview";
import { WorkApproachContentEditor } from "./WorkApproachContentEditor";
import { portfolioModeLabels, type PortfolioMode } from "@/src/types/portfolioMode";
import type { WorkApproachContent } from "@/src/types/workApproachContent";

/* ---------------------------------------------------------------------------
 * Small building blocks
 * ------------------------------------------------------------------------- */

function SectionCard({
  icon: Icon,
  title,
  description,
  children,
  footer,
}: {
  icon: React.ElementType;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="border-b border-border/70 px-6 py-4">
        <div className="flex items-center gap-2">
          <Icon className="size-4 text-primary shrink-0" />
          <CardTitle className="text-base">{title}</CardTitle>
        </div>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="p-6">{children}</CardContent>
      {footer && (
        <CardFooter className="border-t border-border/70 px-6 py-3.5 bg-muted/15 flex flex-wrap items-center justify-end gap-2">
          {footer}
        </CardFooter>
      )}
    </Card>
  );
}

function TextInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  hint,
  required,
  type,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  required?: boolean;
  type?: string;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id} required={required}>
        {label}
      </FieldLabel>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {hint && <FieldDescription>{hint}</FieldDescription>}
    </Field>
  );
}

function CertificateLayoutSettings({ form, setForm }: {
  form: SiteSettings;
  setForm: React.Dispatch<React.SetStateAction<SiteSettings>>;
}) {
  const items = form.landing_content.non_formal_certs ?? [];
  const template = form.landing_content.non_formal_prompt_template ?? "";
  const setTemplate = (non_formal_prompt_template: string) => setForm((current) => ({
    ...current, landing_content: { ...current.landing_content, non_formal_prompt_template },
  }));
  const updatePosition = (id: string, view: "stackedPos" | "spreadPos", patch: Partial<NonFormalCertPos>) => setForm((current) => ({
    ...current,
    landing_content: {
      ...current.landing_content,
      non_formal_certs: current.landing_content.non_formal_certs?.map((entry) => entry.id === id ? { ...entry, [view]: { ...entry[view], ...patch } } : entry),
    },
  }));
  return (
    <SectionCard icon={Sliders} title="Tata letak sertifikat non-formal" footer={<>
      <Button type="button" variant="outline" size="sm" onClick={() => setTemplate(DEFAULT_NON_FORMAL_PROMPT_TEMPLATE)}>Pulihkan template bawaan</Button>
      <Button type="button" variant="outline" size="sm" onClick={async () => {
        try { await navigator.clipboard.writeText(template); toast.success("Template disalin."); }
        catch { toast.error("Template gagal disalin."); }
      }}>Salin template</Button>
    </>}>
      <div className="space-y-3">
        <Field>
          <FieldLabel htmlFor="non-formal-prompt">Template prompt aset</FieldLabel>
          <Textarea id="non-formal-prompt" rows={4} value={template} onChange={(event) => setTemplate(event.target.value)} />
        </Field>
        {items.map((entry) => (
          <details key={entry.id} className="rounded-lg border border-border px-4 py-3">
            <summary className="cursor-pointer text-sm font-semibold">{entry.title.id}</summary>
            <div className="mt-4 space-y-4">
              {([["stackedPos", "Di buku terbuka"], ["spreadPos", "Di rak atas"]] as const).map(([view, label]) => (
                <fieldset key={view} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <legend className="mb-2 text-sm font-medium">{label}</legend>
                  {([["left", "Kiri"], ["top", "Atas"], ["width", "Lebar"]] as const).map(([key, field]) => (
                    <TextInput key={key} id={`${entry.id}-${view}-${key}`} label={field} value={entry[view][key]} onChange={(value) => updatePosition(entry.id, view, { [key]: value })} />
                  ))}
                  <TextInput id={`${entry.id}-${view}-z`} type="number" label="Lapisan" value={String(entry[view].zIndex)} onChange={(value) => {
                    if (value && Number.isFinite(Number(value))) updatePosition(entry.id, view, { zIndex: Number(value) });
                  }} />
                </fieldset>
              ))}
            </div>
          </details>
        ))}
      </div>
    </SectionCard>
  );
}

function ResumeFileUpload({
  value,
  onChange,
}: {
  value: string;
  onChange: (url: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Format file harus PDF (.pdf).");
      return;
    }

    setUploading(true);
    try {
      const publicUrl = await uploadDocumentToSupabase(file);
      onChange(publicUrl);
      toast.success("Dokumen CV berhasil diunggah!");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal mengunggah dokumen CV.",
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const fileName = value
    ? decodeURIComponent(value.split("/").pop()?.split("?")[0] || "CV.pdf")
    : "";

  return (
    <Field className="sm:col-span-2 lg:col-span-3">
      <FieldLabel>Dokumen CV (PDF)</FieldLabel>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileChange}
        className="hidden"
      />

      {value ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="size-9 rounded-lg bg-primary/10 border border-primary/25 text-primary flex items-center justify-center shrink-0">
              <FileText className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground truncate">
                {fileName}
              </p>
              <p className="text-[11px] text-muted-foreground truncate">
                Dokumen CV aktif untuk tombol Lihat CV
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Tooltip label="Lihat file CV" side="top">
              <Button type="button" size="sm" variant="outline" asChild>
                <a href={value} target="_blank" rel="noreferrer">
                  <ExternalLink className="size-3.5" />
                  <span>Lihat</span>
                </a>
              </Button>
            </Tooltip>
            <Button
              type="button"
              size="sm"
              variant="outline"
              loading={uploading}
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
            >
              <Upload className="size-3.5" />
              <span>{uploading ? "Mengunggah..." : "Ganti File"}</span>
            </Button>
            <Tooltip label="Hapus CV" side="top">
              <Button
                type="button"
                size="icon"
                variant="destructive"
                onClick={() => onChange("")}
                aria-label="Hapus CV"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </Tooltip>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="w-full py-5 px-4 rounded-xl border-2 border-dashed border-border hover:border-primary/50 hover:bg-primary/5 bg-muted/20 transition-all flex items-center justify-center gap-2.5 text-muted-foreground hover:text-primary disabled:opacity-50 cursor-pointer"
        >
          <Upload className="size-4" />
          <span className="text-xs font-semibold">
            {uploading ? "Mengunggah dokumen..." : "Upload Dokumen CV (PDF, maks 10MB)"}
          </span>
        </button>
      )}
      <FieldDescription>
        Unggah file CV dalam format PDF. Kosongkan jika ingin menyembunyikan tombol CV di Section 2.
      </FieldDescription>
    </Field>
  );
}

/* ---------------------------------------------------------------------------
 * Manager
 * ------------------------------------------------------------------------- */

export default function SiteSettingsManager({ mode, portfolioMode }: { mode: SiteEditorMode; portfolioMode: PortfolioMode }) {
  const [form, setForm] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [savedSettings, setSavedSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [previewLang, setPreviewLang] = useState<"id" | "en">("id");
  const [heroLang, setHeroLang] = useState<TranslateLang>("id");
  const [translatingKey, setTranslatingKey] = useState<string | null>(null);

  useEffect(() => {
    siteSettingsApi.get().then((data) => {
      setForm(data);
      setSavedSettings(data);
      setIsLoading(false);
    });
  }, []);

  const activeScope = getSiteEditorScope(mode, portfolioMode);
  const activeScopes: SiteEditorScope[] = mode === "work-approach" ? [activeScope, "work-approach-label"] : [activeScope];
  const scoped = activeScopes.reduce((draft, scope) => applySiteEditorScope(draft, form, scope), savedSettings);
  const dirtyScopes = siteEditorScopes.filter((scope) => hasSiteEditorChanges(savedSettings, form, scope));
  const isDirty = dirtyScopes.length > 0;
  const isScopeDirty = activeScopes.some((scope) => dirtyScopes.includes(scope));
  useEffect(() => {
    if (!isDirty) return;
    const confirmExit = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", confirmExit);
    return () => window.removeEventListener("beforeunload", confirmExit);
  }, [isDirty]);

  useEffect(() => {
    if (isLoading || isSubmitting) return;
    const sync = (event: Event) => {
      const settings = (event as CustomEvent<SiteSettings>).detail;
      if (!settings || dirtyScopes.some((scope) => hasSiteEditorChanges(savedSettings, settings, scope))) return;
      setForm((draft) => dirtyScopes.reduce((updated, scope) => applySiteEditorScope(updated, draft, scope), settings));
      setSavedSettings(settings);
    };
    window.addEventListener(SITE_SETTINGS_UPDATED_EVENT, sync);
    return () => window.removeEventListener(SITE_SETTINGS_UPDATED_EVENT, sync);
  }, [dirtyScopes, isLoading, isSubmitting, savedSettings]);

  const hero = form.landing_content.hero;
  const showcase = form.landing_content.showcase;

  const setHero = <K extends keyof HeroContent>(key: K, value: HeroContent[K]) =>
    setForm((f) => ({
      ...f,
      landing_content: {
        ...f.landing_content,
        hero: { ...f.landing_content.hero, [key]: value },
      },
    }));

  const setShowcase = <K extends keyof ShowcaseContent>(
    key: K,
    value: ShowcaseContent[K],
  ) =>
    setForm((f) => ({
      ...f,
      landing_content: {
        ...f.landing_content,
        showcase: { ...f.landing_content.showcase, [key]: value },
      },
    }));

  const setField = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleTranslateSection = async (
    section: "hero" | "showcase",
    from: TranslateLang,
    to: TranslateLang,
  ) => {
    const key = `${section}-${from}-${to}`;
    setTranslatingKey(key);
    try {
      if (section === "hero") {
        const fields = [
          "intro",
          "presents",
          "title",
        ] as const;
        const results = await Promise.all(
          fields.map((k) => translateText(hero[k][from], from, to)),
        );
        setForm((f) => {
          const next = { ...f.landing_content.hero };
          fields.forEach((k, idx) => {
            if (results[idx] && next[k][from] === hero[k][from] && next[k][to] === hero[k][to]) {
              next[k] = { ...next[k], [to]: results[idx] };
            }
          });
          return {
            ...f,
            landing_content: { ...f.landing_content, hero: next },
          };
        });
      } else {
        const fields = ["label", "quote"] as const;
        const results = await Promise.all(
          fields.map((k) => translateText(showcase[k][from], from, to)),
        );
        setForm((f) => {
          const next = { ...f.landing_content.showcase };
          fields.forEach((k, idx) => {
            next[k] = { ...next[k], [to]: results[idx] || next[k][to] };
          });
          return {
            ...f,
            landing_content: { ...f.landing_content, showcase: next },
          };
        });
      }
      toast.success(
        `Terjemahan ${from.toUpperCase()} → ${to.toUpperCase()} selesai! Silakan periksa hasilnya sebelum menyimpan.`,
      );
    } catch {
      toast.error("Gagal menerjemahkan teks. Coba lagi beberapa saat.");
    } finally {
      setTranslatingKey(null);
    }
  };

  const handleSave = async () => {
    if (mode === "hero" && [form.landing_content.hero.backdrop_url, form.landing_content.showcase.video_url]
      .some(url => url?.trim() && !mediaFieldUrl(url))) {
      toast.error("Gunakan alamat media HTTPS atau jalur lokal yang diawali /.");
      return;
    }
    if (mode === "settings") {
      if ([scoped.linkedin_url, scoped.github_url, scoped.instagram_url, scoped.youtube_url, scoped.resume_url]
        .some(url => url?.trim() && !mediaUrl(url))) {
        toast.error("Periksa tautan profil dan CV. Gunakan HTTPS atau jalur lokal yang diawali /.");
        return;
      }
      const channelError = validateContactChannels(scoped);
      if (channelError) {
        toast.error(channelError);
        return;
      }
    }
    if (mode === "work-approach") {
      const { photoUrl, steps } = scoped.landing_content.work_approach[portfolioMode];
      if (photoUrl.trim() && !workImageUrl(photoUrl.trim())) {
        toast.error(`Gunakan tautan HTTPS atau path lokal untuk media ${portfolioModeLabels[portfolioMode]}.`);
        return;
      }
      const emptyStep = steps.findIndex(({ title, description }) =>
        ![title.id, title.en, description.id, description.en].some((text) => text.trim()));
      if (emptyStep >= 0) {
        toast.error(`Isi atau hapus langkah ${emptyStep + 1} pada ${portfolioModeLabels[portfolioMode]}.`);
        return;
      }
    } else {
      const { assets, notes, stickers } = scoped.landing_content.work_desk;
      const strap = scoped.landing_content.work_id_card_lanyard_url;
      if (strap?.trim() && !lanyardImageUrl(strap)) {
        toast.error("Gunakan satu gambar untuk tali lanyard dari tautan HTTPS atau jalur lokal yang diawali /.");
        return;
      }
      const workImages = [
        ...Object.values(assets),
        ...notes.map((note) => note.avatar),
        ...stickers.map((sticker) => sticker.image),
        scoped.landing_content.work_id_card_holder_url ?? "",
        scoped.landing_content.work_id_card_image_url ?? "",
      ];
      if (workImages.some((url) => url.trim() && !workImageUrl(url))) {
        toast.error("Periksa URL gambar di Pengalaman Kerja & Organisasi. Gunakan tautan HTTPS atau path /assets/.");
        return;
      }
    }
    setIsSubmitting(true);
    try {
      const auditDetails = mode === "work-approach" ? `Konten Cara Saya Bekerja di ${portfolioModeLabels[portfolioMode]} diperbarui.` : undefined;
      const saved = await siteSettingsApi.update(scoped, auditDetails);
      setSavedSettings(saved);
      setForm((current) => siteEditorScopes.reduce((merged, scope) => {
        const baseline = activeScopes.includes(scope) ? form : savedSettings;
        return hasSiteEditorChanges(baseline, current, scope)
          ? applySiteEditorScope(merged, current, scope)
          : merged;
      }, saved));
      toast.success("Pengaturan situs berhasil disimpan dan ditampilkan di portofolio.");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan pengaturan situs ke database.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <Spinner className="size-8 text-primary" />
        <p className="text-muted-foreground text-xs font-medium">
          Memuat pengaturan situs...
        </p>
      </div>
    );
  }

  const quoteLines = (showcase.quote[previewLang] || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const titles = {
    hero: ["Hero", "Kelola sapaan, judul, dan gambar latar bagian pembuka."],
    "about-me": ["About Me", "Kelola kutipan dan video pada section Tentang Saya di beranda."],
    experience: ["Meja Kerja & Dialog", "Kelola slide sticky notes, stiker, ID Card, dan tali lanyard."],
    "work-approach": ["Cara Saya Bekerja", "Kelola teks, media (foto/video), dan langkah kerja pada Section 5 di halaman portofolio."],
    settings: ["Pengaturan Situs", "Kelola identitas, kontak, tooltip, navigasi, dan posisi aset."],
  };
  const [title, description] = titles[mode];
  const updateDesk: React.ComponentProps<typeof WorkDeskContentEditor>["onChange"] = (update) => setForm((current) => ({
    ...current,
    landing_content: { ...current.landing_content, work_desk: update(current.landing_content.work_desk) },
  }));
  const updateApproach = (update: (content: WorkApproachContent) => WorkApproachContent) => setForm((current) => ({
    ...current,
    landing_content: { ...current.landing_content, work_approach: update(current.landing_content.work_approach) },
  }));
  const updateActiveApproach: React.ComponentProps<typeof WorkApproachContentEditor>["onChange"] = (update) =>
    updateApproach((current) => ({ ...current, [portfolioMode]: update(current[portfolioMode]) }));
  const updateCardImage = (key: "work_id_card_image_url" | "work_id_card_holder_url" | "work_id_card_lanyard_url", url: string) => setForm((current) => ({
    ...current,
    landing_content: { ...current.landing_content, [key]: url },
  }));
  const workDesk = form.landing_content.work_desk;
  const savedDesk = savedSettings.landing_content.work_desk;
  const savedNotes = new Set(savedDesk.notes.map(({ id }) => id));
  const savedStickers = new Set(savedDesk.stickers.map(({ id }) => id));
  const editorLanguage = mode === "hero"
    ? { language: heroLang, setLanguage: setHeroLang }
    : { language: previewLang, setLanguage: setPreviewLang };

  const translateDesk = async (from: TranslateLang, to: TranslateLang) => {
    const [labels, notes] = await Promise.all([
      Promise.all(experienceCopyKeys.map(async (key) => [key, await translateBilingual(workDesk.labels[key], from, to)] as const)),
      Promise.all(workDesk.notes.map(async (note) => {
        const [title, text] = await Promise.all([
          translateBilingual(note.title, from, to),
          translateBilingual(note.text, from, to),
        ]);
        return { ...note, title, text };
      })),
    ]);
    updateDesk((current) => current === workDesk ? {
      ...current,
      labels: { ...current.labels, ...Object.fromEntries(labels) },
      notes,
    } : current);
  };

  const approach = form.landing_content.work_approach;
  const translateApproach = async (from: TranslateLang, to: TranslateLang) => {
    const translate = (text: Bilingual) => translateBilingual(text, from, to);
    const copy = approach[portfolioMode];
    const [label, title, description, photoAlt, steps] = await Promise.all([
      translate(approach.label),
      translate(copy.title),
      translate(copy.description),
      translate(copy.photoAlt),
      Promise.all(copy.steps.map(async (step) => {
        const [title, description] = await Promise.all([translate(step.title), translate(step.description)]);
        return { ...step, title, description };
      })),
    ]);
    updateApproach((current) => ({
      ...current,
      label: current.label === approach.label ? label : current.label,
      [portfolioMode]: current[portfolioMode] === copy ? { ...copy, title, description, photoAlt, steps } : current[portfolioMode],
    }));
  };
  const sectionTitles = {
    hero: "Section 1 — Hero",
    "about-me": "Section 2 — Tentang Saya",
    experience: "Konten Meja Kerja",
    "work-approach": "Section 5 — Cara Saya Bekerja",
  };
  const translators = {
    hero: (from: TranslateLang, to: TranslateLang) => handleTranslateSection("hero", from, to),
    "about-me": (from: TranslateLang, to: TranslateLang) => handleTranslateSection("showcase", from, to),
    experience: translateDesk,
    "work-approach": translateApproach,
  };

  const unsavedApproachModes = (["analyst", "creator"] as const)
    .filter((variant) => dirtyScopes.includes(getSiteEditorScope("work-approach", variant)))
    .map((variant) => portfolioModeLabels[variant]);
  const draftStatus = mode === "work-approach"
    ? [
      unsavedApproachModes.length > 0 && `Draf belum disimpan di ${unsavedApproachModes.join(" dan ")}`,
      dirtyScopes.includes("work-approach-label") && "Label Section belum disimpan",
    ].filter(Boolean).join(" · ")
    : isScopeDirty && "Perubahan belum disimpan";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={title}
        actions={draftStatus && <span role="status" className="text-sm font-medium text-muted-foreground">{draftStatus}</span>}
        description={description}
      />

      <AdminEditorLanguage.Provider value={mode === "settings" ? undefined : editorLanguage}>
      <Card>
        {mode !== "settings" && (
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-3 sm:px-6">
            <CardTitle className={mode === "hero" ? "text-base font-medium" : "text-base"}>
              {sectionTitles[mode]}
            </CardTitle>
            <AdminDraftActions
              onTranslate={translators[mode]}
              onReset={() => setForm((current) => activeScopes.reduce(
                (draft, scope) => applySiteEditorScope(draft, mode === "experience" ? savedSettings : DEFAULT_SITE_SETTINGS, scope),
                current,
              ))}
              disabled={isSubmitting}
            />
          </CardHeader>
        )}
        <CardContent className="p-4 sm:p-6 flex flex-col gap-6">
          {mode === "hero" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)]">
              <FieldGroup className="min-w-0">
                <BilingualInput
                  id="hero-intro"
                  language={heroLang}
                  label="Kalimat Sapaan"
                  value={hero.intro}
                  onChange={(v) => setHero("intro", v)}
                  hint="Muncul kata demi kata saat scroll, lalu mengecil ke baris atas."
                />
                <BilingualInput
                  id="hero-presents"
                  language={heroLang}
                  label="Teks Bergantian (Kicker)"
                  value={hero.presents}
                  onChange={(v) => setHero("presents", v)}
                  hint="Bergantian dengan kalimat sapaan setiap 3,5 detik."
                />
                <BilingualInput
                  id="hero-title"
                  language={heroLang}
                  label="Judul Besar"
                  value={hero.title}
                  onChange={(v) => setHero("title", v)}
                  hint="Ditampilkan huruf kapital, muncul huruf demi huruf."
                />
                <Field>
                  <FieldLabel htmlFor="hero-backdrop">Media Latar Hero (Foto / Video / Carousel)</FieldLabel>
                  <ImageUpload
                    value={hero.backdrop_url}
                    onChange={(url) => setHero("backdrop_url", url)}
                    label="Unggah Foto / Video Latar"
                  />
                  {isMediaCarouselValue(hero.backdrop_url) ? (
                    <FieldDescription>
                      Mode carousel aktif ({parseMediaList(hero.backdrop_url).length} slide). Kelola urutan atau tambah media pada panel di atas.
                    </FieldDescription>
                  ) : (
                    <>
                      <Input
                        id="hero-backdrop"
                        value={hero.backdrop_url}
                        onChange={(e) => setHero("backdrop_url", e.target.value)}
                        placeholder="/assets/creative-ledger/hero/backdrop.webp"
                      />
                      <FieldDescription>
                        Upload foto, video, atau pilih Mode Carousel untuk beberapa foto, atau isi path/URL. Kosongkan untuk memakai media default.
                      </FieldDescription>
                    </>
                  )}
                </Field>
              </FieldGroup>

              <div className="flex min-w-0 flex-col gap-1.5">
                <h4 className="text-xs font-medium leading-normal">Pratinjau Langsung</h4>
                <div aria-label="Pratinjau langsung Hero" role="region" className="relative flex aspect-video min-h-52 min-w-0 flex-1 items-center justify-center overflow-hidden rounded-2xl border border-border bg-background lg:aspect-auto">
                  <AssetImage
                    src={getSafeImageUrl(hero.backdrop_url || DEFAULT_LANDING_CONTENT.hero.backdrop_url)}
                    alt=""
                    className="absolute inset-0 size-full object-cover object-bottom opacity-70"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-background/55 via-background/25 to-background/80" />
                  <div className="relative flex w-full min-w-0 flex-col items-center gap-2 break-words px-4 py-6 text-center">
                    <p className="text-xs text-white/75 sm:text-sm">
                      {hero.presents[heroLang] || hero.intro[heroLang]}
                    </p>
                    <p className="font-display text-3xl font-extrabold uppercase leading-none tracking-tight text-white sm:text-4xl xl:text-5xl">
                      {hero.title[heroLang]}
                    </p>
                    <p className="text-xs text-white sm:text-sm">
                      <span className="font-bold">{hero.mode_fat_label[heroLang]}</span>
                      <span className="mx-2 text-white/50">|</span>
                      <span className="text-white/75">
                        {hero.mode_seni_label[heroLang]}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {mode === "about-me" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)]">
              <FieldGroup>
                <BilingualInput
                  id="showcase-label"
                  label="Label Section"
                  value={showcase.label}
                  onChange={(v) => setShowcase("label", v)}
                />
                <BilingualInput
                  id="showcase-quote"
                  label="Kutipan"
                  value={showcase.quote}
                  onChange={(v) => setShowcase("quote", v)}
                  multiline
                  rows={6}
                  hint="Satu baris = satu baris animasi. Tekan Enter untuk memisahkan baris (disarankan 3 baris)."
                />
                <Field>
                  <FieldLabel htmlFor="showcase-video">Media Latar (Foto / Video / Carousel)</FieldLabel>
                  <ImageUpload
                    value={showcase.video_url}
                    onChange={(url) => setShowcase("video_url", url)}
                    label="Unggah Video / Foto Latar"
                    className="mb-2"
                  />
                  {isMediaCarouselValue(showcase.video_url) ? (
                    <FieldDescription>
                      Mode carousel aktif ({parseMediaList(showcase.video_url).length} slide). Kelola urutan atau tambah media pada panel di atas.
                    </FieldDescription>
                  ) : (
                    <>
                      <Input
                        id="showcase-video"
                        value={showcase.video_url}
                        onChange={(e) => setShowcase("video_url", e.target.value)}
                        placeholder="/assets/creative-ledger/hero/mode-fat.webm"
                      />
                      <FieldDescription>
                        Upload video, foto, pilih Mode Carousel untuk beberapa foto, atau isi path/URL publik.
                      </FieldDescription>
                    </>
                  )}
                </Field>
              </FieldGroup>

              <div className="flex min-w-0 flex-col gap-1.5">
                <h2 className="text-xs font-medium">Pratinjau Langsung</h2>
                <div role="region" aria-label="Pratinjau langsung Tentang Saya" className="relative flex aspect-video min-h-52 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-slate-950">
                  {showcase.video_url && (
                    isVideoMediaUrl(showcase.video_url) ? (
                      <PortfolioVideo
                        key={showcase.video_url}
                        src={showcase.video_url}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    ) : (
                      <AssetImage
                        src={getSafeImageUrl(showcase.video_url)}
                        alt=""
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    )
                  )}
                  <div className="absolute inset-0 bg-slate-950/50" />
                  <div className="relative flex flex-1 flex-col justify-between gap-8 p-4 text-white">
                    <div className="flex items-center justify-between gap-2">
                      <span className="min-w-0 break-words text-[9px] font-semibold uppercase tracking-[0.22em] text-white/85">
                        {showcase.label[previewLang]}
                      </span>
                      <div aria-hidden="true" className="flex shrink-0 gap-1">
                        {[
                          form.resume_url,
                          form.linkedin_url,
                          form.instagram_url,
                          form.youtube_url,
                          form.github_url,
                        ]
                          .filter((u) => !!u?.trim())
                          .map((_, i) => (
                            <span
                              key={i}
                              className="size-3.5 rounded-full border border-white/70"
                            />
                          ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-end justify-end gap-3">
                      <div className="min-w-0 flex-[1_1_12rem] break-words border-l-2 border-white/90 pl-2.5 text-[10px] leading-snug sm:text-xs">
                        {quoteLines.map((line, i) => (
                          <p key={i} className="m-0">
                            {line}
                          </p>
                        ))}
                      </div>
                      <span className="max-w-full break-words rounded-full border border-white/75 px-2.5 py-1 text-[9px] italic">
                        {showcase.cta_label[previewLang]} →
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {mode === "experience" && (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)]">
              <div className="min-w-0 space-y-4">
                <WorkDeskContentEditor mode="experience" content={form.landing_content.work_desk} onChange={updateDesk} />
                <WorkDeskImageField id="work_id_card_image_url" label="Desain ID Card" portraitPreview value={form.landing_content.work_id_card_image_url ?? ""} onChange={(url) => updateCardImage("work_id_card_image_url", url)} />
                <Field>
                  <FieldLabel htmlFor="work_id_card_lanyard_url">Desain tali lanyard</FieldLabel>
                  <FieldDescription>
                    Gunakan desain vertikal 200 × 2500 px. Saat diam, sekitar 30–40% desain terlihat.
                    Di dekat kait, tali kiri menampilkan bagian bawah gambar dan tali kanan menampilkan bagian atas.
                  </FieldDescription>
                  <LanyardDesignPreview value={form.landing_content.work_id_card_lanyard_url} />
                  <ImageUpload
                    label="Unggah desain tali lanyard"
                    maxImageDimension={2500}
                    portraitPreview
                    allowVideo={false}
                    enableCarousel={false}
                    value={lanyardImageUrl(form.landing_content.work_id_card_lanyard_url)}
                    onChange={(url) => updateCardImage("work_id_card_lanyard_url", url)}
                  />
                  <Input
                    id="work_id_card_lanyard_url"
                    placeholder="https://… atau /assets/…"
                    value={form.landing_content.work_id_card_lanyard_url ?? ""}
                    onChange={(event) => updateCardImage("work_id_card_lanyard_url", event.target.value)}
                  />
                </Field>
              </div>
              <div className="min-w-0 self-start lg:sticky lg:top-16">
                <WorkDeskPreview settings={form} />
              </div>
            </div>
          )}

          {mode === "work-approach" && (
            <WorkApproachContentEditor
              key={portfolioMode}
              content={scoped.landing_content.work_approach}
              language={previewLang}
              mode={portfolioMode}
              onLabelChange={(label) => updateApproach((current) => ({ ...current, label }))}
              onChange={updateActiveApproach}
            />
          )}

          {mode === "settings" && <>
            <SectionCard icon={Sparkles} title="Label dan navigasi Landing">
              <div className="grid gap-5 lg:grid-cols-2">
                <BilingualInput id="hero-mode-fat" label="Label mode kiri" value={hero.mode_fat_label} onChange={(value) => setHero("mode_fat_label", value)} />
                <BilingualInput id="hero-mode-seni" label="Label mode kanan" value={hero.mode_seni_label} onChange={(value) => setHero("mode_seni_label", value)} />
                <BilingualInput id="hero-scroll-hint" label="Petunjuk gulir" value={hero.scroll_hint} onChange={(value) => setHero("scroll_hint", value)} />
                <BilingualInput id="showcase-cta-label" label="Label tombol Tentang Saya" value={showcase.cta_label} onChange={(value) => setShowcase("cta_label", value)} />
                <TextInput id="showcase-cta-href" label="Tujuan tombol Tentang Saya" value={showcase.cta_href} onChange={(value) => setShowcase("cta_href", value)} />
                <BilingualInput id="showcase-cv-label" label="Tooltip tombol CV" value={showcase.cv_label} onChange={(value) => setShowcase("cv_label", value)} />
                <BilingualInput id="work-approach-projects" label="Teks Tombol Lihat Proyek" value={approach.projects} onChange={(projects) => updateApproach((current) => ({ ...current, projects }))} hint="Berlaku untuk kedua mode. Kosongkan untuk menyembunyikan tombol pada bahasa ini." />
              </div>
            </SectionCard>
            <SectionCard icon={IdCard} title="Pengaturan Meja Kerja">
              <WorkDeskContentEditor
                mode="settings"
                content={{
                  ...form.landing_content.work_desk,
                  notes: workDesk.notes.filter(({ id }) => savedNotes.has(id)),
                  stickers: workDesk.stickers.filter(({ id }) => savedStickers.has(id)),
                }}
                onChange={updateDesk}
              />
              <details className="mt-3 rounded-lg border border-border px-4 py-3">
                <summary className="cursor-pointer font-semibold">Casing ID Card</summary>
                <label className="my-4 flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.landing_content.work_desk.showCardHolder} onChange={(event) => {
                    const showCardHolder = event.target.checked;
                    updateDesk((current) => ({ ...current, showCardHolder }));
                  }} />
                  Tampilkan casing ID Card
                </label>
                <WorkDeskImageField id="work_id_card_holder_url" label="Gambar casing" portraitPreview value={form.landing_content.work_id_card_holder_url ?? ""} onChange={(url) => updateCardImage("work_id_card_holder_url", url)} />
              </details>
            </SectionCard>
            <SectionCard icon={Sliders} title="Tampilan Meja Pendidikan Formal" description="Ukuran aset buku atau ijazah yang tampil di meja portofolio.">
              <div className="grid gap-4 sm:grid-cols-2">
                {form.landing_content.education_desk?.map((entry) => (
                  <Field key={entry.id}>
                    <FieldLabel htmlFor={`education-style-${entry.id}`}>{entry.institution}</FieldLabel>
                    <select
                      id={`education-style-${entry.id}`}
                      className="h-9 w-full rounded-xl border border-field-border bg-field-bg px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary"
                      value={entry.bookStyle ?? "book"}
                      onChange={(event) => {
                        const bookStyle = event.target.value === "diploma" ? "diploma" : "book";
                        setForm((current) => ({
                          ...current,
                          landing_content: {
                            ...current.landing_content,
                            education_desk: current.landing_content.education_desk?.map((item) =>
                              item.id === entry.id ? { ...item, bookStyle } : item,
                            ),
                          },
                        }));
                      }}
                    >
                      <option value="book">Buku Rapor (Standar)</option>
                      <option value="diploma">Ijazah (Lebar)</option>
                    </select>
                  </Field>
                ))}
                {!form.landing_content.education_desk?.length && <p className="text-sm text-muted-foreground">Belum ada jenjang pendidikan formal.</p>}
              </div>
            </SectionCard>
            <CertificateLayoutSettings form={form} setForm={setForm} />
          {/* ===================== SOCIAL BUTTONS ===================== */}
          <SectionCard
            icon={Share2}
            title="Tombol Sosial Section 2"
            description="Tombol bulat di kanan atas Section 2. Kosongkan kolom untuk menyembunyikan tombolnya."
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <ResumeFileUpload
                value={form.resume_url}
                onChange={(url) => setField("resume_url", url)}
              />
              <TextInput
                id="site-linkedin"
                label="LinkedIn"
                value={form.linkedin_url}
                onChange={(v) => setField("linkedin_url", v)}
              />
              <TextInput
                id="site-instagram"
                label="Instagram"
                value={form.instagram_url}
                onChange={(v) => setField("instagram_url", v)}
              />
              <TextInput
                id="site-youtube"
                label="YouTube"
                value={form.youtube_url}
                onChange={(v) => setField("youtube_url", v)}
              />
              <TextInput
                id="site-github"
                label="GitHub"
                value={form.github_url}
                onChange={(v) => setField("github_url", v)}
              />
            </div>
          </SectionCard>

          {/* ===================== IDENTITY & CONTACT ===================== */}
          <SectionCard
            icon={IdCard}
            title="Identitas & Kontak"
            description="Email dan WhatsApp juga digunakan di Kontak dan Footer. Kosongkan untuk menyembunyikan tautannya."
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <TextInput
                id="site-full-name"
                label="Nama Lengkap"
                required
                value={form.full_name}
                onChange={(v) => setField("full_name", v)}
              />
              <TextInput
                id="site-email"
                label="Email Utama"
                type="email"
                value={form.email}
                onChange={(v) => setField("email", v)}
              />
              <TextInput
                id="site-whatsapp"
                label="Nomor WhatsApp"
                value={form.whatsapp_number}
                onChange={(v) => setField("whatsapp_number", v)}
                placeholder="+62812..."
              />
            </div>
          </SectionCard>
          </>}
        </CardContent>

        <CardFooter data-admin-card-footer className="border-t border-border/70 px-6 py-4 bg-muted/20 flex flex-wrap items-center justify-end gap-2">
          <Button
            type="button"
            onClick={handleSave}
            loading={isSubmitting}
            disabled={isSubmitting || !isScopeDirty || translatingKey !== null}
          >
            <Save className="size-4" />
            <span>{mode === "hero" || mode === "work-approach" ? "Simpan Perubahan" : "Simpan Pengaturan"}</span>
          </Button>
        </CardFooter>
      </Card>
      </AdminEditorLanguage.Provider>
    </div>
  );
}
