import { validBlocks, validFrame } from "./blockValidation";
import { validProjectMedia } from "@/src/features/projects/projectContent";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft, Check, ChevronDown, ChevronLeft, ChevronRight,
  Maximize2, Minimize2, RotateCcw, Save, SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import type { Project } from "@/src/types/project";
import { projectsApi } from "@/src/lib/api/projects";
import { Spinner } from "@/src/components/ui/empty";
import { ProjectArticle } from "./ProjectArticle";
import { BlockRenderer } from "./ProjectBlocks";
import { liveSubpageWidth, readProjectContent, type FrameConfig, type SpecsLayout } from "./projectContent";
import type { BlockItem } from "./editorBlockTypes";
import { translateProjectBlocks } from "./translateProjectBlocks";
import type { TranslateLang } from "@/src/lib/translate";
import { cn } from "@/src/lib/utils";

import { showProjectConflict } from "./projectConflict";

export interface StudioProtoPayload {
  project: Project;
  titles: { en: string; id: string };
  language: TranslateLang;
  drafts: { en: BlockItem[]; id: BlockItem[] | null };
  specsLayout: SpecsLayout;
  frameConfig: FrameConfig;
  localizedLayout?: Pick<StudioProtoPayload, "specsLayout" | "frameConfig">;
  updatedAt: number;
}

export const getProtoStorageKey = (projectId: string, draftId: string) =>
  `studio_proto_preview_${projectId}_${draftId}`;

function readProtoSnapshot(projectId: string, draftId: string): StudioProtoPayload | null {
  try {
    if (!draftId) return null;
    const raw = localStorage.getItem(getProtoStorageKey(projectId, draftId));
    if (!raw) return null;
    const value = JSON.parse(raw) as StudioProtoPayload;
    const validLayout = (layout: StudioProtoPayload["localizedLayout"]) =>
      !!layout && ["left", "right", "hidden"].includes(layout.specsLayout) && validFrame(layout.frameConfig);
    if (value.project?.id !== projectId || typeof value.titles?.en !== "string" || typeof value.titles.id !== "string"
      || !["en", "id"].includes(value.language) || !validLayout(value)
      || (value.localizedLayout != null && !validLayout(value.localizedLayout)) || !validBlocks(value.drafts?.en)
      || (value.drafts.id !== null && !validBlocks(value.drafts.id))
      || !Number.isFinite(value.updatedAt)) return null;
    return value;
  } catch {
    return null;
  }
}

export function writeProtoSnapshot(projectId: string, draftId: string, payload: StudioProtoPayload) {
  try {
    localStorage.setItem(getProtoStorageKey(projectId, draftId), JSON.stringify(payload));
    return true;
  } catch {
    toast.error("Penyimpanan browser gagal. Pratinjau belum diperbarui.", { id: "snapshot-error" });
    return false;
  }
}

