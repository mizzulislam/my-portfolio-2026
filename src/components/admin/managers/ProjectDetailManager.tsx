import { useEffect, useRef, useState, type SetStateAction } from "react";
import { ArrowLeft, ChevronDown, ChevronLeft, Eye, Layers, LayoutTemplate, Plus, Save } from "lucide-react";
import { toast } from "sonner";
import type { Project } from "@/src/types/project";
import { projectsApi } from "@/src/lib/api/projects";
import { AdminPageHeader, AdminConfirmModal, AdminEmptyState } from "../AdminSharedUI";
import { AdminDraftActions } from "../AdminDraftActions";
import { AdminEditorLanguage } from "../AdminEditorLanguage";
import { Button } from "@/src/components/ui/button";
import { Tooltip } from "@/src/components/ui/Tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { BlockProperties } from "@/src/features/projects/BlockProperties";
import { ProjectMediaLibrary, type MediaEntry } from "@/src/features/projects/ProjectMediaLibrary";
import { ProjectCanvas, elementTypes, blockLabel } from "@/src/features/projects/ProjectCanvas";
import { ProjectArticle } from "@/src/features/projects/ProjectArticle";
import { readProjectContent, type SpecsLayout } from "@/src/features/projects/projectContent";
import type { BlockItem, BlockType } from "@/src/features/projects/editorBlockTypes";
import { translateProjectBlocks } from "@/src/features/projects/translateProjectBlocks";
import type { TranslateLang } from "@/src/lib/translate";
import { cn } from "@/src/lib/utils";

interface ProjectDetailManagerProps {
  projectId: string;
  onBack: () => void;
}

const generateId = () => crypto.randomUUID();
type ProjectDrafts = { en: BlockItem[]; id: BlockItem[] | null };
type Panel = "insert" | "uploads" | "properties";

const panels = { insert: "Elemen", uploads: "Media", properties: "Properti" } as const;
const desktopQuery = "(min-width: 64rem)";
const templates = { standard: "Ringkasan", showcase: "Galeri dan FAQ", tech: "Teknologi" } as const;

function migrateBlocks(loaded: BlockItem[]) {
  let nextY = 50;
  const heights = { text: 200, divider: 60, media: 420, "split-banner": 280, table: 280, grid: 260, carousel: 220, accordion: 260 };
  return loaded.map((block) => {
    const pos = block.position ?? { x: 50, y: nextY, w: 700, h: heights[block.type] ?? 200 };
    const position = { x: Number(pos.x), y: Number(pos.y), w: Number(pos.w), h: Number(pos.h) };
    nextY = Math.max(nextY, position.y + position.h + 30);
    return { ...block, position };
  });
}

