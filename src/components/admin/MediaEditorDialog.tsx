import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Clock, Crop, Move, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { compressImageToWebP } from "@/src/lib/imageCompressor";
import { useDialogFocus } from "../shared/useDialogFocus";
import { getSafeImageUrl, uploadMediaToSupabase } from "@/src/lib/imageHelper";
import {
  buildMediaPresentationUrl,
  parseMediaPresentation,
} from "@/src/lib/mediaFragments";
import { cn } from "@/src/lib/utils";

type AspectPresetKey = "free" | "16/9" | "4/3" | "1/1" | "3/4" | "2/3";

const ASPECT_PRESETS: Array<{ key: AspectPresetKey; label: string; ratio?: number }> = [
  { key: "free", label: "Bebas" },
  { key: "16/9", label: "16:9", ratio: 16 / 9 },
  { key: "4/3", label: "4:3", ratio: 4 / 3 },
  { key: "1/1", label: "1:1", ratio: 1 },
  { key: "3/4", label: "3:4", ratio: 3 / 4 },
  { key: "2/3", label: "2:3", ratio: 2 / 3 },
];

type CropRect = { x: number; y: number; w: number; h: number };
type HandleKind = "move" | "nw" | "ne" | "sw" | "se";

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const round1 = (n: number) => Math.round(n * 10) / 10;

function fitAspectRect(natW: number, natH: number, ratio?: number): CropRect {
  if (!ratio || natW <= 0 || natH <= 0) {
    return { x: 0, y: 0, w: 1, h: 1 };
  }
  const imageRatio = natW / natH;
  if (imageRatio > ratio) {
    const w = (ratio * natH) / natW;
    return { x: (1 - w) / 2, y: 0, w, h: 1 };
  }
  const h = natW / (ratio * natH);
  return { x: 0, y: (1 - h) / 2, w: 1, h };
}

export interface MediaEditorDialogProps {
  maxImageDimension?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: "image" | "video";
  /** URL when editing an already uploaded/linked media asset. */
  mediaUrl?: string;
  /** Newly selected local image file awaiting optional crop before upload. */
  pendingFile?: File | null;
  label?: string;
  onApplyUrl?: (nextUrl: string) => void;
  onConfirmFileUpload?: (fileToUpload: File) => void | Promise<void>;
}

