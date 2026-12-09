import React, { useState, useEffect, useRef } from "react";
import { ChevronDown, Check } from "lucide-react";
import { toast } from "sonner";
import { getSafeImageUrl, uploadImageToSupabase } from "../../lib/imageHelper";
import { compressImageToWebP } from "../../lib/imageCompressor";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/src/components/ui/card";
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

export function AdminCard({
  children,
  title,
  description,
  icon: Icon,
}: {
  children: React.ReactNode;
  title: string;
  description?: string;
  icon?: React.ElementType;
}) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="px-6 py-4 border-b border-border/70">
        <div className="flex items-center gap-2.5">
          {Icon && <Icon className="size-4 text-primary shrink-0" />}
          <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
        </div>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="p-6">{children}</CardContent>
    </Card>
  );
}

export function AdminFieldLabel({
  children,
  required,
  className,
}: {
  children: React.ReactNode;
  required?: boolean;
  className?: string;
}) {
  return (
    <FieldLabel required={required} className={cn("mb-2 block", className)}>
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
}: {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  resetKey?: number;
  light?: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(value);
  useEffect(() => {
    setPreview(value);
  }, [resetKey, value]);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const compressed = await compressImageToWebP(file, {
        maxWidth: 1600,
        maxHeight: 1600,
        quality: 0.82,
      });

      const publicUrl = await uploadImageToSupabase(compressed.file);
      setPreview(publicUrl);
      onChange(publicUrl);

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

  return (
    <div className="mb-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleUpload}
        className="hidden"
      />

      {preview ? (
        <div className="relative w-full h-32 rounded-2xl overflow-hidden border border-border bg-field-bg group">
          <img
            src={getSafeImageUrl(preview)}
            alt="preview"
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => inputRef.current?.click()}
              loading={uploading}
            >
              {uploading ? "Uploading..." : "Ganti Gambar"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() => {
                setPreview("");
                onChange("");
              }}
            >
              Hapus
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="w-full h-32 rounded-2xl border-2 border-dashed border-border hover:border-primary/50 hover:bg-primary/5 bg-field-bg transition-all flex flex-col items-center justify-center gap-1.5 text-muted-foreground hover:text-primary disabled:opacity-50 cursor-pointer"
        >
          {uploading ? (
            <span className="text-xs font-semibold">Uploading...</span>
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
