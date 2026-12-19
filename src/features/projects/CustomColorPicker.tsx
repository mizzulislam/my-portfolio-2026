import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { RotateCcw, X } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/src/lib/utils";

interface CustomColorPickerProps {
  value: string;
  onChange: (val: string) => void;
  onClear?: () => void;
  documentColors?: string[];
  variant?: "swatch" | "compact";
  ariaLabel?: string;
}

function hsvToRgb(h: number, s: number, v: number) {
  const sn = s / 100;
  const vn = v / 100;
  let r = 0, g = 0, b = 0;
  const i = Math.floor(h / 60) % 6;
  const f = h / 60 - Math.floor(h / 60);
  const p = vn * (1 - sn);
  const q = vn * (1 - f * sn);
  const t = vn * (1 - (1 - f) * sn);
  switch (i) {
    case 0: r = vn; g = t; b = p; break;
    case 1: r = q; g = vn; b = p; break;
    case 2: r = p; g = vn; b = t; break;
    case 3: r = p; g = q; b = vn; break;
    case 4: r = t; g = p; b = vn; break;
    case 5: r = vn; g = p; b = q; break;
  }
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
  };
}

function rgbToHsv(r: number, g: number, b: number) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : Math.round((d / max) * 100);
  const v = Math.round(max * 100);
  return { h, s, v };
}

function rgbToHex(r: number, g: number, b: number) {
  const hexR = Math.max(0, Math.min(255, r)).toString(16).padStart(2, "0");
  const hexG = Math.max(0, Math.min(255, g)).toString(16).padStart(2, "0");
  const hexB = Math.max(0, Math.min(255, b)).toString(16).padStart(2, "0");
  return `#${hexR}${hexG}${hexB}`;
}

function parseColor(colorStr: string) {
  let r = 255, g = 255, b = 255, a = 1.0;
  const trimmed = (colorStr || "").trim().toLowerCase();

  if (trimmed.startsWith("#")) {
    let hex = trimmed.substring(1);
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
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
      r = parseInt(match[1], 10);
      g = parseInt(match[2], 10);
      b = parseInt(match[3], 10);
      a = match[4] !== undefined ? parseFloat(match[4]) : 1.0;
    }
  }
  return { r, g, b, a };
}

const DEFAULT_PRESETS = [
  "#0f172a", "#1e293b", "#334155", "#64748b", "#f8fafc", "#ffffff",
  "#2563eb", "#3b82f6", "#06b6d4", "#10b981", "#7c3aed", "#f43f5e",
];

