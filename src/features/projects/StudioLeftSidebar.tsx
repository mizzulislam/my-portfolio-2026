import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown, ArrowDownToLine, ArrowUp, ArrowUpToLine, Blocks, ChevronDown,
  ChevronRight, Copy, Crosshair, Eye, EyeOff, Folder, FolderOpen, Group,
  Hash, Image, Layers, LayoutGrid, LayoutTemplate, Lock, Magnet, PanelLeft, Plus,
  Quote, Ruler, Search, Sparkles, Trash2, Type, Ungroup, Unlock,
} from "lucide-react";
import { Tooltip } from "@/src/components/ui/Tooltip";
import { elementTypes, blockLabel } from "./ProjectCanvas";
import { ProjectMediaLibrary, type MediaEntry } from "./ProjectMediaLibrary";
import { STUDIO_TEMPLATES, type StudioTemplateKey } from "./StudioHeader";
import type { BlockItem, BlockStyle, BlockType } from "./editorBlockTypes";
import type { FrameConfig } from "./projectContent";
import { cn } from "@/src/lib/utils";

export type StudioLeftTab = "layers" | "assets" | "templates" | "media" | "tools";

// Semantic icons tailored specifically for CMS Project Detail Studio
export const RAIL_ICONS: { id: StudioLeftTab; label: string; icon: React.ElementType; bottomDividerBefore?: boolean }[] = [
  { id: "layers", label: "Lapisan & Struktur", icon: Layers },
  { id: "assets", label: "Komponen & Blok", icon: Blocks },
  { id: "templates", label: "Templat Halaman", icon: LayoutTemplate },
  { id: "media", label: "Pustaka Media", icon: Image },
  { id: "tools", label: "Presisi & Penggaris", icon: Ruler, bottomDividerBefore: true },
];