export function MediaEditorDialog({
  maxImageDimension = 1600,
  open,
  onOpenChange,
  kind,
  mediaUrl = "",
  pendingFile = null,
  label = "Media",
  onApplyUrl,
  onConfirmFileUpload,
}: MediaEditorDialogProps) {
  const focus = useDialogFocus();
  const isNewFileCrop = kind === "image" && Boolean(pendingFile);
  const [imageTab, setImageTab] = useState<"pan" | "crop">(isNewFileCrop ? "crop" : "pan");
  const [objectUrl, setObjectUrl] = useState<string>("");
  const presentation = useMemo(() => parseMediaPresentation(mediaUrl), [mediaUrl]);

  // Image focal point / pan state
  const [posX, setPosX] = useState(50);
  const [posY, setPosY] = useState(50);
  const [zoom, setZoom] = useState(1);
  const [panAspect, setPanAspect] = useState<AspectPresetKey>("16/9");

  // Image crop box state
  const [aspectPreset, setAspectPreset] = useState<AspectPresetKey>("free");
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, w: 1, h: 1 });
  const [savingCrop, setSavingCrop] = useState(false);

  // Video duration / trim state
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoDuration, setVideoDuration] = useState(0);
  const [videoStart, setVideoStart] = useState(0);
  const [videoPlaySeconds, setVideoPlaySeconds] = useState(5);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    kind: HandleKind;
    startClientX: number;
    startClientY: number;
    startCrop: CropRect;
    stageW: number;
    stageH: number;
    lockedRatio?: number;
  } | null>(null);
  const panDragRef = useRef<{
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    w: number;
    h: number;
  } | null>(null);

  useEffect(() => {
    if (!open || !pendingFile) {
      setObjectUrl("");
      return;
    }
    const created = URL.createObjectURL(pendingFile);
    setObjectUrl(created);
    return () => URL.revokeObjectURL(created);
  }, [open, pendingFile]);

  useEffect(() => {
    if (!open) return;
    setImageTab(isNewFileCrop ? "crop" : "pan");
    setPosX(presentation.posX);
    setPosY(presentation.posY);
    setZoom(presentation.zoom);
    setAspectPreset("free");
    setCrop({ x: 0, y: 0, w: 1, h: 1 });
    setNaturalSize({ w: 0, h: 0 });
    setVideoDuration(0);
    setVideoStart(presentation.videoStart ?? 0);
    if (presentation.videoEnd !== undefined) {
      const start = presentation.videoStart ?? 0;
      setVideoPlaySeconds(round1(Math.max(0.5, presentation.videoEnd - start)));
    } else {
      setVideoPlaySeconds(5);
    }
  }, [open, isNewFileCrop, presentation]);

  const activeImageSrc = isNewFileCrop
    ? objectUrl
    : presentation.cleanUrl
      ? getSafeImageUrl(presentation.cleanUrl)
      : "";

  const activeVideoSrc = presentation.cleanUrl
    ? getSafeImageUrl(presentation.cleanUrl)
    : "";

  const activeAspectRatio = ASPECT_PRESETS.find((item) => item.key === aspectPreset)?.ratio;

  const selectCropPreset = (key: AspectPresetKey) => {
    setAspectPreset(key);
    const ratio = ASPECT_PRESETS.find((item) => item.key === key)?.ratio;
    setCrop(fitAspectRect(naturalSize.w || 16, naturalSize.h || 9, ratio));
  };

  // Dragging crop box / corners
  const startCropDrag = (kindHandle: HandleKind, event: React.PointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const lockedRatio =
      activeAspectRatio && naturalSize.w > 0 && naturalSize.h > 0
        ? (activeAspectRatio * naturalSize.h) / naturalSize.w
        : undefined;
    dragStateRef.current = {
      kind: kindHandle,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startCrop: { ...crop },
      stageW: Math.max(1, rect.width),
      stageH: Math.max(1, rect.height),
      lockedRatio,
    };
  };

  useEffect(() => {
    if (!open || kind !== "image") return;
    const handleMove = (event: PointerEvent) => {
      const drag = dragStateRef.current;
      if (drag) {
        const dx = (event.clientX - drag.startClientX) / drag.stageW;
        const dy = (event.clientY - drag.startClientY) / drag.stageH;
        const s = drag.startCrop;
        const minSpan = 0.1;

        if (drag.kind === "move") {
          setCrop({
            ...s,
            x: clamp(s.x + dx, 0, 1 - s.w),
            y: clamp(s.y + dy, 0, 1 - s.h),
          });
          return;
        }

        let nextX = s.x;
        let nextY = s.y;
        let nextW = s.w;
        let nextH = s.h;

        if (drag.kind === "se") {
          nextW = clamp(s.w + dx, minSpan, 1 - s.x);
          nextH = drag.lockedRatio ? nextW / drag.lockedRatio : clamp(s.h + dy, minSpan, 1 - s.y);
          if (drag.lockedRatio && s.y + nextH > 1) {
            nextH = 1 - s.y;
            nextW = nextH * drag.lockedRatio;
          }
        } else if (drag.kind === "sw") {
          const right = s.x + s.w;
          nextW = clamp(s.w - dx, minSpan, right);
          nextX = right - nextW;
          nextH = drag.lockedRatio ? nextW / drag.lockedRatio : clamp(s.h + dy, minSpan, 1 - s.y);
          if (drag.lockedRatio && s.y + nextH > 1) {
            nextH = 1 - s.y;
            nextW = nextH * drag.lockedRatio;
            nextX = right - nextW;
          }
        } else if (drag.kind === "ne") {
          const bottom = s.y + s.h;
          nextW = clamp(s.w + dx, minSpan, 1 - s.x);
          nextH = drag.lockedRatio ? nextW / drag.lockedRatio : clamp(s.h - dy, minSpan, bottom);
          if (drag.lockedRatio && nextH > bottom) {
            nextH = bottom;
            nextW = nextH * drag.lockedRatio;
          }
          nextY = bottom - nextH;
        } else if (drag.kind === "nw") {
          const right = s.x + s.w;
          const bottom = s.y + s.h;
          nextW = clamp(s.w - dx, minSpan, right);
          nextH = drag.lockedRatio ? nextW / drag.lockedRatio : clamp(s.h - dy, minSpan, bottom);
          if (drag.lockedRatio && nextH > bottom) {
            nextH = bottom;
            nextW = nextH * drag.lockedRatio;
          }
          nextX = right - nextW;
          nextY = bottom - nextH;
        }

        if (nextW >= minSpan && nextH >= minSpan) {
          setCrop({ x: nextX, y: nextY, w: nextW, h: nextH });
        }
        return;
      }

      const panDrag = panDragRef.current;
      if (panDrag) {
        const dx = ((event.clientX - panDrag.startClientX) / panDrag.w) * 100;
        const dy = ((event.clientY - panDrag.startClientY) / panDrag.h) * 100;
        setPosX(round1(clamp(panDrag.startX - dx, 0, 100)));
        setPosY(round1(clamp(panDrag.startY - dy, 0, 100)));
      }
    };

    const handleUp = () => {
      dragStateRef.current = null;
      panDragRef.current = null;
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
  }, [open, kind]);

  const effectiveVideoEnd = videoDuration > 0
    ? round1(Math.min(videoDuration, videoStart + videoPlaySeconds))
    : round1(videoStart + videoPlaySeconds);

  // Keep live video preview looping tightly within [videoStart, effectiveVideoEnd]
  useEffect(() => {
    const video = videoRef.current;
    if (!open || kind !== "video" || !video) return;

    const handleLoop = () => {
      const limit = videoDuration > 0 ? Math.min(videoDuration, videoStart + videoPlaySeconds) : Infinity;
      if (video.currentTime < videoStart - 0.08) {
        video.currentTime = videoStart;
      } else if (Number.isFinite(limit) && video.currentTime >= limit - 0.04) {
        video.currentTime = videoStart;
        if (video.paused) void video.play().catch(() => {});
      }
    };

    if (video.readyState >= 1) {
      handleLoop();
    }
    const timer = window.setInterval(handleLoop, 100);
    return () => window.clearInterval(timer);
  }, [open, kind, videoStart, videoPlaySeconds, videoDuration]);

  const handleSavePanPosition = () => {
    if (!mediaUrl || !onApplyUrl) return;
    const nextUrl = buildMediaPresentationUrl(mediaUrl, { posX, posY, zoom });
    onApplyUrl(nextUrl);
    onOpenChange(false);
    toast.success("Posisi & tampilan media diperbarui.");
  };

  const handleResetPan = () => {
    setPosX(50);
    setPosY(50);
    setZoom(1);
  };

  const exportCroppedWebP = async (): Promise<File> => {
    const sourceUrl = activeImageSrc;
    if (!sourceUrl) throw new Error("Gambar tidak tersedia untuk di-crop.");

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      if (!isNewFileCrop && !sourceUrl.startsWith("blob:") && !sourceUrl.startsWith("data:")) {
        el.crossOrigin = "anonymous";
      }
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gambar gagal dimuat (CORS atau URL tidak dapat dibaca canvas)."));
      el.src = sourceUrl;
    });

    const natW = img.naturalWidth || naturalSize.w;
    const natH = img.naturalHeight || naturalSize.h;
    const sx = Math.max(0, Math.round(crop.x * natW));
    const sy = Math.max(0, Math.round(crop.y * natH));
    const sw = Math.max(1, Math.round(crop.w * natW));
    const sh = Math.max(1, Math.round(crop.h * natH));

    const scale = Math.min(1, maxImageDimension / Math.max(sw, sh));
    const outW = Math.max(1, Math.round(sw * scale));
    const outH = Math.max(1, Math.round(sh * scale));

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context tidak tersedia.");
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

    const blob = await new Promise<Blob>((resolve, reject) => {
      try {
        canvas.toBlob(
          (result) => (result ? resolve(result) : reject(new Error("Gagal mengekspor hasil crop."))),
          "image/webp",
          0.86,
        );
      } catch {
        reject(new Error("Sumber gambar memblokir export crop. Gunakan tab Geser Posisi atau unggah file lokal."));
      }
    });

    const baseName = pendingFile
      ? pendingFile.name.replace(/\.[^/.]+$/, "")
      : `cropped-${Date.now()}`;
    return new File([blob], `${baseName}.webp`, { type: "image/webp", lastModified: Date.now() });
  };

  const handleConfirmCrop = async () => {
    setSavingCrop(true);
    try {
      const fullUnedited =
        crop.x < 0.004 && crop.y < 0.004 && crop.w > 0.992 && crop.h > 0.992;

      if (isNewFileCrop && pendingFile && onConfirmFileUpload) {
        const fileToUpload = fullUnedited ? pendingFile : await exportCroppedWebP();
        onOpenChange(false);
        await onConfirmFileUpload(fileToUpload);
        return;
      }

      if (onApplyUrl) {
        const croppedFile = await exportCroppedWebP();
        const compressed = await compressImageToWebP(croppedFile, {
          maxWidth: maxImageDimension,
          maxHeight: maxImageDimension,
          quality: 0.84,
        });
        const uploadedUrl = await uploadMediaToSupabase(compressed.file, { allowVideo: false });
        const nextUrl = buildMediaPresentationUrl(uploadedUrl, { clearPosition: true });
        onApplyUrl(nextUrl);
        onOpenChange(false);
        toast.success("Gambar berhasil di-crop dan disimpan!");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal melakukan crop gambar.");
    } finally {
      setSavingCrop(false);
    }
  };

  const handleSaveVideoSettings = () => {
    if (!mediaUrl || !onApplyUrl) return;
    const isFull =
      videoDuration > 0 &&
      videoStart <= 0.05 &&
      effectiveVideoEnd >= videoDuration - 0.1;

    const nextUrl = buildMediaPresentationUrl(mediaUrl, {
      ...(isFull
        ? { clearTrim: true }
        : {
            videoStart: round1(videoStart),
            videoEnd: round1(Math.max(videoStart + 0.5, effectiveVideoEnd)),
          }),
      posX,
      posY,
      zoom,
    });
    onApplyUrl(nextUrl);
    onOpenChange(false);
    toast.success("Durasi & posisi video berhasil disimpan.");
  };

  const handleResetVideo = () => {
    setVideoStart(0);
    setVideoPlaySeconds(videoDuration > 0 ? round1(videoDuration) : 5);
    setPosX(50);
    setPosY(50);
    setZoom(1);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
    }
  };

  const previewAspectClass =
    panAspect === "1/1"
      ? "aspect-square max-h-60 mx-auto"
      : panAspect === "3/4"
        ? "aspect-[3/4] max-h-60 mx-auto"
        : panAspect === "2/3"
          ? "aspect-[2/3] max-h-60 mx-auto"
          : panAspect === "4/3"
            ? "aspect-[4/3] max-h-60 mx-auto"
            : "aspect-video max-h-60 mx-auto";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent {...focus} className="max-w-2xl max-h-[92dvh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
            {kind === "video" ? <Clock className="size-4 text-primary" /> : <Crop className="size-4 text-primary" />}
            <span>
              {kind === "video"
                ? `Atur Durasi & Posisi Video — ${label}`
                : `Crop & Geser Gambar — ${label}`}
            </span>
          </DialogTitle>
          <DialogDescription>
            {kind === "video"
              ? "Tentukan detik mulai dan berapa detik video diputar berulang di portofolio."
              : "Sesuaikan area potong gambar atau geser titik fokus agar tampil pas di bingkai portofolio."}
          </DialogDescription>
        </DialogHeader>

        {kind === "image" ? (
          <div className="space-y-4">
            {!isNewFileCrop && (
              <div className="inline-flex rounded-xl border border-border bg-muted/40 p-1">
                <button
                  type="button"
                  onClick={() => setImageTab("pan")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                    imageTab === "pan"
                      ? "bg-background text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Move className="size-3.5" />
                  Geser & Zoom
                </button>
                <button
                  type="button"
                  onClick={() => setImageTab("crop")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                    imageTab === "crop"
                      ? "bg-background text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Crop className="size-3.5" />
                  Crop Permanen
                </button>
              </div>
            )}

            {imageTab === "pan" && !isNewFileCrop ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">Seret langsung pada foto atau atur slider untuk menggeser titik fokus.</span>
                  <div className="flex flex-wrap gap-1">
                    {ASPECT_PRESETS.filter((item) => item.key !== "free").map((preset) => (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => setPanAspect(preset.key)}
                        className={cn(
                          "rounded-md border px-2 py-0.5 text-[11px] font-medium cursor-pointer",
                          panAspect === preset.key
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  className={cn(
                    "relative w-full overflow-hidden rounded-xl border border-border bg-black/90 cursor-grab active:cursor-grabbing select-none touch-none",
                    previewAspectClass,
                  )}
                  onPointerDown={(event) => {
                    const rect = event.currentTarget.getBoundingClientRect();
                    panDragRef.current = {
                      startClientX: event.clientX,
                      startClientY: event.clientY,
                      startX: posX,
                      startY: posY,
                      w: Math.max(1, rect.width),
                      h: Math.max(1, rect.height),
                    };
                  }}
                >
                  {activeImageSrc ? (
                    <img
                      src={activeImageSrc}
                      alt="Pratinjau posisi fokus"
                      draggable={false}
                      style={{
                        objectPosition: `${posX}% ${posY}%`,
                        transformOrigin: `${posX}% ${posY}%`,
                        transform: zoom > 1.005 ? `scale(${zoom})` : undefined,
                      }}
                      className="size-full object-cover pointer-events-none"
                    />
                  ) : null}
                  <div
                    aria-hidden="true"
                    style={{ left: `${posX}%`, top: `${posY}%` }}
                    className="pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary/70 shadow-md"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="grid gap-1 text-xs font-medium">
                    <span>Horizontal ({posX}%)</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={posX}
                      onChange={(e) => setPosX(Number(e.target.value))}
                      className="accent-primary"
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium">
                    <span>Vertikal ({posY}%)</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={posY}
                      onChange={(e) => setPosY(Number(e.target.value))}
                      className="accent-primary"
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium">
                    <span>Zoom ({zoom.toFixed(2)}×)</span>
                    <input
                      type="range"
                      min={1}
                      max={2.5}
                      step={0.05}
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.target.value))}
                      className="accent-primary"
                    />
                  </label>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {ASPECT_PRESETS.map((preset) => (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => selectCropPreset(preset.key)}
                        className={cn(
                          "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                          aspectPreset === preset.key
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  {naturalSize.w > 0 && (
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {Math.round(crop.w * naturalSize.w)} × {Math.round(crop.h * naturalSize.h)} px
                    </span>
                  )}
                </div>

                <div className="grid place-items-center overflow-hidden rounded-xl border border-border bg-neutral-950 p-3">
                  <div ref={stageRef} className="relative inline-block max-h-[42dvh] select-none touch-none">
                    {activeImageSrc ? (
                      <img
                        src={activeImageSrc}
                        alt="Pratinjau area crop"
                        draggable={false}
                        onLoad={(e) => {
                          const natW = e.currentTarget.naturalWidth;
                          const natH = e.currentTarget.naturalHeight;
                          setNaturalSize({ w: natW, h: natH });
                          const ratio = ASPECT_PRESETS.find((item) => item.key === aspectPreset)?.ratio;
                          setCrop(fitAspectRect(natW, natH, ratio));
                        }}
                        className="block max-h-[40dvh] max-w-full object-contain pointer-events-none"
                      />
                    ) : null}
                    <div
                      role="presentation"
                      onPointerDown={(e) => startCropDrag("move", e)}
                      style={{
                        left: `${crop.x * 100}%`,
                        top: `${crop.y * 100}%`,
                        width: `${crop.w * 100}%`,
                        height: `${crop.h * 100}%`,
                        boxShadow: "0 0 0 9999px rgba(2, 6, 23, 0.58)",
                      }}
                      className="absolute border-2 border-white cursor-move"
                    >
                      <div className="pointer-events-none absolute inset-x-0 top-1/3 border-t border-white/30" />
                      <div className="pointer-events-none absolute inset-x-0 top-2/3 border-t border-white/30" />
                      <div className="pointer-events-none absolute inset-y-0 left-1/3 border-l border-white/30" />
                      <div className="pointer-events-none absolute inset-y-0 left-2/3 border-l border-white/30" />

                      {(["nw", "ne", "sw", "se"] as const).map((corner) => (
                        <button
                          key={corner}
                          type="button"
                          aria-label={`Ubah ukuran crop sudut ${corner}`}
                          onPointerDown={(e) => startCropDrag(corner, e)}
                          className={cn(
                            "absolute size-3.5 rounded-full border-2 border-white bg-primary shadow-sm",
                            corner === "nw" && "-top-2 -left-2 cursor-nwse-resize",
                            corner === "ne" && "-top-2 -right-2 cursor-nesw-resize",
                            corner === "sw" && "-bottom-2 -left-2 cursor-nesw-resize",
                            corner === "se" && "-bottom-2 -right-2 cursor-nwse-resize",
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative aspect-video max-h-60 mx-auto w-full overflow-hidden rounded-xl border border-border bg-black">
              {activeVideoSrc ? (
                <video
                  ref={videoRef}
                  src={activeVideoSrc}
                  controls
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="metadata"
                  onLoadedMetadata={(e) => {
                    const dur = e.currentTarget.duration;
                    if (Number.isFinite(dur) && dur > 0) {
                      const roundedDur = round1(dur);
                      setVideoDuration(roundedDur);
                      if (presentation.videoEnd !== undefined) {
                        const s = clamp(presentation.videoStart ?? 0, 0, Math.max(0, roundedDur - 0.5));
                        const len = clamp(presentation.videoEnd - s, 0.5, roundedDur - s);
                        setVideoStart(round1(s));
                        setVideoPlaySeconds(round1(len));
                      } else {
                        setVideoStart(0);
                        setVideoPlaySeconds(roundedDur);
                      }
                      e.currentTarget.currentTime = clamp(presentation.videoStart ?? 0, 0, roundedDur);
                    }
                  }}
                  style={{
                    objectPosition: `${posX}% ${posY}%`,
                    transformOrigin: `${posX}% ${posY}%`,
                    transform: zoom > 1.005 ? `scale(${zoom})` : undefined,
                  }}
                  className="size-full object-cover"
                />
              ) : null}
            </div>

            <div className="rounded-xl border border-border bg-muted/30 p-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                  <Play className="size-3.5 text-primary" />
                  Rentang Putar: {videoStart.toFixed(1)} dtk – {effectiveVideoEnd.toFixed(1)} dtk ({Math.max(0.5, effectiveVideoEnd - videoStart).toFixed(1)} detik)
                </span>
                {videoDuration > 0 && (
                  <span className="font-mono text-[11px] text-muted-foreground">
                    Durasi asli: {videoDuration.toFixed(1)} detik
                  </span>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-xs font-medium">
                  <span>Mulai dari detik ke-</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, round1((videoDuration || 60) - 0.5))}
                      step={0.1}
                      value={videoStart}
                      onChange={(e) => {
                        const nextStart = Number(e.target.value);
                        setVideoStart(nextStart);
                        if (videoDuration > 0) {
                          setVideoPlaySeconds((cur) => round1(clamp(cur, 0.5, Math.max(0.5, videoDuration - nextStart))));
                        }
                        if (videoRef.current) videoRef.current.currentTime = nextStart;
                      }}
                      className="flex-1 accent-primary"
                    />
                    <Input
                      type="number"
                      min={0}
                      max={Math.max(0, round1((videoDuration || 600) - 0.5))}
                      step={0.5}
                      value={videoStart}
                      onChange={(e) => {
                        const v = e.target.valueAsNumber;
                        if (Number.isFinite(v) && v >= 0) {
                          const clampedStart = videoDuration > 0 ? clamp(v, 0, Math.max(0, videoDuration - 0.5)) : v;
                          setVideoStart(round1(clampedStart));
                          if (videoRef.current) videoRef.current.currentTime = clampedStart;
                        }
                      }}
                      className="h-8 w-20 text-xs tabular-nums"
                    />
                  </div>
                </label>

                <label className="grid gap-1.5 text-xs font-medium">
                  <span>Berjalan selama (detik)</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0.5}
                      max={Math.max(0.5, round1((videoDuration || 60) - videoStart))}
                      step={0.5}
                      value={videoPlaySeconds}
                      onChange={(e) => setVideoPlaySeconds(Number(e.target.value))}
                      className="flex-1 accent-primary"
                    />
                    <Input
                      type="number"
                      min={0.5}
                      max={Math.max(0.5, round1((videoDuration || 600) - videoStart))}
                      step={0.5}
                      value={videoPlaySeconds}
                      onChange={(e) => {
                        const v = e.target.valueAsNumber;
                        if (Number.isFinite(v) && v >= 0.5) {
                          const maxLen = videoDuration > 0 ? Math.max(0.5, videoDuration - videoStart) : 600;
                          setVideoPlaySeconds(round1(clamp(v, 0.5, maxLen)));
                        }
                      }}
                      className="h-8 w-20 text-xs tabular-nums"
                    />
                  </div>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-muted-foreground mr-1">Cepat:</span>
                {[3, 5, 8, 10].map((sec) => {
                  const maxAvail = videoDuration > 0 ? Math.max(0.5, videoDuration - videoStart) : sec;
                  const targetSec = round1(Math.min(sec, maxAvail));
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setVideoPlaySeconds(targetSec)}
                      className={cn(
                        "rounded-md border px-2 py-0.5 text-[11px] font-medium cursor-pointer",
                        Math.abs(videoPlaySeconds - targetSec) < 0.1
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-background text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {sec} detik
                    </button>
                  );
                })}
                {videoDuration > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setVideoStart(0);
                      setVideoPlaySeconds(videoDuration);
                    }}
                    className="rounded-md border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    Penuh ({videoDuration.toFixed(1)}s)
                  </button>
                )}
              </div>

              <div className="grid gap-3 border-t border-border/70 pt-3 sm:grid-cols-3">
                <label className="grid gap-1 text-xs font-medium">
                  <span>Geser Horizontal ({posX}%)</span>
                  <input type="range" min={0} max={100} step={1} value={posX} onChange={(e) => setPosX(Number(e.target.value))} className="accent-primary" />
                </label>
                <label className="grid gap-1 text-xs font-medium">
                  <span>Geser Vertikal ({posY}%)</span>
                  <input type="range" min={0} max={100} step={1} value={posY} onChange={(e) => setPosY(Number(e.target.value))} className="accent-primary" />
                </label>
                <label className="grid gap-1 text-xs font-medium">
                  <span>Zoom Frame ({zoom.toFixed(2)}×)</span>
                  <input type="range" min={1} max={2.5} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="accent-primary" />
                </label>
              </div>
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:justify-between">
          {kind === "image" && imageTab === "pan" && !isNewFileCrop ? (
            <>
              <Button type="button" variant="outline" size="sm" onClick={handleResetPan}>
                <RotateCcw className="size-3.5" /> Reset Posisi
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                  Batal
                </Button>
                <Button type="button" size="sm" onClick={handleSavePanPosition}>
                  <Check className="size-3.5" /> Simpan Posisi
                </Button>
              </div>
            </>
          ) : kind === "image" ? (
            <>
              <Button type="button" variant="outline" size="sm" onClick={() => selectCropPreset("free")} disabled={savingCrop}>
                <RotateCcw className="size-3.5" /> Reset Crop
              </Button>
              <div className="flex flex-wrap justify-end gap-2">
                {isNewFileCrop && pendingFile && onConfirmFileUpload ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={savingCrop}
                    onClick={async () => {
                      onOpenChange(false);
                      await onConfirmFileUpload(pendingFile);
                    }}
                  >
                    Unggah Asli Tanpa Crop
                  </Button>
                ) : (
                  <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)} disabled={savingCrop}>
                    Batal
                  </Button>
                )}
                <Button type="button" size="sm" onClick={handleConfirmCrop} loading={savingCrop}>
                  <Check className="size-3.5" /> {isNewFileCrop ? "Crop & Unggah" : "Simpan Hasil Crop"}
                </Button>
              </div>
            </>
          ) : (
            <>
              <Button type="button" variant="outline" size="sm" onClick={handleResetVideo}>
                <RotateCcw className="size-3.5" /> Reset Penuh
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                  Batal
                </Button>
                <Button type="button" size="sm" onClick={handleSaveVideoSettings}>
                  <Check className="size-3.5" /> Simpan Video
                </Button>
              </div>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
