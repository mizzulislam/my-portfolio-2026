import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ChevronDown, CloudCheck, CloudUpload, Keyboard, Loader2, Moon,
  Pencil, Rows3, Ruler, Save, Sun,
} from "lucide-react";
import { Tooltip } from "@/src/components/ui/Tooltip";
import { cn } from "@/src/lib/utils";

export const STUDIO_TEMPLATES = {
  liveSubpage: "Sub-Halaman Live (1168px)",
  standard: "Ringkasan",
  showcase: "Galeri dan FAQ",
  tech: "Teknologi",
  archiveDossier: "Kertas Binder Arsip (Khusus Map)",
} as const;

export type StudioTemplateKey = keyof typeof STUDIO_TEMPLATES;

interface StudioHeaderProps {
  title: string;
  onTitleChange: (nextTitle: string) => void;
  onBack: () => void;
  dirty: boolean;
  isSaving: boolean;
  onSave: () => void;
  preview: boolean;
  onExitPreview: () => void;
  showRulers: boolean;
  guidesCount: number;
  onToggleRulers: () => void;
  onCompactGaps: () => void;
  hasBlocks: boolean;
  onOpenShortcuts: () => void;
}

export function StudioHeader({
  title,
  onTitleChange,
  onBack,
  dirty,
  isSaving,
  onSave,
  preview,
  onExitPreview,
  showRulers,
  guidesCount,
  onToggleRulers,
  onCompactGaps,
  hasBlocks,
  onOpenShortcuts,
}: StudioHeaderProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(title);
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(() =>
    typeof document !== "undefined" ? document.documentElement.classList.contains("dark") : true,
  );
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setTitleDraft(title);
  }, [title]);

  useEffect(() => {
    if (!fileMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) setFileMenuOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFileMenuOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [fileMenuOpen]);

  const commitTitle = () => {
    setEditingTitle(false);
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== title) onTitleChange(trimmed);
    else setTitleDraft(title);
  };

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
  };

  return (
    <header
      ref={headerRef}
      aria-label="Header Studio Kanvas"
      className="relative z-40 grid h-10 shrink-0 grid-cols-[minmax(44px,1fr)_auto_minmax(44px,1fr)] items-center gap-2 border-b border-border/75 bg-card px-3 select-none"
    >
      {/* Left: Cloud Sync Icon + Theme Toggle right next to Cloud + Guides badge */}
      <div className="flex items-center gap-1">
        <Tooltip
          label={
            isSaving
              ? "Sedang menyimpan perubahan..."
              : dirty
                ? "Ada perubahan belum dipublikasikan"
                : "Semua perubahan tersimpan di cloud"
          }
          side="bottom"
        >
          <span
            role="status"
            aria-label={dirty ? "Belum dipublikasikan" : "Tersimpan di cloud"}
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-md transition-colors",
              dirty ? "text-amber-500 animate-pulse" : "text-emerald-500",
            )}
          >
            {dirty ? <CloudUpload size={15} /> : <CloudCheck size={15} />}
          </span>
        </Tooltip>

        <Tooltip label={isDark ? "Ubah ke Mode Terang" : "Ubah ke Mode Gelap"} side="bottom">
          <button
            type="button"
            aria-label={isDark ? "Ubah ke Mode Terang" : "Ubah ke Mode Gelap"}
            onClick={toggleTheme}
            className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground cursor-pointer"
          >
            {isDark ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </Tooltip>

        {showRulers && guidesCount > 0 && (
          <span className="ml-1 hidden rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-medium text-rose-500 tabular-nums sm:inline">
            {guidesCount} garis
          </span>
        )}
      </div>

      {/* Center: Inline Editable Project Title + Arrow Icon with Dropdown directly beneath Arrow */}
      <div className="flex min-w-0 items-center justify-center gap-1">
        {editingTitle ? (
          <input
            autoFocus
            type="text"
            aria-label="Judul proyek"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitTitle();
              if (e.key === "Escape") {
                setTitleDraft(title);
                setEditingTitle(false);
              }
            }}
            className="h-7 w-64 max-w-[42vw] rounded-md border border-primary bg-background px-2 text-center font-sans text-xs font-medium text-foreground outline-none"
          />
        ) : (
          <Tooltip label="Klik untuk ubah judul proyek" side="bottom">
            <button
              type="button"
              onClick={() => setEditingTitle(true)}
              className="group flex h-7 max-w-[38vw] items-center gap-1.5 truncate rounded-md px-2 font-sans text-xs font-medium text-foreground transition-colors hover:bg-muted/70 cursor-text"
            >
              <span className="truncate">{title || "Tanpa Judul"}</span>
              <Pencil size={10} className="shrink-0 opacity-0 transition-opacity group-hover:opacity-60" />
            </button>
          </Tooltip>
        )}

        <div className="relative shrink-0">
          <Tooltip label="Menu berkas" side="bottom">
            <button
              type="button"
              aria-label="Menu Berkas"
              aria-expanded={fileMenuOpen}
              onClick={() => setFileMenuOpen((v) => !v)}
              className={cn(
                "grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground cursor-pointer",
                fileMenuOpen && "bg-muted text-foreground",
              )}
            >
              <ChevronDown size={13} />
            </button>
          </Tooltip>

          {fileMenuOpen && (
            <div className="absolute top-8 left-0 z-50 w-56 space-y-0.5 rounded-xl border border-border bg-popover p-1.5 text-xs text-popover-foreground shadow-2xl">
              <button
                type="button"
                onClick={() => { setFileMenuOpen(false); onBack(); }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
              >
                <ArrowLeft size={12} /> Kembali ke Proyek Saya
              </button>
              <div className="my-1 h-px bg-border/70" />
              {hasBlocks && !preview && (
                <button
                  type="button"
                  onClick={() => { onCompactGaps(); setFileMenuOpen(false); }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
                >
                  <span className="flex items-center gap-2"><Rows3 size={12} /> Rapikan spasi vertikal</span>
                  <kbd className="rounded bg-muted px-1 py-0.5 text-[10px]">Shift+A</kbd>
                </button>
              )}
              {!preview && (
                <button
                  type="button"
                  onClick={() => { onToggleRulers(); setFileMenuOpen(false); }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Ruler size={12} /> {showRulers ? "Sembunyikan penggaris" : "Tampilkan penggaris"}
                  </span>
                  <kbd className="rounded bg-muted px-1 py-0.5 text-[10px]">Shift+R</kbd>
                </button>
              )}
              <button
                type="button"
                onClick={() => { onOpenShortcuts(); setFileMenuOpen(false); }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
              >
                <span className="flex items-center gap-2"><Keyboard size={12} /> Pintasan keyboard</span>
                <kbd className="rounded bg-muted px-1 py-0.5 text-[10px]">?</kbd>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right: Batal & Publikasikan — explicit 12px font-sans font-medium matching Project Title 1:1 */}
      <div className="flex items-center justify-end gap-1.5">
        {preview ? (
          <button
            type="button"
            onClick={onExitPreview}
            className="inline-flex h-7 items-center gap-1 rounded-md px-2.5 font-sans text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <ArrowLeft size={12} /> Kembali ke Kanvas
          </button>
        ) : (
          <button
            type="button"
            disabled={isSaving}
            onClick={onBack}
            className="inline-flex h-7 items-center justify-center rounded-md px-2.5 font-sans text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-45 cursor-pointer"
          >
            Batal
          </button>
        )}

        <button
          type="button"
          disabled={!dirty || isSaving}
          onClick={onSave}
          className="inline-flex h-7 items-center gap-1.5 rounded-md bg-primary px-2.5 font-sans text-xs font-medium text-primary-foreground shadow-2xs transition-colors hover:bg-primary/90 disabled:opacity-45 cursor-pointer"
        >
          {isSaving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
          <span>{isSaving ? "Menyimpan…" : "Publikasikan"}</span>
        </button>
      </div>
    </header>
  );
}
