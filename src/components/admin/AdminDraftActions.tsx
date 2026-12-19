import { useId, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { Languages, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { translateText, type TranslateLang } from "@/src/lib/translate";
import { PortalMenu } from "@/src/components/shared/portal-menu";
import { Tooltip } from "@/src/components/ui/Tooltip";
import { cn } from "@/src/lib/utils";
import { useAdminEditorLanguage } from "./AdminEditorLanguage";

export async function translateBilingual<T extends { id: string; en: string }>(value: T, from: TranslateLang, to: TranslateLang): Promise<T> {
  if (!value[from].trim()) return value;
  const lines = value[from].split(/\r?\n/);
  const translated = await Promise.all(lines.map((line) => translateText(line, from, to)));
  return { ...value, [to]: translated.join("\n") };
}

type TextKey<T> = { [Key in keyof T]-?: T[Key] extends string | string[] | undefined ? Key : never }[keyof T];

export function translateDraftFields<T extends object>(
  snapshot: T,
  setDraft: Dispatch<SetStateAction<T>>,
  fields: ReadonlyArray<readonly [id: TextKey<T>, en: TextKey<T>]>,
) {
  return async (from: TranslateLang, to: TranslateLang) => {
    const updates = await Promise.all(fields.map(async ([id, en]) => {
      const source = snapshot[from === "id" ? id : en];
      const target = to === "id" ? id : en;
      if (Array.isArray(source) && source.some((line) => line.trim())) {
        return [target, await Promise.all(source.map((line) => translateText(line, from, to)))] as const;
      }
      if (typeof source === "string" && source.trim()) {
        const translated = await translateBilingual({ id: from === "id" ? source : "", en: from === "en" ? source : "" }, from, to);
        return [target, translated[to]] as const;
      }
      return null;
    }));
    const translated = updates.filter((entry) => entry !== null);
    if (translated.length === 0) {
      toast.info("Isi teks bahasa sumber terlebih dahulu.");
      return;
    }
    setDraft((current) => current === snapshot ? { ...current, ...Object.fromEntries(translated) } : current);
  };
}

export function AdminDraftActions({ onTranslate, onReset, disabled = false, compact = false }: {
  onTranslate?: (from: TranslateLang, to: TranslateLang) => Promise<void>;
  onReset: () => void;
  disabled?: boolean;
  compact?: boolean;
}) {
  const [translating, setTranslating] = useState<TranslateLang | null>(null);
  const [open, setOpen] = useState(false);
  const running = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const options = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const editor = useAdminEditorLanguage();

  const close = () => {
    if (options.current?.contains(document.activeElement)) trigger.current?.focus();
    setOpen(false);
  };

  const translate = async (from: TranslateLang, to: TranslateLang) => {
    if (!onTranslate || running.current) return;
    running.current = true;
    setTranslating(from);
    close();
    editor?.setLanguage(to);
    try {
      await onTranslate(from, to);
    } catch {
      toast.error("Gagal menerjemahkan teks.");
    } finally {
      running.current = false;
      setTranslating(null);
    }
  };

  return (
    <div role="group" aria-label="Toolbar editor" className={cn("flex shrink-0 items-center", compact ? "gap-1" : "gap-2 sm:gap-3")}>
      {onTranslate && (
        <>
          <Tooltip label="Terjemahkan teks">
            <Button
              ref={trigger}
              type="button"
              size="icon"
              variant={compact ? "ghost" : "outline"}
              className={compact ? "size-7 rounded-md" : undefined}
              aria-label="Terjemahkan teks"
              aria-expanded={open}
              aria-controls={open ? menuId : undefined}
              loading={translating !== null}
              disabled={disabled}
              onClick={() => {
                if (open) close();
                else {
                  setOpen(true);
                  requestAnimationFrame(() => options.current?.querySelector("button")?.focus());
                }
              }}
            >
              {translating === null && <Languages aria-hidden="true" />}
            </Button>
          </Tooltip>
          <PortalMenu open={open} onOpenChange={close} anchorRef={trigger} align="end" minWidth={132} className="admin-scrollbar">
            <div ref={options} id={menuId} className="grid gap-1">
              {(["en", "id"] as const).map((from) => {
                const to = from === "en" ? "id" : "en";
                return <Button key={from} type="button" variant="ghost" size="sm" className="justify-start" onClick={() => void translate(from, to)}>{from.toUpperCase()} → {to.toUpperCase()}</Button>;
              })}
            </div>
          </PortalMenu>
        </>
      )}
      <Tooltip label="Reset Default">
        <Button type="button" variant={compact ? "ghost" : "outline"} size="icon" className={compact ? "size-7 rounded-md" : undefined} aria-label="Reset Default" onClick={onReset} disabled={disabled || translating !== null}>
          <RotateCcw aria-hidden="true" />
        </Button>
      </Tooltip>
      {editor && (
        <div role="group" aria-label="Bahasa editor" className={cn("flex items-center gap-0.5 border border-input bg-card p-0.5", compact ? "h-7 rounded-md" : "rounded-2xl p-1")}>
          {(["id", "en"] as const).map((language) => (
            <Button key={language} type="button" size="sm" variant={editor.language === language ? "default" : "ghost"} className={compact ? "h-5.5 rounded px-2 text-[11px]" : "h-7 px-2.5"} aria-pressed={editor.language === language} onClick={() => editor.setLanguage(language)}>
              {language.toUpperCase()}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
