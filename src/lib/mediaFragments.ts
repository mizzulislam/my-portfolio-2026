import type { CSSProperties } from "react";

export interface MediaPresentation {
  /** Base URL without managed crop/position/trim hash keys. */
  cleanUrl: string;
  /** Horizontal focal point percentage (0..100). */
  posX: number;
  /** Vertical focal point percentage (0..100). */
  posY: number;
  hasPosition: boolean;
  /** Non-destructive zoom factor (1..3). */
  zoom: number;
  hasZoom: boolean;
  /** Optional playback start time in seconds for video URLs. */
  videoStart?: number;
  /** Optional playback end time in seconds for video URLs. */
  videoEnd?: number;
  hasTrim: boolean;
  objectPosition?: string;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const roundCoord = (value: number) => Math.round(value * 10) / 10;
const roundSeconds = (value: number) => Math.round(value * 100) / 100;

export function splitMediaUrlHash(raw?: string | null): {
  baseUrl: string;
  managed: { pos?: string; zoom?: string; t?: string };
  otherTokens: string[];
} {
  if (typeof raw !== "string") {
    return { baseUrl: "", managed: {}, otherTokens: [] };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { baseUrl: "", managed: {}, otherTokens: [] };
  }
  const hashIndex = trimmed.indexOf("#");
  if (hashIndex < 0) {
    return { baseUrl: trimmed, managed: {}, otherTokens: [] };
  }
  const baseUrl = trimmed.slice(0, hashIndex);
  const fragment = trimmed.slice(hashIndex + 1);
  if (!fragment) {
    return { baseUrl, managed: {}, otherTokens: [] };
  }
  const managed: { pos?: string; zoom?: string; t?: string } = {};
  const otherTokens: string[] = [];
  for (const token of fragment.split("&")) {
    if (!token) continue;
    const eqIdx = token.indexOf("=");
    if (eqIdx > 0) {
      const key = token.slice(0, eqIdx).trim().toLowerCase();
      const val = token.slice(eqIdx + 1).trim();
      if (key === "pos" || key === "zoom" || key === "t") {
        managed[key] = val;
        continue;
      }
    }
    otherTokens.push(token);
  }
  return { baseUrl, managed, otherTokens };
}

export function parseMediaPresentation(raw?: string | null): MediaPresentation {
  const { baseUrl, managed, otherTokens } = splitMediaUrlHash(raw);
  const cleanUrl = otherTokens.length > 0 ? `${baseUrl}#${otherTokens.join("&")}` : baseUrl;

  let posX = 50;
  let posY = 50;
  let hasPosition = false;
  if (managed.pos) {
    const [rawX, rawY] = managed.pos.split(",").map(Number);
    if (Number.isFinite(rawX) && Number.isFinite(rawY)) {
      posX = roundCoord(clamp(rawX, 0, 100));
      posY = roundCoord(clamp(rawY, 0, 100));
      hasPosition = true;
    }
  }

  let zoom = 1;
  let hasZoom = false;
  if (managed.zoom) {
    const parsedZoom = Number(managed.zoom);
    if (Number.isFinite(parsedZoom) && parsedZoom > 1.005) {
      zoom = roundSeconds(clamp(parsedZoom, 1, 3));
      hasZoom = true;
    }
  }

  let videoStart: number | undefined;
  let videoEnd: number | undefined;
  if (managed.t) {
    const parts = managed.t.split(",");
    const start = parts[0] !== "" ? Number(parts[0]) : 0;
    if (Number.isFinite(start) && start >= 0) {
      videoStart = roundSeconds(start);
    }
    if (parts.length > 1 && parts[1] !== "") {
      const end = Number(parts[1]);
      if (Number.isFinite(end) && end > (videoStart ?? 0) + 0.05) {
        videoEnd = roundSeconds(end);
      }
    }
  }

  const hasTrim = videoStart !== undefined || videoEnd !== undefined;

  return {
    cleanUrl,
    posX,
    posY,
    hasPosition,
    zoom,
    hasZoom,
    videoStart,
    videoEnd,
    hasTrim,
    objectPosition: hasPosition ? `${posX}% ${posY}%` : undefined,
  };
}

export interface MediaPresentationPatch {
  posX?: number;
  posY?: number;
  zoom?: number;
  videoStart?: number;
  videoEnd?: number;
  clearPosition?: boolean;
  clearTrim?: boolean;
}

export function buildMediaPresentationUrl(
  rawUrl: string,
  patch: MediaPresentationPatch,
): string {
  const current = parseMediaPresentation(rawUrl);
  const { baseUrl, otherTokens } = splitMediaUrlHash(rawUrl);
  if (!baseUrl) return "";

  let nextPosX = patch.clearPosition
    ? 50
    : patch.posX !== undefined
      ? roundCoord(clamp(patch.posX, 0, 100))
      : current.posX;
  let nextPosY = patch.clearPosition
    ? 50
    : patch.posY !== undefined
      ? roundCoord(clamp(patch.posY, 0, 100))
      : current.posY;
  let nextZoom = patch.clearPosition
    ? 1
    : patch.zoom !== undefined
      ? roundSeconds(clamp(patch.zoom, 1, 3))
      : current.zoom;

  const keepPos =
    !patch.clearPosition &&
    (patch.posX !== undefined || patch.posY !== undefined || current.hasPosition) &&
    (Math.abs(nextPosX - 50) >= 0.5 || Math.abs(nextPosY - 50) >= 0.5 || nextZoom > 1.005);
  const keepZoom = !patch.clearPosition && nextZoom > 1.005;

  let nextStart = patch.clearTrim
    ? undefined
    : patch.videoStart !== undefined
      ? roundSeconds(Math.max(0, patch.videoStart))
      : current.videoStart;
  let nextEnd = patch.clearTrim
    ? undefined
    : patch.videoEnd !== undefined
      ? roundSeconds(Math.max(0, patch.videoEnd))
      : current.videoEnd;

  if (nextEnd !== undefined && nextStart === undefined) {
    nextStart = 0;
  }
  if (nextEnd !== undefined && nextStart !== undefined && nextEnd <= nextStart + 0.05) {
    nextEnd = undefined;
  }
  if (nextStart === 0 && nextEnd === undefined) {
    nextStart = undefined;
  }

  const tokens = [...otherTokens];
  if (nextStart !== undefined || nextEnd !== undefined) {
    tokens.push(
      nextEnd !== undefined
        ? `t=${nextStart ?? 0},${nextEnd}`
        : `t=${nextStart ?? 0}`,
    );
  }
  if (keepPos) {
    tokens.push(`pos=${nextPosX},${nextPosY}`);
  }
  if (keepZoom) {
    tokens.push(`zoom=${nextZoom}`);
  }

  return tokens.length > 0 ? `${baseUrl}#${tokens.join("&")}` : baseUrl;
}

export function getMediaPresentationStyle(
  rawUrl?: string | null,
  baseStyle?: CSSProperties,
): CSSProperties | undefined {
  const presentation = parseMediaPresentation(rawUrl);
  if (!presentation.hasPosition && !presentation.hasZoom) return baseStyle;
  const next: CSSProperties = { ...baseStyle };
  if (presentation.hasPosition && presentation.objectPosition) {
    next.objectPosition = presentation.objectPosition;
  }
  if (presentation.hasZoom) {
    const origin = `${presentation.posX}% ${presentation.posY}%`;
    next.transformOrigin = baseStyle?.transformOrigin ?? origin;
    const scaleExpr = `scale(${presentation.zoom})`;
    next.transform = baseStyle?.transform ? `${baseStyle.transform} ${scaleExpr}` : scaleExpr;
  }
  return next;
}

export function resolveVideoClipDurationMs(rawUrl?: string | null): number | null {
  const { videoStart, videoEnd } = parseMediaPresentation(rawUrl);
  if (videoEnd === undefined) return null;
  const start = videoStart ?? 0;
  if (videoEnd <= start) return null;
  return Math.max(500, Math.round((videoEnd - start) * 1000));
}
