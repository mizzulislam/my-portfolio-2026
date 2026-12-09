import { useState, useEffect, useRef } from "react";
import React from "react";
import { motion } from "motion/react";
import { 
  ArrowLeft, Check, Trash2, Image as ImageIcon, Plus, GripVertical, 
  FileText, Columns, Table, Film, AlignLeft, Eye, ChevronDown, ChevronUp, Link as LinkIcon, Layers,
  ChevronLeft, ChevronRight, Folder, FolderPlus, Upload, Search, Music, Video, Play, Edit3, Settings, EyeOff
} from "lucide-react";
import { toast } from "sonner";
import { Project } from "@/src/types/project";
import { projectsApi } from "@/src/lib/api/projects";
import { AdminCard, AdminBtn, ImageUpload, AdminConfirmModal, AdminDropdown } from "../AdminSharedUI";
import RichTextEditor from "../RichTextEditor";
import { supabase } from "@/src/lib/supabase";
import { translateToIndonesian, translateArrayToIndonesian } from "@/src/lib/translate";
import { Tooltip } from "@/src/components/ui/Tooltip";

interface ProjectDetailManagerProps {
  projectId: string;
  onBack: () => void;
}

type BlockType = "text" | "divider" | "media" | "table" | "grid" | "carousel" | "accordion" | "split-banner";

interface BlockPosition {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface BlockItem {
  id: string;
  type: BlockType;
  position?: BlockPosition;
  isHidden?: boolean;
  data: any;
}

interface UploadedMediaItem {
  id: string;
  name: string;
  url: string;
  type: "image" | "video" | "audio";
  folderId?: string;
  createdAt: string;
}

interface MediaFolder {
  id: string;
  name: string;
  createdAt: string;
}

const generateId = () => Math.random().toString(36).substr(2, 9);

// Custom Color Picker component (Premium style)
function CustomColorPicker({ value, onChange }: { value: string; onChange: (val: string) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [hsv, setHsv] = useState({ h: 0, s: 0, v: 100, a: 1.0 });

  const hsvToRgb = (h: number, s: number, v: number) => {
    s = s / 100;
    v = v / 100;
    let r = 0, g = 0, b = 0;
    const i = Math.floor(h / 60) % 6;
    const f = h / 60 - Math.floor(h / 60);
    const p = v * (1 - s);
    const q = v * (1 - f * s);
    const t = v * (1 - (1 - f) * s);
    switch (i) {
      case 0: r = v; g = t; b = p; break;
      case 1: r = q; g = v; b = p; break;
      case 2: r = p; g = v; b = t; break;
      case 3: r = p; g = q; b = v; break;
      case 4: r = t; g = p; b = v; break;
      case 5: r = v; g = p; b = q; break;
    }
    return {
      r: Math.round(r * 255),
      g: Math.round(g * 255),
      b: Math.round(b * 255),
    };
  };

  const rgbToHsv = (r: number, g: number, b: number) => {
    r = r / 255;
    g = g / 255;
    b = b / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    if (d !== 0) {
      if (max === r) {
        h = ((g - b) / d) % 6;
      } else if (max === g) {
        h = (b - r) / d + 2;
      } else if (max === b) {
        h = (r - g) / d + 4;
      }
      h = Math.round(h * 60);
      if (h < 0) h += 360;
    }
    const s = max === 0 ? 0 : Math.round((d / max) * 100);
    const v = Math.round(max * 100);
    return { h, s, v };
  };

  const rgbToHex = (r: number, g: number, b: number) => {
    const hexR = Math.max(0, Math.min(255, r)).toString(16).padStart(2, '0');
    const hexG = Math.max(0, Math.min(255, g)).toString(16).padStart(2, '0');
    const hexB = Math.max(0, Math.min(255, b)).toString(16).padStart(2, '0');
    return `#${hexR}${hexG}${hexB}`;
  };

  const parseColor = (colorStr: string) => {
    let r = 255, g = 255, b = 255, a = 1.0;
    const trimmed = (colorStr || "").trim().toLowerCase();

    if (trimmed.startsWith("#")) {
      let hex = trimmed.substring(1);
      if (hex.length === 3) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      }
      if (hex.length === 6) {
        r = parseInt(hex.substring(0, 2), 16) || 0;
        g = parseInt(hex.substring(2, 4), 16) || 0;
        b = parseInt(hex.substring(4, 6), 16) || 0;
      } else if (hex.length === 8) {
        r = parseInt(hex.substring(0, 2), 16) || 0;
        g = parseInt(hex.substring(2, 4), 16) || 0;
        b = parseInt(hex.substring(4, 6), 16) || 0;
        a = Math.round((parseInt(hex.substring(6, 8), 16) / 255) * 100) / 100;
      }
    } else {
      const match = trimmed.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (match) {
        r = parseInt(match[1]);
        g = parseInt(match[2]);
        b = parseInt(match[3]);
        a = match[4] !== undefined ? parseFloat(match[4]) : 1.0;
      }
    }
    return { r, g, b, a };
  };

  useEffect(() => {
    const { r: pr, g: pg, b: pb, a: pa } = parseColor(value);
    const currentRgb = hsvToRgb(hsv.h, hsv.s, hsv.v);
    if (currentRgb.r !== pr || currentRgb.g !== pg || currentRgb.b !== pb || hsv.a !== pa) {
      const newHsv = rgbToHsv(pr, pg, pb);
      setHsv({ h: newHsv.h, s: newHsv.s, v: newHsv.v, a: pa });
    }
  }, [value]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isOpen]);

  const sbRef = useRef<HTMLDivElement>(null);

  const handleSBDrag = (clientX: number, clientY: number) => {
    if (!sbRef.current) return;
    const rect = sbRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, clientY - rect.top));
    const s = Math.round((x / rect.width) * 100);
    const v = Math.round((1 - y / rect.height) * 100);
    
    setHsv((prev) => {
      const next = { ...prev, s, v };
      const rgb = hsvToRgb(next.h, next.s, next.v);
      const output = next.a === 1.0 
        ? rgbToHex(rgb.r, rgb.g, rgb.b) 
        : `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${next.a})`;
      onChange(output);
      return next;
    });
  };

  const handleSBStart = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    const isTouch = 'touches' in e;
    const clientX = isTouch ? e.touches[0].clientX : e.clientX;
    const clientY = isTouch ? e.touches[0].clientY : e.clientY;
    handleSBDrag(clientX, clientY);

    const handleMove = (moveEvent: MouseEvent | TouchEvent) => {
      const mIsTouch = 'touches' in moveEvent;
      const mClientX = mIsTouch ? (moveEvent as TouchEvent).touches[0].clientX : (moveEvent as MouseEvent).clientX;
      const mClientY = mIsTouch ? (moveEvent as TouchEvent).touches[0].clientY : (moveEvent as MouseEvent).clientY;
      handleSBDrag(mClientX, mClientY);
    };

    const handleEnd = () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleEnd);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleEnd);
    window.addEventListener('touchmove', handleMove);
    window.addEventListener('touchend', handleEnd);
  };

  const { r: curR, g: curG, b: curB } = hsvToRgb(hsv.h, hsv.s, hsv.v);
  const hexString = rgbToHex(curR, curG, curB);
  const rgbaString = `rgba(${curR}, ${curG}, ${curB}, ${hsv.a})`;

  const presets = [
    { name: "Blue", value: "#3b82f6" },
    { name: "Purple", value: "#8b5cf6" },
    { name: "Cyan", value: "#06b6d4" },
    { name: "Emerald", value: "#10b981" },
    { name: "Rose", value: "#f43f5e" },
    { name: "White 10%", value: "rgba(255,255,255,0.1)" },
  ];

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-11 h-11 rounded-xl bg-slate-950 hover:bg-slate-900 border border-white/5 flex items-center justify-center shrink-0 transition-all relative overflow-hidden group shadow-md"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8' viewBox='0 0 8 8'%3E%3Crect width='4' height='4' fill='%23475569'/%3E%3Crect x='4' y='4' width='4' height='4' fill='%23475569'/%3E%3Crect x='4' width='4' height='4' fill='%231e293b'/%3E%3Crect y='4' width='4' height='4' fill='%231e293b'/%3E%3C/svg%3E")`
        }}
      >
        <span
          className="absolute inset-0.5 rounded-lg border border-white/10 transition-all group-hover:scale-95 shadow-sm block"
          style={{ background: value || "#ffffff" }}
        />
      </button>

      {isOpen && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 5 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="absolute left-0 mt-3 p-4 rounded-2xl bg-slate-950/95 backdrop-blur-xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.6)] z-[100] w-[260px] space-y-4 text-left text-slate-350"
        >
          <div 
            ref={sbRef}
            onMouseDown={handleSBStart}
            onTouchStart={handleSBStart}
            className="w-full h-28 rounded-xl relative overflow-hidden cursor-crosshair border border-white/5 select-none"
            style={{ backgroundColor: `hsl(${hsv.h}, 100%, 50%)` }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent" />
            <div 
              className="w-3.5 h-3.5 rounded-full border-2 border-white shadow-[0_0_4px_rgba(0,0,0,0.6)] bg-transparent absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${hsv.s}%`, top: `${100 - hsv.v}%` }}
            />
          </div>

          <div className="space-y-2">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[8px] font-bold text-slate-400 font-mono tracking-wider">
                <span>HUE</span>
                <span>{hsv.h}°</span>
              </div>
              <input
                type="range"
                min="0"
                max="360"
                value={hsv.h}
                onChange={(e) => setHsv(prev => ({ ...prev, h: parseInt(e.target.value) }))}
                className="w-full h-2.5 rounded-lg appearance-none cursor-pointer border border-white/10 shadow-sm"
                style={{
                  background: 'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)'
                }}
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[8px] font-bold text-slate-400 font-mono tracking-wider">
                <span>ALPHA</span>
                <span>{Math.round(hsv.a * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={hsv.a}
                onChange={(e) => setHsv(prev => ({ ...prev, a: parseFloat(e.target.value) }))}
                className="w-full h-2.5 rounded-lg appearance-none cursor-pointer border border-white/10 shadow-sm"
                style={{
                  background: `linear-gradient(to right, rgba(${curR}, ${curG}, ${curB}, 0), rgba(${curR}, ${curG}, ${curB}, 1))`
                }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <div className="grid grid-cols-2 gap-1 text-slate-300 flex-1">
              <div className="space-y-0.5">
                <span className="text-[7px] font-bold text-slate-500 uppercase tracking-widest block font-mono">HEX</span>
                <input
                  type="text"
                  value={hexString}
                  readOnly
                  className="w-full bg-slate-950 border border-white/5 rounded-lg py-1 px-1.5 text-[9px] text-slate-300 text-center font-mono"
                />
              </div>
              <div className="space-y-0.5">
                <span className="text-[7px] font-bold text-slate-500 uppercase tracking-widest block font-mono">RGBA</span>
                <input
                  type="text"
                  value={rgbaString}
                  readOnly
                  className="w-full bg-slate-950 border border-white/5 rounded-lg py-1 px-1 text-[8px] text-slate-300 text-center font-mono"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-white/5">
            <div className="grid grid-cols-6 gap-1.5">
              {presets.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => onChange(preset.value)}
                  className="w-5.5 h-5.5 rounded-md border border-white/10 relative overflow-hidden"
                >
                  <span className="absolute inset-0" style={{ backgroundColor: preset.value }} />
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

// Visual editor draggable/resizable absolute wrapper
function CanvasBlockWrapper({
  block,
  isSelected,
  onClick,
  onDragStart,
  onResizeStart,
  onDelete,
  onDuplicate,
  onToggleHide,
  children
}: {
  block: BlockItem;
  isSelected: boolean;
  onClick: (e: React.MouseEvent) => void;
  onDragStart: (e: React.MouseEvent, blockId: string) => void;
  onResizeStart: (e: React.MouseEvent, blockId: string) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onToggleHide: () => void;
  children: React.ReactNode;
}) {
  const pos = block.position || { x: 50, y: 50, w: 700, h: 200 };

  return (
    <div
      onClick={onClick}
      className={`absolute transition-shadow duration-200 select-none bg-white/70 backdrop-blur-sm rounded-[1.5rem] border ${
        block.isHidden ? "opacity-30 border-dashed border-red-300 bg-red-50/10" : ""
      } ${
        isSelected 
          ? "border-blue-500 shadow-xl ring-2 ring-blue-500/20" 
          : "border-slate-200/60 hover:border-slate-400"
      }`}
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        width: `${pos.w}px`,
        height: `${pos.h}px`,
        zIndex: isSelected ? 40 : 10
      }}
    >
      {/* Visual Bounding Overlay controls */}
      {isSelected && (
        <>
          {/* Top-Left Drag Button */}
          <Tooltip label="Seret untuk memindahkan elemen" side="top">
            <div
              onMouseDown={(e) => onDragStart(e, block.id)}
              className="absolute -top-3.5 -left-3.5 w-7 h-7 bg-blue-600 hover:bg-blue-700 border-2 border-white rounded-full flex items-center justify-center cursor-move shadow-md z-50 text-white transition-all hover:scale-110 active:scale-95"
            >
              <GripVertical size={11} />
            </div>
          </Tooltip>

          {/* Element Floating Quick Actions Menu */}
          <div className="absolute -top-9.5 right-2 bg-slate-900 border border-white/10 text-white rounded-lg flex items-center gap-1 p-1 shadow-2xl z-50 animate-fade-in text-[9px] font-bold">
            <Tooltip label={block.isHidden ? "Tampilkan di frontend" : "Sembunyikan dari frontend"} side="top">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onToggleHide(); }}
                className="p-1 hover:bg-white/10 rounded text-slate-300 hover:text-white cursor-pointer"
                aria-label={block.isHidden ? "Tampilkan di frontend" : "Sembunyikan dari frontend"}
              >
                {block.isHidden ? <Eye size={12} className="text-red-400" /> : <Eye size={12} />}
              </button>
            </Tooltip>
            <div className="w-[1px] h-3 bg-white/10" />
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onDuplicate(); }}
              className="px-1.5 py-0.5 hover:bg-white/10 rounded cursor-pointer"
            >
              Duplicate
            </button>
            <div className="w-[1px] h-3 bg-white/10" />
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              className="px-1.5 py-0.5 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded cursor-pointer"
            >
              Delete
            </button>
          </div>
        </>
      )}

      {/* Actual Block editor content area */}
      <div className="w-full h-full overflow-y-auto no-scrollbar p-5 text-left">
        {block.isHidden && (
          <div className="absolute top-1 right-2 flex items-center gap-1 text-[8px] font-black uppercase text-red-500 tracking-wider select-none bg-red-50 px-2 py-0.5 rounded border border-red-200/50">
            <EyeOff size={8} /> Hidden from Frontend
          </div>
        )}
        {children}
      </div>

      {/* Bottom-Right Resize Handle */}
      {isSelected && (
        <Tooltip label="Tarik untuk memperlebar/tinggi" side="bottom">
          <div
            onMouseDown={(e) => onResizeStart(e, block.id)}
            className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-blue-600 border border-white rounded-full cursor-se-resize z-50 shadow-md hover:scale-125 transition-transform"
          />
        </Tooltip>
      )}
    </div>
  );
}