// Canva & Figma inspired portal color picker with 2D spectrum, hue/alpha sliders, editable Hex/opacity, and document swatches.
export function CustomColorPicker({
  value,
  onChange,
  onClear,
  documentColors = [],
  variant = "swatch",
  ariaLabel = "Pilih warna",
}: CustomColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const sbRef = useRef<HTMLDivElement>(null);
  const [hsv, setHsv] = useState({ h: 220, s: 80, v: 95, a: 1.0 });
  const [hexDraft, setHexDraft] = useState("#2563eb");
  const [pos, setPos] = useState<{ top: number; left: number; ready: boolean }>({ top: 0, left: 0, ready: false });

  useEffect(() => {
    const { r, g, b, a } = parseColor(value);
    const currentRgb = hsvToRgb(hsv.h, hsv.s, hsv.v);
    if (currentRgb.r !== r || currentRgb.g !== g || currentRgb.b !== b || hsv.a !== a) {
      const next = rgbToHsv(r, g, b);
      setHsv({ h: next.h, s: next.s, v: next.v, a });
      setHexDraft(rgbToHex(r, g, b));
    }
  }, [value]);

  const updatePopoverPosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    if (!triggerEl) return;
    const rect = triggerEl.getBoundingClientRect();
    const popW = 248;
    const popH = popoverRef.current?.offsetHeight || 360;
    const pad = 12;
    let left = rect.left;
    if (left + popW > window.innerWidth - pad) {
      left = Math.max(pad, rect.right - popW);
    }
    if (left < pad) left = pad;

    let top = rect.bottom + 8;
    if (top + popH > window.innerHeight - pad) {
      const above = rect.top - popH - 8;
      top = above >= pad ? above : Math.max(pad, window.innerHeight - popH - pad);
    }
    setPos({ top, left, ready: true });
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePopoverPosition();
    const raf = requestAnimationFrame(updatePopoverPosition);
    return () => cancelAnimationFrame(raf);
  }, [isOpen, updatePopoverPosition]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      setIsOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    window.addEventListener("resize", updatePopoverPosition);
    window.addEventListener("scroll", updatePopoverPosition, true);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
      window.removeEventListener("resize", updatePopoverPosition);
      window.removeEventListener("scroll", updatePopoverPosition, true);
    };
  }, [isOpen, updatePopoverPosition]);

  const commitColor = (next: typeof hsv) => {
    setHsv(next);
    const rgb = hsvToRgb(next.h, next.s, next.v);
    setHexDraft(rgbToHex(rgb.r, rgb.g, rgb.b));
    onChange(next.a === 1 ? rgbToHex(rgb.r, rgb.g, rgb.b) : `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${next.a})`);
  };

  const handleSBDrag = (clientX: number, clientY: number) => {
    if (!sbRef.current) return;
    const rect = sbRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, clientY - rect.top));
    const s = Math.round((x / rect.width) * 100);
    const v = Math.round((1 - y / rect.height) * 100);
    commitColor({ ...hsv, s, v });
  };

  const handleSBStart = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    const isTouch = "touches" in e;
    const startX = isTouch ? e.touches[0].clientX : e.clientX;
    const startY = isTouch ? e.touches[0].clientY : e.clientY;
    handleSBDrag(startX, startY);

    const onMove = (ev: MouseEvent | TouchEvent) => {
      const mTouch = "touches" in ev;
      const cx = mTouch ? (ev as TouchEvent).touches[0].clientX : (ev as MouseEvent).clientX;
      const cy = mTouch ? (ev as TouchEvent).touches[0].clientY : (ev as MouseEvent).clientY;
      handleSBDrag(cx, cy);
    };
    const onEnd = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onEnd);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onEnd);
    window.addEventListener("touchmove", onMove);
    window.addEventListener("touchend", onEnd);
  };

  const commitHexInput = (raw: string) => {
    const clean = raw.trim().startsWith("#") ? raw.trim() : `#${raw.trim()}`;
    if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(clean)) {
      const { r, g, b } = parseColor(clean);
      const nextHsv = rgbToHsv(r, g, b);
      commitColor({ ...hsv, h: nextHsv.h, s: nextHsv.s, v: nextHsv.v });
    } else {
      setHexDraft(rgbToHex(curR, curG, curB));
    }
  };

  const { r: curR, g: curG, b: curB } = hsvToRgb(hsv.h, hsv.s, hsv.v);
  const checkerBg = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8' viewBox='0 0 8 8'%3E%3Crect width='4' height='4' fill='%23475569'/%3E%3Crect x='4' y='4' width='4' height='4' fill='%23475569'/%3E%3Crect x='4' width='4' height='4' fill='%231e293b'/%3E%3Crect y='4' width='4' height='4' fill='%231e293b'/%3E%3C/svg%3E")`;
  const uniqueDocColors = [...new Set(documentColors.filter(Boolean))].slice(0, 6);

  return (
    <div className="relative inline-block text-left">
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((v) => !v)}
        className={cn(
          "relative flex shrink-0 cursor-pointer items-center justify-center overflow-hidden border border-border bg-field-bg shadow-xs transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-ring",
          variant === "compact" ? "size-7 rounded-lg" : "size-9 rounded-xl",
        )}
        style={{ backgroundImage: checkerBg }}
      >
        <span
          className="absolute inset-0.5 block rounded-[6px] border border-white/15"
          style={{ background: value || "transparent" }}
        />
      </button>

      {isOpen && typeof document !== "undefined" && createPortal(
        <motion.div
          ref={popoverRef}
          initial={{ opacity: 0, scale: 0.96, y: 4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.14 }}
          style={{ position: "fixed", top: pos.top, left: pos.left, visibility: pos.ready ? "visible" : "hidden" }}
          className="z-[9999] w-[248px] space-y-3 rounded-2xl border border-border bg-popover p-3.5 text-left text-popover-foreground shadow-2xl"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide">Warna</span>
            <div className="flex items-center gap-1">
              {onClear && (
                <button
                  type="button"
                  onClick={() => { onClear(); setIsOpen(false); }}
                  title="Reset ke bawaan"
                  className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <RotateCcw size={11} /> Reset
                </button>
              )}
              <button
                type="button"
                aria-label="Tutup pemilih warna"
                onClick={() => setIsOpen(false)}
                className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          <div
            ref={sbRef}
            onMouseDown={handleSBStart}
            onTouchStart={handleSBStart}
            className="relative h-32 w-full cursor-crosshair select-none overflow-hidden rounded-xl border border-border/60"
            style={{ backgroundColor: `hsl(${hsv.h}, 100%, 50%)` }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent" />
            <div
              className="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_4px_rgba(0,0,0,0.75)]"
              style={{ left: `${hsv.s}%`, top: `${100 - hsv.v}%` }}
            />
          </div>

          <div className="space-y-2.5">
            {/* Custom Hue Rainbow Scrub Rail */}
            <div
              role="slider"
              tabIndex={0}
              aria-label="Rona warna"
              aria-valuemin={0}
              aria-valuemax={360}
              aria-valuenow={Math.round(hsv.h)}
              onPointerDown={(e) => {
                const track = e.currentTarget;
                const updateHue = (clientX: number) => {
                  const rect = track.getBoundingClientRect();
                  const pct = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
                  commitColor({ ...hsv, h: Math.round(pct * 360) });
                };
                updateHue(e.clientX);
                const onMove = (mv: PointerEvent) => updateHue(mv.clientX);
                const onUp = () => {
                  window.removeEventListener("pointermove", onMove);
                  window.removeEventListener("pointerup", onUp);
                };
                window.addEventListener("pointermove", onMove);
                window.addEventListener("pointerup", onUp);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") commitColor({ ...hsv, h: Math.min(360, hsv.h + 5) });
                else if (e.key === "ArrowLeft") commitColor({ ...hsv, h: Math.max(0, hsv.h - 5) });
              }}
              className="relative h-3 w-full cursor-pointer rounded-full border border-white/15 touch-none select-none"
              style={{
                background: "linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)",
              }}
            >
              <div
                className="pointer-events-none absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_4px_rgba(0,0,0,0.75)]"
                style={{ left: `${(hsv.h / 360) * 100}%`, backgroundColor: `hsl(${hsv.h}, 100%, 50%)` }}
              />
            </div>

            {/* Custom Opacity Checker Scrub Rail */}
            <div
              role="slider"
              tabIndex={0}
              aria-label="Transparansi warna"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(hsv.a * 100)}
              onPointerDown={(e) => {
                const track = e.currentTarget;
                const updateAlpha = (clientX: number) => {
                  const rect = track.getBoundingClientRect();
                  const pct = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
                  commitColor({ ...hsv, a: Number(pct.toFixed(2)) });
                };
                updateAlpha(e.clientX);
                const onMove = (mv: PointerEvent) => updateAlpha(mv.clientX);
                const onUp = () => {
                  window.removeEventListener("pointermove", onMove);
                  window.removeEventListener("pointerup", onUp);
                };
                window.addEventListener("pointermove", onMove);
                window.addEventListener("pointerup", onUp);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") commitColor({ ...hsv, a: Math.min(1, Number((hsv.a + 0.05).toFixed(2))) });
                else if (e.key === "ArrowLeft") commitColor({ ...hsv, a: Math.max(0, Number((hsv.a - 0.05).toFixed(2))) });
              }}
              className="relative h-3 w-full cursor-pointer rounded-full border border-border/70 touch-none select-none"
              style={{ backgroundImage: checkerBg }}
            >
              <div
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{
                  background: `linear-gradient(to right, rgba(${curR}, ${curG}, ${curB}, 0), rgba(${curR}, ${curG}, ${curB}, 1))`,
                }}
              />
              <div
                className="pointer-events-none absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-background shadow-[0_0_4px_rgba(0,0,0,0.75)]"
                style={{ left: `${hsv.a * 100}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-[1fr_68px] gap-1.5">
            <label className="flex h-8 items-center gap-1 rounded-lg border border-border bg-field-bg px-2 text-xs focus-within:ring-1 focus-within:ring-ring tabular-nums">
              <span className="text-[10px] text-muted-foreground">HEX</span>
              <input
                type="text"
                aria-label="Kode Hex warna"
                value={hexDraft.toUpperCase()}
                onChange={(e) => setHexDraft(e.target.value)}
                onBlur={() => commitHexInput(hexDraft)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    commitHexInput(hexDraft);
                    e.currentTarget.blur();
                  }
                }}
                className="w-full min-w-0 bg-transparent text-right uppercase outline-none"
              />
            </label>
            <label className="flex h-8 items-center gap-0.5 rounded-lg border border-border bg-field-bg px-2 text-xs focus-within:ring-1 focus-within:ring-ring tabular-nums">
              <input
                type="number"
                min={0}
                max={100}
                aria-label="Opasitas persen"
                value={Math.round(hsv.a * 100)}
                onChange={(e) => commitColor({ ...hsv, a: Math.max(0, Math.min(1, Number(e.target.value) / 100)) })}
                className="w-full min-w-0 bg-transparent text-right outline-none"
              />
              <span className="text-[10px] text-muted-foreground">%</span>
            </label>
          </div>

          {uniqueDocColors.length > 0 && (
            <div className="space-y-1.5 border-t border-border/70 pt-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Warna di desain ini</p>
              <div className="flex flex-wrap gap-1.5">
                {uniqueDocColors.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Pakai warna ${swatch}`}
                    onClick={() => onChange(swatch)}
                    className="size-6 rounded-md border border-border/80 shadow-2xs transition-transform hover:scale-110"
                    style={{ background: swatch }}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5 border-t border-border/70 pt-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Palet cepat</p>
            <div className="grid grid-cols-6 gap-1.5">
              {DEFAULT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  aria-label={`Warna ${preset}`}
                  onClick={() => onChange(preset)}
                  className="size-6 rounded-md border border-border/80 shadow-2xs transition-transform hover:scale-110"
                  style={{ backgroundColor: preset }}
                />
              ))}
            </div>
          </div>
        </motion.div>,
        document.body,
      )}
    </div>
  );
}
