import { Field, FieldDescription, FieldLabel } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { Textarea } from "@/src/components/ui/textarea";
import { cn } from "@/src/lib/utils";
import type { Bilingual } from "@/src/types/siteSettings";
import { useAdminEditorLanguage } from "./AdminEditorLanguage";

export function BilingualInput({
  id,
  label,
  value,
  onChange,
  hint,
  hideLabel = false,
  placeholder,
  required = false,
  multiline = false,
  rows = 3,
  fill = false,
  className,
  language: languageOverride,
  requiredLanguage = "id",
}: {
  id: string;
  label: string;
  value: Bilingual;
  onChange: (value: Bilingual) => void;
  hint?: string;
  hideLabel?: boolean;
  placeholder?: Partial<Bilingual>;
  required?: boolean;
  multiline?: boolean;
  rows?: number;
  fill?: boolean;
  className?: string;
  language?: keyof Bilingual;
  requiredLanguage?: keyof Bilingual;
}) {
  const Control = multiline ? Textarea : Input;
  const editor = useAdminEditorLanguage();
  const language = languageOverride ?? editor?.language;
  const languages = language ? [language] : (["id", "en"] as const);

  return (
    <Field className={className}>
      <FieldLabel className={hideLabel ? "sr-only" : undefined} htmlFor={`${id}-${language ?? requiredLanguage}`} required={required && (!language || language === requiredLanguage)}>{label}</FieldLabel>
      <div className={cn(language ? "min-w-0" : "grid grid-cols-1 gap-3 sm:grid-cols-2", fill && "lg:flex-1")}>
        {languages.map((lang) => (
          <div key={lang} className={cn("relative min-w-0", fill && "lg:h-full")}>
            <span aria-hidden="true" className="pointer-events-none absolute right-2.5 top-2 z-10 text-[9px] font-bold uppercase tracking-widest text-muted-foreground/70">
              {lang}
            </span>
            <Control
              id={`${id}-${lang}`}
              aria-label={`${label} (${lang === "id" ? "Indonesia" : "English"})`}
              aria-describedby={hint ? `${id}-hint` : undefined}
              required={required && lang === requiredLanguage}
              value={value[lang]}
              placeholder={placeholder?.[lang]}
              rows={multiline ? rows : undefined}
              onChange={(event) => onChange({ ...value, [lang]: event.target.value })}
              className={cn(multiline ? "pr-10 scheme-light dark:scheme-dark" : "pr-9", fill && "lg:h-full lg:resize-none")}
            />
          </div>
        ))}
      </div>
      {hint && <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>}
    </Field>
  );
}