export default function ProjectPrototypePage({
  projectId,
  onOpenEditor,
}: {
  projectId: string;
  onOpenEditor: () => void;
}) {
  const [draftId] = useState(() => new URLSearchParams(window.location.search).get("draft") || "");
  const [payload, setPayload] = useState<StudioProtoPayload | null>(() => readProtoSnapshot(projectId, draftId));
  const [loading, setLoading] = useState(!payload);
  const [language, setLanguage] = useState<TranslateLang>(() => payload?.language || "en");
  const [previewMode, setPreviewMode] = useState<"article" | "sheets">("article");
  const [previewScale, setPreviewScale] = useState<"actual" | "fit-screen" | "fit-width" | "responsive" | "fill">("fit-width");
  const [openMenu, setOpenMenu] = useState<"proto" | "scaling" | null>(null);
  const [uiHidden, setUiHidden] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(() => Boolean(typeof document !== "undefined" && document.fullscreenElement));
  const [isSaving, setIsSaving] = useState(false);
  const [runKey, setRunKey] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qLang = params.get("lang");
    if (qLang === "id" || qLang === "en") setLanguage(qLang);
  }, []);

  useEffect(() => {
    const existing = readProtoSnapshot(projectId, draftId);
    if (existing) {
      const age = Math.max(0, Math.floor((Date.now() - existing.updatedAt) / 60000));
      toast.info(`Draf lokal · ${age ? age + " menit lalu" : "baru saja"} · revisi ${existing.project.revision ?? "?"}`, { id: "preview-source" });
      setPayload(existing);
      setLoading(false);
      return;
    }
    if (draftId) {
      toast.error("Draf tidak tersedia. Buka ulang pratinjau dari editor.", { id: "preview-source" });
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    void projectsApi.getById(projectId, controller.signal).then((proj) => {
      if (controller.signal.aborted) return;
      setLoading(false);
      if (!proj) return;
      toast.info(`Versi database · revisi ${proj.revision ?? "?"}`, { id: "preview-source" });
      setPayload((prev) => {
        if (prev) return prev;
        const parsedEn = readProjectContent(proj.detailed_content?.trim() || proj.detailed_content_id || "");
        const parsedId = proj.detailed_content_id?.trim() ? readProjectContent(proj.detailed_content_id) : null;
        return {
          project: proj,
          titles: { en: proj.title || "", id: proj.title_id || proj.title || "" },
          language: "en",
          drafts: { en: parsedEn.blocks, id: parsedId ? parsedId.blocks : null },
          localizedLayout: parsedId ? {
            specsLayout: parsedId.specsLayout,
            frameConfig: parsedId.frame || { x: 0, y: 0, w: liveSubpageWidth },
          } : undefined,
          specsLayout: parsedEn.specsLayout || "right",
          frameConfig: parsedEn.frame || { x: 0, y: 0, w: liveSubpageWidth },
          updatedAt: Date.now(),
        };
      });
    }, () => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [projectId, draftId]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === getProtoStorageKey(projectId, draftId)) {
        const next = readProtoSnapshot(projectId, draftId);
        if (next) setPayload(next);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [projectId, draftId]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    if (!openMenu) return;
    const onOutside = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest("[data-proto-menu]")) setOpenMenu(null);
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [openMenu]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if ((ctrl || e.shiftKey) && !e.altKey && (e.key === "\\" || e.code === "Backslash")) {
        e.preventDefault();
        setUiHidden((v) => !v);
        return;
      }
      if (e.key === "Escape") {
        if (uiHidden) {
          setUiHidden(false);
          return;
        }
        if (openMenu) {
          setOpenMenu(null);
          return;
        }
      }
      if (!ctrl && !e.shiftKey && !e.altKey) {
        if (key === "r") {
          e.preventDefault();
          stageRef.current?.scrollTo({ top: 0, behavior: "smooth" });
          setRunKey((n) => n + 1);
        } else if (key === "z") {
          e.preventDefault();
          setPreviewScale((s) => (s === "fit-screen" ? "actual" : "fit-screen"));
        } else if (e.key === "ArrowLeft") {
          setPreviewMode("article");
        } else if (e.key === "ArrowRight") {
          setPreviewMode("sheets");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [uiHidden, openMenu]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      toast.error("Browser menolak mode layar penuh. Tekan F11 untuk layar penuh.");
    }
  }, []);

  const handlePublishFromProto = async () => {
    if (!payload || isSaving) return;
    setIsSaving(true);
    try {
      if (!validProjectMedia(payload.drafts.en) || !validProjectMedia(payload.drafts.id ?? [])) {
        toast.error("Periksa URL media. Gunakan aset lokal, HTTPS, atau video YouTube dan Vimeo.");
        return;
      }
      const localized = payload.drafts.id ?? (await translateProjectBlocks(payload.drafts.en, "en", "id"));
      const payloadEn = JSON.stringify({
        specsLayout: payload.specsLayout,
        frame: payload.frameConfig,
        blocks: payload.drafts.en,
      });
      const layoutId = payload.localizedLayout ?? payload;
      const payloadId = JSON.stringify({
        specsLayout: layoutId.specsLayout,
        frame: layoutId.frameConfig,
        blocks: localized,
      });
      const published = await projectsApi.update(projectId, {
        title: payload.titles.en || payload.project.title || "",
        title_id: payload.titles.id || payload.project.title_id || payload.titles.en || "",
        detailed_content: payloadEn,
        detailed_content_id: payloadId,
      }, payload.project.revision);
      setPayload(current => current === payload ? { ...current, project: published } : current);
      toast.success("Detail proyek berhasil dipublikasikan.");
    } catch (error) {
      if (showProjectConflict(error, payload, () => {
        const url = new URL(window.location.href);
        url.searchParams.delete("draft");
        window.location.replace(url);
      })) return;
      toast.error("Gagal mempublikasikan proyek.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleBackToEditor = () => {
    if (window.opener && !window.opener.closed) {
      window.opener.focus();
      window.close();
      return;
    }
    onOpenEditor();
  };

  if (loading) {
    return (
      <div className="grid h-dvh w-full place-items-center bg-[#000000] text-zinc-200">
        <Spinner className="size-8 text-blue-500" />
      </div>
    );
  }

  if (!payload) {
    return (
      <div className="flex h-dvh w-full flex-col items-center justify-center gap-4 bg-[#000000] p-6 text-center text-zinc-200">
        <p className="text-sm">Data pratinjau tidak ditemukan untuk proyek ini.</p>
        <button
          type="button"
          onClick={onOpenEditor}
          className="rounded-lg bg-[#0d99ff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0088ee] cursor-pointer"
        >
          Buka Studio Editor
        </button>
      </div>
    );
  }

  const activeTitle = payload.titles[language] || payload.project.title || "Pratinjau Proyek";
  const layout = language === "id" && payload.localizedLayout ? payload.localizedLayout : payload;
  const documentBlocks = payload.drafts[language] ?? payload.drafts.en;

  const surfaceWidthClass =
    previewScale === "actual"
      ? "w-[1280px] min-w-[1280px]"
      : previewScale === "fit-screen"
        ? "w-full max-w-[1040px]"
        : previewScale === "responsive"
          ? "w-full max-w-[920px]"
          : previewScale === "fill"
            ? "w-full max-w-none"
            : "w-full max-w-7xl";

  return (
    <div className="project-cms relative flex h-dvh w-full flex-col overflow-hidden bg-[#000000] text-zinc-100 select-none font-sans">
      {!uiHidden && (
        <header className="z-30 flex h-11 shrink-0 items-center justify-between border-b border-white/10 bg-[#1e1e1e] px-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              title="Kembali ke tab Editor"
              onClick={handleBackToEditor}
              className="flex h-8 items-center gap-2 rounded-lg px-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <img
                src="/assets/creative-ledger/brand/dark-mode-logo.svg"
                alt="Logo Portofolio"
                className="h-5 w-5 object-contain"
                draggable={false}
              />
              <ArrowLeft size={13} className="text-zinc-400" />
              <span className="hidden sm:inline">Editor</span>
            </button>
          </div>

          <div data-proto-menu className="relative flex min-w-0 justify-center">
            <button
              type="button"
              aria-expanded={openMenu === "proto"}
              onClick={() => setOpenMenu((m) => (m === "proto" ? null : "proto"))}
              className="flex h-7 max-w-[260px] items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-zinc-100 transition-colors hover:bg-white/10 sm:max-w-sm cursor-pointer"
            >
              <span className="truncate">{activeTitle}</span>
              <ChevronDown size={12} className="shrink-0 opacity-70" />
            </button>

            {openMenu === "proto" && (
              <div className="absolute top-9 left-1/2 z-50 w-60 -translate-x-1/2 space-y-1 rounded-xl border border-white/15 bg-[#242424] p-1.5 text-xs text-zinc-100 shadow-2xl">
                <p className="px-2.5 pt-1 text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                  Tampilan Pratinjau
                </p>
                <button
                  type="button"
                  onClick={() => { setPreviewMode("article"); setOpenMenu(null); }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left cursor-pointer",
                    previewMode === "article" ? "bg-[#0d99ff] font-medium text-white" : "hover:bg-white/10",
                  )}
                >
                  <span>1. Detail 1 Layar (Live)</span>
                  {previewMode === "article" && <Check size={12} />}
                </button>
                <button
                  type="button"
                  onClick={() => { setPreviewMode("sheets"); setOpenMenu(null); }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left cursor-pointer",
                    previewMode === "sheets" ? "bg-[#0d99ff] font-medium text-white" : "hover:bg-white/10",
                  )}
                >
                  <span>2. Simulasi Kertas Binder</span>
                  {previewMode === "sheets" && <Check size={12} />}
                </button>
                <div className="my-1 h-px bg-white/10" />
                <div className="flex items-center justify-between px-2.5 py-1">
                  <span className="text-[11px] text-zinc-400">Bahasa</span>
                  <div className="flex gap-1 rounded-md bg-black/40 p-0.5">
                    {(["id", "en"] as const).map((lng) => (
                      <button
                        key={lng}
                        type="button"
                        onClick={() => setLanguage(lng)}
                        className={cn(
                          "rounded px-2 py-0.5 text-[10px] font-semibold uppercase cursor-pointer",
                          language === lng ? "bg-[#0d99ff] text-white" : "text-zinc-400 hover:text-white",
                        )}
                      >
                        {lng}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isSaving}
              aria-label={isSaving ? "Menyimpan…" : "Publikasikan"}
              onClick={() => void handlePublishFromProto()}
              className="inline-flex h-7 items-center gap-1.5 rounded-md bg-[#0d99ff] px-3 text-xs font-medium text-white transition-colors hover:bg-[#0088ee] disabled:opacity-50 cursor-pointer"
            >
              <Save size={12} />
              <span className="hidden sm:inline">{isSaving ? "Menyimpan…" : "Publikasikan"}</span>
            </button>

            <div data-proto-menu className="relative">
              <button
                type="button"
                aria-label="Opsi skala pratinjau"
                title="Opsi skala & UI"
                aria-expanded={openMenu === "scaling"}
                onClick={() => setOpenMenu((m) => (m === "scaling" ? null : "scaling"))}
                className={cn(
                  "grid size-7 place-items-center rounded-md text-zinc-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer",
                  openMenu === "scaling" && "bg-white/15 text-white",
                )}
              >
                <SlidersHorizontal size={14} />
              </button>

              {openMenu === "scaling" && (
                <div className="absolute top-9 right-0 z-50 w-56 space-y-1 rounded-xl border border-white/15 bg-[#242424] p-1.5 text-xs text-zinc-100 shadow-2xl">
                  <p className="px-2.5 pt-1 text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                    Disarankan
                  </p>
                  {([
                    { id: "actual", label: "Actual size (100%)", kbd: "" },
                    { id: "fit-screen", label: "Fit width and height", kbd: "Z" },
                  ] as const).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => { setPreviewScale(opt.id); setOpenMenu(null); }}
                      className={cn(
                        "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left cursor-pointer",
                        previewScale === opt.id ? "bg-[#0d99ff] font-medium text-white" : "hover:bg-white/10",
                      )}
                    >
                      <span className="flex items-center gap-2">
                        {previewScale === opt.id ? <Check size={12} /> : <span className="w-3" />}
                        {opt.label}
                      </span>
                      {opt.kbd && <kbd className="text-[10px] opacity-75">{opt.kbd}</kbd>}
                    </button>
                  ))}

                  <div className="my-1 h-px bg-white/10" />
                  <p className="px-2.5 pt-0.5 text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                    Opsi Skala Lainnya
                  </p>
                  {([
                    { id: "fit-width", label: "Fit width" },
                    { id: "responsive", label: "Responsive" },
                    { id: "fill", label: "Fill screen" },
                  ] as const).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => { setPreviewScale(opt.id); setOpenMenu(null); }}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left cursor-pointer",
                        previewScale === opt.id ? "bg-[#0d99ff] font-medium text-white" : "hover:bg-white/10",
                      )}
                    >
                      {previewScale === opt.id ? <Check size={12} /> : <span className="w-3" />}
                      <span>{opt.label}</span>
                    </button>
                  ))}

                  <div className="my-1 h-px bg-white/10" />
                  <button
                    type="button"
                    onClick={() => { setUiHidden(true); setOpenMenu(null); }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10 cursor-pointer"
                  >
                    <span>Sembunyikan Bilah UI</span>
                    <kbd className="text-[10px] opacity-70">Ctrl+\</kbd>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              aria-label={isFullscreen ? "Keluar layar penuh" : "Layar penuh"}
              title={isFullscreen ? "Keluar layar penuh (Esc)" : "Layar penuh menutupi layar browser"}
              onClick={() => void toggleFullscreen()}
              className="grid size-7 place-items-center rounded-md text-zinc-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          </div>
        </header>
      )}

      <div
        ref={stageRef}
        onClick={() => setOpenMenu(null)}
        className="admin-scrollbar flex-1 min-h-0 overflow-auto p-4 pb-16 sm:p-8 sm:pb-20"
      >
        <div
          key={runKey}
          className={cn("mx-auto transition-all duration-200", surfaceWidthClass)}
        >
          {previewMode === "article" ? (
            <div className="overflow-hidden rounded-xl border border-white/10 bg-background text-foreground shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
              <ProjectArticle
                project={{
                  ...payload.project,
                  title: payload.titles.en || payload.project.title,
                  title_id: payload.titles.id || payload.project.title_id,
                }}
                content={{ blocks: documentBlocks, specsLayout: layout.specsLayout, frame: layout.frameConfig }}
                lang={language}
              />
            </div>
          ) : (
            <div className="rounded-xl border border-white/15 bg-[#f5f2ea] p-6 text-[#201e23] shadow-[0_24px_80px_rgba(0,0,0,0.85)] sm:p-10">
              <div className="mx-auto max-w-2xl rounded border border-black/15 bg-[#faf8f2] p-6 shadow-md sm:p-8">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#273876]">
                  Simulasi Kertas Binder ({documentBlocks.filter((b) => b.container !== "canvas").length} blok)
                </p>
                <div className="[--background:#faf8f2] [--foreground:#1e1b24] [--muted-foreground:#57534e] [--border:#1e1b2420] [--accent-foreground:#273876] space-y-3">
                  {documentBlocks.filter((b) => !b.isHidden && b.container !== "canvas").map((b) => (
                    <BlockRenderer key={b.id} block={b} lang={language} />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {!uiHidden && (
        <>
          {/* Figma Prototype bottom counter pill (< 1 / 2 >) */}
          <div className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-0.5 rounded-lg border border-white/10 bg-[#2c2c2c]/95 p-1 text-[11px] font-medium text-zinc-100 shadow-lg tabular-nums">
            <button
              type="button"
              aria-label="Halaman sebelumnya"
              onClick={() => setPreviewMode("article")}
              className="grid size-6 place-items-center rounded text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <ChevronLeft size={13} />
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode((m) => (m === "article" ? "sheets" : "article"))}
              className="px-2 py-0.5 hover:text-white cursor-pointer"
            >
              {previewMode === "article" ? "1 / 2" : "2 / 2"}
            </button>
            <button
              type="button"
              aria-label="Halaman berikutnya"
              onClick={() => setPreviewMode("sheets")}
              className="grid size-6 place-items-center rounded text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <ChevronRight size={13} />
            </button>
          </div>

          <button
            type="button"
            title="Ulangi dari atas (R)"
            onClick={() => {
              stageRef.current?.scrollTo({ top: 0, behavior: "smooth" });
              setRunKey((n) => n + 1);
            }}
            className="absolute right-4 bottom-4 z-30 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#2c2c2c]/95 px-3 py-1.5 text-[11px] font-medium text-zinc-100 shadow-lg transition-colors hover:bg-[#3a3a3a] cursor-pointer"
          >
            <RotateCcw size={12} />
            <span>Restart</span>
            <kbd className="text-[10px] text-zinc-400">R</kbd>
          </button>
        </>
      )}

      {uiHidden && (
        <button
          type="button"
          onClick={() => setUiHidden(false)}
          className="fixed top-3 right-3 z-40 rounded-lg border border-white/15 bg-black/75 px-2.5 py-1 text-[11px] text-zinc-300 backdrop-blur hover:text-white cursor-pointer"
        >
          Tampilkan Bilah UI (Esc / Ctrl+\)
        </button>
      )}
    </div>
  );
}