function stripSnippet(block: BlockItem) {
  if (block.type === "text") {
    const clean = String(block.data?.html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    return clean ? clean.slice(0, 24) : "Teks kosong";
  }
  if (block.type === "split-banner") return String(block.data?.title || "Teks & Media").slice(0, 24);
  if (block.type === "table") return `Tabel · ${block.data?.headers?.length ?? 2}×${block.data?.rows?.length ?? 0}`;
  if (block.type === "grid") return `Kolom · ${block.data?.items?.length ?? 0} kartu`;
  if (block.type === "accordion") return `FAQ · ${block.data?.items?.length ?? 0}`;
  if (block.type === "carousel") return `Galeri · ${block.data?.images?.length ?? 0}`;
  if (block.type === "media") return block.data?.caption || "Media";
  if (block.type === "shape") return block.data?.label || `Bentuk · ${block.data?.kind || "rectangle"}`;
  return blockLabel(block);
}

function getLayerChildren(block: BlockItem): { label: string }[] {
  if (block.type === "split-banner") {
    return [
      { label: block.data?.mediaUrl ? "Media Terpasang" : "Slot Media" },
      { label: block.data?.title || "Konten Teks" },
    ];
  }
  if ((block.type === "grid" || block.type === "accordion") && Array.isArray(block.data?.items)) {
    return block.data.items.slice(0, 5).map((item: { title?: string }, i: number) => ({
      label: item.title?.trim() || `Item ${i + 1}`,
    }));
  }
  if (block.type === "table" && Array.isArray(block.data?.headers)) {
    return block.data.headers.slice(0, 5).map((h: string, i: number) => ({
      label: `Kolom: ${h || i + 1}`,
    }));
  }
  if (block.type === "carousel" && Array.isArray(block.data?.images)) {
    return block.data.images.slice(0, 5).map((_: string, i: number) => ({
      label: `Gambar ${i + 1}`,
    }));
  }
  return [];
}

function StudioBrandMark() {
  const [isDark, setIsDark] = useState(() =>
    typeof document !== "undefined" ? document.documentElement.classList.contains("dark") : true,
  );

  useEffect(() => {
    if (typeof document === "undefined") return;
    const sync = () => setIsDark(document.documentElement.classList.contains("dark"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return (
    <img
      src={isDark ? "/assets/creative-ledger/brand/dark-mode-logo.svg" : "/assets/creative-ledger/brand/light-mode-logo.svg"}
      alt="Logo Portofolio"
      className="h-5 w-5 object-contain select-none"
      draggable={false}
    />
  );
}

/**
 * Always-visible far-left Studio Sidebar Rail (`44px` wide, full height).
 */
export function StudioSidebarRail({
  activeTab,
  onSelectTab,
  panelsOpen,
  onTogglePanels,
  preview,
}: {
  activeTab: StudioLeftTab;
  onSelectTab: (tab: StudioLeftTab) => void;
  panelsOpen: boolean;
  onTogglePanels: () => void;
  preview: boolean;
}) {
  return (
    <aside
      aria-label="Sidebar Studio Kiri"
      className="z-30 flex h-full w-[44px] shrink-0 flex-col items-center border-r border-border/75 bg-card select-none"
    >
      <div className="grid h-10 w-full shrink-0 place-items-center border-b border-border/75">
        <Tooltip
          label={panelsOpen ? "Tutup Panel Kiri & Kanan (Ctrl+\\)" : "Buka Panel Kiri & Kanan (Ctrl+\\)"}
          side="right"
        >
          <button
            type="button"
            disabled={preview}
            aria-label={panelsOpen ? "Tutup Panel Editor" : "Buka Panel Editor"}
            aria-pressed={panelsOpen}
            onClick={onTogglePanels}
            className={cn(
              "group relative grid size-8 place-items-center rounded-lg transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-50",
              !panelsOpen ? "bg-primary/12 text-primary" : "text-foreground hover:bg-muted/80",
            )}
          >
            <span className="transition-all duration-150 group-hover:scale-75 group-hover:opacity-0">
              <StudioBrandMark />
            </span>
            <span className="absolute inset-0 grid place-items-center scale-75 opacity-0 transition-all duration-150 group-hover:scale-100 group-hover:opacity-100">
              <PanelLeft size={16} />
            </span>
          </button>
        </Tooltip>
      </div>

      <nav aria-label="Menu utama sidebar Studio" className="flex flex-1 flex-col items-center gap-1.5 py-2.5 w-full">
        {RAIL_ICONS.map(({ id, label, icon: Icon, bottomDividerBefore }) => {
          const active = panelsOpen && activeTab === id;
          return (
            <div key={id} className="flex w-full flex-col items-center gap-1.5">
              {bottomDividerBefore && <div className="my-1 h-px w-5 bg-border/75" />}
              <Tooltip label={label} side="right">
                <button
                  type="button"
                  disabled={preview}
                  aria-label={label}
                  aria-pressed={active}
                  onClick={() => onSelectTab(id)}
                  className={cn(
                    "grid size-8 place-items-center rounded-lg transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-45",
                    active
                      ? "bg-primary/15 text-primary shadow-2xs"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                  )}
                >
                  <Icon size={16} strokeWidth={1.75} />
                </button>
              </Tooltip>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}

type LayerDisplayNode =
  | { kind: "block"; block: BlockItem }
  | { kind: "group"; groupId: string; groupName: string; items: BlockItem[] };

export interface StudioLeftDrawerProps {
  activeTab: StudioLeftTab;
  onTabChange?: (tab: StudioLeftTab) => void;
  showInlineTabs?: boolean;
  blocks: BlockItem[];
  selectedIds: string[];
  frameSelected: boolean;
  frameConfig: FrameConfig;
  onSelectFrame: () => void;
  onUpdateFrame: (patch: Partial<FrameConfig>) => void;
  onSelectBlock: (block: BlockItem, additive?: boolean) => void;
  onSelectBlocks: (ids: string[]) => void;
  onAddBlock: (type: BlockType, media?: MediaEntry) => void;
  onInsertPresetBlock: (preset: { type: BlockType; data: any; style?: BlockStyle; w?: number; h?: number }) => void;
  onUpdateBlock: (id: string, changes: Partial<BlockItem>) => void;
  onUpdateGroupBlocks: (ids: string[], changes: Partial<BlockItem>) => void;
  onMoveLayer: (id: string, dir: "up" | "down" | "front" | "back") => void;
  onReorderLayer: (fromId: string, toId: string) => void;
  onGroupSelection: () => void;
  onUngroupSelection: (groupId?: string) => void;
  onDuplicateBlock: (id?: string) => void;
  onDeleteBlock: (id?: string) => void;
  onApplyTemplate: (key: StudioTemplateKey) => void;
  showRulers: boolean;
  onToggleRulers: () => void;
  snapEnabled: boolean;
  onToggleSnap: () => void;
  guidesCount: number;
  onAddQuickGuide: (orientation: "vertical" | "horizontal", pos: number) => void;
  onClearGuides: () => void;
  onHoverBlock?: (blockId: string | null) => void;
}

/**
 * Edge-to-edge Left Panel docked flush against `StudioSidebarRail`, Header, and viewport bottom.
 */
export function StudioLeftDrawer({
  activeTab,
  onTabChange,
  showInlineTabs = false,
  blocks,
  selectedIds,
  frameSelected,
  frameConfig,
  onSelectFrame,
  onUpdateFrame,
  onSelectBlock,
  onSelectBlocks,
  onAddBlock,
  onInsertPresetBlock,
  onUpdateBlock,
  onUpdateGroupBlocks,
  onMoveLayer,
  onReorderLayer,
  onGroupSelection,
  onUngroupSelection,
  onDuplicateBlock,
  onDeleteBlock,
  onApplyTemplate,
  showRulers,
  onToggleRulers,
  snapEnabled,
  onToggleSnap,
  guidesCount,
  onAddQuickGuide,
  onClearGuides,
  onHoverBlock,
}: StudioLeftDrawerProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [layerSearch, setLayerSearch] = useState("");
  const [assetSearch, setAssetSearch] = useState("");
  const [frameExpanded, setFrameExpanded] = useState(true);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [dragLayerId, setDragLayerId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<
    | { kind: "block"; block: BlockItem; x: number; y: number }
    | { kind: "group"; groupId: string; groupName: string; items: BlockItem[]; x: number; y: number }
    | null
  >(null);

  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", close);
    };
  }, [contextMenu]);

  const filteredAssets = useMemo(() => {
    const q = assetSearch.trim().toLowerCase();
    return elementTypes.filter((item) => item.label.toLowerCase().includes(q) || item.type.includes(q));
  }, [assetSearch]);

  const reversedLayers = useMemo(() => {
    const list = [...blocks].reverse();
    const q = layerSearch.trim().toLowerCase();
    return q ? list.filter((b) => stripSnippet(b).toLowerCase().includes(q) || blockLabel(b).toLowerCase().includes(q)) : list;
  }, [blocks, layerSearch]);

  const buildTree = (source: BlockItem[]): LayerDisplayNode[] => {
    if (layerSearch.trim()) return source.map((block) => ({ kind: "block", block }));
    const nodes: LayerDisplayNode[] = [];
    for (const block of source) {
      if (block.groupId) {
        const last = nodes[nodes.length - 1];
        if (last && last.kind === "group" && last.groupId === block.groupId) {
          last.items.push(block);
        } else {
          nodes.push({
            kind: "group",
            groupId: block.groupId,
            groupName: block.groupName || "Grup Elemen",
            items: [block],
          });
        }
      } else {
        nodes.push({ kind: "block", block });
      }
    }
    return nodes;
  };

  const canvasTree = useMemo(
    () => buildTree(reversedLayers.filter((b) => b.container === "canvas")),
    [reversedLayers, layerSearch],
  );
  const frameTree = useMemo(
    () => buildTree(reversedLayers.filter((b) => b.container !== "canvas")),
    [reversedLayers, layerSearch],
  );

  const hasGroupedSelected = selectedIds.some((id) => blocks.find((b) => b.id === id)?.groupId);

  const renderBlockRow = (block: BlockItem, nested = false) => {
    const isSel = selectedIds.includes(block.id);
    const meta = elementTypes.find((t) => t.type === block.type);
    const Icon = meta?.icon;
    const children = getLayerChildren(block);
    const hasChildren = children.length > 0;
    const isExpanded = Boolean(expandedGroups[block.id]);

    return (
      <div key={block.id}>
        <div
          draggable
          onDragStart={(e) => {
            setDragLayerId(block.id);
            e.dataTransfer.effectAllowed = "move";
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (dragLayerId && dragLayerId !== block.id) setDropTargetId(block.id);
          }}
          onDragLeave={() => {
            if (dropTargetId === block.id) setDropTargetId(null);
          }}
          onDrop={(e) => {
            e.preventDefault();
            if (dragLayerId && dragLayerId !== block.id) onReorderLayer(dragLayerId, block.id);
            setDragLayerId(null);
            setDropTargetId(null);
          }}
          onDragEnd={() => {
            setDragLayerId(null);
            setDropTargetId(null);
          }}
          onClick={(e) => onSelectBlock(block, e.shiftKey || e.ctrlKey || e.metaKey)}
          onPointerEnter={() => onHoverBlock?.(block.id)}
          onPointerLeave={() => onHoverBlock?.(null)}
          onContextMenu={(e) => {
            e.preventDefault();
            if (!isSel) onSelectBlock(block);
            setContextMenu({ kind: "block", block, x: e.clientX, y: e.clientY });
          }}
          className={cn(
            "group flex h-7 items-center gap-1 rounded-md pr-1.5 text-[11px] transition-colors cursor-pointer",
            nested ? "pl-3.5" : "pl-1",
            isSel ? "bg-[#31445e] text-white" : "text-muted-foreground hover:bg-muted/55 hover:text-foreground",
            (block.isHidden || frameConfig.isHidden) && "opacity-45",
            dropTargetId === block.id && "border-t-2 border-primary",
          )}
        >
          {hasChildren ? (
            <button
              type="button"
              aria-label={isExpanded ? "Tutup sub-lapisan" : "Buka sub-lapisan"}
              onClick={(e) => {
                e.stopPropagation();
                setExpandedGroups((prev) => ({ ...prev, [block.id]: !isExpanded }));
              }}
              className="grid size-4 shrink-0 place-items-center rounded hover:bg-white/10"
            >
              {isExpanded ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
            </button>
          ) : (
            <span className="w-4 shrink-0" />
          )}

          {Icon && <Icon size={12} className={cn("shrink-0", isSel ? "text-blue-300" : "opacity-65")} />}
          <span className="min-w-0 flex-1 truncate pl-0.5">{stripSnippet(block)}</span>

          <div
            className={cn(
              "flex shrink-0 items-center gap-0.5 transition-opacity",
              isSel || block.isLocked || block.isHidden ? "opacity-100" : "opacity-0 group-hover:opacity-100",
            )}
          >
            <button
              type="button"
              title={block.isLocked ? "Buka kunci" : "Kunci"}
              aria-label={block.isLocked ? "Buka kunci" : "Kunci"}
              onClick={(e) => { e.stopPropagation(); onUpdateBlock(block.id, { isLocked: !block.isLocked }); }}
              className={cn("grid size-5 place-items-center rounded hover:bg-white/15", block.isLocked && "text-amber-400")}
            >
              {block.isLocked ? <Lock size={11} /> : <Unlock size={11} />}
            </button>
            <button
              type="button"
              title={block.isHidden ? "Tampilkan" : "Sembunyikan"}
              aria-label={block.isHidden ? "Tampilkan" : "Sembunyikan"}
              onClick={(e) => { e.stopPropagation(); onUpdateBlock(block.id, { isHidden: !block.isHidden }); }}
              className="grid size-5 place-items-center rounded hover:bg-white/15"
            >
              {block.isHidden ? <EyeOff size={11} /> : <Eye size={11} />}
            </button>
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div className={cn("border-l border-border/50 pl-2 space-y-0.5 py-0.5", nested ? "ml-7" : "ml-4")}>
            {children.map((child, idx) => (
              <div
                key={`${block.id}-child-${idx}`}
                onClick={() => onSelectBlock(block)}
                className="flex h-6 items-center gap-1.5 rounded px-1.5 text-[10px] text-muted-foreground hover:bg-muted/40 hover:text-foreground cursor-pointer"
              >
                <span className="size-1 rounded-full bg-current opacity-40" />
                <span className="truncate">{child.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      aria-label="Panel Sisi Kiri Studio"
      className={cn(
        "flex h-full flex-col min-w-0 bg-card select-none overflow-hidden",
        showInlineTabs
          ? "w-full"
          : "w-[222px] shrink-0 border-r border-border/75",
      )}
    >
      {showInlineTabs && onTabChange && (
        <div className="flex items-center gap-1 border-b border-border/70 p-2 overflow-x-auto">
          {RAIL_ICONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              title={label}
              className={cn(
                "flex h-7 flex-1 items-center justify-center rounded-md px-2 text-xs transition-colors cursor-pointer",
                activeTab === id ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-muted",
              )}
            >
              <Icon size={14} />
            </button>
          ))}
        </div>
      )}

      {activeTab === "layers" && (
        <>
          <div className="border-b border-border/60 px-3 py-2 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-foreground">
              <span>Halaman</span>
              <span className="text-[10px] font-normal text-muted-foreground tabular-nums">{blocks.length} elemen</span>
            </div>
            <div className="rounded-md bg-muted/65 px-2.5 py-1.5 text-[11px] font-medium text-foreground">
              Kanvas Detail 1
            </div>
          </div>

          <div className="flex items-center justify-between px-3 pt-2.5 pb-1.5">
            <span className="text-[11px] font-semibold text-foreground">Lapisan</span>
            <div className="flex items-center gap-0.5 text-muted-foreground">
              {selectedIds.length >= 2 && (
                <button
                  type="button"
                  title="Kelompokkan jadi Grup (Ctrl+G)"
                  aria-label="Kelompokkan jadi Grup"
                  onClick={onGroupSelection}
                  className="grid size-5 place-items-center rounded text-primary hover:bg-primary/15 cursor-pointer"
                >
                  <Group size={11} />
                </button>
              )}
              {hasGroupedSelected && (
                <button
                  type="button"
                  title="Pisahkan Grup (Ctrl+Shift+G)"
                  aria-label="Pisahkan Grup"
                  onClick={() => onUngroupSelection()}
                  className="grid size-5 place-items-center rounded text-amber-500 hover:bg-amber-500/15 cursor-pointer"
                >
                  <Ungroup size={11} />
                </button>
              )}
              <button
                type="button"
                title="Cari lapisan"
                aria-label="Cari lapisan"
                onClick={() => { setSearchOpen((s) => !s); setLayerSearch(""); }}
                className={cn("grid size-5 place-items-center rounded hover:bg-muted hover:text-foreground cursor-pointer", searchOpen && "bg-muted text-foreground")}
              >
                <Search size={11} />
              </button>
              <button
                type="button"
                title="Tutup semua sub-lapisan"
                aria-label="Tutup semua sub-lapisan"
                onClick={() => setExpandedGroups({})}
                className="grid size-5 place-items-center rounded hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <LayoutGrid size={11} />
              </button>
            </div>
          </div>

          {searchOpen && (
            <div className="px-2.5 pb-2">
              <input
                autoFocus
                type="search"
                placeholder="Cari lapisan…"
                value={layerSearch}
                onChange={(e) => setLayerSearch(e.target.value)}
                className="h-7 w-full rounded-md border border-border bg-field-bg px-2 text-[11px] outline-none focus:border-primary"
              />
            </div>
          )}

          <div className="admin-scrollbar flex-1 overflow-y-auto px-1.5 pb-3 space-y-0.5">
            {/* Free-canvas root layers outside # Frame Detail Proyek */}
            {canvasTree.length > 0 && (
              <div className="mb-1 space-y-0.5">
                {canvasTree.map((node) => {
                  if (node.kind === "block") return renderBlockRow(node.block, false);
                  return node.items.map((item) => renderBlockRow(item, false));
                })}
              </div>
            )}

            {/* Root Page Frame Parent Node (Click to adjust Frame width/color/position in Right Panel) */}
            <div
              onClick={onSelectFrame}
              className={cn(
                "group flex h-7 items-center gap-1 rounded-md pr-1.5 pl-1 text-[11px] font-medium transition-colors cursor-pointer",
                frameSelected ? "bg-[#31445e] text-white" : "text-foreground/90 hover:bg-muted/55",
                frameConfig.isHidden && "opacity-45",
              )}
            >
              <button
                type="button"
                aria-label={frameExpanded ? "Tutup isi Frame" : "Buka isi Frame"}
                onClick={(e) => {
                  e.stopPropagation();
                  setFrameExpanded((v) => !v);
                }}
                className="grid size-4 shrink-0 place-items-center rounded hover:bg-white/10"
              >
                {frameExpanded ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
              </button>
              <Hash size={12} className={cn("shrink-0", frameSelected ? "text-blue-300" : "text-primary")} />
              <span className="min-w-0 flex-1 truncate pl-0.5">Frame Detail Proyek</span>
              <div
                className={cn(
                  "flex shrink-0 items-center gap-0.5 transition-opacity",
                  frameSelected || frameConfig.isLocked || frameConfig.isHidden ? "opacity-100" : "opacity-0 group-hover:opacity-100",
                )}
              >
                <button
                  type="button"
                  title={frameConfig.isLocked ? "Buka kunci Frame" : "Kunci Frame"}
                  aria-label={frameConfig.isLocked ? "Buka kunci Frame" : "Kunci Frame"}
                  onClick={(e) => { e.stopPropagation(); onUpdateFrame({ isLocked: !frameConfig.isLocked }); }}
                  className={cn("grid size-5 place-items-center rounded hover:bg-white/15", frameConfig.isLocked && "text-amber-400")}
                >
                  {frameConfig.isLocked ? <Lock size={11} /> : <Unlock size={11} />}
                </button>
                <button
                  type="button"
                  title={frameConfig.isHidden ? "Tampilkan Frame" : "Sembunyikan Frame"}
                  aria-label={frameConfig.isHidden ? "Tampilkan Frame" : "Sembunyikan Frame"}
                  onClick={(e) => { e.stopPropagation(); onUpdateFrame({ isHidden: !frameConfig.isHidden }); }}
                  className="grid size-5 place-items-center rounded hover:bg-white/15"
                >
                  {frameConfig.isHidden ? <EyeOff size={11} /> : <Eye size={11} />}
                </button>
              </div>
            </div>

            {frameExpanded && (
              <div className="ml-2 border-l border-border/50 pl-1 space-y-0.5">
                {frameTree.length === 0 ? (
                  <p className="py-8 px-2 text-center text-[11px] leading-relaxed text-muted-foreground">
                    {layerSearch ? "Lapisan tidak ditemukan." : "Frame masih kosong. Sisipkan blok dari sidebar atau dock."}
                  </p>
                ) : (
                  frameTree.map((node) => {
                    if (node.kind === "block") return renderBlockRow(node.block, false);

                    const groupIds = node.items.map((b) => b.id);
                    const allSelected = groupIds.every((id) => selectedIds.includes(id));
                    const anyLocked = node.items.some((b) => b.isLocked);
                    const allHidden = node.items.every((b) => b.isHidden);
                    const isOpen = expandedGroups[node.groupId] ?? true;

                    return (
                      <div key={node.groupId}>
                        <div
                          onClick={() => onSelectBlocks(groupIds)}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            onSelectBlocks(groupIds);
                            setContextMenu({
                              kind: "group",
                              groupId: node.groupId,
                              groupName: node.groupName,
                              items: node.items,
                              x: e.clientX,
                              y: e.clientY,
                            });
                          }}
                          className={cn(
                            "group flex h-7 items-center gap-1 rounded-md pr-1.5 pl-1 text-[11px] transition-colors cursor-pointer",
                            allSelected ? "bg-[#31445e] text-white" : "text-foreground/85 hover:bg-muted/55",
                            allHidden && "opacity-45",
                          )}
                        >
                          <button
                            type="button"
                            aria-label={isOpen ? "Tutup grup" : "Buka grup"}
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedGroups((prev) => ({ ...prev, [node.groupId]: !isOpen }));
                            }}
                            className="grid size-4 shrink-0 place-items-center rounded hover:bg-white/10"
                          >
                            {isOpen ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
                          </button>
                          {isOpen ? (
                            <FolderOpen size={12} className={cn("shrink-0", allSelected ? "text-blue-300" : "text-primary")} />
                          ) : (
                            <Folder size={12} className={cn("shrink-0", allSelected ? "text-blue-300" : "text-primary")} />
                          )}
                          <span className="min-w-0 flex-1 truncate pl-0.5 font-medium">
                            {node.groupName} ({node.items.length})
                          </span>
                          <div
                            className={cn(
                              "flex shrink-0 items-center gap-0.5 transition-opacity",
                              allSelected || anyLocked || allHidden ? "opacity-100" : "opacity-0 group-hover:opacity-100",
                            )}
                          >
                            <button
                              type="button"
                              title={anyLocked ? "Buka kunci grup" : "Kunci grup"}
                              onClick={(e) => { e.stopPropagation(); onUpdateGroupBlocks(groupIds, { isLocked: !anyLocked }); }}
                              className={cn("grid size-5 place-items-center rounded hover:bg-white/15", anyLocked && "text-amber-400")}
                            >
                              {anyLocked ? <Lock size={11} /> : <Unlock size={11} />}
                            </button>
                            <button
                              type="button"
                              title={allHidden ? "Tampilkan grup" : "Sembunyikan grup"}
                              onClick={(e) => { e.stopPropagation(); onUpdateGroupBlocks(groupIds, { isHidden: !allHidden }); }}
                              className="grid size-5 place-items-center rounded hover:bg-white/15"
                            >
                              {allHidden ? <EyeOff size={11} /> : <Eye size={11} />}
                            </button>
                          </div>
                        </div>
                        {isOpen && (
                          <div className="space-y-0.5">
                            {node.items.map((item) => renderBlockRow(item, true))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === "assets" && (
        <div className="admin-scrollbar flex-1 overflow-y-auto p-3 space-y-3">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span>Komponen & Blok</span>
          </div>
          <div className="relative">
            <Search size={12} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              aria-label="Cari blok"
              placeholder="Cari blok…"
              value={assetSearch}
              onChange={(e) => setAssetSearch(e.target.value)}
              className="h-7 w-full rounded-md border border-border bg-field-bg pr-2 pl-7 text-[11px] outline-none focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {filteredAssets.map(({ type, label, icon: Icon }) => (
              <button
                key={type}
                type="button"
                onClick={() => onAddBlock(type)}
                className="flex flex-col items-center justify-center gap-1 rounded-lg border border-border/70 bg-background/40 px-1.5 py-2 text-center text-[10px] font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-foreground cursor-pointer"
              >
                <Icon size={14} className="text-primary" />
                <span className="leading-tight">{label}</span>
              </button>
            ))}
          </div>

          <div className="space-y-1 border-t border-border/60 pt-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Siap Pakai</p>
            <button
              type="button"
              onClick={() => onInsertPresetBlock({
                type: "text", w: 700, h: 140,
                data: { html: "<h2>Judul Bagian Baru</h2><p>Ringkas narasi proyek Anda dengan jelas.</p>" },
              })}
              className="flex w-full items-center gap-2 rounded-md border border-border/70 px-2 py-1.5 text-left text-[11px] hover:border-primary/50 hover:bg-muted/50 cursor-pointer"
            >
              <Type size={12} className="shrink-0 text-primary" /> Heading + Paragraf
            </button>
            <button
              type="button"
              onClick={() => onInsertPresetBlock({
                type: "text", w: 700, h: 130,
                style: { backgroundColor: "#1e293b", textColor: "#f8fafc", padding: 18, borderRadius: 12 },
                data: { html: '<blockquote>"Pernyataan sorotan utama atau kutipan pengguna."</blockquote>' },
              })}
              className="flex w-full items-center gap-2 rounded-md border border-border/70 px-2 py-1.5 text-left text-[11px] hover:border-primary/50 hover:bg-muted/50 cursor-pointer"
            >
              <Quote size={12} className="shrink-0 text-primary" /> Kartu Kutipan
            </button>
            <button
              type="button"
              onClick={() => onInsertPresetBlock({
                type: "grid", w: 740, h: 220,
                data: {
                  columns: 3,
                  items: [
                    { title: "99.9%", content: "Ketersediaan real-time." },
                    { title: "3x Cepat", content: "Alur kerja terotomasi." },
                    { title: "Modular", content: "Mudah diperluas." },
                  ],
                },
              })}
              className="flex w-full items-center gap-2 rounded-md border border-border/70 px-2 py-1.5 text-left text-[11px] hover:border-primary/50 hover:bg-muted/50 cursor-pointer"
            >
              <Sparkles size={12} className="shrink-0 text-primary" /> Metrik 3 Kolom
            </button>
          </div>
        </div>
      )}

      {activeTab === "templates" && (
        <div className="admin-scrollbar flex-1 overflow-y-auto p-3 space-y-2">
          <p className="text-[11px] font-semibold">Templat Halaman</p>
          {(Object.keys(STUDIO_TEMPLATES) as StudioTemplateKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => onApplyTemplate(key)}
              className={cn(
                "w-full rounded-lg border p-2.5 text-left transition-colors hover:border-primary/50 hover:bg-primary/8 cursor-pointer",
                key === "archiveDossier" ? "border-primary/40 bg-primary/5" : "border-border/70 bg-background/40",
              )}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold">
                  <LayoutTemplate size={12} className="text-primary" />
                  {STUDIO_TEMPLATES[key]}
                </span>
                {(key === "archiveDossier" || key === "liveSubpage") && (
                  <span className="rounded bg-primary/15 px-1 py-0.5 text-[9px] font-semibold text-primary">
                    {key === "liveSubpage" ? "1168px" : "Khusus"}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[10px] leading-snug text-muted-foreground">
                {key === "liveSubpage" && "Frame 1168px persis proporsi sub-halaman produksi live."}
                {key === "standard" && "Sorotan ringkasan, tantangan-solusi, & dampak."}
                {key === "showcase" && "Banner visual, galeri media, & tanya jawab."}
                {key === "tech" && "Arsitektur sistem, tabel stack, & kutipan."}
                {key === "archiveDossier" && "Tata letak terstruktur khusus Kertas Binder Map."}
              </p>
            </button>
          ))}
        </div>
      )}

      {activeTab === "media" && (
        <div className="admin-scrollbar flex-1 overflow-y-auto p-3 space-y-2">
          <p className="text-[11px] font-semibold">Pustaka Media</p>
          <p className="text-[10px] leading-relaxed text-muted-foreground">
            Klik gambar untuk langsung menyisipkannya ke dalam frame.
          </p>
          <ProjectMediaLibrary insert={(media) => onAddBlock("media", media)} />
        </div>
      )}

      {activeTab === "tools" && (
        <div className="admin-scrollbar flex-1 overflow-y-auto p-3 space-y-3 text-xs">
          <p className="text-[11px] font-semibold">Alat Presisi & Penggaris</p>
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={onToggleRulers}
              className={cn(
                "flex h-8 w-full items-center justify-between rounded-lg border px-2.5 text-[11px] cursor-pointer",
                showRulers ? "border-primary bg-primary/12 text-primary font-medium" : "border-border/70 text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="flex items-center gap-2"><Ruler size={13} /> Penggaris</span>
              <span className="text-[10px] opacity-75">Shift+R</span>
            </button>
            <button
              type="button"
              onClick={onToggleSnap}
              className={cn(
                "flex h-8 w-full items-center justify-between rounded-lg border px-2.5 text-[11px] cursor-pointer",
                snapEnabled ? "border-primary bg-primary/12 text-primary font-medium" : "border-border/70 text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="flex items-center gap-2"><Magnet size={13} /> Snap Otomatis</span>
              <span className="text-[10px]">{snapEnabled ? "Aktif" : "Mati"}</span>
            </button>
          </div>

          <div className="space-y-1.5 border-t border-border/60 pt-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Tambah Garis Bantu</p>
            <div className="grid grid-cols-2 gap-1">
              <button type="button" onClick={() => onAddQuickGuide("vertical", 400)}
                className="inline-flex h-7 items-center justify-center gap-1 rounded-md border border-border/70 text-[10px] hover:bg-muted cursor-pointer">
                <Crosshair size={11} className="text-rose-500" /> +V 400px
              </button>
              <button type="button" onClick={() => onAddQuickGuide("horizontal", 240)}
                className="inline-flex h-7 items-center justify-center gap-1 rounded-md border border-border/70 text-[10px] hover:bg-muted cursor-pointer">
                <Plus size={11} className="text-rose-500" /> +H 240px
              </button>
            </div>
            {guidesCount > 0 && (
              <button type="button" onClick={onClearGuides}
                className="flex h-7 w-full items-center justify-center gap-1 rounded-md text-[11px] text-rose-500 hover:bg-rose-500/10 cursor-pointer">
                <Trash2 size={11} /> Hapus semua garis ({guidesCount})
              </button>
            )}
          </div>
        </div>
      )}

      {contextMenu && contextMenu.kind === "block" && (
        <div
          style={{ position: "fixed", left: contextMenu.x, top: contextMenu.y }}
          onMouseDown={(e) => e.stopPropagation()}
          className="z-[9999] w-56 space-y-0.5 rounded-xl border border-border bg-popover p-1.5 text-xs text-popover-foreground shadow-2xl"
        >
          <button type="button" onClick={() => { onMoveLayer(contextMenu.block.id, "up"); setContextMenu(null); }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
            <span className="flex items-center gap-2"><ArrowUp size={12} /> Majukan</span>
            <kbd className="text-[10px] opacity-60">Ctrl+]</kbd>
          </button>
          <button type="button" onClick={() => { onMoveLayer(contextMenu.block.id, "down"); setContextMenu(null); }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
            <span className="flex items-center gap-2"><ArrowDown size={12} /> Mundurkan</span>
            <kbd className="text-[10px] opacity-60">Ctrl+[</kbd>
          </button>
          <button type="button" onClick={() => { onMoveLayer(contextMenu.block.id, "front"); setContextMenu(null); }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
            <span className="flex items-center gap-2"><ArrowUpToLine size={12} /> Paling depan</span>
            <kbd className="text-[10px] opacity-60">Ctrl+Shift+]</kbd>
          </button>
          <button type="button" onClick={() => { onMoveLayer(contextMenu.block.id, "back"); setContextMenu(null); }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
            <span className="flex items-center gap-2"><ArrowDownToLine size={12} /> Paling belakang</span>
            <kbd className="text-[10px] opacity-60">Ctrl+Shift+[</kbd>
          </button>
          <div className="my-1 h-px bg-border/70" />
          {selectedIds.length >= 2 && (
            <button type="button" onClick={() => { onGroupSelection(); setContextMenu(null); }}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
              <span className="flex items-center gap-2"><Group size={12} /> Kelompokkan</span>
              <kbd className="text-[10px] opacity-60">Ctrl+G</kbd>
            </button>
          )}
          {contextMenu.block.groupId && (
            <button type="button" onClick={() => { onUngroupSelection(contextMenu.block.groupId); setContextMenu(null); }}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
              <span className="flex items-center gap-2"><Ungroup size={12} /> Pisahkan grup</span>
              <kbd className="text-[10px] opacity-60">Ctrl+Shift+G</kbd>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onUpdateBlock(contextMenu.block.id, {
                container: contextMenu.block.container === "canvas" ? "frame" : "canvas",
              });
              setContextMenu(null);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
          >
            <Layers size={12} />
            {contextMenu.block.container === "canvas" ? "Masukkan ke dalam Frame" : "Pindah ke Luar Frame"}
          </button>
          <button type="button" onClick={() => { onDuplicateBlock(contextMenu.block.id); setContextMenu(null); }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
            <span className="flex items-center gap-2"><Copy size={12} /> Duplikat</span>
            <kbd className="text-[10px] opacity-60">Ctrl+D</kbd>
          </button>
          <button type="button" onClick={() => { onUpdateBlock(contextMenu.block.id, { isLocked: !contextMenu.block.isLocked }); setContextMenu(null); }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
            <span className="flex items-center gap-2">
              {contextMenu.block.isLocked ? <Unlock size={12} /> : <Lock size={12} />}
              {contextMenu.block.isLocked ? "Buka kunci" : "Kunci"}
            </span>
            <kbd className="text-[10px] opacity-60">Ctrl+Shift+L</kbd>
          </button>
          <button type="button" onClick={() => { onUpdateBlock(contextMenu.block.id, { isHidden: !contextMenu.block.isHidden }); setContextMenu(null); }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
            <span className="flex items-center gap-2">
              {contextMenu.block.isHidden ? <Eye size={12} /> : <EyeOff size={12} />}
              {contextMenu.block.isHidden ? "Tampilkan" : "Sembunyikan"}
            </span>
            <kbd className="text-[10px] opacity-60">Ctrl+Shift+H</kbd>
          </button>
          <div className="my-1 h-px bg-border/70" />
          <button type="button" onClick={() => { onDeleteBlock(contextMenu.block.id); setContextMenu(null); }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-status-danger-fg hover:bg-status-danger-bg cursor-pointer">
            <span className="flex items-center gap-2"><Trash2 size={12} /> Hapus</span>
            <kbd className="text-[10px] opacity-60">Del</kbd>
          </button>
        </div>
      )}

      {contextMenu && contextMenu.kind === "group" && (
        <div
          style={{ position: "fixed", left: contextMenu.x, top: contextMenu.y }}
          onMouseDown={(e) => e.stopPropagation()}
          className="z-[9999] w-56 space-y-0.5 rounded-xl border border-border bg-popover p-1.5 text-xs text-popover-foreground shadow-2xl"
        >
          <button type="button" onClick={() => { onUngroupSelection(contextMenu.groupId); setContextMenu(null); }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
            <span className="flex items-center gap-2"><Ungroup size={12} /> Pisahkan Grup</span>
            <kbd className="text-[10px] opacity-60">Ctrl+Shift+G</kbd>
          </button>
          <button type="button" onClick={() => { onDuplicateBlock(); setContextMenu(null); }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer">
            <span className="flex items-center gap-2"><Copy size={12} /> Duplikat Grup</span>
            <kbd className="text-[10px] opacity-60">Ctrl+D</kbd>
          </button>
          <button type="button" onClick={() => { onDeleteBlock(); setContextMenu(null); }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-status-danger-fg hover:bg-status-danger-bg cursor-pointer">
            <span className="flex items-center gap-2"><Trash2 size={12} /> Hapus Grup</span>
            <kbd className="text-[10px] opacity-60">Del</kbd>
          </button>
        </div>
      )}
    </div>
  );
}