// Translation helpers
async function translateBlocksToIndonesian(blocks: BlockItem[]): Promise<BlockItem[]> {
  const cloned = JSON.parse(JSON.stringify(blocks));
  const textsToTranslate: { text: string; apply: (translated: string) => void }[] = [];

  for (const block of cloned) {
    if (block.type === "text") {
      if (block.data.html && block.data.html.trim() !== "") {
        textsToTranslate.push({
          text: block.data.html,
          apply: (translated) => { block.data.html = translated; }
        });
      }
    } else if (block.type === "media") {
      if (block.data.caption && block.data.caption.trim() !== "") {
        textsToTranslate.push({
          text: block.data.caption,
          apply: (translated) => { block.data.caption = translated; }
        });
      }
    } else if (block.type === "table") {
      if (block.data.headers) {
        block.data.headers.forEach((h: string, idx: number) => {
          if (h && h.trim() !== "") {
            textsToTranslate.push({
              text: h,
              apply: (translated) => { block.data.headers[idx] = translated; }
            });
          }
        });
      }
      if (block.data.rows) {
        block.data.rows.forEach((row: string[], rowIdx: number) => {
          row.forEach((cell: string, cellIdx: number) => {
            if (cell && cell.trim() !== "") {
              textsToTranslate.push({
                text: cell,
                apply: (translated) => { block.data.rows[rowIdx][cellIdx] = translated; }
              });
            }
          });
        });
      }
    } else if (block.type === "grid") {
      if (block.data.items) {
        block.data.items.forEach((item: any, idx: number) => {
          if (item.title && item.title.trim() !== "") {
            textsToTranslate.push({
              text: item.title,
              apply: (translated) => { block.data.items[idx].title = translated; }
            });
          }
          if (item.content && item.content.trim() !== "") {
            textsToTranslate.push({
              text: item.content,
              apply: (translated) => { block.data.items[idx].content = translated; }
            });
          }
        });
      }
    } else if (block.type === "accordion") {
      if (block.data.items) {
        block.data.items.forEach((item: any, idx: number) => {
          if (item.title && item.title.trim() !== "") {
            textsToTranslate.push({
              text: item.title,
              apply: (translated) => { block.data.items[idx].title = translated; }
            });
          }
          if (item.content && item.content.trim() !== "") {
            textsToTranslate.push({
              text: item.content,
              apply: (translated) => { block.data.items[idx].content = translated; }
            });
          }
        });
      }
    } else if (block.type === "split-banner") {
      if (block.data.title && block.data.title.trim() !== "") {
        textsToTranslate.push({
          text: block.data.title,
          apply: (translated) => { block.data.title = translated; }
        });
      }
      if (block.data.content && block.data.content.trim() !== "") {
        textsToTranslate.push({
          text: block.data.content,
          apply: (translated) => { block.data.content = translated; }
        });
      }
    }
  }

  if (textsToTranslate.length === 0) return cloned;

  const rawTexts = textsToTranslate.map(t => t.text);
  try {
    const translatedTexts = await translateArrayToIndonesian(rawTexts);
    textsToTranslate.forEach((t, idx) => {
      if (translatedTexts[idx]) {
        t.apply(translatedTexts[idx]);
      }
    });
  } catch (err) {
    console.error("Failed to translate block contents", err);
  }

  return cloned;
}