export default function ProjectDetailManager({ projectId, onBack }: ProjectDetailManagerProps) {
  const [project, setProject] = useState<Project | null>(null);
  const [language, setLanguage] = useState<TranslateLang>("en");
  const [drafts, setDrafts] = useState<ProjectDrafts>({ en: [], id: null });
  const [savedDrafts, setSavedDrafts] = useState(drafts);
  // Only persist free positioning when the author edits the layout.
  // Existing flow documents should retain their natural sizing in preview and on save.
  const documentBlocks = drafts[language] ?? drafts.en;
  const blocks = migrateBlocks(documentBlocks);
  const usesPositions = documentBlocks.every((block) => !!block.position);
  const setBlocks = (update: SetStateAction<BlockItem[]>) => setDrafts((current) => ({
    ...current,
    [language]: typeof update === "function" ? update(current[language] ?? current.en) : update,
  }));
  const [specsLayout, setSpecsLayout] = useState<SpecsLayout>("right");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [step, setStep] = useState<"edit" | "preview">("edit");

  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel>("insert");
  const [panelOpen, setPanelOpen] = useState(true);
  const [desktop, setDesktop] = useState(() => window.matchMedia(desktopQuery).matches);
  const [mobileOpen, setMobileOpen] = useState(false);
  const edgeRef = useRef<HTMLButtonElement>(null);
  const expanded = desktop ? panelOpen : mobileOpen;
  const edgeLabel = expanded ? "Tutup alat editor" : "Buka alat editor";
  const [attempt, setAttempt] = useState(0);
  const [confirm, setConfirm] = useState<{
    title: string; message: string; label: string; action: () => void; danger?: boolean;
  } | null>(null);
  const focusNew = useRef<string | null>(null);
  const selected = blocks.find((block) => block.id === selectedBlockId);
  const savedLayout = useRef<SpecsLayout>("right");
  const dirty = drafts.en !== savedDrafts.en || drafts.id !== savedDrafts.id || specsLayout !== savedLayout.current;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    if (!focusNew.current || mobileOpen) return;
    const id = focusNew.current;
    focusNew.current = null;
    const frame = requestAnimationFrame(() => {
      const node = document.querySelector<HTMLElement>(`[data-project-block="${CSS.escape(id)}"]`);
      node?.focus({ preventScroll: true });
      node?.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [blocks, mobileOpen]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

  useEffect(() => {
    const media = window.matchMedia(desktopQuery);
    const sync = () => {
      setDesktop(media.matches);
      if (media.matches && mobileOpen) {
        setPanelOpen(true);
        setMobileOpen(false);
      }
    };
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, [mobileOpen]);

  const openPanel = (next: Panel) => {
    setPanel(next);
    if (desktop) setPanelOpen(true);
    else setMobileOpen(true);
  };

  const selectBlock = (block: BlockItem | null) => {
    setSelectedBlockId(block?.id ?? null);
    setPanel(block ? "properties" : "insert");
  };

  const updateBlock = (id: string, changes: Partial<BlockItem>) => {
    setBlocks((prev) => (changes.position ? migrateBlocks(prev) : prev).map((block) => block.id === id ? { ...block, ...changes } : block));
  };

  const getNextBlockPosition = (w = 700, h = 200) => {
    const maxBottom = blocks.reduce((max, b) => {
      const pos = b.position || { x: 50, y: 50, w: 700, h: 200 };
      return Math.max(max, pos.y + pos.h);
    }, 0);
    return {
      x: Math.round((800 - w) / 2),
      y: maxBottom > 0 ? maxBottom + 30 : 50,
      w,
      h
    };
  };

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    projectsApi.getById(projectId, controller.signal).then((found) => {
      if (controller.signal.aborted || !found) return;
      const english = readProjectContent(found.detailed_content);
      const localized = found.detailed_content_id?.trim() ? readProjectContent(found.detailed_content_id) : null;
      const nextDrafts = {
        en: english.blocks,
        id: localized?.blocks ?? null,
      };
      setProject(found);
      setDrafts(nextDrafts);
      setSavedDrafts(nextDrafts);
      setSpecsLayout(english.specsLayout);
      savedLayout.current = english.specsLayout;
    }).catch(() => {
      if (!controller.signal.aborted) toast.error("Gagal memuat detail proyek.");
    }).finally(() => {
      if (!controller.signal.aborted) setIsLoading(false);
    });
    return () => controller.abort();
  }, [projectId, attempt]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const localized = drafts.id ?? await translateProjectBlocks(drafts.en, "en", "id");
      const payloadEn = JSON.stringify({ specsLayout, blocks: drafts.en });
      const payloadId = JSON.stringify({ specsLayout, blocks: localized });

      await projectsApi.update(projectId, {
        detailed_content: payloadEn,
        detailed_content_id: payloadId,
      });
      const nextDrafts = { ...drafts, id: localized };
      savedLayout.current = specsLayout;
      setSavedDrafts(nextDrafts);
      setDrafts((current) => current === drafts ? nextDrafts : current);
      setProject((current) => current && { ...current, detailed_content: payloadEn, detailed_content_id: payloadId });
      toast.success("Detail proyek berhasil dipublikasikan.");
      setStep("edit");
    } catch (err) {
      console.error(err);
      toast.error("Gagal menyimpan detail proyek");
    } finally {
      setIsSaving(false);
    }
  };


  const addBlock = (type: BlockType, media?: MediaEntry) => {
    let defaultData: any = {};
    let w = 700;
    let h = 200;

    switch (type) {
      case "text":
        defaultData = { html: "<p>Tulis teks paragraf Anda di sini...</p>", mode: "rich" };
        h = 200;
        break;
      case "divider":
        defaultData = { style: "line", color: "#e2e8f0" };
        h = 50;
        break;
      case "media":
        defaultData = { mediaType: media?.type || "image", url: media?.url || "", caption: "" };
        w = 500;
        h = 360;
        break;
      case "table":
        defaultData = {
          headers: ["Kolom A", "Kolom B"],
          rows: [["Baris 1 Sel A", "Baris 1 Sel B"], ["Baris 2 Sel A", "Baris 2 Sel B"]],
          columnWidths: ["", ""],
          cellPadding: "standard",
          rowHeight: ""
        };
        h = 240;
        break;
      case "grid":
        defaultData = {
          columns: 2,
          items: [
            { title: "Judul Fitur 1", content: "Deskripsi fitur atau poin unggulan pertama." },
            { title: "Judul Fitur 2", content: "Deskripsi fitur atau poin unggulan kedua." }
          ]
        };
        h = 260;
        break;
      case "carousel":
        defaultData = { images: media?.url ? [media.url] : [] };
        h = 180;
        break;
      case "accordion":
        defaultData = {
          items: [
            { title: "Poin Accordion FAQ 1", content: "Penjelasan detail poin FAQ." }
          ]
        };
        h = 220;
        break;
      case "split-banner":
        defaultData = {
          layout: "left",
          mediaUrl: media?.url || "",
          mediaType: "image",
          title: "Judul Sorotan Utama",
          content: "Penjelasan detail pendukung."
        };
        h = 300;
        break;
    }

    const newBlock: BlockItem = {
      id: generateId(),
      type,
      isHidden: false,
      position: usesPositions ? getNextBlockPosition(w, h) : undefined,
      data: defaultData
    };

    setBlocks(prev => [...prev, newBlock]);

    focusNew.current = newBlock.id;
    selectBlock(newBlock);
    setMobileOpen(false);
    toast.success(`${blockLabel(newBlock)} ditambahkan.`);
  };

  const deleteBlock = (id: string) => {
    setConfirm({
      title: "Hapus elemen?",
      message: "Elemen akan dihapus dari kanvas bahasa aktif. Publikasikan untuk menerapkan perubahan.",
      label: "Hapus elemen", danger: true,
      action: () => {
        setBlocks((prev) => prev.filter((b) => b.id !== id));
        selectBlock(null);
      },
    });
  };

  const duplicateBlock = (id: string) => {
    const source = blocks.find((b) => b.id === id);
    if (!source) return;
    const copy = { ...source, id: generateId(), position: usesPositions ? getNextBlockPosition(source.position?.w, source.position?.h) : undefined };
    setBlocks((prev) => [...prev, copy]);
    focusNew.current = copy.id;
    selectBlock(copy);
  };

  const applyTemplate = (layoutType: keyof typeof templates) => {
    setConfirm({
      title: `Gunakan templat ${templates[layoutType]}?`,
      message: "Templat akan mengganti seluruh elemen di kanvas bahasa aktif. Perubahan belum tampil di portofolio sampai dipublikasikan.",
      label: "Gunakan templat",
      action: () => {
        let preset: BlockItem[] = [];
        if (layoutType === "standard") {
          preset = [
            {
              id: generateId(),
              type: "split-banner",
              data: {
                layout: "left",
                mediaUrl: project?.image_url || "",
                mediaType: "image",
                title: "Latar Belakang & Ringkasan Eksekutif",
                content: "Jelaskan tujuan proyek dan kebutuhan penggunanya."
              }
            },
            {
              id: generateId(),
              type: "grid",
              data: {
                columns: 2,
                items: [
                  { title: "Tantangan Utama", content: "Performa query yang lambat dan sinkronisasi data real-time." },
                  { title: "Solusi Cerdas", content: "Optimasi indexing PostgreSQL dan integrasi Supabase realtime channels." }
                ]
              }
            },
            {
              id: generateId(),
              type: "text",
              data: {
                html: "<h2>Hasil Akhir & Dampak Proyek</h2><p>Tuliskan hasil yang dapat diukur dari proyek ini.</p>"
              }
            }
          ];
        } else if (layoutType === "showcase") {
          preset = [
            {
              id: generateId(),
              type: "split-banner",
              data: {
                layout: "right",
                mediaUrl: project?.image_url || "",
                mediaType: "image",
                title: "Sorotan proyek",
                content: "Ringkas cara kerja solusi Anda."
              }
            },
            {
              id: generateId(),
              type: "carousel",
              data: { images: [] }
            },
            {
              id: generateId(),
              type: "accordion",
              data: {
                items: [
                  { title: "Bagaimana cara kerja sinkronisasi data?", content: "Data disinkronisasikan menggunakan background queue workers." },
                  { title: "Apakah sistem ini aman?", content: "Platform ini menggunakan enkripsi JWT standar industri dan PostgreSQL RLS." }
                ]
              }
            }
          ];
        } else if (layoutType === "tech") {
          preset = [
            {
              id: generateId(),
              type: "text",
              data: {
                html: "<h2>Arsitektur Sistem & Tech-Stack</h2><p>Kami merancang arsitektur microservices berbasis Next.js dan Supabase DB dengan performa tinggi.</p>"
              }
            },
            {
              id: generateId(),
              type: "table",
              data: {
                headers: ["Komponen Utama", "Teknologi", "Keterangan"],
                rows: [
                  ["Web Framework", "React 19, Vite, TypeScript", "Stabilitas rendering"],
                  ["Database & Realtime", "Supabase (PostgreSQL)", "Relasi data & realtime triggers"],
                  ["Style Engine", "Tailwind CSS v4", "Desain visual premium & responsif"]
                ]
              }
            },
            {
              id: generateId(),
              type: "text",
              data: {
                html: "<blockquote>Proses deployment dilakukan secara otomatis menggunakan Vercel CI/CD hooks yang terhubung ke repositori GitHub utama.</blockquote>"
              }
            }
          ];
        }
        setBlocks(migrateBlocks(preset));

        selectBlock(null);
        setMobileOpen(false);
        toast.success("Templat diterapkan ke kanvas.");
      },
    });
  };

  if (isLoading) return (
    <div role="status" className="space-y-5">
      <span className="sr-only">Memuat editor detail proyek…</span>
      <div className="h-14 rounded-xl bg-muted motion-safe:animate-pulse" />
      <div className="h-[55vh] rounded-2xl bg-card motion-safe:animate-pulse" />
    </div>
  );
  if (!project) return (
    <div className="space-y-4">
      <Button variant="outline" onClick={onBack}><ArrowLeft /> Proyek Saya</Button>
      <AdminEmptyState icon={Layers} title="Proyek tidak tersedia" description="Periksa tautan proyek dan koneksi internet."
        actionLabel="Coba lagi" onAction={() => setAttempt((n) => n + 1)} />
    </div>
  );

  const back = () => {
    if (!dirty) return onBack();
    setConfirm({ title: "Keluar dari editor?", message: "Perubahan yang belum dipublikasikan akan hilang.",
      label: "Keluar tanpa menyimpan", danger: true, action: onBack });
  };

  const panelContent = (
    <>
      <div role="group" aria-label="Panel editor" className="grid grid-cols-3 gap-1 rounded-xl bg-muted/60 p-1">
        {(Object.keys(panels) as Panel[]).map((key) => (
          <Button key={key} size="sm" variant={panel === key ? "default" : "ghost"} aria-pressed={panel === key}
            className="rounded-lg px-1" onClick={() => setPanel(key)}>{panels[key]}</Button>
        ))}
      </div>
      {panel === "insert" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-2">
            {elementTypes.map(({ type, label, icon: Icon }) => (
              <Button key={type} variant="outline" className="h-auto min-h-20 flex-col gap-2 rounded-lg px-1 py-3 text-center text-xs whitespace-normal sm:text-xs [&_svg]:size-5"
                onClick={() => addBlock(type)}>
                <Icon aria-hidden="true" className="text-accent-foreground" />{label}
              </Button>
            ))}
          </div>
          <details className="group border-t pt-3">
            <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 text-sm font-semibold">
              <LayoutTemplate size={16} /> Templat tata letak
              <ChevronDown size={16} className="ml-auto group-open:rotate-180" />
            </summary>
            <div className="mt-2 grid gap-1">
              {(Object.keys(templates) as (keyof typeof templates)[]).map((key) => (
                <Button key={key} variant="ghost" className="justify-start px-2" onClick={() => applyTemplate(key)}>
                  <Plus /> {templates[key]}
                </Button>
              ))}
            </div>
          </details>
          <fieldset className="space-y-3 border-t pt-3">
            <legend className="pr-2 text-sm font-semibold">Posisi hasil utama</legend>
            <div className="grid grid-cols-3 gap-1">
              {(["left", "right", "hidden"] as const).map((layout) => (
                <Button key={layout} size="sm" variant={specsLayout === layout ? "secondary" : "outline"}
                  className="px-1" aria-pressed={specsLayout === layout} onClick={() => setSpecsLayout(layout)}>
                  {{ left: "Kiri", right: "Kanan", hidden: "Sembunyi" }[layout]}
                </Button>
              ))}
            </div>
          </fieldset>
        </div>
      )}
      {panel === "uploads" && <ProjectMediaLibrary insert={(media) => addBlock("media", media)} />}
      {panel === "properties" && (selected ? (
        <BlockProperties key={selected.id} block={selected} update={(changes) => updateBlock(selected.id, changes)} />
      ) : <p className="py-6 text-center text-sm leading-relaxed text-muted-foreground">Pilih elemen di kanvas untuk mengubah posisi, ukuran, atau isinya.</p>)}
    </>
  );

  const preview = step === "preview";
  return (
    <div className="project-cms min-w-0 space-y-5">
      <AdminPageHeader title={preview ? "Pratinjau detail proyek" : "Editor detail proyek"}
        subtitle={(language === "id" && project.title_id) || project.title}
        actions={
          <Button variant="outline" onClick={back} disabled={isSaving}>
            <ArrowLeft /> Proyek Saya
          </Button>
        }
      />
      <div className="top-12 z-30 flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-2xl border bg-card p-3 shadow-xs sm:px-4 lg:sticky">
        <AdminEditorLanguage.Provider value={{ language, setLanguage: (next) => {
          setLanguage(next);
          selectBlock(null);
        } }}>
          <AdminDraftActions disabled={isSaving}
            onTranslate={async (from, to) => {
              const translated = await translateProjectBlocks(drafts[from] ?? drafts.en, from, to);
              setDrafts((current) => current === drafts ? { ...current, [to]: translated } : current);
            }}
            onReset={() => setConfirm({
              title: "Pulihkan versi tersimpan?",
              message: "Perubahan bahasa aktif dan posisi hasil utama akan dibatalkan.",
              label: "Pulihkan",
              action: () => {
                setDrafts((current) => ({ ...current, [language]: savedDrafts[language] }));
                setSpecsLayout(savedLayout.current);
                selectBlock(null);
              },
            })}
          />
        </AdminEditorLanguage.Provider>
        <span role="status" className="hidden items-center gap-2 text-xs text-muted-foreground min-[450px]:flex lg:hidden xl:flex">
          <span className={cn("size-2 rounded-full", dirty ? "bg-status-warning-fg" : "bg-status-success-fg")} />
          {dirty ? "Belum dipublikasikan" : "Tersimpan"}
        </span>
        <div className="flex min-w-0 items-center gap-2 max-sm:w-full max-sm:[&>button]:flex-1">
          {preview
            ? <Button variant="outline" className="px-2 sm:px-4" onClick={() => setStep("edit")}><ArrowLeft /> Edit</Button>
            : <Button variant="outline" className="px-2 sm:px-4" onClick={() => setStep("preview")}><Eye className="max-[370px]:hidden" /> Pratinjau</Button>}
          <Button loading={isSaving} disabled={!dirty} className="px-2 sm:px-4" onClick={handleSave}>
            {!isSaving && <Save className="max-[370px]:hidden" />} {isSaving ? "Menyimpan…" : "Publikasikan"}
          </Button>
        </div>
      </div>
      {preview ? (
        <div className="overflow-hidden rounded-2xl border">
          <ProjectArticle project={project} content={{ blocks: documentBlocks, specsLayout }} lang={language} />
        </div>
      ) : (
        <div className={cn("grid min-w-0 grid-cols-1 items-start gap-5", panelOpen && "lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_19rem]")}>
          <div className="relative min-w-0">
            <ProjectCanvas blocks={blocks} selected={selected} select={selectBlock} update={updateBlock}
              duplicate={duplicateBlock} remove={deleteBlock} openPanel={openPanel} lang={language} />
            {/* The target spans the canvas padding and the gutter, clear of editable blocks. */}
            <div className="pointer-events-none absolute top-20 -right-4 bottom-4 z-20 w-11">
              <Tooltip label={edgeLabel} side="left" deskTrigger triggerClassName="pointer-events-auto sticky top-[50dvh] flex">
                <button ref={edgeRef} type="button" className="group flex h-20 w-11 cursor-pointer justify-end pr-4"
                  aria-label={edgeLabel} aria-expanded={expanded} aria-controls={expanded ? "project-editor-tools" : undefined}
                  aria-haspopup={desktop ? undefined : "dialog"}
                  onClick={() => desktop ? setPanelOpen(!panelOpen) : setMobileOpen(true)}>
                  <span aria-hidden="true" className="flex w-5 flex-col items-center justify-center gap-1 rounded-l-xl border border-r-0 border-primary/80 bg-primary text-primary-foreground shadow-lg group-hover:w-7 group-focus-visible:w-7 motion-safe:transition-[width] motion-safe:duration-200 dark:border-border dark:bg-foreground dark:text-card">
                    <span className="h-3.5 w-0.5 rounded-full bg-current opacity-40" />
                    <ChevronLeft size={14} className={cn("motion-safe:transition-transform motion-safe:duration-300", expanded && "rotate-180")} />
                    <span className="h-3.5 w-0.5 rounded-full bg-current opacity-40" />
                  </span>
                </button>
              </Tooltip>
            </div>
          </div>
          {desktop && panelOpen && (
            <aside id="project-editor-tools" aria-label="Alat editor" className="admin-scrollbar sticky top-32 max-h-[calc(100dvh-9rem)] min-w-0 space-y-4 overflow-y-auto rounded-2xl border bg-card p-4">
              {panelContent}
            </aside>
          )}
          {!desktop && (
            <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
              <DialogContent aria-describedby={undefined}
                onCloseAutoFocus={(event) => {
                  event.preventDefault();
                  if (document.activeElement === document.body) edgeRef.current?.focus({ preventScroll: true });
                }}
                className="project-cms top-0 right-0 left-auto h-dvh max-h-dvh max-w-sm translate-x-0 translate-y-0 content-start rounded-r-none border-y-0 border-r-0 bg-card sm:max-h-dvh">
                <DialogHeader className="bg-card"><DialogTitle>Alat editor</DialogTitle></DialogHeader>
                <div id="project-editor-tools" className="space-y-4">{panelContent}</div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      )}
      <AdminConfirmModal
        isOpen={!!confirm}
        title={confirm?.title ?? ""}
        message={confirm?.message ?? ""}
        confirmText={confirm?.label}
        variant={confirm?.danger ? "danger" : "primary"}
        onConfirm={() => { confirm?.action(); setConfirm(null); }}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
