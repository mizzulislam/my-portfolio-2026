import type { useFormFeedback } from "./useFormFeedback";
import { AdminTitleInfo } from "./AdminTitleInfo";
import { useDraftWarning } from "./useDraftGuard";
import { mediaUrl as validateSlideUrl } from "@/src/lib/mediaUrl";
import React, { useState, useEffect, useRef } from "react";
import { ChevronDown, Check, ChevronLeft, ChevronRight, Clock, Crop, Layers, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { getSafeImageUrl, isVideoMediaUrl, uploadMediaToSupabase } from "../../lib/imageHelper";
import { compressImageToWebP } from "../../lib/imageCompressor";
import { isVideoFile, MEDIA_FILE_ACCEPT } from "../../lib/mediaTypes";
import { isMediaCarouselValue, parseMediaList, serializeMediaList } from "../../lib/mediaCarousel";
import {
  getMediaPresentationStyle,
  parseMediaPresentation,
  resolveVideoClipDurationMs,
} from "../../lib/mediaFragments";
import { PortfolioVideo } from "@/src/components/ui/creative-ledger/PortfolioVideo";
import { MediaEditorDialog } from "./MediaEditorDialog";
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from "@/src/components/ui/card";
import { FieldLabel } from "@/src/components/ui/field";
import { Button } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Input } from "@/src/components/ui/input";
import { Textarea } from "@/src/components/ui/textarea";
import { Empty } from "@/src/components/ui/empty";
import { PageHeader } from "@/src/components/shared/page-header";
import { ConfirmActionDialog } from "@/src/components/shared/confirm-dialog";
import { PortalMenu } from "@/src/components/shared/portal-menu";
import { cn } from "@/src/lib/utils";
import { AdminEditorLanguage, useAdminEditorLanguage } from "./AdminEditorLanguage";
import type { TranslateLang } from "@/src/lib/translate";

const CardIssue = React.createContext<ReturnType<typeof useFormFeedback>["issue"]>(null);
export const PendingUploads = React.createContext<React.Dispatch<React.SetStateAction<number>> | null>(null);

export function AdminCard({
  children,
  title,
  description,
  info,
  icon: Icon,
  preview,
  footer,
  actions,
  bilingual = false,
  defaultLanguage = "id",
  compactHeader = false,
  feedback,
}: {
  children: React.ReactNode;
  title: string;
  description?: string;
  info?: string;
  icon?: React.ElementType;
  preview?: React.ReactNode;
  footer?: React.ReactNode;
  actions?: React.ReactNode;
  bilingual?: boolean;
  defaultLanguage?: TranslateLang;
  compactHeader?: boolean;
  feedback?: ReturnType<typeof useFormFeedback>;
}) {
  const parentEditor = useAdminEditorLanguage();
  const [language, setLanguage] = useState(defaultLanguage);
  const [pending, setPending] = useState(0);
  useDraftWarning(pending > 0);
  const issue = feedback?.issue;
  React.useLayoutEffect(() => {
    if (issue?.language) setLanguage(issue.language);
  }, [issue]);
  const heading = (
    <div className="flex min-w-0 items-center gap-2.5">
      {Icon && <Icon className="size-4 text-primary shrink-0" />}
      <h2 className={cn("text-base font-semibold leading-snug tracking-tight wrap-anywhere", !compactHeader && "sm:text-lg")}>{title}</h2>
    </div>
  );
  return (
    <AdminEditorLanguage.Provider value={parentEditor ?? (bilingual ? { language, setLanguage, issue, missingLanguage: feedback?.missingLanguage } : undefined)}>
    <Card className="overflow-hidden" aria-busy={pending > 0}>
      <CardHeader className={cn("border-b border-border/70 py-4", compactHeader ? "px-4 sm:px-6" : "px-6")}>
        {info?.trim() ? (
          <AdminTitleInfo label={title} info={info} actions={actions}>{heading}</AdminTitleInfo>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {heading}
            {actions}
          </div>
        )}
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardIssue.Provider value={issue ?? null}>
      <PendingUploads.Provider value={setPending}>
      <CardContent className={cn("p-4 sm:p-6", preview && "grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)]")}>
        {preview ? <>
          <div className="min-w-0">{children}</div>
          <div className="min-w-0">{preview}</div>
        </> : children}
      </CardContent>
      </PendingUploads.Provider>
      </CardIssue.Provider>
      {footer && <CardFooter data-admin-card-footer className="flex-wrap justify-end gap-2 border-t border-border px-4 py-3 sm:px-6">
        {issue && !issue.language && <p role="alert" id={issue.id + "-error"} className="basis-full text-sm text-destructive">{issue.message}</p>}
        <span className="mr-auto text-xs text-muted-foreground">Berlaku untuk kedua mode</span>
        {pending > 0 && <span role="status" className="mr-auto text-sm text-muted-foreground">Menunggu unggahan gambar…</span>}
        <fieldset disabled={pending > 0} className="contents">{footer}</fieldset>
      </CardFooter>}
    </Card>
    </AdminEditorLanguage.Provider>
  );
}

