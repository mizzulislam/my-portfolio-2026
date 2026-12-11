import type React from "react";
import { Eye, EyeOff, GripVertical } from "lucide-react";
import { Tooltip } from "@/src/components/ui/Tooltip";
import type { BlockItem } from "./editorBlockTypes";

export function CanvasBlockWrapper({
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
