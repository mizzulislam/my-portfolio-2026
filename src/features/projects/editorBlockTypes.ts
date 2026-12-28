export type BlockType =
  | "text"
  | "divider"
  | "media"
  | "table"
  | "grid"
  | "carousel"
  | "accordion"
  | "split-banner"
  | "shape";

export type ShapeKind =
  | "rectangle"
  | "line"
  | "arrow"
  | "ellipse"
  | "polygon"
  | "star"
  | "pen"
  | "pencil";

export interface BlockPosition {
  x: number;
  y: number;
  w: number;
  h: number;
  rotation?: number;
}

export interface BlockStyle {
  spaceBefore?: number;
  spaceAfter?: number;
  padding?: number;
  opacity?: number;
  blendMode?: "normal" | "multiply" | "screen" | "overlay" | "darken" | "lighten";
  flipX?: boolean;
  flipY?: boolean;
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
  borderColor?: string;
  borderStyle?: "solid" | "dashed" | "dotted" | "double";
  borderWidth?: number;
  borderSides?: "all" | "top" | "bottom" | "left" | "right";
  borderRadius?: number;
  fontFamily?: "inherit" | "sans" | "display" | "serif" | "mono";
  fontSize?: "inherit" | "xs" | "sm" | "base" | "lg" | "xl";
  lineHeight?: number;
  textAlign?: "left" | "center" | "right" | "justify";
  shadow?: "none" | "sm" | "md" | "lg";
  effectType?: "drop" | "inner" | "blur";
}

// Each block stores only its own subset. blockValidation checks required fields on read.
export interface BlockData {
  columns?: number;
  items?: { title: string; content: string; continuation?: boolean }[];
  images?: string[];
  objectFit?: "cover" | "contain";
  headers?: string[];
  rows?: string[][];
  columnWidths?: string[];
  rowHeights?: (string | number)[];
  kind?: ShapeKind;
  radius?: number;
  strokeWidth?: number;
  html?: string;
  mode?: string;
  title?: string;
  content?: string;
  layout?: string;
  mediaType?: string;
  mediaUrl?: string;
  url?: string;
  caption?: string;
  aspectRatio?: string;
  cellPadding?: string;
  rowHeight?: string | number;
  headerBg?: string;
  color?: string;
  style?: string;
  stroke?: string;
  fill?: string;
  label?: string;
  viewBox?: string;
  pathData?: string;
}

export interface BlockItem {
  id: string;
  type: BlockType;
  container?: "frame" | "canvas";
  position?: BlockPosition;
  groupId?: string;
  groupName?: string;
  isHidden?: boolean;
  isLocked?: boolean;
  style?: BlockStyle;
  data: BlockData;
}

export type BlockPreset = Pick<BlockItem, "type" | "data" | "style"> & { w?: number; h?: number };