export function AdminFieldLabel({
  children,
  required,
  className,
  htmlFor,
}: {
  children: React.ReactNode;
  required?: boolean;
  className?: string;
  htmlFor?: string;
}) {
  return (
    <FieldLabel required={required} htmlFor={htmlFor} className={cn("mb-2 block", className)}>
      {children}
    </FieldLabel>
  );
}

export function AdminPageHeader({
  title,
  subtitle,
  info,
  badge,
  actions,
}: {
  title: string;
  subtitle?: string;
  info?: string;
  icon?: React.ElementType;
  badge?: string;
  actions?: React.ReactNode;
}) {
  const badgeElement = badge && (
    <span className="inline-flex shrink-0 items-center rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
      {badge}
    </span>
  );
  if (info?.trim()) {
    return (
      <AdminTitleInfo
        key={info}
        label={title}
        info={info}
        actions={actions && <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div>}
      >
        <h1 className="min-w-0 wrap-anywhere text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{title}</h1>
        {badgeElement}
      </AdminTitleInfo>
    );
  }
  return <PageHeader title={title} description={subtitle} badge={badgeElement} actions={actions} />;
}

export function AdminCheckbox({
  checked,
  onChange,
  label,
  className = "",
  disabled = false,
}: {
  checked: boolean;
  onChange?: (checked: boolean) => void;
  label?: React.ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <label
      className={cn(
        "inline-flex items-center gap-2.5 select-none cursor-pointer",
        disabled && "opacity-50 cursor-not-allowed",
        className,
      )}
    >
      <Checkbox
        checked={checked}
        disabled={disabled}
        onCheckedChange={(val) => onChange?.(Boolean(val))}
      />
      {label && (
        <span className="text-xs text-foreground font-medium">{label}</span>
      )}
    </label>
  );
}

export function AdminInput({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return <Input {...props} className={cn("mb-3", className)} />;
}

export interface DropdownOption {
  value: string;
  label: string;
}

export function AdminDropdown({
  value,
  onChange,
  options,
  placeholder = "Select an option",
  className = "",
  size = "normal",
}: {
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  className?: string;
  size?: "normal" | "compact";
  light?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selectedLabel =
    options.find((o) => o.value === value)?.label ?? placeholder;
  const isCompact = size === "compact";

  return (
    <div className={cn("relative w-full", className)}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "w-full flex items-center justify-between gap-2 rounded-xl border border-field-border bg-field-bg text-foreground shadow-2xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50",
          isCompact ? "h-8 px-3 text-xs" : "h-9 px-3 text-xs sm:text-sm",
        )}
      >
        <span className={cn("truncate", !value && "text-muted-foreground")}>
          {selectedLabel}
        </span>
        <ChevronDown
          className={cn(
            "size-4 text-muted-foreground shrink-0 transition-transform duration-150",
            open && "rotate-180",
          )}
        />
      </button>

      <PortalMenu
        open={open}
        onOpenChange={setOpen}
        anchorRef={triggerRef}
        minWidth={180}
        className="admin-scrollbar"
      >
        <ul className="flex flex-col gap-0.5">
          {options.map((opt) => (
            <li key={opt.value}>
              <button
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  "w-full flex items-center justify-between gap-3 px-3 py-2 text-xs sm:text-sm font-medium rounded-xl transition-colors cursor-pointer text-left",
                  opt.value === value
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-foreground hover:bg-muted/60",
                )}
              >
                <span className="truncate">{opt.label}</span>
                {opt.value === value && (
                  <Check className="size-3.5 text-primary shrink-0" />
                )}
              </button>
            </li>
          ))}
        </ul>
      </PortalMenu>
    </div>
  );
}

