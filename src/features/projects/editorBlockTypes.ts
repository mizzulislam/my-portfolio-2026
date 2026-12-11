export type BlockType = "text" | "divider" | "media" | "table" | "grid" | "carousel" | "accordion" | "split-banner";

interface BlockPosition {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BlockItem {
  id: string;
  type: BlockType;
  position?: BlockPosition;
  isHidden?: boolean;
  data: any;
}
