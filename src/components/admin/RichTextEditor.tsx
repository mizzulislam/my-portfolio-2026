import React, { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Eraser, Highlighter, Palette, RemoveFormatting, SlidersHorizontal, X } from "lucide-react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import { Extension, Mark, mergeAttributes } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { Tooltip } from "@/src/components/ui/Tooltip";
import { CustomColorPicker } from "@/src/features/projects/CustomColorPicker";
import { useStudioRichText } from "@/src/features/projects/RichTextContext";
import { StudioSelect } from "@/src/features/projects/StudioSelect";
import { sanitizeRichText } from "@/src/lib/sanitizeRichText";
import { cn } from "@/src/lib/utils";

// Custom TipTap v3 Mark supporting color, highlight, fontFamily, fontSize, and letterSpacing without external plugins.
const InlineTextStyle = Mark.create({
  name: "inlineTextStyle",

  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (el) => (el as HTMLElement).style.color || null,
        renderHTML: (attrs) => (attrs.color ? { style: `color: ${attrs.color}` } : {}),
      },
      backgroundColor: {
        default: null,
        parseHTML: (el) => (el as HTMLElement).style.backgroundColor || null,
        renderHTML: (attrs) => (attrs.backgroundColor ? { style: `background-color: ${attrs.backgroundColor}` } : {}),
      },
      fontFamily: {
        default: null,
        parseHTML: (el) => (el as HTMLElement).style.fontFamily || null,
        renderHTML: (attrs) => (attrs.fontFamily ? { style: `font-family: ${attrs.fontFamily}` } : {}),
      },
      fontSize: {
        default: null,
        parseHTML: (el) => (el as HTMLElement).style.fontSize || null,
        renderHTML: (attrs) => (attrs.fontSize ? { style: `font-size: ${attrs.fontSize}` } : {}),
      },
      letterSpacing: {
        default: null,
        parseHTML: (el) => (el as HTMLElement).style.letterSpacing || null,
        renderHTML: (attrs) => (attrs.letterSpacing ? { style: `letter-spacing: ${attrs.letterSpacing}` } : {}),
      },
    };
  },

  parseHTML() {
    return [{ tag: "span[style]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0];
  },
});

// Custom TipTap v3 Extension supporting paragraph spacing before/after and line height.
const ParagraphSpacing = Extension.create({
  name: "paragraphSpacing",

  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading", "blockquote", "bulletList", "orderedList"],
        attributes: {
          marginTop: {
            default: null,
            parseHTML: (el) => (el as HTMLElement).style.marginTop || null,
            renderHTML: (attrs) => (attrs.marginTop ? { style: `margin-top: ${attrs.marginTop}` } : {}),
          },
          marginBottom: {
            default: null,
            parseHTML: (el) => (el as HTMLElement).style.marginBottom || null,
            renderHTML: (attrs) => (attrs.marginBottom ? { style: `margin-bottom: ${attrs.marginBottom}` } : {}),
          },
          lineHeight: {
            default: null,
            parseHTML: (el) => (el as HTMLElement).style.lineHeight || null,
            renderHTML: (attrs) => (attrs.lineHeight ? { style: `line-height: ${attrs.lineHeight}` } : {}),
          },
        },
      },
    ];
  },
});

