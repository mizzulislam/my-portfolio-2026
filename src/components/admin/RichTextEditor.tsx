import React, { useCallback } from "react";
import { Ellipsis } from "lucide-react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { Tooltip } from "@/src/components/ui/Tooltip";
import { sanitizeRichText } from "@/src/lib/sanitizeRichText";

// ── Toolbar button helper ────────────────────────────────────────────────────
function ToolBtn({
  onClick,
  active = false,
  title,
  children,
  disabled = false,
}: {
  onClick: () => void;
  active?: boolean;
  title?: string;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  const btn = (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      disabled={disabled}
      aria-label={title}
      aria-pressed={active}
      className={`flex size-8 cursor-pointer select-none items-center justify-center rounded-md text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40 ${
        active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );

  return title ? (
    <Tooltip label={title} side="top">
      {btn}
    </Tooltip>
  ) : (
    btn
  );
}

// ── Separator ────────────────────────────────────────────────────────────────
function Sep() {
  return <div className="mx-1 hidden h-5 w-px shrink-0 bg-border @2xl:block" />;
}

// ── Main component ───────────────────────────────────────────────────────────
interface RichTextEditorProps {
  value: string;           // HTML string
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Mulai menulis konten di sini...",
  minHeight = 180,
}: RichTextEditorProps) {
  const [expanded, setExpanded] = React.useState(false);
  const editor = useEditor({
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
    },
    editorProps: {
      attributes: {
        class: "case-study-content focus:outline-none min-h-16",
        role: "textbox",
        "aria-label": "Isi teks",
        "aria-multiline": "true",
      },
    },
  });

  // Sync external value changes (e.g. block switch)
  React.useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    if (current !== value) {
      const safeValue = sanitizeRichText(value);
      if (safeValue !== current) {
        editor.commands.setContent(safeValue, { emitUpdate: false });
      }
    }
  }, [value, editor]);

  // Link insertion handler
  const handleSetLink = useCallback(() => {
    if (!editor) return;
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Masukkan URL tautan:", prev || "https://");
    if (url === null) return; // cancelled
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }, [editor]);

  if (!editor) return null;

  // ── Heading shortcut ─────────────────────────────────────────────────────
  const isHeading = (level: 1 | 2 | 3) =>
    editor.isActive("heading", { level });

  return (
    <div className="bg-card text-foreground">
      <div role="group" aria-label="Format teks" className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b bg-card px-1 py-1 @lg:px-2">
        {/* Text format */}
        <ToolBtn
          onClick={() => editor.chain().focus().toggleBold().run()}
          active={editor.isActive("bold")}
          title="Tebal (Ctrl+B)"
        >
          <span className="font-black text-sm">B</span>
        </ToolBtn>
        <ToolBtn
          onClick={() => editor.chain().focus().toggleItalic().run()}
          active={editor.isActive("italic")}
          title="Miring (Ctrl+I)"
        >
          <span className="italic font-semibold text-sm">I</span>
        </ToolBtn>
        <ToolBtn
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          active={editor.isActive("underline")}
          title="Garis bawah (Ctrl+U)"
        >
          <span className="underline font-semibold text-sm">U</span>
        </ToolBtn>
        <ToolBtn
          onClick={() => editor.chain().focus().toggleStrike().run()}
          active={editor.isActive("strike")}
          title="Coret"
        >
          <span className="line-through font-semibold text-sm">S</span>
        </ToolBtn>

        <button type="button" aria-expanded={expanded} aria-label="Format teks lainnya"
          className="grid size-8 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-muted aria-expanded:bg-accent aria-expanded:text-accent-foreground @2xl:hidden"
          onMouseDown={(event) => event.preventDefault()} onClick={() => setExpanded(!expanded)}>
          <Ellipsis size={18} />
        </button>
        <div className={expanded ? "contents" : "hidden @2xl:contents"}>
          <Sep />

          {/* Headings */}
          {([1, 2, 3] as const).map((lvl) => (
            <ToolBtn
              key={lvl}
              onClick={() => editor.chain().focus().toggleHeading({ level: lvl }).run()}
              active={isHeading(lvl)}
              title={`Heading ${lvl}`}
            >
              <span className="text-xs font-black">H{lvl}</span>
            </ToolBtn>
          ))}

          <Sep />

          {/* Alignment */}
          <ToolBtn
            onClick={() => editor.chain().focus().setTextAlign("left").run()}
            active={editor.isActive({ textAlign: "left" })}
            title="Rata kiri"
          >
            <AlignLeftIcon />
          </ToolBtn>
          <ToolBtn
            onClick={() => editor.chain().focus().setTextAlign("center").run()}
            active={editor.isActive({ textAlign: "center" })}
            title="Rata tengah"
          >
            <AlignCenterIcon />
          </ToolBtn>
          <ToolBtn
            onClick={() => editor.chain().focus().setTextAlign("right").run()}
            active={editor.isActive({ textAlign: "right" })}
            title="Rata kanan"
          >
            <AlignRightIcon />
          </ToolBtn>
          <ToolBtn
            onClick={() => editor.chain().focus().setTextAlign("justify").run()}
            active={editor.isActive({ textAlign: "justify" })}
            title="Rata kiri dan kanan"
          >
            <AlignJustifyIcon />
          </ToolBtn>

          <Sep />

          {/* Lists */}
          <ToolBtn
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            active={editor.isActive("bulletList")}
            title="Daftar berpoin"
          >
            <BulletListIcon />
          </ToolBtn>
          <ToolBtn
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            active={editor.isActive("orderedList")}
            title="Daftar bernomor"
          >
            <NumberedListIcon />
          </ToolBtn>

          <Sep />

          {/* Blockquote */}
          <ToolBtn
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            active={editor.isActive("blockquote")}
            title="Kutipan"
          >
            <BlockquoteIcon />
          </ToolBtn>

          {/* Link */}
          <ToolBtn
            onClick={handleSetLink}
            active={editor.isActive("link")}
            title="Sisipkan atau edit tautan"
          >
            <LinkIcon />
          </ToolBtn>
        </div>
      </div>

      {/* ── Content area ── */}
      <EditorContent
        editor={editor}
        className="project-prose px-4 py-3 text-base leading-relaxed"
        style={{ minHeight }}
      />
    </div>
  );
}

// ── SVG Icon helpers (inline, no extra dependency) ───────────────────────────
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
