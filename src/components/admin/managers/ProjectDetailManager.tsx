import { migrateBlocks, normalizeLegacyBlocks } from "@/src/features/projects/blockMigration";
import { validProjectMedia } from "@/src/features/projects/projectContent";
import { useCallback, useEffect, useMemo, useRef, useState, type SetStateAction } from "react";
import { ArrowLeft, Hash, Layers, LayoutGrid, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import type { Project } from "@/src/types/project";
import { projectsApi } from "@/src/lib/api/projects";
import { AdminConfirmModal, AdminEmptyState } from "../AdminSharedUI";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import {
  BlockProperties,
  FrameProperties,
  GroupProperties,
  PageInspector,
  StudioRightHeader,
} from "@/src/features/projects/BlockProperties";
import { constrainPosition } from "@/src/features/projects/CanvasBlockWrapper";
import { ProjectCanvas, blockLabel } from "@/src/features/projects/ProjectCanvas";
import { showProjectConflict } from "@/src/features/projects/projectConflict";
import { getProtoStorageKey, writeProtoSnapshot } from "@/src/features/projects/ProjectPrototypePage";
import { StudioHeader, STUDIO_TEMPLATES, type StudioTemplateKey } from "@/src/features/projects/StudioHeader";
import { StudioLeftDrawer, StudioSidebarRail, type StudioLeftTab } from "@/src/features/projects/StudioLeftSidebar";
import type { StudioToolMode } from "@/src/features/projects/StudioBottomDock";
import { StudioRichTextProvider } from "@/src/features/projects/RichTextContext";
import type { StudioGuide } from "@/src/features/projects/StudioRulers";
import type { MediaEntry } from "@/src/features/projects/ProjectMediaLibrary";
import {
  canvasWidth,
  livePageGutterBottom,
  livePageGutterTop,
  livePageGutterX,
  liveSubpageWidth,
  readProjectContent,
  type FrameConfig,
  type SpecsLayout,
} from "@/src/features/projects/projectContent";
import type { BlockItem, BlockPreset, BlockStyle, BlockType, ShapeKind } from "@/src/features/projects/editorBlockTypes";
import { translateProjectBlocks } from "@/src/features/projects/translateProjectBlocks";
import type { TranslateLang } from "@/src/lib/translate";
import "../admin-theme.css";

interface ProjectDetailManagerProps {
  projectId: string;
  onBack: () => void;
}

const generateId = () => crypto.randomUUID();
type ProjectDrafts = { en: BlockItem[]; id: BlockItem[] | null };
type ProjectTitles = { en: string; id: string };
type StudioSnapshot = {
  drafts: ProjectDrafts;
  titles: ProjectTitles;
  specsLayout: SpecsLayout;
  frameConfig: FrameConfig;
};

const DEFAULT_FRAME: FrameConfig = { x: 0, y: 0, w: liveSubpageWidth };

const desktopQuery = "(min-width: 64rem)";

function isEditableEventTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""], .ProseMirror, .tiptap'));
}