export default function ProjectDetailManager({ projectId, onBack }: ProjectDetailManagerProps) {
  const [project, setProject] = useState<Project | null>(null);
  const [blocks, setBlocks] = useState<BlockItem[]>([]);
  const [specsLayout, setSpecsLayout] = useState<"right" | "left" | "hidden">("right");
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [step, setStep] = useState<"edit" | "preview">("edit");

  // Visual layout selection & drag states
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const dragStartRef = useRef<{ blockId: string; startX: number; startY: number; startPos: { x: number; y: number } } | null>(null);
  const resizeStartRef = useRef<{ blockId: string; startX: number; startY: number; startSize: { w: number; h: number } } | null>(null);

  // Tab systems
  const [rightSidebarOpen, setRightSidebarOpen] = useState(true);
  const [rightSidebarTab, setRightSidebarTab] = useState<"insert" | "uploads" | "properties">("insert");
  const [uploadsSubTab, setUploadsSubTab] = useState<"image" | "video" | "audio" | "folder">("image");
  
  // Media manager state
  const [mediaSearchQuery, setMediaSearchQuery] = useState("");
  const [activeFolderFilter, setActiveFolderFilter] = useState<string | null>(null);
  
  const [folders, setFolders] = useState<MediaFolder[]>(() => {
    const saved = localStorage.getItem("canvas_folders");
    return saved ? JSON.parse(saved) : [
      { id: "folder-1", name: "Screenshot Projek", createdAt: new Date().toISOString() },
      { id: "folder-2", name: "Aset Studi Kasus", createdAt: new Date().toISOString() }
    ];
  });

  const [mediaFiles, setMediaFiles] = useState<UploadedMediaItem[]>(() => {
    const saved = localStorage.getItem("canvas_media_files");
    return saved ? JSON.parse(saved) : [
      { id: "media-1", name: "Dashboard Keuangan.png", url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800", type: "image", folderId: "folder-2", createdAt: new Date().toISOString() },
      { id: "media-2", name: "Wireframe UI Mockup.png", url: "https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=800", type: "image", folderId: "folder-2", createdAt: new Date().toISOString() },
      { id: "media-3", name: "Video Demo Aplikasi.mp4", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", type: "video", folderId: "folder-1", createdAt: new Date().toISOString() },
      { id: "media-4", name: "Podcast Penjelasan.mp3", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3", type: "audio", folderId: "", createdAt: new Date().toISOString() },
    ];
  });

  useEffect(() => {
    localStorage.setItem("canvas_folders", JSON.stringify(folders));
  }, [folders]);

  useEffect(() => {
    localStorage.setItem("canvas_media_files", JSON.stringify(mediaFiles));
  }, [mediaFiles]);

  // Migration Helper for coordinates positioning on load
  const migrateBlocks = (loadedBlocks: any[]) => {
    let currentY = 50;
    return loadedBlocks.map((b) => {
      if (!b.position) {
        const defaultW = 700;
        let defaultH = 200;
        if (b.type === "divider") defaultH = 60;
        if (b.type === "media") defaultH = 340;
        if (b.type === "split-banner") defaultH = 340;
        if (b.type === "table") defaultH = 280;
        if (b.type === "grid") defaultH = 320;
        if (b.type === "carousel") defaultH = 220;
        if (b.type === "accordion") defaultH = 260;

        const newB = {
          ...b,
          position: {
            x: Math.round((800 - defaultW) / 2),
            y: currentY,
            w: defaultW,
            h: defaultH
          }
        };
        currentY += defaultH + 30;
        return newB;
      }
      return b;
    });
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

  // Dragging event handlers
  const handleDragStart = (e: React.MouseEvent, blockId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedBlockId(blockId);
    setRightSidebarTab("properties");
    const block = blocks.find(b => b.id === blockId);
    if (!block) return;
    const pos = block.position || { x: 50, y: 50, w: 700, h: 200 };
    dragStartRef.current = {
      blockId,
      startX: e.clientX,
      startY: e.clientY,
      startPos: { x: pos.x, y: pos.y }
    };
    window.addEventListener("mousemove", handleDragMove);
    window.addEventListener("mouseup", handleDragEndMouse);
  };

  const handleDragMove = (e: MouseEvent) => {
    if (!dragStartRef.current) return;
    const { blockId, startX, startY, startPos } = dragStartRef.current;
    const deltaX = e.clientX - startX;
    const deltaY = e.clientY - startY;
    
    const block = blocks.find(b => b.id === blockId);
    if (!block) return;
    const pos = block.position || { x: 50, y: 50, w: 700, h: 200 };

    const nextX = Math.max(0, Math.min(800 - pos.w, startPos.x + deltaX));
    const nextY = Math.max(0, startPos.y + deltaY);

    setBlocks(prev => prev.map(b => b.id === blockId ? {
      ...b,
      position: {
        ...b.position,
        x: Math.round(nextX),
        y: Math.round(nextY),
        w: b.position?.w || 700,
        h: b.position?.h || 200
      }
    } : b));
  };

  const handleDragEndMouse = () => {
    dragStartRef.current = null;
    window.removeEventListener("mousemove", handleDragMove);
    window.removeEventListener("mouseup", handleDragEndMouse);
  };

  // Resizing event handlers
  const handleResizeStart = (e: React.MouseEvent, blockId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedBlockId(blockId);
    setRightSidebarTab("properties");
    const block = blocks.find(b => b.id === blockId);
    if (!block) return;
    const pos = block.position || { x: 50, y: 50, w: 700, h: 200 };

    resizeStartRef.current = {
      blockId,
      startX: e.clientX,
      startY: e.clientY,
      startSize: { w: pos.w, h: pos.h }
    };
    window.addEventListener("mousemove", handleResizeMove);
    window.addEventListener("mouseup", handleResizeEndMouse);
  };

  const handleResizeMove = (e: MouseEvent) => {
    if (!resizeStartRef.current) return;
    const { blockId, startX, startY, startSize } = resizeStartRef.current;
    const deltaX = e.clientX - startX;
    const deltaY = e.clientY - startY;

    const block = blocks.find(b => b.id === blockId);
    if (!block) return;
    const pos = block.position || { x: 50, y: 50, w: 700, h: 200 };

    const nextW = Math.max(150, Math.min(800 - pos.x, startSize.w + deltaX));
    const nextH = Math.max(40, startSize.h + deltaY);

    setBlocks(prev => prev.map(b => b.id === blockId ? {
      ...b,
      position: {
        ...b.position,
        w: Math.round(nextW),
        h: Math.round(nextH),
        x: b.position?.x || 50,
        y: b.position?.y || 50
      }
    } : b));
  };

  const handleResizeEndMouse = () => {
    resizeStartRef.current = null;
    window.removeEventListener("mousemove", handleResizeMove);
    window.removeEventListener("mouseup", handleResizeEndMouse);
  };

  // State management for confirmation dialog
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const triggerConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmModal(null);
      }
    });
  };

  // Load project details
  useEffect(() => {
    const loadProject = async () => {
      try {
        setIsLoading(true);
        const data = await projectsApi.getAll();
        const found = data.find((p) => p.id === projectId);
        if (found) {
          setProject(found);
          setGalleryImages(found.gallery_images || []);
          
          const rawContent = found.detailed_content || "";
          const trimmed = rawContent.trim();
          let loadedBlocks: BlockItem[] = [];

          if (trimmed.startsWith("[")) {
            try {
              loadedBlocks = JSON.parse(trimmed);
              setSpecsLayout("right");
            } catch (err) {
              loadedBlocks = [{ id: "text-init", type: "text", data: { html: rawContent } }];
              setSpecsLayout("right");
            }
          } else if (trimmed.startsWith("{")) {
            try {
              const parsed = JSON.parse(trimmed);
              loadedBlocks = parsed.blocks || [];
              setSpecsLayout(parsed.specsLayout || "right");
            } catch (err) {
              loadedBlocks = [{ id: "text-init", type: "text", data: { html: rawContent } }];
              setSpecsLayout("right");
            }
          } else {
            loadedBlocks = [{ id: "text-init", type: "text", data: { html: rawContent } }];
            setSpecsLayout("right");
          }

          setBlocks(migrateBlocks(loadedBlocks));
        } else {
          toast.error("Proyek tidak ditemukan");
          onBack();
        }
      } catch (err) {
        console.error(err);
        toast.error("Gagal memuat detail proyek");
      } finally {
        setIsLoading(false);
      }
    };
    if (projectId) {
      loadProject();
    }
  }, [projectId]);

  // Save content
  const handleSave = async () => {
    setIsSaving(true);
    try {
      const toastId = toast.loading("Menerjemahkan konten studi kasus secara otomatis...");
      let translatedBlocks = blocks;
      try {
        translatedBlocks = await translateBlocksToIndonesian(blocks);
      } catch (err) {
        console.error("Auto translation error:", err);
      }
      toast.dismiss(toastId);

      const payloadEn = JSON.stringify({ specsLayout, blocks });
      const payloadId = JSON.stringify({ specsLayout, blocks: translatedBlocks });

      await projectsApi.update(projectId, {
        detailed_content: payloadEn,
        detailed_content_id: payloadId,
        gallery_images: galleryImages,
      });
      toast.success("Tata letak studi kasus berhasil disimpan!");
      setStep("edit");
    } catch (err) {
      console.error(err);
      toast.error("Gagal menyimpan detail proyek");
    } finally {
      setIsSaving(false);
    }
  };

  const addBlock = (type: BlockType, customData: any = null) => {
    let defaultData: any = {};
    let w = 700;
    let h = 200;
    
    switch (type) {
      case "text":
        defaultData = { html: "<p>Tulis teks paragraf Anda di sini...</p>", mode: "rich" };
        h = 160;
        break;
      case "divider":
        defaultData = { style: "line", color: "#e2e8f0" };
        h = 50;
        break;
      case "media":
        defaultData = { mediaType: "image", url: customData?.url || "", caption: "Keterangan gambar/video" };
        w = 500;
        h = 320;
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
        defaultData = { images: customData?.url ? [customData.url] : [] };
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
          mediaUrl: customData?.url || "", 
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
      position: getNextBlockPosition(w, h),
      data: defaultData
    };

    setBlocks(prev => [...prev, newBlock]);
    setSelectedBlockId(newBlock.id);
    setRightSidebarTab("properties");
    toast.success(`Elemen ${type.toUpperCase()} ditambahkan ke kanvas!`);
  };

  const updateBlock = (blockId: string, updatedData: any) => {
    setBlocks(prev => prev.map(b => b.id === blockId ? { ...b, data: { ...b.data, ...updatedData } } : b));
  };

  const deleteBlock = (blockId: string) => {
    setBlocks(prev => prev.filter(b => b.id !== blockId));
    if (selectedBlockId === blockId) {
      setSelectedBlockId(null);
    }
  };

  const duplicateBlock = (blockId: string) => {
    const blockToCopy = blocks.find(b => b.id === blockId);
    if (blockToCopy) {
      const pos = blockToCopy.position || { x: 50, y: 50, w: 700, h: 200 };
      const duplicated: BlockItem = {
        id: generateId(),
        type: blockToCopy.type,
        isHidden: blockToCopy.isHidden,
        position: {
          x: Math.min(800 - pos.w, pos.x + 30),
          y: pos.y + pos.h + 20,
          w: pos.w,
          h: pos.h
        },
        data: JSON.parse(JSON.stringify(blockToCopy.data))
      };
      setBlocks(prev => [...prev, duplicated]);
      setSelectedBlockId(duplicated.id);
      toast.success("Elemen berhasil diduplikasi!");
    }
  };

  // Canvas height is computed based on max y + h
  const canvasHeight = blocks.reduce((max, b) => {
    const pos = b.position || { x: 50, y: 50, w: 700, h: 200 };
    return Math.max(max, pos.y + pos.h);
  }, 0) + 100;

  // Folder management
  const handleCreateFolder = () => {
    const name = window.prompt("Masukkan Nama Folder Baru:");
    if (name && name.trim() !== "") {
      const newFolder: MediaFolder = {
        id: `folder-${generateId()}`,
        name: name.trim(),
        createdAt: new Date().toISOString()
      };
      setFolders(prev => [...prev, newFolder]);
      toast.success("Folder berhasil dibuat!");
    }
  };

  // Upload file helper
  const handleDirectUpload = async (url: string) => {
    if (url) {
      const name = url.split("/").pop() || "uploaded_image.png";
      const newItem: UploadedMediaItem = {
        id: generateId(),
        name,
        url,
        type: "image",
        folderId: activeFolderFilter || undefined,
        createdAt: new Date().toISOString()
      };
      setMediaFiles(prev => [...prev, newItem]);
      toast.success("Gambar berhasil diunggah!");
    }
  };

  // Template choosing confirm wrapper
  const applyUXLayoutStack = (layoutType: "standard" | "showcase" | "tech") => {
    triggerConfirm(
      "Terapkan Preset Tata Letak",
      "Apakah Anda yakin ingin memuat preset gabungan blok template ini? Blok yang ada saat ini akan diganti sepenuhnya.",
      () => {
        let preset: BlockItem[] = [];
        if (layoutType === "standard") {
          preset = [
            {
              id: generateId(),
              type: "split-banner",
              data: {
                layout: "left",
                mediaUrl: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800",
                mediaType: "image",
                title: "Latar Belakang & Ringkasan Eksekutif",
                content: "Proyek ini dirancang untuk menyederhanakan alur kerja keuangan. Kami mengidentifikasi masalah utama dan merumuskan strategi matang."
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
                html: "<h2>Hasil Akhir & Dampak Proyek</h2><p>Setelah diimplementasikan secara penuh, proyek ini berhasil meningkatkan efisiensi pembukuan hingga 45% dan mempercepat pelaporan pajak.</p>"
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
                mediaUrl: "https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=800",
                mediaType: "image",
                title: "Feyment Pajak: Platform Cerdas",
                content: "Pengembangan platform manajemen kepatuhan pajak terintegrasi AI, mempercepat perolehan critical outputs wajib pajak."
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
        setSelectedBlockId(null);
        toast.success("Preset tata letak blok UX berhasil diterapkan!");
      }
    );
  };

  // Preview Mode components
  if (step === "preview") {
    const previewSpecsCard = () => {
      const displayTags = project?.tags || [];
      return (
        <div className="p-8 rounded-3xl border border-white/5 bg-slate-900/40 space-y-6">
          <div className="flex items-center gap-3">
            <Layers className="text-blue-500" size={20} />
            <h3 className="text-sm font-black uppercase tracking-widest text-white">
              Spesifikasi Proyek
            </h3>
          </div>
          <div className="space-y-6">
            {displayTags.length > 0 && (
              <div>
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-3">
                  Output Kritis
                </h4>
                <ul className="space-y-2">
                  {displayTags.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <Check size={14} className="text-blue-500 shrink-0 mt-0.5" />
                      <span className="text-xs font-bold leading-tight text-slate-300">
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="pt-6 border-t border-white/5 space-y-3">
              {project?.live_url && (
                <a
                  href={project.live_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-3 w-full bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest transition-all text-center shadow-lg"
                >
                  Demo Aplikasi
                </a>
              )}
              {project?.github_url && (
                <a
                  href={project.github_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-3 w-full py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest border border-white/5 bg-slate-950 text-slate-300 hover:text-white transition-all text-center"
                >
                  Kode GitHub
                </a>
              )}
            </div>
          </div>
        </div>
      );
    };

    const renderPreviewContent = () => {
      const visiblePreviewBlocks = blocks.filter((b) => !b.isHidden);
      return (
        <div className="space-y-12">
          <div className="border-b border-white/5 pb-8">
            <span className="inline-block bg-blue-600 text-white text-[9px] font-black uppercase tracking-[0.2em] px-4 py-2 rounded-lg mb-6">
              {project?.category || "Project Category"}
            </span>
            <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-tight text-white mb-6">
              {project?.title}
            </h1>
            <p className="text-slate-400 text-base md:text-lg leading-relaxed">
              {project?.description}
            </p>
          </div>

          <div className="relative w-full overflow-hidden" style={{ height: `${canvasHeight}px` }}>
            {visiblePreviewBlocks.map((block) => {
              const pos = block.position || { x: 50, y: 50, w: 700, h: 200 };
              return (
                <div
                  key={block.id}
                  className="absolute"
                  style={{
                    left: `${pos.x}px`,
                    top: `${pos.y}px`,
                    width: `${pos.w}px`,
                    height: `${pos.h}px`,
                  }}
                >
                  {block.type === "text" && (
                    <div className="case-study-content text-slate-300" dangerouslySetInnerHTML={{ __html: block.data.html }} />
                  )}
                  {block.type === "divider" && (
                    <div className="py-2">
                      <hr className="border-t" style={{ borderColor: block.data.color || "rgba(255,255,255,0.1)", borderStyle: block.data.style || "solid" }} />
                    </div>
                  )}
                  {block.type === "media" && (
                    <div className="space-y-3">
                      {block.data.mediaType === "video" ? (
                        <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-white/10 bg-slate-950">
                          {block.data.url && (
                            <iframe src={block.data.url.replace("watch?v=", "embed/")} className="w-full h-full" allowFullScreen />
                          )}
                        </div>
                      ) : (
                        <div className="rounded-2xl overflow-hidden border border-white/10 aspect-video bg-slate-950 flex items-center justify-center">
                          {block.data.url && <img src={block.data.url} className="w-full h-full object-cover" />}
                        </div>
                      )}
                      {block.data.caption && <p className="text-center text-xs italic text-slate-500">{block.data.caption}</p>}
                    </div>
                  )}
                  {block.type === "table" && (
                    <div className="overflow-x-auto rounded-2xl border border-white/10">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="bg-white/[0.03] border-b border-white/10 text-blue-400 font-bold">
                            {block.data.headers.map((h: string, idx: number) => (
                              <th key={idx} className="p-3 uppercase font-mono">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {block.data.rows.map((row: string[], rowIdx: number) => (
                            <tr key={rowIdx} className="hover:bg-white/[0.01]">
                              {row.map((cell: string, cellIdx: number) => (
                                <td key={cellIdx} className="p-3 text-slate-300 font-medium">{cell}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {block.type === "grid" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {block.data.items.map((item: any, idx: number) => (
                        <div key={idx} className="p-4 rounded-xl border border-white/5 bg-white/[0.02]">
                          <h4 className="text-white font-bold text-xs mb-2">{item.title}</h4>
                          <p className="text-slate-400 text-[10px] leading-relaxed" dangerouslySetInnerHTML={{ __html: item.content }} />
                        </div>
                      ))}
                    </div>
                  )}
                  {block.type === "carousel" && (
                    <div className="grid grid-cols-3 gap-2">
                      {(block.data.images || []).map((img: string, idx: number) => (
                        <div key={idx} className="aspect-video rounded-xl overflow-hidden border border-white/5">
                          <img src={img} className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  )}
                  {block.type === "accordion" && (
                    <div className="space-y-2">
                      {block.data.items.map((item: any, idx: number) => (
                        <div key={idx} className="rounded-xl border border-white/5 bg-white/[0.01] p-3 text-[10px] text-slate-300">
                          <span className="font-bold block mb-1 uppercase tracking-wide">{item.title}</span>
                          <p className="text-slate-400" dangerouslySetInnerHTML={{ __html: item.content }} />
                        </div>
                      ))}
                    </div>
                  )}
                  {block.type === "split-banner" && (
                    <div className="flex flex-col md:flex-row items-center gap-4">
                      <div className="w-1/2 aspect-video rounded-xl overflow-hidden bg-slate-950">
                        {block.data.mediaUrl && <img src={block.data.mediaUrl} className="w-full h-full object-cover" />}
                      </div>
                      <div className="w-1/2 text-left space-y-2">
                        <h4 className="text-white font-bold text-xs">{block.data.title}</h4>
                        <p className="text-slate-400 text-[10px]" dangerouslySetInnerHTML={{ __html: block.data.content }} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    };

    return (
      <div className="space-y-8 animate-fade-in max-w-7xl mx-auto">
        <div className="sticky top-0 z-30 flex items-center justify-between p-4 bg-slate-950/85 backdrop-blur-md border border-white/5 rounded-[2rem] shadow-2xl mb-8">
          <div className="flex items-center gap-4">
            <AdminBtn variant="secondary" onClick={() => setStep("edit")}>
              <ArrowLeft size={14} /> Kembali ke Edit Konten
            </AdminBtn>
            <div className="h-4 w-[1px] bg-white/10" />
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 font-mono">Step 2: Preview Mode</span>
          </div>
          <div className="flex items-center gap-4">
            <AdminBtn variant="primary" onClick={handleSave} disabled={isSaving}>
              {isSaving ? (
                <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
              ) : (
                <Check size={14} />
              )}
              Simpan &amp; Publikasikan
            </AdminBtn>
          </div>
        </div>

        {specsLayout === "hidden" ? (
          <div className="w-full p-8 md:p-12 rounded-3xl border border-white/5 bg-[#020617] shadow-2xl">
            {renderPreviewContent()}
          </div>
        ) : specsLayout === "left" ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <aside className="space-y-8 lg:col-span-1 order-2 lg:order-1">
              {previewSpecsCard()}
            </aside>
            <div className="lg:col-span-2 p-8 md:p-12 rounded-3xl border border-white/5 bg-[#020617] shadow-2xl order-1 lg:order-2">
              {renderPreviewContent()}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <div className="lg:col-span-2 p-8 md:p-12 rounded-3xl border border-white/5 bg-[#020617] shadow-2xl">
              {renderPreviewContent()}
            </div>
            <aside className="space-y-8 lg:col-span-1">
              {previewSpecsCard()}
            </aside>
          </div>
        )}
      </div>
    );
  }

  // WIZARD EDIT MODE
  const filteredMediaFiles = mediaFiles.filter((file) => {
    const matchesSearch = file.name.toLowerCase().includes(mediaSearchQuery.toLowerCase());
    const matchesSubTab = file.type === uploadsSubTab;
    const matchesFolder = activeFolderFilter ? file.folderId === activeFolderFilter : true;
    return matchesSearch && matchesSubTab && matchesFolder;
  });

  const selectedBlock = blocks.find(b => b.id === selectedBlockId);

  return (
    <div className={`transition-all duration-300 relative ${rightSidebarOpen ? "md:pr-80" : "pr-0"}`}>
      <div className="space-y-8 animate-fade-in pb-20">
        <div className="flex items-center justify-between gap-4 border-b border-white/5 pb-5">
          <div className="min-w-0 flex-1">
            <p className="text-[9px] font-bold text-slate-550 uppercase tracking-[0.18em]">Editor Proyek</p>
            <h3 className="text-white font-black text-xs tracking-wide truncate leading-tight">
              {project?.title}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <AdminBtn variant="secondary" onClick={onBack}>
              <ArrowLeft size={13} /> Kembali ke Proyek
            </AdminBtn>
            <AdminBtn variant="primary" onClick={() => setStep("preview")}>
              <Eye size={13} /> Review Tampilan
            </AdminBtn>
          </div>
        </div>

        {/* Template Presets Composite Selector (MS Word Style) */}
        <div className="bg-slate-950/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6 mb-8 text-left">
          <div className="flex items-center gap-2 mb-4 pb-2 border-b border-white/5 text-xs font-black text-slate-400 uppercase tracking-widest">
            <Layers className="text-blue-500" size={16} />
            <span>Pilih Template Tata Letak UI (MS Word Preset)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {/* Template Card 1 (Blank/Standard) */}
            <button
              type="button"
              onClick={() => applyUXLayoutStack("standard")}
              className="group flex flex-col items-center bg-slate-900/30 hover:bg-slate-900 border border-white/5 hover:border-blue-500/30 rounded-2xl p-4 transition-all duration-300 text-center cursor-pointer"
            >
              <div className="aspect-[4/3] w-full bg-slate-950 rounded-xl mb-3 flex items-center justify-center p-4 border border-white/5 group-hover:border-blue-500/20 overflow-hidden relative">
                <div className="w-16 h-20 bg-white rounded shadow-md p-2 flex flex-col gap-1.5">
                  <div className="w-full h-2 bg-blue-500 rounded" />
                  <div className="w-10 h-1 bg-slate-200 rounded" />
                  <div className="w-full h-1 bg-slate-100 rounded" />
                  <div className="w-full h-1 bg-slate-100 rounded" />
                </div>
              </div>
              <p className="text-xs font-black uppercase tracking-wider text-slate-350 group-hover:text-white leading-none mb-1">
                Blank / Standar
              </p>
              <span className="text-[9px] text-slate-500 group-hover:text-slate-400">
                Template Dokumen Dasar
              </span>
            </button>

            {/* Template Card 2 (Showcase/Grid Stack) */}
            <button
              type="button"
              onClick={() => applyUXLayoutStack("showcase")}
              className="group flex flex-col items-center bg-slate-900/30 hover:bg-slate-900 border border-white/5 hover:border-blue-500/30 rounded-2xl p-4 transition-all duration-300 text-center cursor-pointer"
            >
              <div className="aspect-[4/3] w-full bg-slate-950 rounded-xl mb-3 flex items-center justify-center p-4 border border-white/5 group-hover:border-blue-500/20 overflow-hidden relative">
                <div className="w-16 h-20 bg-white rounded shadow-md p-2 flex flex-col gap-2">
                  <div className="w-full h-2 bg-purple-500 rounded" />
                  <div className="grid grid-cols-2 gap-1 flex-1">
                    <div className="border border-slate-100 rounded p-0.5" />
                    <div className="border border-slate-100 rounded p-0.5" />
                  </div>
                </div>
              </div>
              <p className="text-xs font-black uppercase tracking-wider text-slate-355 group-hover:text-white leading-none mb-1">
                Showcase / Grid Stack
              </p>
              <span className="text-[9px] text-slate-500 group-hover:text-slate-400">
                Template Grid &amp; Kolom
              </span>
            </button>

            {/* Template Card 3 (Tech Stack / Carousel) */}
            <button
              type="button"
              onClick={() => applyUXLayoutStack("tech")}
              className="group flex flex-col items-center bg-slate-900/30 hover:bg-slate-900 border border-white/5 hover:border-blue-500/30 rounded-2xl p-4 transition-all duration-300 text-center cursor-pointer"
            >
              <div className="aspect-[4/3] w-full bg-slate-950 rounded-xl mb-3 flex items-center justify-center p-4 border border-white/5 group-hover:border-blue-500/20 overflow-hidden relative">
                <div className="w-16 h-20 bg-white rounded shadow-md p-2 flex flex-col gap-1.5">
                  <div className="w-full h-2 bg-emerald-500 rounded" />
                  <div className="w-full h-3 border border-slate-100 rounded flex items-center justify-center text-[5px] font-bold text-slate-300">
                    [===]
                  </div>
                </div>
              </div>
              <p className="text-xs font-black uppercase tracking-wider text-slate-355 group-hover:text-white leading-none mb-1">
                Tech Stack / Carousel
              </p>
              <span className="text-[9px] text-slate-500 group-hover:text-slate-400">
                Template Tabel &amp; Slider
              </span>
            </button>
          </div>
        </div>

        {/* Project Specs Layout Selector inside main workspace */}
        <div className="p-6 rounded-3xl bg-slate-900/40 border border-white/5 mb-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-wider">Tata Letak Card "Project Specs"</h4>
            <p className="text-[10px] text-slate-500 mt-1">Mengatur posisi sidebar spesifikasi proyek di halaman detail.</p>
          </div>
          <div className="flex gap-2 w-full sm:w-auto shrink-0">
            {(["right", "left", "hidden"] as const).map((layout) => (
              <button
                key={layout}
                type="button"
                onClick={() => setSpecsLayout(layout)}
                className={`flex-1 sm:flex-none text-center py-2.5 px-5 rounded-xl font-bold text-[9px] uppercase tracking-wider border transition-all cursor-pointer ${
                  specsLayout === layout
                    ? "border-blue-500/30 text-blue-400 bg-blue-500/10 font-black"
                    : "border-white/5 text-slate-400 hover:text-white hover:bg-white/5 bg-slate-950/40"
                }`}
              >
                {layout === "right" ? "Kanan" : layout === "left" ? "Kiri" : "Sembunyi"}
              </button>
            ))}
          </div>
        </div>

        {/* TOP WORD PARAGRAPH EDITOR TOOLBAR */}
        <div className="bg-slate-900 border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3 text-white rounded-t-[2.5rem] select-none shadow-lg text-left">
          <div className="flex flex-wrap items-center gap-3.5">
            <div className="flex items-center gap-2">
              <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Type Styles</span>
              <span className="bg-slate-950 border border-white/10 rounded-lg py-1 px-2.5 text-[10px] text-blue-400 font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
                {selectedBlockId
                  ? blocks.find(b => b.id === selectedBlockId)?.type.toUpperCase() || "ELEMEN"
                  : "PILIH ELEMEN..."}
              </span>
            </div>

            <div className="w-px h-5 bg-white/10" />

            {/* Quick alignment helpers */}
            <div className="flex items-center gap-1">
              {(["left", "center", "right"] as const).map((align) => (
                <Tooltip key={align} label={`Align ${align}`} side="top">
                  <button
                    type="button"
                    disabled={!selectedBlockId || selectedBlock?.type !== "text"}
                    onClick={() => {
                      if (selectedBlockId) {
                        const block = blocks.find(b => b.id === selectedBlockId);
                        if (block) {
                          const updatedHtml = `<div style="text-align: ${align}">${block.data.html}</div>`;
                          updateBlock(block.id, { html: updatedHtml });
                          toast.success(`Teks diratakan ke ${align}!`);
                        }
                      }
                    }}
                    className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/15 text-[9px] font-bold text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed uppercase cursor-pointer"
                    aria-label={`Align ${align}`}
                  >
                    {align}
                  </button>
                </Tooltip>
              ))}
            </div>

            <div className="w-px h-5 bg-white/10" />

            {/* Visibility Toggle Button (Hide / Eye Icon) */}
            <Tooltip label="Toggle visibility" side="top">
              <button
                type="button"
                disabled={!selectedBlockId}
                onClick={() => {
                  if (selectedBlockId) {
                    const block = blocks.find(b => b.id === selectedBlockId);
                    if (block) {
                      setBlocks(prev => prev.map(b => b.id === selectedBlockId ? { ...b, isHidden: !b.isHidden } : b));
                      toast.success(block.isHidden ? "Blok ditampilkan di frontend!" : "Blok disembunyikan dari frontend!");
                    }
                  }
                }}
                className={`px-3 py-1.5 rounded-lg border text-[9px] font-extrabold uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-all ${
                  selectedBlockId && blocks.find(b => b.id === selectedBlockId)?.isHidden
                    ? "border-red-500 bg-red-950/40 text-red-400"
                    : "border-white/10 bg-white/5 text-slate-300 hover:text-white hover:bg-white/10"
                } disabled:opacity-30 disabled:cursor-not-allowed`}
                aria-label="Toggle visibility"
              >
                {selectedBlockId && blocks.find(b => b.id === selectedBlockId)?.isHidden ? (
                  <>
                    <EyeOff size={11} className="text-red-400" />
                    <span>Hidden</span>
                  </>
                ) : (
                  <>
                    <Eye size={11} />
                    <span>Visible</span>
                  </>
                )}
              </button>
            </Tooltip>
          </div>

          <div className="flex items-center gap-2">
            {selectedBlockId && (
              <span className="text-[8px] font-black uppercase text-blue-500 bg-blue-500/10 px-2.5 py-1 rounded-md border border-blue-500/20">
                Selected: {blocks.find(b => b.id === selectedBlockId)?.type}
              </span>
            )}
          </div>
        </div>

        {/* Live Canvas Editor (Blank Document Style) - Free Drag Area */}
        <div 
          onClick={() => setSelectedBlockId(null)}
          className="bg-white shadow-[0_20px_50px_rgba(0,0,0,0.35)] rounded-b-[2.5rem] border-x border-b border-slate-200 text-slate-900 w-[800px] mx-auto p-12 text-left relative overflow-hidden transition-all select-none"
          style={{ height: `${canvasHeight}px` }}
        >
          {/* Paper Canvas Grid Marker Background */}
          <div 
            className="absolute inset-0 pointer-events-none opacity-[0.03]"
            style={{
              backgroundImage: `linear-gradient(to right, #000 1px, transparent 1px), linear-gradient(to bottom, #000 1px, transparent 1px)`,
              backgroundSize: '20px 20px'
            }}
          />

          {blocks.length === 0 ? (
            <div className="text-center py-40 border border-dashed border-slate-200 rounded-3xl opacity-50 bg-slate-50 text-slate-400 absolute inset-12 flex flex-col items-center justify-center pointer-events-none">
              <Plus size={40} className="mb-4 text-slate-400" />
              <p className="text-xs font-bold uppercase tracking-wider">Kanvas Kertas Kosong</p>
              <span className="text-[10px] text-slate-500 mt-1">Silakan tambahkan elemen dari panel kanan.</span>
            </div>
          ) : (
            blocks.map((block) => (
              <CanvasBlockWrapper
                key={block.id}
                block={block}
                isSelected={selectedBlockId === block.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedBlockId(block.id);
                  setRightSidebarTab("properties");
                }}
                onDragStart={handleDragStart}
                onResizeStart={handleResizeStart}
                onDelete={() => deleteBlock(block.id)}
                onDuplicate={() => duplicateBlock(block.id)}
                onToggleHide={() => {
                  setBlocks(prev => prev.map(b => b.id === block.id ? { ...b, isHidden: !b.isHidden } : b));
                  toast.success(block.isHidden ? "Blok ditampilkan!" : "Blok disembunyikan!");
                }}
              >
                {/* Text Block Inline Editor */}
                {block.type === "text" && (
                  <div className="w-full h-full text-slate-800">
                    <RichTextEditor
                      value={block.data.html || ""}
                      onChange={(html) => updateBlock(block.id, { html })}
                      placeholder="Mulai mengetik rich text..."
                      light={true}
                      minHeight={80}
                    />
                  </div>
                )}

                {/* Divider Block Renderer */}
                {block.type === "divider" && (
                  <div className="py-4 w-full">
                    <hr 
                      className="border-t" 
                      style={{ 
                        borderColor: block.data.color || "#cbd5e1", 
                        borderStyle: block.data.style || "solid" 
                      }} 
                    />
                  </div>
                )}

                {/* Media Block Renderer */}
                {block.type === "media" && (
                  <div className="w-full h-full flex flex-col items-center justify-center text-center gap-2">
                    {block.data.url ? (
                      block.data.mediaType === "video" ? (
                        <div className="w-full h-full rounded-lg overflow-hidden border border-slate-200 bg-slate-950 flex items-center justify-center relative">
                          <Play className="text-white absolute z-20 opacity-70" size={32} />
                          <iframe src={block.data.url.replace("watch?v=", "embed/")} className="w-full h-full pointer-events-none" />
                        </div>
                      ) : (
                        <img src={block.data.url} alt="" className="w-full h-full object-cover rounded-lg border border-slate-200" />
                      )
                    ) : (
                      <div className="flex flex-col items-center justify-center py-8 text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-lg w-full h-full">
                        <ImageIcon size={32} className="mb-2 text-slate-350" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Aset Media Kosong</span>
                        <span className="text-[8px] text-slate-500">Tautkan URL atau upload dari Sidebar Properti</span>
                      </div>
                    )}
                    {block.data.caption && <span className="text-[9px] italic text-slate-500 font-medium">{block.data.caption}</span>}
                  </div>
                )}

                {/* Custom Table Block Renderer */}
                {block.type === "table" && (
                  <div className="w-full h-full overflow-auto">
                    <table className="w-full border-collapse border border-slate-200">
                      <thead>
                        <tr className="bg-slate-50 text-[9px] font-black text-blue-600 border-b border-slate-200">
                          {block.data.headers.map((h: string, colIdx: number) => (
                            <th key={colIdx} className="p-1 border border-slate-200">
                              <input
                                type="text"
                                value={h}
                                onChange={(e) => {
                                  const newHeaders = [...block.data.headers];
                                  newHeaders[colIdx] = e.target.value;
                                  updateBlock(block.id, { headers: newHeaders });
                                }}
                                className="w-full bg-transparent border-none text-center font-bold text-blue-600 focus:outline-none"
                              />
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {block.data.rows.map((row: string[], rowIdx: number) => (
                          <tr key={rowIdx} className="border-b border-slate-200">
                            {row.map((cell: string, cellIdx: number) => (
                              <td key={cellIdx} className="p-1 border border-slate-200">
                                <input
                                  type="text"
                                  value={cell}
                                  onChange={(e) => {
                                    const newRows = [...block.data.rows];
                                    newRows[rowIdx][cellIdx] = e.target.value;
                                    updateBlock(block.id, { rows: newRows });
                                  }}
                                  className="w-full bg-transparent border-none text-[9px] text-slate-800 text-center focus:outline-none"
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Grid Columns Renderer */}
                {block.type === "grid" && (
                  <div className="w-full h-full grid grid-cols-2 gap-4">
                    {block.data.items.map((item: any, idx: number) => (
                      <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-col gap-2">
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => {
                            const newItems = [...block.data.items];
                            newItems[idx].title = e.target.value;
                            updateBlock(block.id, { items: newItems });
                          }}
                          placeholder="Judul Poin..."
                          className="w-full bg-transparent border-none text-[10px] font-bold text-slate-900 focus:outline-none"
                        />
                        <textarea
                          value={item.content}
                          onChange={(e) => {
                            const newItems = [...block.data.items];
                            newItems[idx].content = e.target.value;
                            updateBlock(block.id, { items: newItems });
                          }}
                          placeholder="Isi penjelasan..."
                          className="w-full bg-transparent border-none text-[9px] text-slate-600 focus:outline-none resize-none flex-1"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Carousel Slider Mockup */}
                {block.type === "carousel" && (
                  <div className="w-full h-full flex flex-col justify-center">
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {(block.data.images || []).length === 0 ? (
                        <div className="w-full py-8 text-center text-slate-400 bg-slate-50 rounded-xl text-[9px] font-bold border border-dashed border-slate-200">
                          Slider Carousel Gambar Kosong
                        </div>
                      ) : (
                        block.data.images.map((img: string, idx: number) => (
                          <div key={idx} className="aspect-video w-28 rounded-lg overflow-hidden shrink-0 border border-slate-200">
                            <img src={img} alt="" className="w-full h-full object-cover" />
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* FAQ Accordion Mockup */}
                {block.type === "accordion" && (
                  <div className="w-full h-full overflow-y-auto no-scrollbar space-y-2">
                    {block.data.items.map((item: any, idx: number) => (
                      <div key={idx} className="border border-slate-200 rounded-xl bg-slate-50 p-2 text-left">
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => {
                            const newItems = [...block.data.items];
                            newItems[idx].title = e.target.value;
                            updateBlock(block.id, { items: newItems });
                          }}
                          placeholder="Pertanyaan FAQ..."
                          className="w-full bg-transparent border-none text-[9px] font-bold text-slate-800 focus:outline-none"
                        />
                        <textarea
                          value={item.content}
                          onChange={(e) => {
                            const newItems = [...block.data.items];
                            newItems[idx].content = e.target.value;
                            updateBlock(block.id, { items: newItems });
                          }}
                          placeholder="Jawaban FAQ..."
                          className="w-full bg-transparent border-none text-[8px] text-slate-500 focus:outline-none resize-none mt-1"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Split Banner Mockup */}
                {block.type === "split-banner" && (
                  <div className="w-full h-full flex items-center gap-4">
                    <div className="w-1/2 aspect-video bg-slate-100 rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center shrink-0">
                      {block.data.mediaUrl ? (
                        <img src={block.data.mediaUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-[8px] font-bold text-slate-400">Media Preview</div>
                      )}
                    </div>
                    <div className="w-1/2 text-left flex flex-col gap-1.5">
                      <input
                        type="text"
                        value={block.data.title}
                        onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                        placeholder="Judul Banner..."
                        className="w-full bg-transparent border-none text-[10px] font-black text-slate-900 focus:outline-none"
                      />
                      <textarea
                        value={block.data.content}
                        onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                        placeholder="Deskripsi banner..."
                        className="w-full bg-transparent border-none text-[9px] text-slate-500 focus:outline-none resize-none"
                      />
                    </div>
                  </div>
                )}
              </CanvasBlockWrapper>
            ))
          )}
        </div>
      </div>

      {/* Floating Right Sidebar Toggle Button */}
      <Tooltip label={rightSidebarOpen ? "Sembunyikan Toolbar" : "Tampilkan Toolbar"} side="left">
        <button
          type="button"
          onClick={() => setRightSidebarOpen(!rightSidebarOpen)}
          className={`fixed right-0 top-1/2 -translate-y-1/2 z-50 w-8 h-16 rounded-l-2xl bg-blue-600 hover:bg-blue-700 text-white border-l border-t border-b border-blue-500/30 flex items-center justify-center shadow-2xl transition-all duration-300 cursor-pointer ${
            rightSidebarOpen ? "mr-80" : "mr-0"
          }`}
          aria-label={rightSidebarOpen ? "Sembunyikan Toolbar" : "Tampilkan Toolbar"}
        >
          {rightSidebarOpen ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </Tooltip>

      {/* RIGHT SIDEBAR PANEL */}
      <aside 
        className={`fixed right-0 top-0 h-screen z-40 bg-[#050a18]/95 backdrop-blur-2xl border-l border-white/5 flex flex-col transition-all duration-300 overflow-y-auto no-scrollbar pt-24 ${
          rightSidebarOpen ? "w-80 px-6" : "w-0 p-0 overflow-hidden"
        }`}
      >
        {/* Harmonized Symmetrical Header */}
        <div className="flex items-center gap-3.5 px-1 pt-2 mb-6 pb-4 border-b border-white/5 shrink-0 animate-fade-in text-left">
          <div className="w-11 h-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-lg shadow-blue-500/30 transition-all shrink-0">
            <Layers size={20} />
          </div>
          <div className="flex flex-col justify-center pl-0.5">
            <h2 className="font-extrabold text-lg tracking-wider text-white uppercase leading-tight">
              INSERT ELEMENTS
            </h2>
            <span className="text-[9px] font-black text-blue-500/90 tracking-[0.25em] uppercase whitespace-nowrap leading-none mt-0.5">
              NO-CODE BLOCKS
            </span>
          </div>
        </div>

        {/* Major Tab Switchers: Elements vs Canva Uploads vs Contextual Properties */}
        <div className="grid grid-cols-3 gap-1 bg-slate-900/80 p-1 rounded-xl mb-6 border border-white/5 shrink-0 text-[9px] font-extrabold tracking-wider uppercase">
          <button
            type="button"
            onClick={() => setRightSidebarTab("insert")}
            className={`py-2 rounded-lg text-center cursor-pointer transition-all ${
              rightSidebarTab === "insert" 
                ? "bg-blue-600 text-white shadow-md shadow-blue-500/10" 
                : "text-slate-450 hover:text-slate-200"
            }`}
          >
            Insert
          </button>
          <button
            type="button"
            onClick={() => setRightSidebarTab("uploads")}
            className={`py-2 rounded-lg text-center cursor-pointer transition-all ${
              rightSidebarTab === "uploads" 
                ? "bg-blue-600 text-white shadow-md shadow-blue-500/10" 
                : "text-slate-450 hover:text-slate-200"
            }`}
          >
            Uploads
          </button>
          <button
            type="button"
            onClick={() => setRightSidebarTab("properties")}
            className={`py-2 rounded-lg text-center cursor-pointer transition-all ${
              rightSidebarTab === "properties" 
                ? "bg-blue-600 text-white shadow-md shadow-blue-500/10" 
                : "text-slate-450 hover:text-slate-200"
            }`}
          >
            Properti
          </button>
        </div>

        {/* Tab 1: INSERT ELEMENTS LIST */}
        {rightSidebarTab === "insert" && (
          <div className="flex-1 space-y-3 pb-8 text-left animate-fade-in">
            <button
              type="button"
              onClick={() => addBlock("text")}
              className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/5 text-left text-slate-300 hover:text-white hover:bg-blue-600 hover:border-blue-500/50 hover:shadow-lg transition-all duration-300 group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 group-hover:bg-white/20 flex items-center justify-center transition-all shrink-0">
                  <FileText size={16} className="text-blue-400 group-hover:text-white" />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider leading-none mb-1">Teks / Rich Text</p>
                  <span className="text-[9px] text-slate-500 group-hover:text-slate-200">Editor Paragraf WYSIWYG</span>
                </div>
              </div>
              <Plus size={14} className="text-slate-500 group-hover:text-white" />
            </button>

            <button
              type="button"
              onClick={() => addBlock("media")}
              className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/5 text-left text-slate-300 hover:text-white hover:bg-blue-600 hover:border-blue-500/50 hover:shadow-lg transition-all duration-300 group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 group-hover:bg-white/20 flex items-center justify-center transition-all shrink-0">
                  <ImageIcon size={16} className="text-blue-400 group-hover:text-white" />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider leading-none mb-1">Foto / Video</p>
                  <span className="text-[9px] text-slate-500 group-hover:text-slate-200">Media &amp; Embed URL</span>
                </div>
              </div>
              <Plus size={14} className="text-slate-500 group-hover:text-white" />
            </button>

            <button
              type="button"
              onClick={() => addBlock("grid")}
              className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/5 text-left text-slate-300 hover:text-white hover:bg-blue-600 hover:border-blue-500/50 hover:shadow-lg transition-all duration-300 group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 group-hover:bg-white/20 flex items-center justify-center transition-all shrink-0">
                  <Columns size={16} className="text-blue-400 group-hover:text-white" />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider leading-none mb-1">Grid Kolom</p>
                  <span className="text-[9px] text-slate-500 group-hover:text-slate-200">Susunan Multi-kolom</span>
                </div>
              </div>
              <Plus size={14} className="text-slate-500 group-hover:text-white" />
            </button>

            <button
              type="button"
              onClick={() => addBlock("split-banner")}
              className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/5 text-left text-slate-300 hover:text-white hover:bg-blue-600 hover:border-blue-500/50 hover:shadow-lg transition-all duration-300 group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 group-hover:bg-white/20 flex items-center justify-center transition-all shrink-0">
                  <AlignLeft size={16} className="text-blue-400 group-hover:text-white" />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider leading-none mb-1">Split Banner</p>
                  <span className="text-[9px] text-slate-500 group-hover:text-slate-200">Banner Teks &amp; Media</span>
                </div>
              </div>
              <Plus size={14} className="text-slate-500 group-hover:text-white" />
            </button>

            <button
              type="button"
              onClick={() => addBlock("table")}
              className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/5 text-left text-slate-300 hover:text-white hover:bg-blue-600 hover:border-blue-500/50 hover:shadow-lg transition-all duration-300 group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 group-hover:bg-white/20 flex items-center justify-center transition-all shrink-0">
                  <Table size={16} className="text-blue-400 group-hover:text-white" />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider leading-none mb-1">Tabel Data</p>
                  <span className="text-[9px] text-slate-500 group-hover:text-slate-200">Tabel Informasi Interaktif</span>
                </div>
              </div>
              <Plus size={14} className="text-slate-500 group-hover:text-white" />
            </button>

            <button
              type="button"
              onClick={() => addBlock("accordion")}
              className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/5 text-left text-slate-300 hover:text-white hover:bg-blue-600 hover:border-blue-500/50 hover:shadow-lg transition-all duration-300 group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 group-hover:bg-white/20 flex items-center justify-center transition-all shrink-0">
                  <ChevronDown size={16} className="text-blue-400 group-hover:text-white" />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider leading-none mb-1">Accordion (FAQ)</p>
                  <span className="text-[9px] text-slate-500 group-hover:text-slate-200">Daftar Lipat FAQ</span>
                </div>
              </div>
              <Plus size={14} className="text-slate-500 group-hover:text-white" />
            </button>

            <button
              type="button"
              onClick={() => addBlock("carousel")}
              className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/5 text-left text-slate-300 hover:text-white hover:bg-blue-600 hover:border-blue-500/50 hover:shadow-lg transition-all duration-300 group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 group-hover:bg-white/20 flex items-center justify-center transition-all shrink-0">
                  <Film size={16} className="text-blue-400 group-hover:text-white" />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider leading-none mb-1">Galeri Slider</p>
                  <span className="text-[9px] text-slate-500 group-hover:text-slate-200">Slider Carousel Gambar</span>
                </div>
              </div>
              <Plus size={14} className="text-slate-500 group-hover:text-white" />
            </button>

            <button
              type="button"
              onClick={() => addBlock("divider")}
              className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/5 text-left text-slate-300 hover:text-white hover:bg-blue-600 hover:border-blue-500/50 hover:shadow-lg transition-all duration-300 group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 group-hover:bg-white/20 flex items-center justify-center transition-all shrink-0">
                  <LinkIcon size={16} className="text-blue-400 group-hover:text-white" />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider leading-none mb-1">Divider Kustom</p>
                  <span className="text-[9px] text-slate-500 group-hover:text-slate-200">Garis Pembatas Layout</span>
                </div>
              </div>
              <Plus size={14} className="text-slate-500 group-hover:text-white" />
            </button>
          </div>
        )}

        {/* Tab 2: CANVA-STYLE MEDIA & FOLDER UPLOADS MANAGER */}
        {rightSidebarTab === "uploads" && (
          <div className="flex-1 flex flex-col text-left animate-fade-in overflow-y-auto no-scrollbar pb-8">
            {/* Search Input */}
            <div className="relative mb-4 shrink-0">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <Search size={14} />
              </span>
              <input
                type="text"
                value={mediaSearchQuery}
                onChange={(e) => setMediaSearchQuery(e.target.value)}
                placeholder="Cari kata kunci, tag, atau file..."
                className="w-full pl-9 pr-4 py-2 border border-white/5 bg-slate-900 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-blue-500/40"
              />
            </div>

            {/* Symmetrical Action Button Panel */}
            <div className="grid grid-cols-2 gap-2 mb-4 shrink-0">
              <ImageUpload
                value=""
                onChange={handleDirectUpload}
                label="Unggah file"
              />
              <button
                type="button"
                onClick={handleCreateFolder}
                className="flex items-center justify-center gap-1.5 py-3.5 border border-dashed border-white/10 hover:border-blue-500/50 hover:bg-blue-500/5 rounded-2xl text-[9px] font-black uppercase tracking-wider text-slate-400 hover:text-white transition-all cursor-pointer h-14"
              >
                <FolderPlus size={14} />
                <span>Buat folder</span>
              </button>
            </div>

            {/* internal tab navigations */}
            <div className="flex border-b border-white/5 mb-4 text-[10px] font-black tracking-wider uppercase justify-between shrink-0 select-none">
              {(["image", "video", "audio", "folder"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setUploadsSubTab(tab);
                    setActiveFolderFilter(null);
                  }}
                  className={`pb-2 capitalize cursor-pointer transition-all border-b-2 ${
                    uploadsSubTab === tab
                      ? "text-blue-400 border-blue-500 font-extrabold"
                      : "text-slate-450 border-transparent hover:text-slate-350"
                  }`}
                >
                  {tab === "image" ? "Gambar" : tab === "video" ? "Video" : tab === "audio" ? "Audio" : "Folder"}
                </button>
              ))}
            </div>

            {/* Breadcrumbs for folder navigation */}
            {uploadsSubTab !== "folder" && activeFolderFilter && (
              <div className="flex items-center justify-between mb-3 text-[10px] font-bold text-blue-400 bg-blue-500/5 border border-blue-500/10 p-2 rounded-xl shrink-0">
                <span className="truncate">Folder: {folders.find(f => f.id === activeFolderFilter)?.name}</span>
                <button
                  type="button"
                  onClick={() => setActiveFolderFilter(null)}
                  className="text-red-400 hover:underline cursor-pointer"
                >
                  Clear filter
                </button>
              </div>
            )}

            {/* Lists content */}
            <div className="flex-1 overflow-y-auto no-scrollbar pr-0.5">
              {uploadsSubTab === "folder" ? (
                /* Folders tab lists */
                <div className="grid grid-cols-2 gap-3">
                  {folders.map((folder) => {
                    const filesCount = mediaFiles.filter(f => f.folderId === folder.id).length;
                    return (
                      <div
                        key={folder.id}
                        onClick={() => {
                          setActiveFolderFilter(folder.id);
                          setUploadsSubTab("image"); // Switch to images inside folder
                        }}
                        className="p-3 bg-slate-900 border border-white/5 rounded-2xl hover:border-blue-500/30 hover:bg-slate-900/80 cursor-pointer flex flex-col items-center justify-center text-center transition-all group relative"
                      >
                        <Folder className="text-yellow-500 mb-2 group-hover:scale-110 transition-transform" size={28} />
                        <span className="text-[10px] font-bold text-slate-300 truncate w-full">{folder.name}</span>
                        <span className="text-[8px] text-slate-500 mt-1">{filesCount} files</span>
                        
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmModal({
                              isOpen: true,
                              title: "Hapus Folder Media?",
                              message: "Hapus folder ini? Seluruh file di dalamnya akan otomatis dipindahkan ke root media.",
                              onConfirm: () => {
                                setFolders(prev => prev.filter(f => f.id !== folder.id));
                                setMediaFiles(prev => prev.map(f => f.folderId === folder.id ? { ...f, folderId: "" } : f));
                                toast.success("Folder berhasil dihapus!");
                                setConfirmModal(null);
                              },
                            });
                          }}
                          className="absolute top-1.5 right-1.5 text-red-500 hover:text-red-400 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 size={10} />
                        </button>
                      </div>
                    );
                  })}
                  {folders.length === 0 && (
                    <div className="col-span-2 py-8 text-center text-slate-500 text-[10px]">Belum ada folder.</div>
                  )}
                </div>
              ) : (
                /* Media files grids depending on type filters */
                <div className="grid grid-cols-2 gap-3">
                  {filteredMediaFiles.map((file) => (
                    <div
                      key={file.id}
                      onClick={() => addBlock(file.type === "image" ? "media" : file.type === "video" ? "media" : "text", { url: file.url })}
                      className="group bg-slate-950 border border-white/5 hover:border-blue-500/40 rounded-2xl overflow-hidden aspect-video relative cursor-pointer shadow-md hover:scale-[1.02] transition-all flex items-center justify-center"
                    >
                      {file.type === "image" && (
                        <img src={file.url} alt={file.name} className="w-full h-full object-cover" />
                      )}
                      {file.type === "video" && (
                        <div className="flex flex-col items-center justify-center p-2 text-center text-slate-400">
                          <Video size={20} className="text-purple-400 mb-1" />
                          <span className="text-[7.5px] font-bold block truncate w-24">{file.name}</span>
                        </div>
                      )}
                      {file.type === "audio" && (
                        <div className="flex flex-col items-center justify-center p-2 text-center text-slate-400">
                          <Music size={20} className="text-emerald-400 mb-1" />
                          <span className="text-[7.5px] font-bold block truncate w-24">{file.name}</span>
                        </div>
                      )}
                      
                      {/* Hover action delete */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMediaFiles(prev => prev.filter(f => f.id !== file.id));
                          toast.success("File dihapus dari media library!");
                        }}
                        className="absolute top-1.5 right-1.5 p-1 bg-black/60 rounded text-red-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 size={10} />
                      </button>
                    </div>
                  ))}
                  {filteredMediaFiles.length === 0 && (
                    <div className="col-span-2 py-8 text-center text-slate-500 text-[10px]">
                      Aset tidak ditemukan.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: CONTEXTUAL PROPERTIES PANEL */}
        {rightSidebarTab === "properties" && (
          <div className="flex-1 space-y-5 pb-8 text-left animate-fade-in overflow-y-auto no-scrollbar">
            {selectedBlock ? (
              <div className="space-y-4">
                <div className="bg-slate-900/60 border border-white/5 p-4 rounded-2xl space-y-2">
                  <h4 className="text-white font-extrabold text-[10px] uppercase tracking-wider border-b border-white/5 pb-1">
                    Koordinat Posisi (Canvas Rnd)
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-slate-400 text-[9px] font-mono">
                    <div>
                      <span>X Pos: </span>
                      <span className="text-white font-bold">{selectedBlock.position?.x} px</span>
                    </div>
                    <div>
                      <span>Y Pos: </span>
                      <span className="text-white font-bold">{selectedBlock.position?.y} px</span>
                    </div>
                    <div>
                      <span>Lebar: </span>
                      <span className="text-white font-bold">{selectedBlock.position?.w} px</span>
                    </div>
                    <div>
                      <span>Tinggi: </span>
                      <span className="text-white font-bold">{selectedBlock.position?.h} px</span>
                    </div>
                  </div>
                </div>

                {/* Divider block properties */}
                {selectedBlock.type === "divider" && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1.5">Divider Style</label>
                      <AdminDropdown
                        value={selectedBlock.data.style || "line"}
                        onChange={(v) => updateBlock(selectedBlock.id, { style: v })}
                        size="compact"
                        className="h-11"
                        options={[
                          { value: "line", label: "Solid Line" },
                          { value: "dashed", label: "Dashed Line" },
                          { value: "double", label: "Double Line" },
                          { value: "dots", label: "Dotted Line" },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1.5">Color</label>
                      <div className="flex items-center gap-2">
                        <CustomColorPicker
                          value={selectedBlock.data.color || "#e2e8f0"}
                          onChange={(val) => updateBlock(selectedBlock.id, { color: val })}
                        />
                        <input
                          type="text"
                          value={selectedBlock.data.color || ""}
                          onChange={(e) => updateBlock(selectedBlock.id, { color: e.target.value })}
                          className="flex-1 h-11 bg-slate-900 border border-white/5 rounded-xl px-3 text-xs text-slate-350"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Media block properties */}
                {selectedBlock.type === "media" && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1.5">Media Type</label>
                      <AdminDropdown
                        value={selectedBlock.data.mediaType || "image"}
                        onChange={(v) => updateBlock(selectedBlock.id, { mediaType: v })}
                        size="compact"
                        className="h-11"
                        options={[
                          { value: "image", label: "Image" },
                          { value: "video", label: "YouTube / Video Link" },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1.5">Media URL</label>
                      <input
                        type="text"
                        value={selectedBlock.data.url || ""}
                        onChange={(e) => updateBlock(selectedBlock.id, { url: e.target.value })}
                        className="w-full h-11 bg-slate-900 border border-white/5 rounded-xl px-3 text-xs text-slate-350"
                      />
                    </div>
                    {selectedBlock.data.mediaType === "image" && (
                      <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1.5">Unggah Foto</label>
                        <ImageUpload
                          value=""
                          onChange={(url) => updateBlock(selectedBlock.id, { url })}
                          label="Upload Image"
                        />
                      </div>
                    )}
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1.5">Caption</label>
                      <input
                        type="text"
                        value={selectedBlock.data.caption || ""}
                        onChange={(e) => updateBlock(selectedBlock.id, { caption: e.target.value })}
                        className="w-full h-11 bg-slate-900 border border-white/5 rounded-xl px-3 text-xs text-slate-355"
                      />
                    </div>
                  </div>
                )}

                {/* Table Block properties */}
                {selectedBlock.type === "table" && (
                  <div className="space-y-3">
                    <div className="bg-slate-900 p-4 border border-white/5 rounded-2xl flex flex-col gap-2">
                      <span className="text-[9px] font-bold text-slate-450 uppercase block">Modify Table Dimension</span>
                      <div className="grid grid-cols-2 gap-2 text-[9px] font-extrabold tracking-wider uppercase text-slate-800">
                        <button
                          type="button"
                          onClick={() => {
                            const colsCount = selectedBlock.data.headers.length;
                            const nextRow = Array(colsCount).fill("Sel Baru");
                            updateBlock(selectedBlock.id, { rows: [...selectedBlock.data.rows, nextRow] });
                          }}
                          className="py-2 bg-slate-200 hover:bg-white rounded-lg transition-all text-center cursor-pointer"
                        >
                          + Row
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const newHeaders = [...selectedBlock.data.headers, `Kolom ${selectedBlock.data.headers.length + 1}`];
                            const newRows = selectedBlock.data.rows.map((row: string[]) => [...row, "Sel Baru"]);
                            updateBlock(selectedBlock.id, { headers: newHeaders, rows: newRows });
                          }}
                          className="py-2 bg-slate-200 hover:bg-white rounded-lg transition-all text-center cursor-pointer"
                        >
                          + Column
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (selectedBlock.data.rows.length > 1) {
                              updateBlock(selectedBlock.id, { rows: selectedBlock.data.rows.slice(0, -1) });
                            }
                          }}
                          className="py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-all text-center cursor-pointer"
                        >
                          - Row
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (selectedBlock.data.headers.length > 1) {
                              const newHeaders = selectedBlock.data.headers.slice(0, -1);
                              const newRows = selectedBlock.data.rows.map((row: string[]) => row.slice(0, -1));
                              updateBlock(selectedBlock.id, { headers: newHeaders, rows: newRows });
                            }
                          }}
                          className="py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-all text-center cursor-pointer"
                        >
                          - Column
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Grid Block properties */}
                {selectedBlock.type === "grid" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Kolom Grid</label>
                      <div className="flex gap-2 text-[9px] font-bold text-slate-650">
                        <button
                          type="button"
                          onClick={() => updateBlock(selectedBlock.id, { columns: 2 })}
                          className={`py-1 px-2.5 rounded cursor-pointer ${selectedBlock.data.columns === 2 ? 'bg-blue-600 text-white' : 'bg-slate-900 border border-white/10 text-slate-300'}`}
                        >
                          2 Columns
                        </button>
                        <button
                          type="button"
                          onClick={() => updateBlock(selectedBlock.id, { columns: 3 })}
                          className={`py-1 px-2.5 rounded cursor-pointer ${selectedBlock.data.columns === 3 ? 'bg-blue-600 text-white' : 'bg-slate-900 border border-white/10 text-slate-300'}`}
                        >
                          3 Columns
                        </button>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        updateBlock(selectedBlock.id, {
                          items: [...selectedBlock.data.items, { title: "Judul Poin Baru", content: "Isi poin baru..." }]
                        });
                      }}
                      className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer"
                    >
                      + Add Grid Item
                    </button>
                  </div>
                )}

                {/* Accordion Block properties */}
                {selectedBlock.type === "accordion" && (
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => {
                        updateBlock(selectedBlock.id, {
                          items: [...selectedBlock.data.items, { title: "FAQ Baru", content: "Isi penjelasan FAQ..." }]
                        });
                      }}
                      className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer"
                    >
                      + Add Accordion Item
                    </button>
                  </div>
                )}

                {/* Carousel properties */}
                {selectedBlock.type === "carousel" && (
                  <div className="space-y-3">
                    <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Aset Carousel</label>
                    <ImageUpload
                      value=""
                      onChange={(url) => {
                        if (url) {
                          updateBlock(selectedBlock.id, {
                            images: [...(selectedBlock.data.images || []), url]
                          });
                        }
                      }}
                      label="Upload Foto Slider"
                    />
                    
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/5">
                      {(selectedBlock.data.images || []).map((imgUrl: string, idx: number) => (
                        <div key={idx} className="relative aspect-video rounded-lg overflow-hidden border border-white/10 group">
                          <img src={imgUrl} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => {
                              updateBlock(selectedBlock.id, {
                                images: selectedBlock.data.images.filter((_: any, i: number) => i !== idx)
                              });
                            }}
                            className="absolute inset-0 bg-red-600/80 hover:bg-red-700 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Split Banner properties */}
                {selectedBlock.type === "split-banner" && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1.5">Banner Layout</label>
                      <AdminDropdown
                        value={selectedBlock.data.layout || "left"}
                        onChange={(v) => updateBlock(selectedBlock.id, { layout: v })}
                        size="compact"
                        className="h-11"
                        options={[
                          { value: "left", label: "Media Left / Text Right" },
                          { value: "right", label: "Media Right / Text Left" },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1.5">Media URL</label>
                      <input
                        type="text"
                        value={selectedBlock.data.mediaUrl || ""}
                        onChange={(e) => updateBlock(selectedBlock.id, { mediaUrl: e.target.value })}
                        className="w-full h-11 bg-slate-900 border border-white/5 rounded-xl px-3 text-xs text-slate-350"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1.5">Unggah Banner</label>
                      <ImageUpload
                        value=""
                        onChange={(mediaUrl) => updateBlock(selectedBlock.id, { mediaUrl })}
                        label="Upload Banner Media"
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-slate-500 text-center py-10 text-[10px]">
                Silakan pilih salah satu elemen di kanvas untuk mengonfigurasi propertinya.
              </div>
            )}
          </div>
        )}
      </aside>

      {/* Confirmation Modal widget */}
      <AdminConfirmModal
        isOpen={confirmModal?.isOpen || false}
        title={confirmModal?.title || ""}
        message={confirmModal?.message || ""}
        onConfirm={confirmModal?.onConfirm || (() => {})}
        onCancel={() => setConfirmModal(null)}
      />
    </div>
  );
}