function ToolBtn({
  onClick,
  active = false,
  title,
  children,
  disabled = false,
  compact = false,
}: {
  onClick: () => void;
  active?: boolean;
  title?: string;
  children: React.ReactNode;
  disabled?: boolean;
  compact?: boolean;
}) {
  const btn = (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      disabled={disabled}
      aria-label={title}
      aria-pressed={active}
      className={cn(
        "flex cursor-pointer select-none items-center justify-center rounded text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40",
        compact ? "h-6 flex-1 px-1" : "size-7 rounded-md",
        active ? "bg-primary/18 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {children}
    </button>
  );

  return title ? (
    <Tooltip label={title} side="bottom">
      {btn}
    </Tooltip>
  ) : (
    btn
  );
}

function Sep() {
  return <div className="mx-0.5 h-4 w-px shrink-0 bg-border/75" />;
}

const BLOCK_TYPES = ["paragraph", "heading", "blockquote", "bulletList", "orderedList"] as const;

const FONT_OPTIONS = [
  { label: "Font: Default", value: "" },
  { label: "Plus Jakarta / Sans", value: "var(--font-sans, sans-serif)" },
  { label: "Display Judul", value: "var(--font-display, sans-serif)" },
  { label: "Editorial Serif", value: 'var(--serif, Baskerville, "Times New Roman", serif)' },
  { label: "Kode Mono", value: "var(--font-mono, monospace)" },
];

const SIZE_OPTIONS = [
  { label: "Auto", value: "" },
  { label: "12px", value: "12px" },
  { label: "14px", value: "14px" },
  { label: "16px", value: "16px" },
  { label: "18px", value: "18px" },
  { label: "22px", value: "22px" },
  { label: "28px", value: "28px" },
];

const SPACING_OPTIONS = [
  { label: "Auto", value: "" },
  { label: "0px", value: "0px" },
  { label: "4px", value: "4px" },
  { label: "8px", value: "8px" },
  { label: "12px", value: "12px" },
  { label: "16px", value: "16px" },
  { label: "20px", value: "20px" },
  { label: "24px", value: "24px" },
  { label: "32px", value: "32px" },
  { label: "48px", value: "48px" },
];

const LINE_HEIGHT_OPTIONS = [
  { label: "Baris: Auto", value: "" },
  { label: "1.15", value: "1.15" },
  { label: "1.3", value: "1.3" },
  { label: "1.45", value: "1.45" },
  { label: "1.6", value: "1.6" },
  { label: "1.8", value: "1.8" },
  { label: "2.0", value: "2.0" },
];

const LETTER_SPACING_OPTIONS = [
  { label: "Huruf: Auto", value: "" },
  { label: "-0.02em", value: "-0.02em" },
  { label: "0em", value: "0em" },
  { label: "0.03em", value: "0.03em" },
  { label: "0.08em", value: "0.08em" },
];

function StudioLinkModal({
  open,
  initialUrl,
  hasExisting,
  onApply,
  onRemove,
  onClose,
}: {
  open: boolean;
  initialUrl: string;
  hasExisting: boolean;
  onApply: (url: string) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const [url, setUrl] = useState(initialUrl);

  useEffect(() => {
    if (open) setUrl(initialUrl);
  }, [open, initialUrl]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[190] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          onApply(url.trim());
        }}
        className="w-full max-w-sm rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2 pb-3">
          <div>
            <p className="text-xs font-semibold">Sisipkan Tautan</p>
            <p className="text-[11px] text-muted-foreground">Masukkan URL tujuan atau kosongkan untuk melepas.</p>
          </div>
          <button
            type="button"
            aria-label="Tutup dialog tautan"
            onClick={onClose}
            className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>

        <input
          type="url"
          autoFocus
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://contoh.com"
          className="h-9 w-full rounded-xl border border-field-border bg-field-bg px-3 text-xs text-foreground outline-none focus:border-primary"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              onClose();
            }
          }}
        />

        <div className="mt-4 flex items-center justify-between gap-2">
          {hasExisting ? (
            <button
              type="button"
              onClick={onRemove}
              className="rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-destructive hover:bg-destructive/10 cursor-pointer"
            >
              Hapus Tautan
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3 py-1.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-primary px-3.5 py-1.5 text-[11px] font-semibold text-primary-foreground hover:brightness-110 cursor-pointer"
            >
              Terapkan
            </button>
          </div>
        </div>
      </form>
    </div>,
    document.body,
  );
}

