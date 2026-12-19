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
  data: any;
}