/** @deprecated Use AdminDropdown instead */
export function AdminSelect({
  value,
  onChange,
  children,
  className,
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const opts: DropdownOption[] = React.Children.toArray(children)
    .filter((c): c is React.ReactElement => React.isValidElement(c))
    .map((c: any) => ({
      value: String(c.props.value ?? ""),
      label: String(c.props.children ?? ""),
    }));
  return (
    <AdminDropdown
      value={String(value ?? "")}
      onChange={(v) =>
        onChange?.({ target: { value: v } } as React.ChangeEvent<HTMLSelectElement>)
      }
      options={opts}
      className={className ? `mb-3 ${className}` : "mb-3"}
    />
  );
}

export function AdminTextArea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Textarea
      rows={4}
      {...props}
      className={cn("mb-3 resize-none", className)}
    />
  );
}

export function AdminBtn({
  children,
  variant = "primary",
  size = "normal",
  ...props
}: {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "normal" | "icon";
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  type?: "button" | "submit";
  title?: string;
}) {
  const mappedVariant =
    variant === "primary"
      ? "default"
      : variant === "danger"
        ? "destructive"
        : variant === "secondary"
          ? "outline"
          : "ghost";

  return (
    <Button
      variant={mappedVariant}
      size={size === "icon" ? "icon" : "default"}
      {...props}
    >
      {children}
    </Button>
  );
}