export function RichTextToolbar({
  editor,
  variant = "inline",
  documentColors = [],
}: {
  editor: Editor;
  variant?: "inline" | "inspector";
  documentColors?: string[];
}) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkDraft, setLinkDraft] = useState("https://");

  const handleSetLink = useCallback(() => {
    const prev = editor.getAttributes("link").href as string | undefined;
    setLinkDraft(prev || "https://");
    setLinkOpen(true);
  }, [editor]);

  const applyLinkValue = (val: string) => {
    setLinkOpen(false);
    if (!val) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: val }).run();
  };

  const isHeading = (level: 1 | 2 | 3) => editor.isActive("heading", { level });
  const textStyle = editor.getAttributes("inlineTextStyle") as {
    color?: string;
    backgroundColor?: string;
    fontFamily?: string;
    fontSize?: string;
    letterSpacing?: string;
  };

  const applyInlineStyle = (patch: Partial<typeof textStyle>) => {
    const merged = {
      color: textStyle.color ?? null,
      backgroundColor: textStyle.backgroundColor ?? null,
      fontFamily: textStyle.fontFamily ?? null,
      fontSize: textStyle.fontSize ?? null,
      letterSpacing: textStyle.letterSpacing ?? null,
      ...patch,
    };
    const hasAny = Object.values(merged).some(Boolean);
    if (!hasAny) {
      editor.chain().focus().unsetMark("inlineTextStyle").run();
      return;
    }
    editor.chain().focus().setMark("inlineTextStyle", merged).run();
  };

  const activeBlockAttr = (attr: "marginTop" | "marginBottom" | "lineHeight") => {
    for (const type of BLOCK_TYPES) {
      if (editor.isActive(type)) {
        return (editor.getAttributes(type)?.[attr] as string) || "";
      }
    }
    return "";
  };

  const setActiveBlockAttr = (attr: "marginTop" | "marginBottom" | "lineHeight", val: string) => {
    const chain = editor.chain().focus();
    let matched = false;
    for (const type of BLOCK_TYPES) {
      if (editor.isActive(type)) {
        chain.updateAttributes(type, { [attr]: val || null });
        matched = true;
      }
    }
    if (!matched) {
      chain.updateAttributes("paragraph", { [attr]: val || null });
    }
    chain.run();
  };

  if (variant === "inspector") {
    return (
      <div
        role="group"
        aria-label="Tipografi dan format teks"
        onClick={(e) => e.stopPropagation()}
        className="space-y-2 border-b border-border/60 pb-3.5 text-xs text-foreground"
      >
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Tipografi
          </p>
          <div className="flex items-center gap-0.5">
            <ToolBtn onClick={handleSetLink} active={editor.isActive("link")} title="Sisipkan Tautan">
              <LinkIcon />
            </ToolBtn>
            <ToolBtn onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()} title="Hapus Format Teks">
              <RemoveFormatting size={12} />
            </ToolBtn>
          </div>
        </div>

        {/* Font Family */}
        <StudioSelect
          ariaLabel="Jenis font teks"
          value={textStyle.fontFamily || ""}
          onChange={(val) => applyInlineStyle({ fontFamily: val || undefined })}
          options={FONT_OPTIONS}
        />

        {/* Font Size, Line Height, Letter Spacing (Figma 3-column metrics grid) */}
        <div className="grid grid-cols-3 gap-1">
          <StudioSelect
            ariaLabel="Ukuran font teks"
            value={textStyle.fontSize || ""}
            onChange={(val) => applyInlineStyle({ fontSize: val || undefined })}
            options={SIZE_OPTIONS}
            className="px-1.5"
          />
          <StudioSelect
            ariaLabel="Tinggi baris paragraf"
            value={activeBlockAttr("lineHeight")}
            onChange={(val) => setActiveBlockAttr("lineHeight", val)}
            options={LINE_HEIGHT_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label.replace("Baris: ", "") }))}
            className="px-1.5"
          />
          <StudioSelect
            ariaLabel="Jarak huruf"
            value={textStyle.letterSpacing || ""}
            onChange={(val) => applyInlineStyle({ letterSpacing: val || undefined })}
            options={LETTER_SPACING_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label.replace("Huruf: ", "") }))}
            className="px-1.5"
          />
        </div>

        {/* Marks (B / I / U / S) & Headings (H1 / H2 / H3) */}
        <div className="grid grid-cols-2 gap-1">
          <div className="flex items-center rounded-md bg-muted/50 p-0.5">
            <ToolBtn compact onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive("bold")} title="Tebal (Ctrl+B)">
              <span className="font-black text-[11px]">B</span>
            </ToolBtn>
            <ToolBtn compact onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive("italic")} title="Miring (Ctrl+I)">
              <span className="italic font-semibold text-[11px]">I</span>
            </ToolBtn>
            <ToolBtn compact onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive("underline")} title="Garis bawah (Ctrl+U)">
              <span className="underline font-semibold text-[11px]">U</span>
            </ToolBtn>
            <ToolBtn compact onClick={() => editor.chain().focus().toggleStrike().run()} active={editor.isActive("strike")} title="Coret">
              <span className="line-through font-semibold text-[11px]">S</span>
            </ToolBtn>
          </div>

          <div className="flex items-center rounded-md bg-muted/50 p-0.5">
            {([1, 2, 3] as const).map((lvl) => (
              <ToolBtn
                key={lvl}
                compact
                onClick={() => editor.chain().focus().toggleHeading({ level: lvl }).run()}
                active={isHeading(lvl)}
                title={`Heading ${lvl}`}
              >
                <span className="text-[10px] font-bold">H{lvl}</span>
              </ToolBtn>
            ))}
          </div>
        </div>

        {/* Alignment & Lists / Quote */}
        <div className="grid grid-cols-[1.3fr_1fr] gap-1">
          <div className="flex items-center rounded-md bg-muted/50 p-0.5">
            <ToolBtn compact onClick={() => editor.chain().focus().setTextAlign("left").run()} active={editor.isActive({ textAlign: "left" })} title="Rata kiri">
              <AlignLeftIcon />
            </ToolBtn>
            <ToolBtn compact onClick={() => editor.chain().focus().setTextAlign("center").run()} active={editor.isActive({ textAlign: "center" })} title="Rata tengah">
              <AlignCenterIcon />
            </ToolBtn>
            <ToolBtn compact onClick={() => editor.chain().focus().setTextAlign("right").run()} active={editor.isActive({ textAlign: "right" })} title="Rata kanan">
              <AlignRightIcon />
            </ToolBtn>
            <ToolBtn compact onClick={() => editor.chain().focus().setTextAlign("justify").run()} active={editor.isActive({ textAlign: "justify" })} title="Rata kiri kanan">
              <AlignJustifyIcon />
            </ToolBtn>
          </div>

          <div className="flex items-center rounded-md bg-muted/50 p-0.5">
            <ToolBtn compact onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive("bulletList")} title="Daftar poin">
              <BulletListIcon />
            </ToolBtn>
            <ToolBtn compact onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive("orderedList")} title="Daftar angka">
              <NumberedListIcon />
            </ToolBtn>
            <ToolBtn compact onClick={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive("blockquote")} title="Kutipan">
              <BlockquoteIcon />
            </ToolBtn>
          </div>
        </div>

        {/* Paragraph Before/After Spacing & Text/Highlight Colors */}
        <div className="grid grid-cols-2 gap-1">
          <div className="flex h-7 items-center justify-between gap-1 rounded-md bg-muted/50 px-2 text-[10px] text-muted-foreground">
            <span className="shrink-0">Bef</span>
            <StudioSelect
              ariaLabel="Spasi sebelum paragraf"
              value={activeBlockAttr("marginTop")}
              onChange={(val) => setActiveBlockAttr("marginTop", val)}
              options={SPACING_OPTIONS}
              className="h-6 border-0 bg-transparent px-1 text-right justify-end tabular-nums"
            />
          </div>
          <div className="flex h-7 items-center justify-between gap-1 rounded-md bg-muted/50 px-2 text-[10px] text-muted-foreground">
            <span className="shrink-0">Aft</span>
            <StudioSelect
              ariaLabel="Spasi sesudah paragraf"
              value={activeBlockAttr("marginBottom")}
              onChange={(val) => setActiveBlockAttr("marginBottom", val)}
              options={SPACING_OPTIONS}
              className="h-6 border-0 bg-transparent px-1 text-right justify-end tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1">
          <div className="flex h-7 items-center justify-between rounded-md bg-muted/50 px-1.5" title="Warna huruf terseleksi">
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground"><Palette size={11} /> Huruf</span>
            <CustomColorPicker
              variant="compact"
              ariaLabel="Warna teks"
              value={textStyle.color || "#1e293b"}
              documentColors={documentColors}
              onChange={(val) => applyInlineStyle({ color: val })}
              onClear={textStyle.color ? () => applyInlineStyle({ color: undefined }) : undefined}
            />
          </div>
          <div className="flex h-7 items-center justify-between rounded-md bg-muted/50 px-1.5" title="Warna stabilo sorot">
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground"><Highlighter size={11} /> Sorot</span>
            <div className="flex items-center gap-1">
              <CustomColorPicker
                variant="compact"
                ariaLabel="Warna sorot teks"
                value={textStyle.backgroundColor || "#fef08a"}
                documentColors={documentColors}
                onChange={(val) => applyInlineStyle({ backgroundColor: val })}
                onClear={textStyle.backgroundColor ? () => applyInlineStyle({ backgroundColor: undefined }) : undefined}
              />
              {textStyle.backgroundColor && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyInlineStyle({ backgroundColor: undefined })}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                  title="Hapus warna sorot"
                >
                  <Eraser size={10} />
                </button>
              )}
            </div>
          </div>
        </div>

        <StudioLinkModal
          open={linkOpen}
          initialUrl={linkDraft}
          hasExisting={editor.isActive("link")}
          onApply={applyLinkValue}
          onRemove={() => applyLinkValue("")}
          onClose={() => setLinkOpen(false)}
        />
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Alat format teks"
      onClick={(e) => e.stopPropagation()}
      className="flex flex-wrap items-center gap-0.5 border-b bg-card px-1.5 py-1 text-foreground"
    >
      <ToolBtn onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive("bold")} title="Tebal (Ctrl+B)">
        <span className="font-black text-xs">B</span>
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive("italic")} title="Miring (Ctrl+I)">
        <span className="italic font-semibold text-xs">I</span>
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive("underline")} title="Garis bawah (Ctrl+U)">
        <span className="underline font-semibold text-xs">U</span>
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleStrike().run()} active={editor.isActive("strike")} title="Coret">
        <span className="line-through font-semibold text-xs">S</span>
      </ToolBtn>

      <Sep />
      {([1, 2, 3] as const).map((lvl) => (
        <ToolBtn key={lvl} onClick={() => editor.chain().focus().toggleHeading({ level: lvl }).run()} active={isHeading(lvl)} title={`Heading ${lvl}`}>
          <span className="text-[11px] font-bold">H{lvl}</span>
        </ToolBtn>
      ))}

      <Sep />
      <ToolBtn onClick={() => editor.chain().focus().setTextAlign("left").run()} active={editor.isActive({ textAlign: "left" })} title="Rata kiri">
        <AlignLeftIcon />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().setTextAlign("center").run()} active={editor.isActive({ textAlign: "center" })} title="Rata tengah">
        <AlignCenterIcon />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().setTextAlign("right").run()} active={editor.isActive({ textAlign: "right" })} title="Rata kanan">
        <AlignRightIcon />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().setTextAlign("justify").run()} active={editor.isActive({ textAlign: "justify" })} title="Rata kiri kanan">
        <AlignJustifyIcon />
      </ToolBtn>

      <Sep />
      <ToolBtn onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive("bulletList")} title="Daftar poin">
        <BulletListIcon />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive("orderedList")} title="Daftar angka">
        <NumberedListIcon />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive("blockquote")} title="Kutipan">
        <BlockquoteIcon />
      </ToolBtn>
      <ToolBtn onClick={handleSetLink} active={editor.isActive("link")} title="Tautan">
        <LinkIcon />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()} title="Hapus format">
        <RemoveFormatting size={13} />
      </ToolBtn>

      <Sep />
      <ToolBtn onClick={() => setShowAdvanced((v) => !v)} active={showAdvanced} title="Tipografi, Warna & Spasi Paragraf">
        <SlidersHorizontal size={13} />
      </ToolBtn>

      {showAdvanced && (
        <div className="mt-1 flex w-full flex-wrap items-center gap-1.5 border-t border-border/70 pt-1.5 text-[11px]">
          <div className="w-36">
            <StudioSelect
              ariaLabel="Jenis font teks"
              value={textStyle.fontFamily || ""}
              onChange={(val) => applyInlineStyle({ fontFamily: val || undefined })}
              options={FONT_OPTIONS}
            />
          </div>

          <div className="w-20">
            <StudioSelect
              ariaLabel="Ukuran font teks"
              value={textStyle.fontSize || ""}
              onChange={(val) => applyInlineStyle({ fontSize: val || undefined })}
              options={SIZE_OPTIONS}
            />
          </div>

          <div className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-background px-1.5" title="Warna teks">
            <Palette size={11} />
            <CustomColorPicker
              variant="compact"
              ariaLabel="Warna teks"
              value={textStyle.color || "#1e293b"}
              documentColors={documentColors}
              onChange={(val) => applyInlineStyle({ color: val })}
              onClear={textStyle.color ? () => applyInlineStyle({ color: undefined }) : undefined}
            />
          </div>

          <div className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-background px-1.5" title="Warna sorot teks">
            <Highlighter size={11} />
            <CustomColorPicker
              variant="compact"
              ariaLabel="Warna sorot teks"
              value={textStyle.backgroundColor || "#fef08a"}
              documentColors={documentColors}
              onChange={(val) => applyInlineStyle({ backgroundColor: val })}
              onClear={textStyle.backgroundColor ? () => applyInlineStyle({ backgroundColor: undefined }) : undefined}
            />
            {textStyle.backgroundColor && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyInlineStyle({ backgroundColor: undefined })}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
                title="Hapus warna sorot"
              >
                <Eraser size={11} />
              </button>
            )}
          </div>

          <div className="w-24">
            <StudioSelect
              ariaLabel="Jarak huruf"
              value={textStyle.letterSpacing || ""}
              onChange={(val) => applyInlineStyle({ letterSpacing: val || undefined })}
              options={LETTER_SPACING_OPTIONS}
            />
          </div>

          <div className="inline-flex items-center gap-1 text-muted-foreground">
            <span>Bef:</span>
            <div className="w-[74px]">
              <StudioSelect
                ariaLabel="Spasi sebelum paragraf"
                value={activeBlockAttr("marginTop")}
                onChange={(val) => setActiveBlockAttr("marginTop", val)}
                options={SPACING_OPTIONS}
              />
            </div>
          </div>

          <div className="inline-flex items-center gap-1 text-muted-foreground">
            <span>Aft:</span>
            <div className="w-[74px]">
              <StudioSelect
                ariaLabel="Spasi sesudah paragraf"
                value={activeBlockAttr("marginBottom")}
                onChange={(val) => setActiveBlockAttr("marginBottom", val)}
                options={SPACING_OPTIONS}
              />
            </div>
          </div>

          <div className="w-24">
            <StudioSelect
              ariaLabel="Tinggi baris paragraf"
              value={activeBlockAttr("lineHeight")}
              onChange={(val) => setActiveBlockAttr("lineHeight", val)}
              options={LINE_HEIGHT_OPTIONS}
            />
          </div>
        </div>
      )}

      <StudioLinkModal
        open={linkOpen}
        initialUrl={linkDraft}
        hasExisting={editor.isActive("link")}
        onApply={applyLinkValue}
        onRemove={() => applyLinkValue("")}
        onClose={() => setLinkOpen(false)}
      />
    </div>
  );
}

