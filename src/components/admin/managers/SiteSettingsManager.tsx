import React, { useState, useEffect, useRef } from "react";
import {
  Save,
  Eye,
  Sparkles,
  Clapperboard,
  Share2,
  IdCard,
  RotateCcw,
  Languages,
  FileText,
  Upload,
  Trash2,
  ExternalLink,
} from "lucide-react";
import {
  SiteSettings,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_LANDING_CONTENT,
  Bilingual,
  HeroContent,
  ShowcaseContent,
} from "@/src/types/siteSettings";
import { siteSettingsApi } from "@/src/lib/api/siteSettings";
import { getSafeImageUrl, uploadDocumentToSupabase } from "@/src/lib/imageHelper";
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
import { Tooltip } from "@/src/components/ui/Tooltip";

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
  description: string;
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
        <CardDescription>{description}</CardDescription>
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

function BilingualInput({
  id,
  label,
  value,
  onChange,
  hint,
  multiline,
  rows = 3,
}: {
  id: string;
  label: string;
  value: Bilingual;
  onChange: (v: Bilingual) => void;
  hint?: string;
  multiline?: boolean;
  rows?: number;
}) {
  const Comp: any = multiline ? Textarea : Input;
  return (
    <Field>
      <FieldLabel htmlFor={`${id}-id`}>{label}</FieldLabel>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {(["id", "en"] as const).map((lng) => (
          <div key={lng} className="relative">
            <span className="pointer-events-none absolute right-2.5 top-2 z-10 text-[9px] font-bold uppercase tracking-widest text-muted-foreground/70">
              {lng}
            </span>
            <Comp
              id={`${id}-${lng}`}
              value={value[lng]}
              rows={multiline ? rows : undefined}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                onChange({ ...value, [lng]: e.target.value })
              }
              className="pr-9"
            />
          </div>
        ))}
      </div>
      {hint && <FieldDescription>{hint}</FieldDescription>}
    </Field>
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

export default function SiteSettingsManager() {
  const [form, setForm] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [previewLang, setPreviewLang] = useState<"id" | "en">("id");
  const [translatingKey, setTranslatingKey] = useState<string | null>(null);

  useEffect(() => {
    siteSettingsApi.get().then((data) => {
      setForm(data);
      setIsLoading(false);
    });
  }, []);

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
          "mode_fat_label",
          "mode_seni_label",
          "scroll_hint",
        ] as const;
        const results = await Promise.all(
          fields.map((k) => translateText(hero[k][from], from, to)),
        );
        setForm((f) => {
          const next = { ...f.landing_content.hero };
          fields.forEach((k, idx) => {
            next[k] = { ...next[k], [to]: results[idx] || next[k][to] };
          });
          return {
            ...f,
            landing_content: { ...f.landing_content, hero: next },
          };
        });
      } else {
        const fields = ["label", "quote", "cta_label", "cv_label"] as const;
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
    setIsSubmitting(true);
    try {
      const saved = await siteSettingsApi.update(form);
      setForm(saved);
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

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Site & Hero Settings"
        description="Kelola seluruh konten Hero (Section 1) dan Section 2 (Video Tentang Saya) di halaman utama, lengkap dengan versi Bahasa Indonesia & Inggris."
      />

      {/* Outer Container Card wrapping all settings sections + Save footer */}
      <Card>
        <CardContent className="p-4 sm:p-6 flex flex-col gap-6">
          {/* ===================== SECTION 1: HERO ===================== */}
          <SectionCard
            icon={Sparkles}
            title="Section 1 — Hero"
            description="Teks sapaan yang muncul per kata, judul besar yang muncul per huruf, label mode, petunjuk scroll, dan gambar latar."
            footer={
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  loading={translatingKey === "hero-en-id"}
                  disabled={translatingKey !== null}
                  onClick={() => handleTranslateSection("hero", "en", "id")}
                >
                  <Languages className="size-3.5" />
                  <span>EN → ID</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  loading={translatingKey === "hero-id-en"}
                  disabled={translatingKey !== null}
                  onClick={() => handleTranslateSection("hero", "id", "en")}
                >
                  <Languages className="size-3.5" />
                  <span>ID → EN</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      landing_content: {
                        ...f.landing_content,
                        hero: DEFAULT_LANDING_CONTENT.hero,
                      },
                    }))
                  }
                >
                  <RotateCcw className="size-3.5" />
                  <span>Reset Default</span>
                </Button>
              </>
            }
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
              <FieldGroup>
                <BilingualInput
                  id="hero-intro"
                  label="Kalimat Sapaan"
                  value={hero.intro}
                  onChange={(v) => setHero("intro", v)}
                  hint="Muncul kata demi kata saat scroll, lalu mengecil ke baris atas."
                />
                <BilingualInput
                  id="hero-presents"
                  label="Teks Bergantian (Kicker)"
                  value={hero.presents}
                  onChange={(v) => setHero("presents", v)}
                  hint="Bergantian dengan kalimat sapaan setiap 3,5 detik."
                />
                <BilingualInput
                  id="hero-title"
                  label="Judul Besar"
                  value={hero.title}
                  onChange={(v) => setHero("title", v)}
                  hint="Ditampilkan huruf kapital, muncul huruf demi huruf."
                />
                <BilingualInput
                  id="hero-mode-fat"
                  label="Label Tombol Mode Kiri"
                  value={hero.mode_fat_label}
                  onChange={(v) => setHero("mode_fat_label", v)}
                />
                <BilingualInput
                  id="hero-mode-seni"
                  label="Label Tombol Mode Kanan"
                  value={hero.mode_seni_label}
                  onChange={(v) => setHero("mode_seni_label", v)}
                />
                <BilingualInput
                  id="hero-scroll-hint"
                  label="Petunjuk Scroll"
                  value={hero.scroll_hint}
                  onChange={(v) => setHero("scroll_hint", v)}
                />
              </FieldGroup>

              <FieldGroup>
                <Field>
                  <FieldLabel>Gambar Latar Hero</FieldLabel>
                  <ImageUpload
                    value={hero.backdrop_url}
                    onChange={(url) => setHero("backdrop_url", url)}
                    label="Upload Gambar Latar"
                  />
                  <Input
                    id="hero-backdrop"
                    value={hero.backdrop_url}
                    onChange={(e) => setHero("backdrop_url", e.target.value)}
                    placeholder="/assets/creative-ledger/hero/backdrop.webp"
                  />
                  <FieldDescription>
                    Upload gambar baru atau isi path/URL. Kosongkan untuk memakai gambar default.
                  </FieldDescription>
                </Field>

                {/* Mini preview */}
                <div className="relative overflow-hidden rounded-2xl border border-border aspect-video bg-background">
                  {hero.backdrop_url && (
                    <img
                      src={getSafeImageUrl(hero.backdrop_url)}
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover object-bottom opacity-70"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-b from-background/55 via-background/25 to-background/80" />
                  <div className="relative h-full flex flex-col items-center justify-center gap-2 text-center px-4">
                    <p className="text-[10px] sm:text-xs text-muted-foreground font-light">
                      {hero.presents[previewLang] || hero.intro[previewLang]}
                    </p>
                    <p className="font-display font-extrabold tracking-tight leading-none text-3xl sm:text-4xl text-foreground uppercase">
                      {hero.title[previewLang]}
                    </p>
                    <p className="text-[10px] sm:text-xs text-foreground">
                      <span className="font-bold">{hero.mode_fat_label[previewLang]}</span>
                      <span className="mx-2 text-muted-foreground/60">|</span>
                      <span className="text-muted-foreground">
                        {hero.mode_seni_label[previewLang]}
                      </span>
                    </p>
                  </div>
                </div>
              </FieldGroup>
            </div>
          </SectionCard>

          {/* ===================== SECTION 2: VIDEO SHOWCASE ===================== */}
          <SectionCard
            icon={Clapperboard}
            title="Section 2 — Tentang Saya (Video)"
            description="Label kiri atas, kutipan 3 baris di kiri bawah, tombol CTA di kanan bawah, dan video latar."
            footer={
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  loading={translatingKey === "showcase-en-id"}
                  disabled={translatingKey !== null}
                  onClick={() => handleTranslateSection("showcase", "en", "id")}
                >
                  <Languages className="size-3.5" />
                  <span>EN → ID</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  loading={translatingKey === "showcase-id-en"}
                  disabled={translatingKey !== null}
                  onClick={() => handleTranslateSection("showcase", "id", "en")}
                >
                  <Languages className="size-3.5" />
                  <span>ID → EN</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      landing_content: {
                        ...f.landing_content,
                        showcase: DEFAULT_LANDING_CONTENT.showcase,
                      },
                    }))
                  }
                >
                  <RotateCcw className="size-3.5" />
                  <span>Reset Default</span>
                </Button>
              </>
            }
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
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
                  rows={4}
                  hint="Satu baris = satu baris animasi. Tekan Enter untuk memisahkan baris (disarankan 3 baris)."
                />
                <BilingualInput
                  id="showcase-cta-label"
                  label="Teks Tombol CTA"
                  value={showcase.cta_label}
                  onChange={(v) => setShowcase("cta_label", v)}
                />
                <TextInput
                  id="showcase-cta-href"
                  label="Tujuan Tombol CTA"
                  value={showcase.cta_href}
                  onChange={(v) => setShowcase("cta_href", v)}
                  placeholder="/about-me"
                  hint="Path internal (mis. /about-me) atau URL eksternal (https://...)."
                />
                <BilingualInput
                  id="showcase-cv-label"
                  label="Tooltip Tombol CV"
                  value={showcase.cv_label}
                  onChange={(v) => setShowcase("cv_label", v)}
                />
              </FieldGroup>

              <FieldGroup>
                <TextInput
                  id="showcase-video"
                  label="Video Latar (path / URL)"
                  value={showcase.video_url}
                  onChange={(v) => setShowcase("video_url", v)}
                  placeholder="/assets/creative-ledger/hero/mode-fat.webm"
                  hint="Format .webm atau .mp4. Taruh file di folder public/ atau pakai URL publik (mis. Supabase Storage)."
                />

                {/* Mini preview */}
                <div className="relative overflow-hidden rounded-2xl border border-border aspect-video bg-slate-950">
                  {showcase.video_url && (
                    <video
                      key={showcase.video_url}
                      src={showcase.video_url}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-slate-950/50" />
                  <div className="relative h-full flex flex-col justify-between p-4 text-white">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[9px] font-semibold uppercase tracking-[0.22em] text-white/85">
                        {showcase.label[previewLang]}
                      </span>
                      <div className="flex gap-1">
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
                    <div className="flex items-end justify-between gap-3">
                      <div className="border-l-2 border-white/90 pl-2.5 text-[10px] sm:text-xs leading-snug">
                        {quoteLines.map((line, i) => (
                          <p key={i} className="m-0">
                            {line}
                          </p>
                        ))}
                      </div>
                      <span className="shrink-0 rounded-full border border-white/75 px-2.5 py-1 text-[9px] italic">
                        {showcase.cta_label[previewLang]} →
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Eye className="size-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Bahasa pratinjau:</span>
                  {(["id", "en"] as const).map((lng) => (
                    <Button
                      key={lng}
                      type="button"
                      size="sm"
                      variant={previewLang === lng ? "default" : "outline"}
                      onClick={() => setPreviewLang(lng)}
                    >
                      {lng.toUpperCase()}
                    </Button>
                  ))}
                </div>
              </FieldGroup>
            </div>
          </SectionCard>

          <SectionCard
            icon={IdCard}
            title="Pengalaman Kerja & Organisasi · Kartu Profil"
            description="Unggah gambar, lalu klik Simpan Pengaturan untuk menampilkannya di modal lanyard."
            footer={
              <Button
                type="button"
                onClick={handleSave}
                loading={isSubmitting}
                disabled={isSubmitting}
              >
                <Save className="size-4" />
                <span>Simpan Pengaturan</span>
              </Button>
            }
          >
            <div className="grid gap-5 sm:grid-cols-2">
              {([
                ["work_id_card_holder_url", "Casing transparan", "PNG atau WebP 2:3 dengan area kartu berlubang transparan."],
                ["work_id_card_image_url", "Desain ID card", "Unggah desain jadi dalam rasio 2:3. Kosongkan untuk menampilkan casing saja."],
              ] as const).map(([key, label, description]) => (
                <Field key={key}>
                  <FieldLabel>{label}</FieldLabel>
                  <ImageUpload
                    label={label}
                    value={form.landing_content[key] ?? ""}
                    onChange={(url) => setForm((current) => ({
                      ...current,
                      landing_content: { ...current.landing_content, [key]: url },
                    }))}
                  />
                  <FieldDescription>{description}</FieldDescription>
                </Field>
              ))}
            </div>
          </SectionCard>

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
            description="Data profil umum yang disimpan di pengaturan situs."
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
                required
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
        </CardContent>

        <CardFooter className="border-t border-border/70 px-6 py-4 bg-muted/20 flex items-center justify-end">
          <Button
            type="button"
            onClick={handleSave}
            loading={isSubmitting}
            disabled={isSubmitting}
          >
            <Save className="size-4" />
            <span>Simpan Pengaturan</span>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
