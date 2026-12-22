import React, { useState, useEffect, useRef } from "react";
import { ChevronDown, Check } from "lucide-react";
import { toast } from "sonner";
import { getSafeImageUrl, uploadImageToSupabase } from "../../lib/imageHelper";
import { compressImageToWebP } from "../../lib/imageCompressor";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/src/components/ui/card";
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

const PendingUploads = React.createContext<React.Dispatch<React.SetStateAction<number>> | null>(null);

export function AdminCard({
  children,
  title,
  description,
  icon: Icon,
  preview,
  footer,
  actions,
  bilingual = false,
  defaultLanguage = "id",
  compactHeader = false,
}: {
  children: React.ReactNode;
  title: string;
  description?: string;
  icon?: React.ElementType;
  preview?: React.ReactNode;
  footer?: React.ReactNode;
  actions?: React.ReactNode;
  bilingual?: boolean;
  defaultLanguage?: TranslateLang;
  compactHeader?: boolean;
}) {
  const parentEditor = useAdminEditorLanguage();
  const [language, setLanguage] = useState(defaultLanguage);
  const [pending, setPending] = useState(0);
  return (
    <AdminEditorLanguage.Provider value={parentEditor ?? (bilingual ? { language, setLanguage } : undefined)}>
    <Card className="overflow-hidden">
      <CardHeader className={cn("border-b border-border/70 py-4", compactHeader ? "px-4 sm:px-6" : "px-6")}>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {Icon && <Icon className="size-4 text-primary shrink-0" />}
            <CardTitle className={cn("text-base", !compactHeader && "sm:text-lg")}>{title}</CardTitle>
          </div>
          {actions}
        </div>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <PendingUploads.Provider value={setPending}>
      <CardContent className={cn("p-4 sm:p-6", preview && "grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)]")}>
        {preview ? <>
          <div className="min-w-0">{children}</div>
          <div className="min-w-0">{preview}</div>
        </> : children}
      </CardContent>
      </PendingUploads.Provider>
      {footer && <CardFooter data-admin-card-footer className="flex-wrap justify-end gap-2 border-t border-border px-4 py-3 sm:px-6">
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
  badge,
  actions,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ElementType;
  badge?: string;
  actions?: React.ReactNode;
}) {
  return (
    <PageHeader
      title={title}
      description={subtitle}
      badge={
        badge ? (
          <span className="inline-flex items-center rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            {badge}
          </span>
        ) : undefined
      }
      actions={actions}
    />
  );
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
  value,
  onChange,
  label = "Upload Image",
  resetKey,
  portraitPreview = false,
  previewClassName,
  className,
}: {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  resetKey?: number;
  portraitPreview?: boolean;
  previewClassName?: string;
  className?: string;
  light?: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const setPending = React.useContext(PendingUploads);
  const latest = useRef(onChange);
  const revision = useRef(0);
  React.useLayoutEffect(() => { latest.current = onChange; }, [onChange]);
  React.useLayoutEffect(() => () => { revision.current++; }, [resetKey, value]);
  useEffect(() => {
    if (!uploading || !setPending) return;
    setPending(n => n + 1);
    return () => setPending(n => n - 1);
  }, [uploading, setPending]);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const emptyButtonRef = React.useRef<HTMLButtonElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    const started = revision.current;
    setUploading(true);
    try {
      const compressed = await compressImageToWebP(file, {
        maxWidth: 1600,
        maxHeight: 1600,
        quality: 0.82,
      });

      const publicUrl = await uploadImageToSupabase(compressed.file);
      // Don't attach a completed upload to another draft after reset or switching records.
      if (revision.current !== started) return;
      latest.current(publicUrl);

      if (compressed.savedPercent > 0) {
        toast.success(
          `Foto dioptimasi (${compressed.savedPercent}% lebih hemat) & diunggah!`,
        );
      } else {
        toast.success("Foto berhasil diunggah ke Supabase!");
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal mengunggah gambar ke Supabase Storage!");
    } finally {
      setUploading(false);
    }
  };

  const removeImage = () => {
    onChange("");
    requestAnimationFrame(() => emptyButtonRef.current?.focus());
  };

  return (
    <div className={cn("relative mb-3", className)}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleUpload}
        className="hidden"
      />

      {value ? (
        <div className={cn("group/upload relative overflow-hidden rounded-2xl border border-border bg-field-bg", portraitPreview ? "w-full max-w-40 aspect-[2/3]" : "w-full h-32", previewClassName)}>
          <img
            src={getSafeImageUrl(value)}
            alt={`Pratinjau ${label}`}
            loading="lazy"
            decoding="async"
            className={`w-full h-full ${portraitPreview ? "object-contain" : "object-cover"}`}
          />
          <div className="absolute inset-0 flex flex-wrap content-center items-center justify-center gap-2 bg-black/55 p-1.5 opacity-100 transition-opacity pointer-fine:opacity-0 group-hover/upload:opacity-100 group-focus-within/upload:opacity-100">
            <Button
              type="button"
              size="sm"
              aria-label={`Ganti gambar untuk ${label}`}
              onClick={() => inputRef.current?.click()}
              loading={uploading}
            >
              {uploading ? "Mengunggah…" : "Ganti"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              aria-label={`Hapus gambar dari ${label}`}
              disabled={uploading}
              onClick={removeImage}
            >
              Hapus
            </Button>
          </div>
        </div>
      ) : (
        <button
          ref={emptyButtonRef}
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className={cn("w-full h-32 rounded-2xl border-2 border-dashed border-border hover:border-primary/50 hover:bg-primary/5 bg-field-bg transition-colors flex flex-col items-center justify-center gap-1.5 px-2 text-center text-muted-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 cursor-pointer", previewClassName)}
        >
          {uploading ? (
            <span className="text-xs font-semibold">Mengunggah…</span>
          ) : (
            <>
              <span className="text-xs font-semibold">{label}</span>
              <span className="text-[11px] text-muted-foreground">
                PNG, JPG, WEBP
              </span>
            </>
          )}
        </button>
      )}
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