interface RichTextEditorProps {
  blockId?: string;
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
  externalToolbar?: boolean;
}

export default function RichTextEditor({
  blockId = "default",
  value,
  onChange,
  placeholder = "Mulai menulis konten di sini...",
  minHeight = 140,
  externalToolbar = true,
}: RichTextEditorProps) {
  const { registerEditor, setFocusedBlock, notifyUpdate } = useStudioRichText();
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkModalDraft, setLinkModalDraft] = useState("https://");

  const editor = useEditor({
    // Suspense may delay the first commit. Create the view only once the editor mounts.
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        bulletList: {},
        orderedList: {},
        blockquote: {},
        bold: {},
        italic: {},
        strike: {},
        link: false,
        underline: false,
        code: false,
        codeBlock: false,
      }),
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      InlineTextStyle,
      ParagraphSpacing,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "text-accent-foreground underline underline-offset-2 cursor-pointer",
          rel: "noopener noreferrer",
          target: "_blank",
        },
      }),
      Placeholder.configure({ placeholder }),
    ],
    content: sanitizeRichText(value),
    onUpdate({ editor }) {
      onChange(editor.getHTML());
      notifyUpdate();
    },
    onSelectionUpdate() {
      notifyUpdate();
    },
    onTransaction() {
      notifyUpdate();
    },
      onFocus() {
        if (externalToolbar) setFocusedBlock(blockId);
      },
      editorProps: {
        attributes: {
          class: "case-study-content focus:outline-none min-h-14",
          role: "textbox",
          "aria-label": "Isi teks",
          "aria-multiline": "true",
        },
        handleKeyDown(view, event) {
          if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
            event.preventDefault();
            (view.dom as HTMLElement).blur();
            return true;
          }
          return false;
        },
      },
  });

  useEffect(() => {
    if (!editor) return;
    const dom = editor.view.dom;
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        const prev = editor.getAttributes("link").href as string | undefined;
        setLinkModalDraft(prev || "https://");
        setLinkModalOpen(true);
      }
    };
    dom.addEventListener("keydown", onKey);
    return () => dom.removeEventListener("keydown", onKey);
  }, [editor]);

  useEffect(() => {
    if (!editor || !externalToolbar) return;
    registerEditor(blockId, editor);
    setFocusedBlock(blockId);
    return () => {
      registerEditor(blockId, null);
    };
  }, [editor, externalToolbar, blockId, registerEditor, setFocusedBlock]);

  useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    if (current !== value) {
      const safeValue = sanitizeRichText(value);
      if (safeValue !== current) {
        editor.commands.setContent(safeValue, { emitUpdate: false });
      }
    }
  }, [value, editor]);

  if (!editor) return <div aria-busy="true" style={{ minHeight }} />;

  const applyModalLink = (val: string) => {
    setLinkModalOpen(false);
    if (!val) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      editor.chain().focus().extendMarkRange("link").setLink({ href: val }).run();
    }
  };

  return (
    <div className="bg-transparent text-foreground">
      {!externalToolbar && <RichTextToolbar editor={editor} />}
      <EditorContent
        editor={editor}
        className="project-prose px-1 py-0.5 text-base leading-relaxed"
        style={{ minHeight }}
      />
      <StudioLinkModal
        open={linkModalOpen}
        initialUrl={linkModalDraft}
        hasExisting={editor.isActive("link")}
        onApply={applyModalLink}
        onRemove={() => applyModalLink("")}
        onClose={() => setLinkModalOpen(false)}
      />
    </div>
  );
}

const AlignLeftIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="18" y2="18"/>
  </svg>
);
const AlignCenterIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <line x1="3" y1="6" x2="21" y2="6"/><line x1="6" y1="12" x2="18" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/>
  </svg>
);
const AlignRightIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <line x1="3" y1="6" x2="21" y2="6"/><line x1="9" y1="12" x2="21" y2="12"/><line x1="6" y1="18" x2="21" y2="18"/>
  </svg>
);
const AlignJustifyIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
  </svg>
);
const BulletListIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <circle cx="4" cy="6" r="1.5" fill="currentColor" stroke="none"/>
    <line x1="8" y1="6" x2="21" y2="6"/>
    <circle cx="4" cy="12" r="1.5" fill="currentColor" stroke="none"/>
    <line x1="8" y1="12" x2="21" y2="12"/>
    <circle cx="4" cy="18" r="1.5" fill="currentColor" stroke="none"/>
    <line x1="8" y1="18" x2="21" y2="18"/>
  </svg>
);
const NumberedListIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/>
    <path d="M4 6h1V9" strokeLinecap="round"/><path d="M4 11h2l-2 3h2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M4 17h1.5a.5.5 0 010 1H4" strokeLinecap="round"/>
  </svg>
);
const BlockquoteIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
    <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/>
    <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>
  </svg>
);
const LinkIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/>
    <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/>
  </svg>
);