export function ImageUpload({
  id,
  value,
  onChange,
  onUploadMultiple,
  label = "Upload Image",
  resetKey,
  portraitPreview = false,
  maxImageDimension = 1600,
  allowVideo = true,
  enableCarousel = true,
  previewClassName,
  className,
}: {
  value: string;
  onChange: (url: string) => void;
  id?: string;
  onUploadMultiple?: (urls: string[]) => void;
  label?: string;
  resetKey?: number;
  portraitPreview?: boolean;
  maxImageDimension?: number;
  allowVideo?: boolean;
  enableCarousel?: boolean;
  previewClassName?: string;
  className?: string;
  light?: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const [carouselMode, setCarouselMode] = useState(() => isMediaCarouselValue(value));
  const [slideUrlDraft, setSlideUrlDraft] = useState("");
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);
  const [editorState, setEditorState] = useState<{
    kind: "image" | "video";
    url?: string;
    slideIndex?: number;
  } | null>(null);
  const setPending = React.useContext(PendingUploads);
  const issue = React.useContext(CardIssue);
  const invalid = id && issue?.id === id ? { "aria-invalid": true, "aria-describedby": id + "-error" } as const : {};
  const latest = useRef(onChange);
  const latestMulti = useRef(onUploadMultiple);
  const items = React.useMemo(() => parseMediaList(value), [value]);
  const itemsRef = useRef(items);
  const revision = useRef(0);
  React.useLayoutEffect(() => {
    latest.current = onChange;
    latestMulti.current = onUploadMultiple;
    itemsRef.current = items;
  }, [onChange, onUploadMultiple, items]);
  React.useLayoutEffect(() => () => { revision.current++; }, [resetKey, value]);
  useEffect(() => {
    if (isMediaCarouselValue(value)) {
      setCarouselMode(true);
    } else if (!value.trim()) {
      setCarouselMode(false);
    }
  }, [resetKey, value]);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const emptyButtonRef = React.useRef<HTMLButtonElement>(null);
  const showCarouselToggle = enableCarousel && !onUploadMultiple;
  const multiSelect = Boolean(onUploadMultiple) || (showCarouselToggle && carouselMode);
  const primaryMediaUrl = items[0] ?? value;
  const isVideoPreview = allowVideo && isVideoMediaUrl(primaryMediaUrl);
  const primaryPresentation = React.useMemo(
    () => parseMediaPresentation(primaryMediaUrl),
    [primaryMediaUrl],
  );
  const primaryImageStyle = React.useMemo(
    () => getMediaPresentationStyle(primaryMediaUrl),
    [primaryMediaUrl],
  );

  const uploadPreparedFiles = async (files: File[]) => {
    if (!files.length) return;
    const started = revision.current;
    const unsupportedVideo = files.find((file) => isVideoFile(file) && !allowVideo);
    if (unsupportedVideo) {
      toast.error("Field ini hanya mendukung unggahan foto.");
      return;
    }

    setUploading(true);
    setPending?.(n => n + 1);
    setUploadProgress(files.length > 1 ? { done: 0, total: files.length } : null);
    const uploadedUrls: string[] = [];
    let lastSavedPercent = 0;
    let uploadedVideoCount = 0;

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const video = isVideoFile(file);
        if (video) {
          const publicUrl = await uploadMediaToSupabase(file, { allowVideo: true });
          uploadedUrls.push(publicUrl);
          uploadedVideoCount++;
        } else {
          const compressed = await compressImageToWebP(file, {
            maxWidth: maxImageDimension,
            maxHeight: maxImageDimension,
            quality: 0.82,
          });
          const publicUrl = await uploadMediaToSupabase(compressed.file, { allowVideo: false });
          uploadedUrls.push(publicUrl);
          lastSavedPercent = compressed.savedPercent;
        }
        if (files.length > 1) {
          setUploadProgress({ done: i + 1, total: files.length });
        }
      }

      if (revision.current !== started) return;

      if (latestMulti.current) {
        latestMulti.current(uploadedUrls);
      } else if (carouselMode && showCarouselToggle) {
        latest.current(serializeMediaList([...itemsRef.current, ...uploadedUrls]));
      } else {
        latest.current(uploadedUrls[0] ?? "");
      }

      if (uploadedUrls.length > 1) {
        toast.success(`${uploadedUrls.length} media berhasil diunggah ke carousel!`);
      } else if (uploadedVideoCount === 1) {
        toast.success("Video berhasil diunggah! Anda dapat mengatur durasi putarnya.");
        if (!latestMulti.current && !carouselMode && uploadedUrls[0]) {
          setEditorState({ kind: "video", url: uploadedUrls[0] });
        }
      } else if (lastSavedPercent > 0) {
        toast.success(
          `Foto dioptimasi (${lastSavedPercent}% lebih hemat) & diunggah!`,
        );
      } else {
        toast.success("Foto berhasil diunggah ke Supabase!");
      }
    } catch (err: any) {
      if (uploadedUrls.length > 0 && revision.current === started) {
        if (latestMulti.current) {
          latestMulti.current(uploadedUrls);
        } else if (carouselMode && showCarouselToggle) {
          latest.current(serializeMediaList([...itemsRef.current, ...uploadedUrls]));
        }
      }
      toast.error(
        err.message ||
          (uploadedVideoCount > 0
            ? "Gagal mengunggah video ke Supabase Storage!"
            : "Gagal mengunggah media ke Supabase Storage!"),
      );
    } finally {
      setUploading(false);
      setPending?.(n => n - 1);
      setUploadProgress(null);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files ?? []);
    if (!selectedFiles.length) return;
    e.target.value = "";

    const files = multiSelect ? selectedFiles : selectedFiles.slice(0, 1);
    const unsupportedVideo = files.find((file) => isVideoFile(file) && !allowVideo);
    if (unsupportedVideo) {
      toast.error("Field ini hanya mendukung unggahan foto.");
      return;
    }

    if (
      files.length === 1 &&
      !isVideoFile(files[0]) &&
      files[0].type !== "image/svg+xml"
    ) {
      setPendingCropFile(files[0]);
      return;
    }

    await uploadPreparedFiles(files);
  };

  const removeImage = () => {
    onChange("");
    setCarouselMode(false);
    requestAnimationFrame(() => emptyButtonRef.current?.focus());
  };

  const switchMode = (nextCarousel: boolean) => {
    if (uploading || nextCarousel === carouselMode) return;
    if (!nextCarousel && items.length > 1 && !window.confirm(
      `Mode Tunggal hanya memakai slide pertama. Hapus ${items.length - 1} slide lainnya dari draf?`,
    )) return;
    setCarouselMode(nextCarousel);
    if (!nextCarousel && items.length > 1) {
      onChange(items[0]);
    }
  };

  const moveSlide = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [picked] = next.splice(from, 1);
    next.splice(to, 0, picked);
    onChange(serializeMediaList(next));
  };

  const removeSlide = (idx: number) => {
    const next = items.filter((_, i) => i !== idx);
    onChange(serializeMediaList(next));
  };

  const addSlideUrl = () => {
    const valid = validateSlideUrl(slideUrlDraft);
    if (!valid) {
      toast.error("Masukkan URL HTTPS atau path lokal yang diawali /.");
      return;
    }
    onChange(serializeMediaList([...items, valid]));
    setSlideUrlDraft("");
  };

  const uploadingLabel = uploadProgress
    ? `Mengunggah ${uploadProgress.done}/${uploadProgress.total}…`
    : "Mengunggah…";

  return (
    <div className={cn("relative mb-3", className)}>
      <input
        ref={inputRef}
        type="file"
        multiple={multiSelect}
        accept={allowVideo ? MEDIA_FILE_ACCEPT : "image/*"}
        onChange={handleUpload}
        className="hidden"
      />

      {showCarouselToggle && (
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
            <Layers className="size-3" aria-hidden="true" />
            Mode Media
          </span>
          <div
            role="group"
            aria-label={`Pilih mode media untuk ${label}`}
            className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5"
          >
            <button
              type="button"
              aria-pressed={!carouselMode}
              disabled={uploading}
              onClick={() => switchMode(false)}
              className={cn(
                "rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50",
                !carouselMode
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Tunggal
            </button>
            <button
              type="button"
              aria-pressed={carouselMode}
              disabled={uploading}
              onClick={() => switchMode(true)}
              className={cn(
                "rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50",
                carouselMode
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Carousel{items.length > 1 ? ` (${items.length})` : ""}
            </button>
          </div>
        </div>
      )}

      {showCarouselToggle && carouselMode ? (
        <div className="space-y-2.5 rounded-2xl border border-border bg-field-bg p-3">
          {items.length > 0 && (
            <>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),1fr))] gap-2">
                {items.map((slideUrl, idx) => {
                  const safeUrl = getSafeImageUrl(slideUrl);
                  const videoSlide = allowVideo && isVideoMediaUrl(safeUrl);
                  return (
                    <div
                      key={`${slideUrl}-${idx}`}
                      className="group/slide relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-background"
                    >
                      {videoSlide ? (
                        <PortfolioVideo
                          src={safeUrl}
                          muted
                          loop
                          autoPlay
                          playsInline
                          preload="metadata"
                          className="size-full object-cover"
                        />
                      ) : (
                        <img
                          src={parseMediaPresentation(safeUrl).cleanUrl}
                          alt={`Slide ${idx + 1}`}
                          loading="lazy"
                          decoding="async"
                          style={getMediaPresentationStyle(safeUrl)}
                          className="size-full object-cover"
                        />
                      )}
                      <span className="pointer-events-none absolute top-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white">
                        {idx + 1}
                      </span>
                      {videoSlide && resolveVideoClipDurationMs(slideUrl) !== null && (
                        <span className="pointer-events-none absolute top-1 right-1 rounded bg-primary/90 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white">
                          {(resolveVideoClipDurationMs(slideUrl)! / 1000).toFixed(1)}s
                        </span>
                      )}
                      <div className="absolute inset-x-1 bottom-1 flex items-center justify-between gap-1 opacity-100 transition-opacity pointer-fine:opacity-0 group-hover/slide:opacity-100 group-focus-within/slide:opacity-100">
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={uploading || idx === 0}
                            aria-label={`Geser slide ${idx + 1} ke kiri`}
                            onClick={() => moveSlide(idx, idx - 1)}
                          className="grid size-9 place-items-center rounded bg-black/75 text-white hover:bg-primary hover:text-primary-foreground disabled:opacity-35 cursor-pointer"
                          >
                            <ChevronLeft className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={uploading || idx === items.length - 1}
                            aria-label={`Geser slide ${idx + 1} ke kanan`}
                            onClick={() => moveSlide(idx, idx + 1)}
                          className="grid size-9 place-items-center rounded bg-black/75 text-white hover:bg-primary hover:text-primary-foreground disabled:opacity-35 cursor-pointer"
                          >
                            <ChevronRight className="size-3.5" />
                          </button>
                        </div>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={uploading}
                            title={videoSlide ? "Atur durasi & posisi video" : "Crop & geser gambar"}
                            aria-label={videoSlide ? `Atur durasi slide ${idx + 1}` : `Crop atau geser slide ${idx + 1}`}
                            onClick={() =>
                              setEditorState({
                                kind: videoSlide ? "video" : "image",
                                url: slideUrl,
                                slideIndex: idx,
                              })
                            }
                          className="grid size-9 place-items-center rounded bg-black/75 text-white hover:bg-primary hover:text-primary-foreground disabled:opacity-40 cursor-pointer"
                          >
                            {videoSlide ? <Clock className="size-3" /> : <Crop className="size-3" />}
                          </button>
                          <button
                            type="button"
                            disabled={uploading}
                            aria-label={`Hapus slide ${idx + 1}`}
                            onClick={() => removeSlide(idx)}
                          className="grid size-9 place-items-center rounded bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-40 cursor-pointer"
                          >
                            <X className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span>
                  {items.length >= 2
                    ? `${items.length} slide · Tampil loop otomatis di landing page.`
                    : "Tambahkan minimal 1 gambar/video lagi untuk loop carousel."}
                </span>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => { if (window.confirm("Hapus semua slide dari draf ini?")) removeImage(); }}
                  className="font-medium text-destructive hover:underline cursor-pointer disabled:opacity-50"
                >
                  Hapus semua
                </button>
              </div>
            </>
          )}

          <button
            ref={!items.length ? emptyButtonRef : undefined} id={id} {...invalid}
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="flex w-full min-h-16 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border bg-background/50 px-3 py-2.5 text-center text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 cursor-pointer"
          >
            {uploading ? (
              <span className="text-xs font-semibold">{uploadingLabel}</span>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <Plus className="size-3.5" aria-hidden="true" />
                  Pilih / Unggah Beberapa Gambar
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {allowVideo
                    ? "Bisa pilih banyak file sekaligus (PNG, JPG, WEBP, MP4, WEBM)"
                    : "Bisa pilih banyak file sekaligus (PNG, JPG, WEBP)"}
                </span>
              </>
            )}
          </button>

          <div className="flex items-center gap-1.5">
            <Input
              value={slideUrlDraft}
              disabled={uploading}
              aria-label={`Tambah URL slide untuk ${label}`}
              placeholder="Atau tempel URL /assets/… lalu klik +"
              onChange={(event) => setSlideUrlDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addSlideUrl();
                }
              }}
              className="h-8 text-xs"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={uploading || !slideUrlDraft.trim()}
              aria-label="Tambah URL slide ke carousel"
              onClick={addSlideUrl}
              className="h-8 shrink-0 px-2.5"
            >
              <Plus className="size-3.5" />
            </Button>
          </div>
        </div>
      ) : value ? (
        <div className={cn("group/upload relative overflow-hidden rounded-2xl border border-border bg-field-bg", portraitPreview ? "w-full max-w-40 aspect-[2/3]" : "w-full h-32", previewClassName)}>
          {isVideoPreview ? (
            <PortfolioVideo
              key={primaryMediaUrl}
              src={getSafeImageUrl(primaryMediaUrl)}
              muted
              loop
              autoPlay
              playsInline
              preload="metadata"
              aria-label={`Pratinjau ${label}`}
              className={`w-full h-full ${portraitPreview ? "object-contain" : "object-cover"}`}
            />
          ) : (
            <img
              src={parseMediaPresentation(getSafeImageUrl(primaryMediaUrl)).cleanUrl}
              alt={`Pratinjau ${label}`}
              loading="lazy"
              decoding="async"
              style={primaryImageStyle}
              className={`w-full h-full ${portraitPreview ? "object-contain" : "object-cover"}`}
            />
          )}
          {(primaryPresentation.hasTrim || primaryPresentation.hasPosition || primaryPresentation.hasZoom) && (
            <span className="pointer-events-none absolute top-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-white">
              {isVideoPreview && primaryPresentation.hasTrim
                ? `${primaryPresentation.videoStart ?? 0}s–${primaryPresentation.videoEnd ?? "akhir"}s`
                : `${primaryPresentation.posX}% · ${primaryPresentation.posY}%`}
            </span>
          )}
          <div className="absolute inset-0 flex flex-wrap content-center items-center justify-center gap-1.5 bg-black/55 p-1.5 opacity-100 transition-opacity pointer-fine:opacity-0 group-hover/upload:opacity-100 group-focus-within/upload:opacity-100">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              aria-label={isVideoPreview ? `Edit durasi video untuk ${label}` : `Crop atau geser ${label}`}
              disabled={uploading}
              onClick={() =>
                setEditorState({
                  kind: isVideoPreview ? "video" : "image",
                  url: primaryMediaUrl,
                })
              }
            >
              {isVideoPreview ? <Clock className="size-3.5" /> : <Crop className="size-3.5" />}
              <span>{isVideoPreview ? "Durasi" : "Crop / Geser"}</span>
            </Button>
            <Button
              type="button"
              size="sm"
              id={id} aria-label={`Ganti ${allowVideo ? "media" : "gambar"} untuk ${label}`} {...invalid}
              onClick={() => inputRef.current?.click()}
              loading={uploading}
            >
              {uploading ? uploadingLabel : "Ganti"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              aria-label={`Hapus ${allowVideo ? "media" : "gambar"} dari ${label}`}
              disabled={uploading}
              onClick={removeImage}
            >
              Hapus
            </Button>
          </div>
        </div>
      ) : (
        <button
          ref={emptyButtonRef} id={id} {...invalid}
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className={cn("w-full h-32 rounded-2xl border-2 border-dashed border-border hover:border-primary/50 hover:bg-primary/5 bg-field-bg transition-colors flex flex-col items-center justify-center gap-1.5 px-2 text-center text-muted-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 cursor-pointer", previewClassName)}
        >
          {uploading ? (
            <span className="text-xs font-semibold">{uploadingLabel}</span>
          ) : (
            <>
              <span className="text-xs font-semibold">{label}</span>
              <span className="text-[11px] text-muted-foreground">
                {allowVideo
                  ? onUploadMultiple
                    ? "PNG, JPG, WEBP, MP4, WEBM · Pilih banyak"
                    : "PNG, JPG, WEBP, MP4, WEBM"
                  : onUploadMultiple
                    ? "PNG, JPG, WEBP · Pilih banyak"
                    : "PNG, JPG, WEBP"}
              </span>
            </>
          )}
        </button>
      )}
      <MediaEditorDialog
        open={Boolean(pendingCropFile || editorState)}
        maxImageDimension={maxImageDimension}
        onOpenChange={(open) => {
          if (!open) {
            setPendingCropFile(null);
            setEditorState(null);
          }
        }}
        kind={pendingCropFile ? "image" : (editorState?.kind ?? "image")}
        pendingFile={pendingCropFile}
        mediaUrl={editorState?.url}
        label={label}
        onConfirmFileUpload={(fileToUpload) => uploadPreparedFiles([fileToUpload])}
        onApplyUrl={(nextUrl) => {
          if (editorState?.slideIndex !== undefined) {
            const next = [...itemsRef.current];
            next[editorState.slideIndex] = nextUrl;
            latest.current(serializeMediaList(next));
          } else {
            latest.current(nextUrl);
          }
        }}
      />
    </div>
  );
}

export function AdminConfirmModal({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = "Ya, Hapus Data",
  cancelText = "Batal",
  variant = "danger",
}: {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "primary";
}) {
  return (
    <ConfirmActionDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
      title={title}
      description={message}
      confirmLabel={confirmText}
      cancelLabel={cancelText}
      destructive={variant === "danger"}
      onConfirm={onConfirm}
    />
  );
}

export function AdminEmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-muted/10">
      <Empty
        icon={icon}
        title={title}
        description={description}
        action={
          actionLabel && onAction ? (
            <Button type="button" onClick={onAction} size="sm">
              {actionLabel}
            </Button>
          ) : undefined
        }
      />
    </div>
  );
}

export { AdminSortDropdown } from "./AdminSortDropdown";
export type { SortOption, AdminSortDropdownProps } from "./AdminSortDropdown";