export default function ProjectDetailManager({ projectId, onBack }: ProjectDetailManagerProps) {
  const [project, setProject] = useState<Project | null>(null);
  const [language, setLanguage] = useState<TranslateLang>("en");
  const [drafts, setDrafts] = useState<ProjectDrafts>({ en: [], id: null });
  const [savedDrafts, setSavedDrafts] = useState<ProjectDrafts>(drafts);
  const [titles, setTitles] = useState<ProjectTitles>({ en: "", id: "" });
  const [savedTitles, setSavedTitles] = useState<ProjectTitles>({ en: "", id: "" });
  const [specsLayout, setSpecsLayout] = useState<SpecsLayout>("right");
  const savedLayout = useRef<SpecsLayout>("right");
  const [frameConfig, setFrameConfig] = useState<FrameConfig>(DEFAULT_FRAME);
  const [savedFrameConfig, setSavedFrameConfig] = useState<FrameConfig>(DEFAULT_FRAME);

  const [historyPast, setHistoryPast] = useState<StudioSnapshot[]>([]);
  const [historyFuture, setHistoryFuture] = useState<StudioSnapshot[]>([]);
  const lastPushAtRef = useRef(0);
  const userEditedRef = useRef(false);
  const autoFitHeightsRef = useRef(false);
  const [autoCompactHeight, setAutoCompactHeight] = useState(false);

  const documentBlocks = drafts[language] ?? drafts.en;
  const activeFrameW = frameConfig.w || liveSubpageWidth;
  const blocks = migrateBlocks(documentBlocks, activeFrameW);
  const usesPositions = documentBlocks.every((block) => !!block.position);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [toolMode, setToolMode] = useState<StudioToolMode>("select");
  const [currentScale, setCurrentScale] = useState(0.85);
  const [hoveredBlockId, setHoveredBlockId] = useState<string | null>(null);
  const viewportYRef = useRef(120);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [frameSelected, setFrameSelected] = useState(false);
  const [zoomMode, setZoomMode] = useState<"fit" | number>("fit");
  const [leftTab, setLeftTab] = useState<StudioLeftTab>("layers");
  const [panelsOpen, setPanelsOpen] = useState(true);
  const togglePanels = useCallback(() => setPanelsOpen((prev) => !prev), []);
  const [desktop, setDesktop] = useState(() => window.matchMedia(desktopQuery).matches);
  const [mobileSheet, setMobileSheet] = useState<"left" | "right" | null>(null);

  const [showRulers, setShowRulers] = useState(false);
  const [guides, setGuides] = useState<StudioGuide[]>([]);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [rulerToast, setRulerToast] = useState<string | null>(null);
  const rulerToastTimerRef = useRef<number | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const [attempt, setAttempt] = useState(0);
  const [confirm, setConfirm] = useState<{
    title: string; message: string; label: string; action: () => void; danger?: boolean;
  } | null>(null);
  const focusNew = useRef<string | null>(null);
  const selectedBlockId = selectedIds.length === 1 ? selectedIds[0] : null;
  const selected = selectedBlockId ? blocks.find((block) => block.id === selectedBlockId) : undefined;
  const selectedBlocks = useMemo(() => blocks.filter((b) => selectedIds.includes(b.id)), [blocks, selectedIds]);

  const dirty =
    drafts.en !== savedDrafts.en ||
    drafts.id !== savedDrafts.id ||
    specsLayout !== savedLayout.current ||
    frameConfig !== savedFrameConfig ||
    titles.en !== savedTitles.en ||
    titles.id !== savedTitles.id;

  const pushHistorySnapshot = useCallback((coalesce = false) => {
    const now = performance.now();
    if (coalesce && now - lastPushAtRef.current < 550) return;
    lastPushAtRef.current = now;
    const snap: StudioSnapshot = {
      drafts: { en: drafts.en, id: drafts.id },
      titles: { ...titles },
      specsLayout,
      frameConfig,
    };
    setHistoryPast((prev) => [...prev.slice(-39), snap]);
    setHistoryFuture([]);
  }, [drafts, titles, specsLayout, frameConfig]);

  const undo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const target = past[past.length - 1];
      const current: StudioSnapshot = {
        drafts: { en: drafts.en, id: drafts.id },
        titles: { ...titles },
        specsLayout,
        frameConfig,
      };
      setHistoryFuture((fut) => [current, ...fut.slice(0, 39)]);
      userEditedRef.current = true;
      setDrafts(target.drafts);
      setTitles(target.titles);
      setSpecsLayout(target.specsLayout);
      setFrameConfig(target.frameConfig);
      return past.slice(0, -1);
    });
  }, [drafts, titles, specsLayout, frameConfig]);

  const redo = useCallback(() => {
    setHistoryFuture((fut) => {
      if (fut.length === 0) return fut;
      const [next, ...rest] = fut;
      const current: StudioSnapshot = {
        drafts: { en: drafts.en, id: drafts.id },
        titles: { ...titles },
        specsLayout,
        frameConfig,
      };
      setHistoryPast((past) => [...past.slice(-39), current]);
      userEditedRef.current = true;
      setDrafts(next.drafts);
      setTitles(next.titles);
      setSpecsLayout(next.specsLayout);
      setFrameConfig(next.frameConfig);
      return rest;
    });
  }, [drafts, titles, specsLayout, frameConfig]);

  const updateFrame = useCallback((patch: Partial<FrameConfig>) => {
    const continuous = Boolean(patch.w !== undefined || patch.h !== undefined || patch.x !== undefined || patch.y !== undefined || patch.style !== undefined);
    userEditedRef.current = true;
    autoFitHeightsRef.current = false;
    setAutoCompactHeight(false);
    pushHistorySnapshot(continuous);
    setFrameConfig((prev) => ({ ...prev, ...patch }));
  }, [pushHistorySnapshot]);

  const triggerRulerToggle = useCallback(() => {
    setShowRulers((prev) => {
      const next = !prev;
      if (rulerToastTimerRef.current) window.clearTimeout(rulerToastTimerRef.current);
      setRulerToast(next ? "Penggaris aktif (Shift+R)" : "Penggaris disembunyikan");
      rulerToastTimerRef.current = window.setTimeout(() => setRulerToast(null), 2000);
      return next;
    });
  }, []);

  const setBlocks = useCallback((update: SetStateAction<BlockItem[]>, coalesceHistory = false) => {
    userEditedRef.current = true;
    autoFitHeightsRef.current = false;
    setAutoCompactHeight(false);
    pushHistorySnapshot(coalesceHistory);
    setDrafts((current) => ({
      ...current,
      [language]: typeof update === "function" ? update(current[language] ?? current.en) : update,
    }));
  }, [language, pushHistorySnapshot]);

  const updateBlock = useCallback((id: string, changes: Partial<BlockItem>) => {
    const isContinuous = Boolean(changes.position || changes.style || changes.data);
    const fw = frameConfig.w || liveSubpageWidth;
    const fh = Math.max(
      480,
      ...blocks
        .filter((b) => b.container !== "canvas" && b.position)
        .map((b) => b.position!.y + b.position!.h + 12),
      frameConfig.h ?? 0,
    );
    setBlocks((prev) =>
      (changes.position ? migrateBlocks(prev, fw) : prev).map((b) => {
        if (b.id !== id) return b;
        const merged = { ...b, ...changes };
        if (changes.position && changes.container === undefined) {
          const cx = changes.position.x + changes.position.w / 2;
          const cy = changes.position.y + changes.position.h / 2;
          const insideFrame =
            cx >= -livePageGutterX &&
            cx <= fw + livePageGutterX &&
            cy >= -livePageGutterTop &&
            cy <= fh + livePageGutterBottom;
          if (b.container === "canvas" && insideFrame) merged.container = "frame";
          else if (b.container !== "canvas" && !insideFrame) merged.container = "canvas";
        }
        return merged;
      }),
      isContinuous,
    );
  }, [blocks, frameConfig.w, frameConfig.h, setBlocks]);

  // Auto-sync rendered height so Frame matches live sub-page proportions without clipping or dead space
  const syncMeasuredBlockHeight = useCallback(
    (id: string, naturalH: number) => {
      setDrafts((current) => {
        const list = current[language] ?? current.en;
        const normalized = migrateBlocks(list, frameConfig.w || liveSubpageWidth);
        const idx = normalized.findIndex((b) => b.id === id);
        if (idx === -1) return current;
        const target = normalized[idx];
        const pos = target.position!;
        const canShrink = autoFitHeightsRef.current && !userEditedRef.current;
        if (canShrink ? Math.abs(naturalH - pos.h) <= 3 : naturalH <= pos.h + 3) return current;

        const oldBottom = pos.y + pos.h;
        const pushDelta = naturalH - pos.h;
        const nextList = normalized.map((b) => {
          if (b.id === id) return { ...b, position: { ...pos, h: naturalH } };
          if (b.container !== "canvas" && b.position && b.position.y >= oldBottom - 18) {
            return { ...b, position: { ...b.position, y: b.position.y + pushDelta } };
          }
          return b;
        });

        const updated = { ...current, [language]: nextList };
        if (!userEditedRef.current) {
          setSavedDrafts((prevSaved) => (userEditedRef.current ? prevSaved : { ...prevSaved, [language]: nextList }));
        }
        return updated;
      });
    },
    [frameConfig.w, language],
  );

  const moveLayer = useCallback((id: string, dir: "up" | "down" | "front" | "back") => {
    setBlocks((prev) => {
      const targetBlock = prev.find((b) => b.id === id);
      if (!targetBlock) return prev;
      const movingIds = new Set(
        targetBlock.groupId
          ? prev.filter((b) => b.groupId === targetBlock.groupId).map((b) => b.id)
          : [id],
      );
      if (dir === "front") {
        const rest = prev.filter((b) => !movingIds.has(b.id));
        const moving = prev.filter((b) => movingIds.has(b.id));
        return [...rest, ...moving];
      }
      if (dir === "back") {
        const moving = prev.filter((b) => movingIds.has(b.id));
        const rest = prev.filter((b) => !movingIds.has(b.id));
        return [...moving, ...rest];
      }
      const copy = [...prev];
      if (dir === "up") {
        for (let i = copy.length - 2; i >= 0; i--) {
          if (movingIds.has(copy[i].id) && !movingIds.has(copy[i + 1].id)) {
            [copy[i], copy[i + 1]] = [copy[i + 1], copy[i]];
          }
        }
      } else {
        for (let i = 1; i < copy.length; i++) {
          if (movingIds.has(copy[i].id) && !movingIds.has(copy[i - 1].id)) {
            [copy[i], copy[i - 1]] = [copy[i - 1], copy[i]];
          }
        }
      }
      return copy;
    });
  }, [setBlocks]);

  const reorderLayer = useCallback((fromId: string, toId: string) => {
    if (fromId === toId) return;
    setBlocks((prev) => {
      const fromIdx = prev.findIndex((b) => b.id === fromId);
      const toIdx = prev.findIndex((b) => b.id === toId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const copy = [...prev];
      const [item] = copy.splice(fromIdx, 1);
      const targetGroup = copy.find((b) => b.id === toId)?.groupId;
      const targetGroupName = copy.find((b) => b.id === toId)?.groupName;
      copy.splice(toIdx, 0, targetGroup ? { ...item, groupId: targetGroup, groupName: targetGroupName } : { ...item, groupId: undefined, groupName: undefined });
      return copy;
    });
  }, [setBlocks]);

  const updateGroupBlocks = useCallback((ids: string[], changes: Partial<BlockItem>) => {
    const idSet = new Set(ids);
    setBlocks((prev) => prev.map((b) => (idSet.has(b.id) ? { ...b, ...changes } : b)), Boolean(changes.style));
  }, [setBlocks]);

  const moveSelectedDelta = useCallback((dx: number, dy: number, overrideIds?: string[]) => {
    const targets = new Set(overrideIds ?? selectedIds);
    const frameW = frameConfig.w || liveSubpageWidth;
    setBlocks((prev) =>
      migrateBlocks(prev, frameW).map((b) => {
        if (!targets.has(b.id) || b.isLocked || !b.position) return b;
        return {
          ...b,
          position: constrainPosition({ ...b.position, x: b.position.x + dx, y: b.position.y + dy }, frameW, 24, true),
        };
      }),
      true,
    );
  }, [selectedIds, frameConfig.w, setBlocks]);

  const groupSelection = useCallback(() => {
    if (selectedIds.length < 2) return;
    const newGroupId = generateId();
    const idSet = new Set(selectedIds);
    setBlocks((prev) => {
      const existingGroups = new Set(prev.map((b) => b.groupId).filter(Boolean)).size;
      const groupName = `Grup ${existingGroups + 1}`;
      const highestIdx = prev.reduce((max, b, idx) => (idSet.has(b.id) ? idx : max), 0);
      const picked = prev.filter((b) => idSet.has(b.id)).map((b) => ({ ...b, groupId: newGroupId, groupName }));
      const before = prev.slice(0, highestIdx + 1).filter((b) => !idSet.has(b.id));
      const after = prev.slice(highestIdx + 1).filter((b) => !idSet.has(b.id));
      return [...before, ...picked, ...after];
    });
    toast.success(`${selectedIds.length} elemen dikelompokkan (Ctrl+G).`);
  }, [selectedIds, setBlocks]);

  const ungroupSelection = useCallback((specificGroupId?: string) => {
    const targetGroups = new Set<string>();
    if (specificGroupId) {
      targetGroups.add(specificGroupId);
    } else {
      for (const b of blocks) {
        if (selectedIds.includes(b.id) && b.groupId) targetGroups.add(b.groupId);
      }
    }
    if (targetGroups.size === 0) return;
    setBlocks((prev) =>
      prev.map((b) => (b.groupId && targetGroups.has(b.groupId) ? { ...b, groupId: undefined, groupName: undefined } : b)),
    );
    toast.success("Grup dipisahkan (Ctrl+Shift+G).");
  }, [blocks, selectedIds, setBlocks]);

  const alignSelected = useCallback((axis: "left" | "center" | "right" | "top" | "middle" | "bottom") => {
    if (selectedIds.length === 0) return;
    const frameW = frameConfig.w || liveSubpageWidth;
    const maxH = Math.max(480, ...blocks.map(({ position }) => (position?.y ?? 0) + (position?.h ?? 0) + 64));
    const idSet = new Set(selectedIds);
    setBlocks((prev) =>
      migrateBlocks(prev, frameW).map((b) => {
        if (!idSet.has(b.id) || b.isLocked || !b.position) return b;
        const p = b.position;
        const free = b.container === "canvas";
        if (axis === "left") return { ...b, position: constrainPosition({ ...p, x: 0 }, frameW, 24, free) };
        if (axis === "center") return { ...b, position: constrainPosition({ ...p, x: Math.round((frameW - p.w) / 2) }, frameW, 24, free) };
        if (axis === "right") return { ...b, position: constrainPosition({ ...p, x: frameW - p.w }, frameW, 24, free) };
        if (axis === "top") return { ...b, position: constrainPosition({ ...p, y: 24 }, frameW, 24, free) };
        if (axis === "middle") return { ...b, position: constrainPosition({ ...p, y: Math.max(24, Math.round((maxH - p.h) / 2)) }, frameW, 24, free) };
        return { ...b, position: constrainPosition({ ...p, y: Math.max(24, maxH - p.h - 48) }, frameW, 24, free) };
      }),
    );
  }, [selectedIds, frameConfig.w, blocks, setBlocks]);

  const documentColors = useMemo(() => {
    const colors: string[] = [];
    for (const block of blocks) {
      if (block.style?.backgroundColor) colors.push(block.style.backgroundColor);
      if (block.style?.textColor) colors.push(block.style.textColor);
      if (block.style?.accentColor) colors.push(block.style.accentColor);
      if (block.style?.borderColor) colors.push(block.style.borderColor);
      if (block.data?.color) colors.push(block.data.color);
    }
    return [...new Set(colors)];
  }, [blocks]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => () => {
    if (rulerToastTimerRef.current) window.clearTimeout(rulerToastTimerRef.current);
  }, []);

  useEffect(() => {
    if (!focusNew.current || mobileSheet) return;
    const id = focusNew.current;
    focusNew.current = null;
    const frame = requestAnimationFrame(() => {
      const node = document.querySelector<HTMLElement>(`[data-project-block="${CSS.escape(id)}"]`);
      node?.focus({ preventScroll: true });
      node?.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [blocks, mobileSheet]);

  useEffect(() => {
    const media = window.matchMedia(desktopQuery);
    const sync = () => {
      setDesktop(media.matches);
      if (media.matches) setMobileSheet(null);
    };
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    projectsApi.getById(projectId, controller.signal).then((found) => {
      if (controller.signal.aborted || !found) return;
      const english = readProjectContent(found.detailed_content);
      const localized = found.detailed_content_id?.trim() ? readProjectContent(found.detailed_content_id) : null;
      const hasTags = Boolean(found.tags?.some((t) => t.trim()));
      const liveDefaultW = english.specsLayout === "hidden" || !hasTags ? liveSubpageWidth : 806;
      const nextDrafts = {
        en: !english.frame ? normalizeLegacyBlocks(english.blocks, liveDefaultW) : english.blocks,
        id: localized?.blocks
          ? (!localized.frame ? normalizeLegacyBlocks(localized.blocks, liveDefaultW) : localized.blocks)
          : null,
      };
      const nextTitles = {
        en: found.title || "",
        id: found.title_id || found.title || "",
      };
      setProject(found);
      setDrafts(nextDrafts);
      setSavedDrafts(nextDrafts);
      setTitles(nextTitles);
      setSavedTitles(nextTitles);
      setSpecsLayout(english.specsLayout);
      savedLayout.current = english.specsLayout;
      const loadedFrame = english.frame ?? { x: 0, y: 0, w: liveDefaultW };
      const unframed = !english.frame;
      userEditedRef.current = false;
      autoFitHeightsRef.current = unframed;
      setAutoCompactHeight(unframed);
      setFrameConfig(loadedFrame);
      setSavedFrameConfig(loadedFrame);
      setHistoryPast([]);
      setHistoryFuture([]);
    }).catch(() => {
      if (!controller.signal.aborted) toast.error("Gagal memuat detail proyek.");
    }).finally(() => {
      if (!controller.signal.aborted) setIsLoading(false);
    });
    return () => controller.abort();
  }, [projectId, attempt]);

  const getNextBlockPosition = (w = liveSubpageWidth, h = 200) => {
    const fw = frameConfig.w || liveSubpageWidth;
    const boundedW = Math.min(w, Math.max(260, fw));
    const frameOnly = blocks.filter((b) => b.container !== "canvas");
    const maxBottom = frameOnly.reduce((max, b) => {
      const pos = b.position || { x: 0, y: 44, w: boundedW, h: 200 };
      return Math.max(max, pos.y + pos.h);
    }, 0);
    return {
      x: boundedW >= fw - 24 ? 0 : Math.max(0, Math.round((fw - boundedW) / 2)),
      y: maxBottom > 0 ? maxBottom + 20 : 44,
      w: boundedW,
      h,
    };
  };

  const insertPresetBlock = (preset: BlockPreset) => {
    const fw = frameConfig.w || liveSubpageWidth;
    const newBlock: BlockItem = {
      id: generateId(),
      type: preset.type,
      container: "frame",
      isHidden: false,
      style: preset.style,
      position: usesPositions ? getNextBlockPosition(preset.w ?? fw, preset.h ?? 200) : undefined,
      data: preset.data,
    };
    setBlocks((prev) => [...prev, newBlock]);
    focusNew.current = newBlock.id;
    setFrameSelected(false);
    setSelectedIds([newBlock.id]);
    setMobileSheet(null);
    toast.success(`${blockLabel(newBlock)} ditambahkan.`);
  };

  const addBlock = (type: BlockType, media?: MediaEntry) => {
    const fw = frameConfig.w || liveSubpageWidth;
    let defaultData: BlockItem["data"] = {};
    let w = fw;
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
          rowHeight: "",
        };
        h = 240;
        break;
      case "grid":
        defaultData = {
          columns: 2,
          items: [
            { title: "Judul Fitur 1", content: "Deskripsi fitur atau poin unggulan pertama." },
            { title: "Judul Fitur 2", content: "Deskripsi fitur atau poin unggulan kedua." },
          ],
        };
        h = 260;
        break;
      case "carousel":
        defaultData = { images: media?.url ? [media.url] : [] };
        h = 180;
        break;
      case "accordion":
        defaultData = {
          items: [{ title: "Poin Accordion FAQ 1", content: "Penjelasan detail poin FAQ." }],
        };
        h = 220;
        break;
      case "split-banner":
        defaultData = {
          layout: "left",
          mediaUrl: media?.url || "",
          mediaType: "image",
          title: "Judul Sorotan Utama",
          content: "Penjelasan detail pendukung.",
        };
        h = 300;
        break;
    }

    insertPresetBlock({ type, data: defaultData, w, h });
  };

  const insertShape = useCallback(
    (
      kind: ShapeKind,
      customPath?: { viewBox?: string; pathData?: string; x: number; y: number; w: number; h: number; container?: "frame" | "canvas" },
    ) => {
      const defaults: Record<ShapeKind, { w: number; h: number; sw: number; fill: string }> = {
        rectangle: { w: 260, h: 140, sw: 2, fill: "rgba(59, 130, 246, 0.16)" },
        line: { w: 280, h: 40, sw: 2.5, fill: "transparent" },
        arrow: { w: 280, h: 48, sw: 2.5, fill: "transparent" },
        ellipse: { w: 160, h: 160, sw: 2, fill: "rgba(59, 130, 246, 0.16)" },
        polygon: { w: 160, h: 160, sw: 2, fill: "rgba(59, 130, 246, 0.16)" },
        star: { w: 160, h: 160, sw: 2, fill: "rgba(234, 179, 8, 0.22)" },
        pen: { w: customPath?.w ?? 200, h: customPath?.h ?? 120, sw: 2.5, fill: "transparent" },
        pencil: { w: customPath?.w ?? 200, h: customPath?.h ?? 120, sw: 2.5, fill: "transparent" },
      };
      const cfg = defaults[kind];
      const fw = frameConfig.w || liveSubpageWidth;
      const outsideCount = blocks.filter((b) => b.container === "canvas").length;
      const pos = customPath
        ? { x: customPath.x, y: customPath.y, w: customPath.w, h: customPath.h }
        : {
            x: fw + livePageGutterX + 36 + (outsideCount % 3) * 24,
            y: Math.max(24, Math.round(viewportYRef.current - cfg.h / 2) + (outsideCount % 4) * 20),
            w: cfg.w,
            h: cfg.h,
          };
      const container: "frame" | "canvas" = customPath?.container ?? "canvas";

      const newBlock: BlockItem = {
        id: generateId(),
        type: "shape",
        container,
        isHidden: false,
        position: constrainPosition(pos, fw, 24, container === "canvas"),
        data: {
          kind,
          fill: cfg.fill,
          stroke: kind === "star" ? "#eab308" : "#3b82f6",
          strokeWidth: cfg.sw,
          radius: 10,
          viewBox: customPath?.viewBox,
          pathData: customPath?.pathData,
        },
      };
      setBlocks((prev) => [...prev, newBlock]);
      setFrameSelected(false);
      setSelectedIds([newBlock.id]);
      setMobileSheet(null);
      toast.success(`${blockLabel(newBlock)} ditambahkan${container === "canvas" ? " di luar Frame" : ""}.`);
    },
    [blocks, frameConfig.w, setBlocks],
  );

  const deleteBlock = useCallback((id?: string) => {
    const targetIds = id ? [id] : selectedIds;
    if (targetIds.length === 0) return;
    const idSet = new Set(targetIds);
    setConfirm({
      title: targetIds.length > 1 ? `Hapus ${targetIds.length} elemen?` : "Hapus elemen?",
      message: "Elemen akan dihapus dari Frame bahasa aktif. Publikasikan untuk menerapkan perubahan.",
      label: targetIds.length > 1 ? "Hapus semua" : "Hapus elemen",
      danger: true,
      action: () => {
        setBlocks((prev) => prev.filter((b) => !idSet.has(b.id)));
        setSelectedIds([]);
      },
    });
  }, [selectedIds, setBlocks]);

  const duplicateBlock = useCallback((id?: string) => {
    const targetIds = id ? [id] : selectedIds;
    if (targetIds.length === 0) return;
    const sources = blocks.filter((b) => targetIds.includes(b.id));
    if (sources.length === 0) return;
    const newGroupMap = new Map<string, string>();
    const copies = sources.map((source) => {
      let nextGroupId: string | undefined;
      if (source.groupId) {
        if (!newGroupMap.has(source.groupId)) newGroupMap.set(source.groupId, generateId());
        nextGroupId = newGroupMap.get(source.groupId);
      }
      return {
        ...source,
        id: generateId(),
        groupId: nextGroupId,
        groupName: source.groupName ? `${source.groupName} Salinan` : undefined,
        position: source.position
          ? constrainPosition(
              { ...source.position, y: source.position.y + 32 },
              frameConfig.w || liveSubpageWidth,
              24,
              source.container === "canvas",
            )
          : undefined,
      };
    });
    setBlocks((prev) => [...prev, ...copies]);
    focusNew.current = copies[0].id;
    setFrameSelected(false);
    setSelectedIds(copies.map((c) => c.id));
  }, [blocks, selectedIds, frameConfig.w, setBlocks]);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      if (!validProjectMedia(drafts.en) || !validProjectMedia(drafts.id ?? [])) {
        toast.error("Periksa URL media. Gunakan aset lokal, HTTPS, atau video YouTube dan Vimeo.");
        return;
      }
      const localized = drafts.id ?? await translateProjectBlocks(drafts.en, "en", "id");
      const payloadEn = JSON.stringify({ specsLayout, frame: frameConfig, blocks: drafts.en });
      const payloadId = JSON.stringify({ specsLayout, frame: frameConfig, blocks: localized });

      const published = await projectsApi.update(projectId, {
        title: titles.en || project?.title || "",
        title_id: titles.id || project?.title_id || titles.en || "",
        detailed_content: payloadEn,
        detailed_content_id: payloadId,
      }, project?.revision);
      const nextDrafts = { ...drafts, id: localized };
      userEditedRef.current = false;
      autoFitHeightsRef.current = false;
      setAutoCompactHeight(false);
      savedLayout.current = specsLayout;
      setSavedFrameConfig(frameConfig);
      setSavedDrafts(nextDrafts);
      setSavedTitles({ ...titles });
      setDrafts((current) => (current === drafts ? nextDrafts : current));
      setProject((current) => current && {
        ...current,
        revision: published.revision,
        title: titles.en || current.title,
        title_id: titles.id || current.title_id,
        detailed_content: payloadEn,
        detailed_content_id: payloadId,
      });
      toast.success("Detail proyek berhasil dipublikasikan.");
    } catch (err) {
      if (!showProjectConflict(err, { titles, drafts, specsLayout, frameConfig })) toast.error("Gagal menyimpan detail proyek");
    } finally {
      setIsSaving(false);
    }
  }, [drafts, specsLayout, frameConfig, projectId, titles, project]);

  const compactCanvasGaps = useCallback(() => {
    const sorted = [...blocks].sort((a, b) => a.position!.y - b.position!.y || a.position!.x - b.position!.x);
    let cursorY = 24;
    let rowTop = 0;
    let rowBottom = 0;
    const placed = new Map<string, NonNullable<BlockItem["position"]>>();

    sorted.forEach((b, i) => {
      const pos = b.position!;
      if (i === 0) {
        rowTop = cursorY;
        rowBottom = rowTop + pos.h;
        placed.set(b.id, { ...pos, y: rowTop });
        return;
      }
      const prevBottom = sorted[i - 1].position!.y + sorted[i - 1].position!.h;
      const sideBySide = pos.y < prevBottom - 20;
      if (sideBySide) {
        placed.set(b.id, { ...pos, y: rowTop });
        rowBottom = Math.max(rowBottom, rowTop + pos.h);
      } else {
        cursorY = rowBottom + 16;
        rowTop = cursorY;
        rowBottom = rowTop + pos.h;
        placed.set(b.id, { ...pos, y: rowTop });
      }
    });

    setBlocks((prev) =>
      migrateBlocks(prev).map((b) => ({
        ...b,
        position: placed.get(b.id) ?? b.position,
      })),
    );
    toast.success("Spasi vertikal antar elemen dirapikan.");
  }, [blocks, setBlocks]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const inEditable = isEditableEventTarget(e.target);
      const ctrl = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (ctrl && key === "s") {
        e.preventDefault();
        if (dirty && !isSaving) void handleSave();
        return;
      }

      if ((ctrl || e.shiftKey) && !e.altKey && (e.key === "\\" || e.code === "Backslash")) {
        if (inEditable) return;
        e.preventDefault();
        togglePanels();
        return;
      }

      if (e.key === "Escape") {
        if (inEditable) {
          (document.activeElement as HTMLElement | null)?.blur?.();
          return;
        }
        setToolMode("select");
        setSelectedIds([]);
        setFrameSelected(false);
        return;
      }

      if (inEditable) return;

      if (e.key === "?" || (ctrl && e.shiftKey && e.code === "Slash")) {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
        return;
      }

      if (e.shiftKey && !ctrl && !e.altKey) {
        if (e.code === "KeyR") { e.preventDefault(); triggerRulerToggle(); return; }
        if (e.code === "KeyA" && blocks.length > 0) { e.preventDefault(); compactCanvasGaps(); return; }
        if (e.code === "KeyP") { e.preventDefault(); setToolMode("pencil"); return; }
        if (e.code === "KeyL") {
          e.preventDefault();
          setToolMode((m) => (m === "draw:arrow" ? "select" : "draw:arrow"));
          return;
        }
        if (e.code === "KeyH" && selectedIds.length > 0) {
          e.preventDefault();
          setBlocks((prev) =>
            prev.map((b) =>
              selectedIds.includes(b.id)
                ? { ...b, style: { ...b.style, flipX: !b.style?.flipX || undefined } }
                : b,
            ),
          );
          return;
        }
        if (e.code === "KeyV" && selectedIds.length > 0) {
          e.preventDefault();
          setBlocks((prev) =>
            prev.map((b) =>
              selectedIds.includes(b.id)
                ? { ...b, style: { ...b.style, flipY: !b.style?.flipY || undefined } }
                : b,
            ),
          );
          return;
        }
        if (e.code === "Digit1") { e.preventDefault(); setZoomMode("fit"); return; }
        if (e.code === "Digit2") { e.preventDefault(); setZoomMode(1); return; }
      }

      if (ctrl && e.shiftKey && !e.altKey) {
        if (key === "z") { e.preventDefault(); redo(); return; }
        if (key === "g") { e.preventDefault(); ungroupSelection(); return; }
        if (key === "k") { e.preventDefault(); setLeftTab("media"); setPanelsOpen(true); return; }
        if (key === "h" && selectedIds.length > 0) {
          e.preventDefault();
          const allHidden = selectedBlocks.every((b) => b.isHidden);
          updateGroupBlocks(selectedIds, { isHidden: !allHidden });
          return;
        }
        if (key === "l" && selectedIds.length > 0) {
          e.preventDefault();
          const allLocked = selectedBlocks.every((b) => b.isLocked);
          updateGroupBlocks(selectedIds, { isLocked: !allLocked });
          return;
        }
        if (e.code === "BracketRight" && selectedBlockId) { e.preventDefault(); moveLayer(selectedBlockId, "front"); return; }
        if (e.code === "BracketLeft" && selectedBlockId) { e.preventDefault(); moveLayer(selectedBlockId, "back"); return; }
      }

      if (ctrl && !e.shiftKey && !e.altKey) {
        if (key === "z") { e.preventDefault(); undo(); return; }
        if (key === "y") { e.preventDefault(); redo(); return; }
        if (key === "a") {
          e.preventDefault();
          setFrameSelected(false);
          setSelectedIds(blocks.map((b) => b.id));
          return;
        }
        if (key === "d" && selectedIds.length > 0) { e.preventDefault(); duplicateBlock(); return; }
        if (key === "g" && selectedIds.length >= 2) { e.preventDefault(); groupSelection(); return; }
        if (e.code === "BracketRight" && selectedBlockId) { e.preventDefault(); moveLayer(selectedBlockId, "up"); return; }
        if (e.code === "BracketLeft" && selectedBlockId) { e.preventDefault(); moveLayer(selectedBlockId, "down"); return; }
        if (key === "=" || key === "+") {
          e.preventDefault();
          setZoomMode((z) => Math.min(1.5, Math.round(((typeof z === "number" ? z : 0.85) + 0.1) * 100) / 100));
          return;
        }
        if (key === "-") {
          e.preventDefault();
          setZoomMode((z) => Math.max(0.45, Math.round(((typeof z === "number" ? z : 0.85) - 0.1) * 100) / 100));
          return;
        }
        if (key === "0") { e.preventDefault(); setZoomMode("fit"); return; }
        if (e.key === "Enter" && selected && (selected.type === "text" || selected.type === "split-banner")) {
          e.preventDefault();
          const editorEl = document.querySelector<HTMLElement>(`[data-project-block="${CSS.escape(selected.id)}"] .ProseMirror`);
          editorEl?.focus();
          return;
        }
      }

      if (e.altKey && !ctrl && !e.shiftKey && selectedIds.length > 0) {
        if (key === "a") { e.preventDefault(); alignSelected("left"); return; }
        if (key === "h") { e.preventDefault(); alignSelected("center"); return; }
        if (key === "d") { e.preventDefault(); alignSelected("right"); return; }
        if (key === "w") { e.preventDefault(); alignSelected("top"); return; }
        if (key === "v") { e.preventDefault(); alignSelected("middle"); return; }
        if (key === "s") { e.preventDefault(); alignSelected("bottom"); return; }
      }

      if (!ctrl && !e.shiftKey && !e.altKey) {
        if (key === "v") { e.preventDefault(); setToolMode("select"); setSelectedIds([]); setFrameSelected(false); return; }
        if (key === "h") { e.preventDefault(); setToolMode((m) => (m === "hand" ? "select" : "hand")); return; }
        if (key === "k") { e.preventDefault(); setToolMode((m) => (m === "scale" ? "select" : "scale")); return; }
        if (key === "p") { e.preventDefault(); setToolMode((m) => (m === "pen" ? "select" : "pen")); return; }
        if (key === "f") { e.preventDefault(); setToolMode("select"); setSelectedIds([]); setFrameSelected(true); return; }
        if (key === "t") { e.preventDefault(); setToolMode((m) => (m === "draw:text" ? "select" : "draw:text")); return; }
        if (key === "r") { e.preventDefault(); setToolMode((m) => (m === "draw:rectangle" ? "select" : "draw:rectangle")); return; }
        if (key === "l") { e.preventDefault(); setToolMode((m) => (m === "draw:line" ? "select" : "draw:line")); return; }
        if (key === "o") { e.preventDefault(); setToolMode((m) => (m === "draw:ellipse" ? "select" : "draw:ellipse")); return; }

        if ((e.key === "Delete" || e.key === "Backspace") && selectedIds.length > 0) {
          e.preventDefault();
          deleteBlock();
          return;
        }
      }

      if (!ctrl && !e.altKey && e.key.startsWith("Arrow")) {
        const stepPx = e.shiftKey ? 10 : 1;
        const deltaMap: Record<string, [number, number]> = {
          ArrowLeft: [-stepPx, 0],
          ArrowRight: [stepPx, 0],
          ArrowUp: [0, -stepPx],
          ArrowDown: [0, stepPx],
        };
        const delta = deltaMap[e.key];
        if (!delta) return;
        if (selectedIds.length > 0) {
          e.preventDefault();
          moveSelectedDelta(delta[0], delta[1]);
        } else if (frameSelected && !frameConfig.isLocked) {
          e.preventDefault();
          updateFrame({ x: frameConfig.x + delta[0], y: frameConfig.y + delta[1] });
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    dirty, isSaving, handleSave, togglePanels, triggerRulerToggle, blocks, compactCanvasGaps,
    undo, redo, ungroupSelection, groupSelection, selectedIds, selectedBlocks, selectedBlockId, selected,
    updateGroupBlocks, moveLayer, duplicateBlock, alignSelected, addBlock, insertShape, deleteBlock, moveSelectedDelta,
    frameSelected, frameConfig, updateFrame,
  ]);

  // One storage key per editor. Only mirror drafts when preview has been requested.
  const [draftId] = useState(() => crypto.randomUUID());
  const previewOpened = useRef(false);
  useEffect(() => () => {
    if (!previewOpened.current) return;
    try { localStorage.removeItem(getProtoStorageKey(projectId, draftId)); }
    catch { /* Storage may have been disabled after opening the preview. */ }
  }, [projectId, draftId]);
  useEffect(() => {
    if (!project || !previewOpened.current) return;
    writeProtoSnapshot(projectId, draftId, {
      project,
      titles,
      language,
      drafts,
      specsLayout,
      frameConfig,
      updatedAt: Date.now(),
    });
  }, [projectId, draftId, project, titles, language, drafts, specsLayout, frameConfig]);

  const applyTemplate = (layoutType: StudioTemplateKey) => {
    setConfirm({
      title: `Gunakan templat ${STUDIO_TEMPLATES[layoutType]}?`,
      message: "Templat akan mengganti seluruh elemen di kanvas bahasa aktif. Perubahan belum tampil di portofolio sampai dipublikasikan.",
      label: "Gunakan templat",
      action: () => {
        pushHistorySnapshot(false);
        let preset: BlockItem[] = [];
        if (layoutType === "liveSubpage") {
          setFrameConfig((f) => ({
            ...f,
            w: liveSubpageWidth,
            x: 0,
            y: 0,
            h: undefined,
            style: { ...f.style, padding: 0 },
          }));
          setSpecsLayout("right");
          preset = [
            {
              id: generateId(),
              type: "split-banner",
              position: { x: 24, y: 24, w: liveSubpageWidth - 48, h: 300 },
              data: {
                layout: "right",
                mediaUrl: project?.image_url || "",
                mediaType: "image",
                aspectRatio: "16/9",
                objectFit: "cover",
                title: "Visi & Tantangan Produk",
                content: "Proporsi 1168px ini menyamai kontainer sub-halaman live sehingga tata letak tampil 1:1 dengan versi produksi.",
              },
            },
            {
              id: generateId(),
              type: "divider",
              position: { x: 24, y: 344, w: liveSubpageWidth - 48, h: 40 },
              data: { style: "line", color: "#334155" },
            },
            {
              id: generateId(),
              type: "grid",
              position: { x: 24, y: 404, w: liveSubpageWidth - 48, h: 220 },
              data: {
                columns: 3,
                items: [
                  { title: "Arsitektur Skala Penuh", content: "Dirancang langsung pada lebar sub-halaman 1168px." },
                  { title: "Alur Data Real-Time", content: "Sinkronisasi aman serta cepat ke portofolio utama." },
                  { title: "Siap Kertas & Layar", content: "Tampil rapi pada guliran web maupun lampiran arsip." },
                ],
              },
            },
            {
              id: generateId(),
              type: "text",
              position: { x: 24, y: 644, w: liveSubpageWidth - 48, h: 210 },
              data: {
                html: "<h2>Pendekatan & Implementasi</h2><p>Gunakan area ini untuk menguraikan keputusan desain, proses pengembangan teknis, dan dampak utama yang tercapai pada versi produksi.</p>",
              },
            },
          ];
        } else if (layoutType === "standard") {
          preset = [
            {
              id: generateId(),
              type: "split-banner",
              data: {
                layout: "left",
                mediaUrl: project?.image_url || "",
                mediaType: "image",
                title: "Latar Belakang & Ringkasan Eksekutif",
                content: "Jelaskan tujuan proyek dan kebutuhan penggunanya.",
              },
            },
            {
              id: generateId(),
              type: "grid",
              data: {
                columns: 2,
                items: [
                  { title: "Tantangan Utama", content: "Performa query yang lambat dan sinkronisasi data real-time." },
                  { title: "Solusi Cerdas", content: "Optimasi indexing PostgreSQL dan integrasi Supabase realtime channels." },
                ],
              },
            },
            {
              id: generateId(),
              type: "text",
              data: {
                html: "<h2>Hasil Akhir & Dampak Proyek</h2><p>Tuliskan hasil yang dapat diukur dari proyek ini.</p>",
              },
            },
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
                content: "Ringkas cara kerja solusi Anda.",
              },
            },
            { id: generateId(), type: "carousel", data: { images: [] } },
            {
              id: generateId(),
              type: "accordion",
              data: {
                items: [
                  { title: "Bagaimana cara kerja sinkronisasi data?", content: "Data disinkronisasikan menggunakan background queue workers." },
                  { title: "Apakah sistem ini aman?", content: "Platform ini menggunakan enkripsi JWT standar industri dan PostgreSQL RLS." },
                ],
              },
            },
          ];
        } else if (layoutType === "archiveDossier") {
          preset = [
            {
              id: generateId(),
              type: "split-banner",
              style: { spaceBefore: 0, spaceAfter: 8, padding: 4 },
              data: {
                layout: "right",
                mediaUrl: project?.image_url || "",
                mediaType: "image",
                aspectRatio: "16/9",
                objectFit: "cover",
                title: "Sorotan Arsitektur & Dampak",
                content: "Ringkasan padat mengenai tujuan proyek, arsitektur sistem, dan hasil bisnis yang terukur.",
              },
            },
            {
              id: generateId(),
              type: "text",
              style: { spaceBefore: 4, spaceAfter: 6, lineHeight: 1.48 },
              data: {
                html: '<blockquote>"Dirancang agar ringkas dibaca di kertas binder maupun menyeluruh di layar detail proyek."</blockquote><h3>Pendekatan Teknis</h3><p>Susun poin utama agar setiap halaman terisi padat dan seimbang tanpa ruang kosong berlebih.</p>',
              },
            },
            {
              id: generateId(),
              type: "grid",
              style: { spaceBefore: 4, spaceAfter: 8 },
              data: {
                columns: 2,
                items: [
                  { title: "Efisiensi Alur Kerja", content: "Otomatisasi proses inti untuk mengurangi waktu pengerjaan manual hingga lebih dari separuh." },
                  { title: "Skalabilitas Modular", content: "Struktur komponen terpisah memungkinkan pembaruan fitur dengan risiko regresi minimal." },
                ],
              },
            },
            {
              id: generateId(),
              type: "table",
              style: { spaceBefore: 4, spaceAfter: 4 },
              data: {
                headers: ["Lapisan", "Implementasi", "Nilai Tambah"],
                rows: [
                  ["Antarmuka", "React 19, TypeScript", "Responsif & mudah dirawat"],
                  ["Data & API", "Supabase PostgreSQL", "Real-time & aman terstruktur"],
                ],
                cellPadding: "compact",
              },
            },
          ];
        } else if (layoutType === "tech") {
          preset = [
            {
              id: generateId(),
              type: "text",
              data: {
                html: "<h2>Arsitektur Sistem & Tech-Stack</h2><p>Kami merancang arsitektur microservices berbasis Next.js dan Supabase DB dengan performa tinggi.</p>",
              },
            },
            {
              id: generateId(),
              type: "table",
              data: {
                headers: ["Komponen Utama", "Teknologi", "Keterangan"],
                rows: [
                  ["Web Framework", "React 19, Vite, TypeScript", "Stabilitas rendering"],
                  ["Database & Realtime", "Supabase (PostgreSQL)", "Relasi data & realtime triggers"],
                  ["Style Engine", "Tailwind CSS v4", "Desain visual premium & responsif"],
                ],
              },
            },
            {
              id: generateId(),
              type: "text",
              data: {
                html: "<blockquote>Proses deployment dilakukan secara otomatis menggunakan Vercel CI/CD hooks yang terhubung ke repositori GitHub utama.</blockquote>",
              },
            },
          ];
        }
        setBlocks(migrateBlocks(preset));
        setSelectedIds([]);
        setFrameSelected(false);
        setMobileSheet(null);
        toast.success("Templat diterapkan ke kanvas.");
      },
    });
  };

  if (isLoading) {
    return (
      <div role="status" className="flex h-dvh flex-col bg-background p-3 space-y-3">
        <span className="sr-only">Memuat studio kanvas proyek…</span>
        <div className="h-11 rounded-lg bg-muted motion-safe:animate-pulse" />
        <div className="flex-1 rounded-xl bg-card motion-safe:animate-pulse" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-dvh flex-col justify-center bg-background p-6 max-w-lg mx-auto space-y-4">
        <Button variant="outline" onClick={onBack} className="w-fit"><ArrowLeft /> Proyek Saya</Button>
        <AdminEmptyState
          icon={Layers}
          title="Proyek tidak tersedia"
          description="Periksa tautan proyek dan koneksi internet."
          actionLabel="Coba lagi"
          onAction={() => setAttempt((n) => n + 1)}
        />
      </div>
    );
  }

  const back = () => {
    if (!dirty) return onBack();
    setConfirm({
      title: "Keluar dari studio kanvas?",
      message: "Perubahan yang belum dipublikasikan akan hilang.",
      label: "Keluar tanpa menyimpan",
      danger: true,
      action: onBack,
    });
  };

  const resetToSaved = () => {
    setConfirm({
      title: "Pulihkan versi tersimpan?",
      message: "Perubahan judul, tata letak bahasa aktif, dan posisi hasil utama akan dibatalkan.",
      label: "Pulihkan",
      action: () => {
        pushHistorySnapshot(false);
        const hasSavedFrame = Boolean(project && readProjectContent(project.detailed_content).frame);
        userEditedRef.current = false;
        autoFitHeightsRef.current = !hasSavedFrame;
        setAutoCompactHeight(!hasSavedFrame);
        setDrafts((current) => ({ ...current, [language]: savedDrafts[language] }));
        setTitles(savedTitles);
        setSpecsLayout(savedLayout.current);
        setFrameConfig(savedFrameConfig);
        setSelectedIds([]);
        setFrameSelected(false);
      },
    });
  };

  const activeTitle = titles[language] || project.title;
  const activeFrameWidth = frameConfig.w || liveSubpageWidth;
  const maxCanvasHeight = Math.max(
    480,
    ...blocks.filter((b) => b.container !== "canvas").map(({ position }) => (position?.y ?? 0) + (position?.h ?? 0) + 48),
  );
  const inspectorContextLabel = frameSelected
    ? "Frame"
    : selectedBlocks.length >= 2
      ? `${selectedBlocks.length} Elemen`
      : selected
        ? blockLabel(selected)
        : "Halaman";

  const openPrototypeInNewTab = () => {
    if (!writeProtoSnapshot(projectId, draftId, {
      project,
      titles,
      language,
      drafts,
      specsLayout,
      frameConfig,
      updatedAt: Date.now(),
    })) return;
    previewOpened.current = true;
    const url = `${window.location.origin}/admin/projects/preview/${projectId}?lang=${language}&draft=${draftId}`;
    const win = window.open(url, "_blank");
    if (!win) {
      toast.info("Izinkan popup di browser agar pratinjau dapat terbuka di tab baru.");
    }
  };

  const inspectorHeader = (
    <StudioRightHeader
      contextLabel={inspectorContextLabel}
      zoomMode={zoomMode}
      scale={currentScale}
      onZoomChange={setZoomMode}
      onPreview={openPrototypeInNewTab}
    />
  );

  const inspectorContent = frameSelected ? (
    <FrameProperties
      frame={frameConfig}
      minHeight={maxCanvasHeight}
      blockCount={blocks.length}
      specsLayout={specsLayout}
      onSpecsLayoutChange={(val) => {
        pushHistorySnapshot(false);
        setSpecsLayout(val);
      }}
      documentColors={documentColors}
      onUpdateFrame={updateFrame}
      onCompactGaps={compactCanvasGaps}
    />
  ) : selectedBlocks.length >= 2 ? (
    <GroupProperties
      items={selectedBlocks}
      frameWidth={activeFrameWidth}
      documentColors={documentColors}
      onUpdateAll={(changes) => updateGroupBlocks(selectedIds, changes)}
      onAlignAll={(axis) => alignSelected(axis)}
      onGroup={groupSelection}
      onUngroup={() => ungroupSelection()}
      onDuplicate={() => duplicateBlock()}
      onDelete={() => deleteBlock()}
    />
  ) : selected ? (
    <BlockProperties
      key={selected.id}
      block={selected}
      frameWidth={activeFrameWidth}
      documentColors={documentColors}
      maxCanvasHeight={maxCanvasHeight}
      onMoveLayer={(dir) => moveLayer(selected.id, dir)}
      update={(changes) => updateBlock(selected.id, changes)}
    />
  ) : (
    <PageInspector
      blockCount={blocks.length}
      specsLayout={specsLayout}
      onSpecsLayoutChange={(val) => {
        pushHistorySnapshot(false);
        setSpecsLayout(val);
      }}
      layoutGuide={frameConfig.layoutGuide}
      onLayoutGuideChange={(layoutGuide) => updateFrame({ layoutGuide })}
      showRulers={showRulers}
      onToggleRulers={triggerRulerToggle}
      snapEnabled={snapEnabled}
      onToggleSnap={() => setSnapEnabled((s) => !s)}
      onCompactGaps={compactCanvasGaps}
      onOpenTemplates={() => {
        setLeftTab("templates");
        setPanelsOpen(true);
        if (!desktop) setMobileSheet("left");
      }}
    />
  );

  return (
    <StudioRichTextProvider>
    <div className="project-cms flex h-dvh w-full overflow-hidden bg-[#eceef2] text-foreground dark:bg-[#1e1e1e] tabular-nums">
      {/* Always-visible Left Sidebar Icon Rail */}
      {desktop && (
        <StudioSidebarRail
          activeTab={leftTab}
          onSelectTab={(tab) => {
            setLeftTab(tab);
            setPanelsOpen(true);
          }}
          panelsOpen={panelsOpen}
          onTogglePanels={togglePanels}
          preview={false}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <StudioHeader
          title={activeTitle}
          onTitleChange={(next) => {
            pushHistorySnapshot(false);
            setTitles((prev) => ({ ...prev, [language]: next }));
          }}
          onBack={back}
          dirty={dirty}
          isSaving={isSaving}
          onSave={handleSave}
          preview={false}
          onExitPreview={() => {}}
          showRulers={showRulers}
          guidesCount={guides.length}
          onToggleRulers={triggerRulerToggle}
          onCompactGaps={compactCanvasGaps}
          hasBlocks={blocks.length > 0}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />

        <div className="relative flex flex-1 min-h-0 overflow-hidden">
          {desktop && panelsOpen && (
            <StudioLeftDrawer
              activeTab={leftTab}
              onTabChange={setLeftTab}
              blocks={blocks}
              selectedIds={selectedIds}
              frameSelected={frameSelected}
              frameConfig={frameConfig}
              onSelectFrame={() => {
                setSelectedIds([]);
                setFrameSelected(true);
              }}
              onUpdateFrame={updateFrame}
              onSelectBlock={(b, additive) => {
                setFrameSelected(false);
                if (additive) {
                  setSelectedIds((prev) =>
                    prev.includes(b.id) ? prev.filter((id) => id !== b.id) : [...prev, b.id],
                  );
                } else {
                  setSelectedIds([b.id]);
                }
              }}
              onSelectBlocks={(ids) => {
                setFrameSelected(false);
                setSelectedIds(ids);
              }}
              onAddBlock={addBlock}
              onInsertPresetBlock={insertPresetBlock}
              onUpdateBlock={updateBlock}
              onUpdateGroupBlocks={updateGroupBlocks}
              onMoveLayer={moveLayer}
              onReorderLayer={reorderLayer}
              onGroupSelection={groupSelection}
              onUngroupSelection={ungroupSelection}
              onDuplicateBlock={duplicateBlock}
              onDeleteBlock={deleteBlock}
              onApplyTemplate={applyTemplate}
              showRulers={showRulers}
              onToggleRulers={triggerRulerToggle}
              snapEnabled={snapEnabled}
              onToggleSnap={() => setSnapEnabled((s) => !s)}
              guidesCount={guides.length}
              onAddQuickGuide={(orientation, pos) => {
                setShowRulers(true);
                setGuides((prev) => [...prev, { id: generateId(), orientation, pos }]);
              }}
              onClearGuides={() => setGuides([])}
              onHoverBlock={setHoveredBlockId}
            />
          )}

          <ProjectCanvas
            blocks={blocks}
            selectedIds={selectedIds}
            selectIds={setSelectedIds}
            frameSelected={frameSelected}
            onSelectFrame={setFrameSelected}
            frameConfig={frameConfig}
            onUpdateFrame={updateFrame}
            update={updateBlock}
            onAutoBlockHeight={syncMeasuredBlockHeight}
            onMoveSelectedDelta={moveSelectedDelta}
            addBlock={addBlock}
            insertShape={insertShape}
            insertPresetBlock={insertPresetBlock}
            duplicate={duplicateBlock}
            remove={deleteBlock}
            onCompactGaps={compactCanvasGaps}
            openLeftAssets={() => {
              setLeftTab("assets");
              setPanelsOpen(true);
              if (!desktop) setMobileSheet("left");
            }}
            openProperties={() => {
              if (desktop) setPanelsOpen(true);
              else setMobileSheet("right");
            }}
            lang={language}
            onLanguageChange={(next) => {
              setLanguage(next);
              setSelectedIds([]);
              setFrameSelected(false);
            }}
            onTranslate={async (from, to) => {
              pushHistorySnapshot(false);
              const translated = await translateProjectBlocks(drafts[from] ?? drafts.en, from, to);
              setDrafts((current) => (current === drafts ? { ...current, [to]: translated } : current));
            }}
            onReset={resetToSaved}
            toolMode={toolMode}
            onToolModeChange={setToolMode}
            isSaving={isSaving}
            zoomMode={zoomMode}
            onZoomChange={setZoomMode}
            onScaleChange={setCurrentScale}
            documentColors={documentColors}
            showRulers={showRulers}
            onToggleRulers={triggerRulerToggle}
            guides={guides}
            onAddGuide={(guide) => setGuides((prev) => [...prev, { id: generateId(), ...guide }])}
            onUpdateGuide={(id, pos) => setGuides((prev) => prev.map((g) => (g.id === id ? { ...g, pos } : g)))}
            onRemoveGuide={(id) => setGuides((prev) => prev.filter((g) => g.id !== id))}
            onClearGuides={() => setGuides([])}
            snapEnabled={snapEnabled}
            rulerToast={rulerToast}
            hoveredBlockId={hoveredBlockId}
            onHoverBlock={setHoveredBlockId}
            onMoveLayer={moveLayer}
            onGroupSelection={groupSelection}
            onUngroupSelection={ungroupSelection}
            onViewportYChange={(y) => {
              viewportYRef.current = y;
            }}
            autoCompactHeight={autoCompactHeight}
          />

          {/* Edge-to-Edge Docked Right Inspector Panel (260px, Flush Top/Bottom/Right) */}
          {desktop && panelsOpen && (
            <aside
              id="project-editor-tools"
              aria-label="Inspektor kanan Figma"
              className="admin-scrollbar h-full w-[260px] shrink-0 overflow-y-auto border-l border-border/75 bg-card p-3"
            >
              {inspectorHeader}
              {inspectorContent}
            </aside>
          )}

          {/* Mobile Quick Drawer Triggers */}
          {!desktop && (
            <div className="studio-tabs fixed top-14 left-2 z-30 flex items-center gap-1 rounded-lg border border-border bg-card/95 p-1 shadow-lg backdrop-blur-md">
              <Button aria-label="Lapisan" size="sm" variant="ghost" className="h-7 gap-1 px-2 text-xs"
                onClick={() => { setLeftTab("layers"); setMobileSheet("left"); }}>
                <Layers size={13} /> Lapisan
              </Button>
              <Button aria-label="Aset" size="sm" variant="ghost" className="h-7 gap-1 px-2 text-xs"
                onClick={() => { setLeftTab("assets"); setMobileSheet("left"); }}>
                <LayoutGrid size={13} /> Aset
              </Button>
              <Button aria-label="Desain" size="sm" variant="secondary" className="h-7 gap-1 px-2 text-xs"
                onClick={() => setMobileSheet("right")}>
                <SlidersHorizontal size={13} /> Desain
              </Button>
              <Button aria-label="Atur Frame" title="Atur Frame" aria-haspopup="dialog"
                size="sm" variant="ghost" className="h-7 gap-1 px-2 text-xs"
                onClick={() => {
                  setSelectedIds([]);
                  setFrameSelected(true);
                  setMobileSheet("right");
                }}>
                <Hash size={12} className="shrink-0 text-primary" />
              </Button>
            </div>
          )}

          {!desktop && mobileSheet === "left" && (
            <Dialog open onOpenChange={(open) => !open && setMobileSheet(null)}>
              <DialogContent aria-describedby={undefined} className="project-cms top-0 left-0 right-auto flex h-dvh max-h-dvh w-[min(17rem,88vw)] translate-x-0 translate-y-0 flex-col rounded-l-none border-y-0 border-l-0 bg-card p-0 sm:max-h-dvh">
                <DialogHeader className="sr-only"><DialogTitle>Panel Kiri Studio</DialogTitle></DialogHeader>
                <StudioLeftDrawer
                  showInlineTabs
                  activeTab={leftTab}
                  onTabChange={setLeftTab}
                  blocks={blocks}
                  selectedIds={selectedIds}
                  frameSelected={frameSelected}
                  frameConfig={frameConfig}
                  onSelectFrame={() => {
                    setSelectedIds([]);
                    setFrameSelected(true);
                    setMobileSheet(null);
                  }}
                  onUpdateFrame={updateFrame}
                  onSelectBlock={(b, additive) => {
                    setFrameSelected(false);
                    if (additive) {
                      setSelectedIds((prev) => prev.includes(b.id) ? prev.filter((id) => id !== b.id) : [...prev, b.id]);
                    } else {
                      setSelectedIds([b.id]);
                      setMobileSheet(null);
                    }
                  }}
                  onSelectBlocks={(ids) => {
                    setFrameSelected(false);
                    setSelectedIds(ids);
                    setMobileSheet(null);
                  }}
                  onAddBlock={addBlock}
                  onInsertPresetBlock={insertPresetBlock}
                  onUpdateBlock={updateBlock}
                  onUpdateGroupBlocks={updateGroupBlocks}
                  onMoveLayer={moveLayer}
                  onReorderLayer={reorderLayer}
                  onGroupSelection={groupSelection}
                  onUngroupSelection={ungroupSelection}
                  onDuplicateBlock={duplicateBlock}
                  onDeleteBlock={deleteBlock}
                  onApplyTemplate={applyTemplate}
                  showRulers={showRulers}
                  onToggleRulers={triggerRulerToggle}
                  snapEnabled={snapEnabled}
                  onToggleSnap={() => setSnapEnabled((s) => !s)}
                  guidesCount={guides.length}
                  onAddQuickGuide={(orientation, pos) => {
                    setShowRulers(true);
                    setGuides((prev) => [...prev, { id: generateId(), orientation, pos }]);
                  }}
                  onClearGuides={() => setGuides([])}
                  onHoverBlock={setHoveredBlockId}
                />
              </DialogContent>
            </Dialog>
          )}

          {!desktop && mobileSheet === "right" && (
            <Dialog open onOpenChange={(open) => !open && setMobileSheet(null)}>
              <DialogContent aria-describedby={undefined} className="project-cms top-0 right-0 left-auto h-dvh max-h-dvh max-w-xs translate-x-0 translate-y-0 content-start overflow-y-auto rounded-r-none border-y-0 border-r-0 bg-card p-3 sm:max-h-dvh">
                <DialogHeader className="sr-only"><DialogTitle>Inspektor Properti</DialogTitle></DialogHeader>
                <div>
                  {inspectorHeader}
                  {inspectorContent}
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>

      <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
        <DialogContent aria-describedby={undefined} className="admin-scrollbar max-h-[86dvh] max-w-3xl overflow-y-auto tabular-nums">
          <DialogHeader><DialogTitle>Pintasan Keyboard Studio (Gaya Figma)</DialogTitle></DialogHeader>
          <div className="grid gap-4 text-xs sm:grid-cols-2">
            {[
              {
                title: "Umum & Tampilan",
                items: [
                  ["Simpan / Publikasikan", "Ctrl + S"],
                  ["Buka / tutup panel kiri & kanan", "Ctrl + \\"],
                  ["Tampilkan / sembunyikan penggaris", "Shift + R"],
                  ["Zoom In / Zoom Out", "Ctrl + Scroll / Ctrl + + / -"],
                  ["Geser kanvas kiri / kanan", "Shift + Scroll"],
                  ["Zoom Pas Layar (Fit)", "Ctrl + 0 / Shift + 1"],
                  ["Zoom ke 100%", "Shift + 2"],
                  ["Daftar pintasan ini", "?"],
                ],
              },
              {
                title: "Alat & Edit",
                items: [
                  ["Alat Move / Lepas seleksi", "V / Esc"],
                  ["Hand Tool (geser kanvas)", "H / Spasi + Seret"],
                  ["Scale Tool (proporsional)", "K"],
                  ["Pen / Pencil Tool (gambar bebas)", "P / Shift + P"],
                  ["Pilih Frame Utama", "F"],
                  ["Rectangle / Line / Arrow / Ellipse", "R / L / Shift+L / O"],
                  ["Sisip blok Teks baru", "T"],
                  ["Buka Pustaka Media", "Ctrl + Shift + K"],
                  ["Urungkan / Ulangi", "Ctrl + Z / Ctrl + Shift + Z"],
                  ["Edit isi blok / Selesai edit", "Klik ganda / Ctrl + Enter"],
                ],
              },
              {
                title: "Lapisan & Grup",
                items: [
                  ["Pilih semua elemen Frame", "Ctrl + A"],
                  ["Duplikat pilihan", "Ctrl + D"],
                  ["Buat / Pisah Grup", "Ctrl + G / Ctrl + Shift + G"],
                  ["Majukan / Mundurkan 1 tingkat", "Ctrl + ] / ["],
                  ["Lapisan terdepan / terdalam", "Ctrl + Shift + ] / ["],
                  ["Sembunyikan / Tampilkan", "Ctrl + Shift + H"],
                  ["Kunci / Buka kunci", "Ctrl + Shift + L"],
                  ["Flip Horizontal / Flip Vertikal", "Shift + H / Shift + V"],
                  ["Putar di sudut luar elemen", "Seret Sudut (Shift = 15°)"],
                  ["Hapus pilihan", "Delete / Backspace"],
                ],
              },
              {
                title: "Perataan, Tata Letak & Teks",
                items: [
                  ["Rapikan spasi vertikal", "Shift + A"],
                  ["Rata Kiri / Tengah / Kanan", "Alt + A / H / D"],
                  ["Rata Atas / Tengah / Bawah", "Alt + W / V / S"],
                  ["Geser posisi 1px / 10px", "Panah / Shift + Panah"],
                  ["Tebal / Miring / Garis Bawah", "Ctrl + B / I / U"],
                  ["Sisipkan Tautan teks", "Ctrl + K"],
                ],
              },
            ].map((section) => (
              <div key={section.title} className="space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{section.title}</p>
                {section.items.map(([lbl, key]) => (
                  <div key={lbl} className="flex items-center justify-between gap-2 rounded-md border border-border/60 px-2 py-1">
                    <span className="truncate">{lbl}</span>
                    <kbd className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold">{key}</kbd>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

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
    </div>
    </StudioRichTextProvider>
  );
}
