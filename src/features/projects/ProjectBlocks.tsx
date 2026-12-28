import { mediaUrl } from "@/src/lib/mediaUrl";
import { memo, type CSSProperties } from "react";
import { ChevronDown } from "lucide-react";
import { sanitizeRichText } from "@/src/lib/sanitizeRichText";
import { ProjectVideoFrame } from "./ProjectVideoFrame";
import { ProjectGallery } from "./ProjectGallery";
import { isVideoMediaUrl } from "@/src/lib/mediaTypes";
import { parseMediaList } from "@/src/lib/mediaCarousel";
import { PortfolioVideo } from "@/src/components/ui/creative-ledger/PortfolioVideo";
import type { BlockItem, BlockStyle } from "./editorBlockTypes";
import type { ProjectLanguage } from "./ProjectPage";
import { canvasWidth } from "./projectContent";
import { cn } from "@/src/lib/utils";

const FONT_FAMILY_MAP: Record<NonNullable<BlockStyle["fontFamily"]>, string> = {
  inherit: "",
  sans: "var(--font-sans, sans-serif)",
  display: "var(--font-display, sans-serif)",
  serif: 'var(--serif, Baskerville, "Times New Roman", serif)',
  mono: "var(--font-mono, monospace)",
};

const FONT_SIZE_MAP: Record<NonNullable<BlockStyle["fontSize"]>, string> = {
  inherit: "",
  xs: "0.78rem",
  sm: "0.875rem",
  base: "1rem",
  lg: "1.125rem",
  xl: "1.28rem",
};

const DIALOG_FONT_SIZE_MAP: Record<NonNullable<BlockStyle["fontSize"]>, string> = {
  inherit: "",
  xs: "0.74rem",
  sm: "0.82rem",
  base: "0.9rem",
  lg: "1.02rem",
  xl: "1.14rem",
};

const SHADOW_MAP: Record<NonNullable<BlockStyle["shadow"]>, string> = {
  none: "",
  sm: "0 2px 8px -2px rgba(15, 23, 42, 0.16)",
  md: "0 8px 20px -4px rgba(15, 23, 42, 0.24)",
  lg: "0 16px 34px -8px rgba(15, 23, 42, 0.34)",
};

const INNER_SHADOW_MAP: Record<NonNullable<BlockStyle["shadow"]>, string> = {
  none: "",
  sm: "inset 0 2px 4px rgba(0, 0, 0, 0.22)",
  md: "inset 0 4px 10px rgba(0, 0, 0, 0.32)",
  lg: "inset 0 8px 18px rgba(0, 0, 0, 0.42)",
};

const BLUR_EFFECT_MAP: Record<NonNullable<BlockStyle["shadow"]>, string> = {
  none: "",
  sm: "blur(2px)",
  md: "blur(6px)",
  lg: "blur(12px)",
};

export function resolveBlockStyleCss(style?: BlockStyle, inDialog = false): CSSProperties | undefined {
  if (!style) return undefined;
  const css: CSSProperties & Record<string, string> = {};
  if (typeof style.spaceBefore === "number" && style.spaceBefore !== 0) {
    css.marginTop = `${style.spaceBefore}px`;
  }
  if (typeof style.spaceAfter === "number" && style.spaceAfter !== 0) {
    css.marginBottom = `${style.spaceAfter}px`;
  }
  if (typeof style.padding === "number" && style.padding > 0) {
    css.padding = `${style.padding}px`;
  }
  if (style.backgroundColor) css.backgroundColor = style.backgroundColor;
  if (style.textColor) css.color = style.textColor;
  if (style.accentColor) css["--case-study-accent"] = style.accentColor;
  if (typeof style.opacity === "number" && style.opacity >= 0 && style.opacity < 100) {
    css.opacity = String(style.opacity / 100);
  }
  if (style.blendMode && style.blendMode !== "normal") {
    css.mixBlendMode = style.blendMode;
  }
  const strokeKind = style.borderStyle || "solid";
  const resolvedWidth =
    style.borderWidth && style.borderWidth > 0
      ? style.borderWidth
      : style.borderColor
        ? 1
        : 0;
  if (resolvedWidth > 0) {
    const resolvedColor = style.borderColor || "var(--border)";
    const sides = style.borderSides || "all";
    css.borderStyle = strokeKind;
    css.borderColor = resolvedColor;
    css.borderWidth =
      sides === "top"
        ? `${resolvedWidth}px 0 0 0`
        : sides === "bottom"
          ? `0 0 ${resolvedWidth}px 0`
          : sides === "left"
            ? `0 0 0 ${resolvedWidth}px`
            : sides === "right"
              ? `0 ${resolvedWidth}px 0 0`
              : `${resolvedWidth}px`;
  }
  if (typeof style.borderRadius === "number" && style.borderRadius > 0) {
    css.borderRadius = `${style.borderRadius}px`;
  }
  if (!inDialog && style.fontFamily && style.fontFamily !== "inherit") {
    css.fontFamily = FONT_FAMILY_MAP[style.fontFamily];
  }
  if (!inDialog && style.fontSize && style.fontSize !== "inherit") {
    css.fontSize = FONT_SIZE_MAP[style.fontSize];
  }
  if (typeof style.lineHeight === "number" && style.lineHeight > 0) {
    css.lineHeight = String(style.lineHeight);
  }
  if (style.textAlign) css.textAlign = style.textAlign;
  if (style.shadow && style.shadow !== "none") {
    if (style.effectType === "inner") {
      css.boxShadow = INNER_SHADOW_MAP[style.shadow];
    } else if (style.effectType === "blur") {
      css.filter = BLUR_EFFECT_MAP[style.shadow];
    } else {
      css.boxShadow = SHADOW_MAP[style.shadow];
    }
  }
  return Object.keys(css).length > 0 ? css : undefined;
}

function Body({ html }: { html: string }) {
  return <div className="case-study-content min-w-0 text-current [--case-study-accent:var(--accent-foreground)] [--case-study-accent-strong:var(--foreground)]"
    dangerouslySetInnerHTML={{ __html: sanitizeRichText(html || "") }} />;
}

function Media({ measuring, src, type, label, lang, inDialog = false, aspectRatio, objectFit }: {
  measuring: boolean;
  src: string;
  type: string;
  label: string;
  lang: ProjectLanguage;
  inDialog?: boolean;
  aspectRatio?: string;
  objectFit?: "cover" | "contain";
}) {
  if (!src || ((type === "audio" || type === "video") && !mediaUrl(src))) return null;
  if (type === "audio") return <audio controls preload="none" src={measuring ? undefined : src} aria-label={label} className="max-w-full" />;
  const ratioClass = aspectRatio === "square" ? "aspect-square" : aspectRatio === "4/3" ? "aspect-[4/3]" : aspectRatio === "video" || aspectRatio === "16/9" ? "aspect-video" : "";
  if (type !== "video") {
    const galleryImages = parseMediaList(src).map(mediaUrl).filter(Boolean);
    if (!galleryImages.length) return null;
    return (
      <div className={cn(ratioClass, objectFit === "contain" ? "[&_img]:object-contain" : objectFit === "cover" ? "[&_img]:object-cover" : "")}>
        <ProjectGallery measuring={measuring} images={galleryImages.length ? galleryImages : [src]} title={label || (lang === "id" ? "Media proyek" : "Project media")} lang={lang} aboveDialog={inDialog} />
      </div>
    );
  }
  return (
    <div className={cn("overflow-hidden rounded-lg border bg-muted", ratioClass || "aspect-video")}>
      {!measuring && (
        isVideoMediaUrl(src) ? (
          <PortfolioVideo
            controls
            playsInline
            preload="metadata"
            aria-label={label}
            src={src}
            className={cn("size-full", objectFit === "contain" ? "object-contain" : "object-cover")}
          />
        ) : (
          <ProjectVideoFrame url={src} title={label} className="size-full" />
        )
      )}
    </div>
  );
}

type Item = { title: string; content: string };

export const BlockRenderer = memo(function BlockRendererImpl({
  block,
  lang,
  inDialog = false,
  inEditor = false,
  measuring = false,
}: {
  block: BlockItem;
  lang: ProjectLanguage;
  inDialog?: boolean;
  inEditor?: boolean;
  measuring?: boolean;
}) {
  const { data } = block;
  const id = lang === "id";
  const blockCss = resolveBlockStyleCss(block.style, inDialog);

  const renderContent = () => {
    switch (block.type) {
      case "text":
        return <Body html={data.html} />;
      case "divider": {
        const rawColor = typeof data.color === "string" ? data.color : undefined;
        const isPaleOnPaper =
          inDialog &&
          rawColor &&
          /^(rgba?\(\s*255\s*,\s*255\s*,\s*255(?:\s*,\s*[\d.]+)?\s*\)|#fff(?:fff)?(?:[0-9a-f]{2})?)$/i.test(rawColor.trim());
        const dividerColor = isPaleOnPaper ? "rgba(32, 30, 35, 0.16)" : rawColor;
        return <hr className={cn("my-3", data.style === "dashed" && "border-dashed",
          data.style === "double" && "border-t-4 border-double", data.style === "dots" && "border-dotted")}
          style={dividerColor ? { borderColor: dividerColor } : undefined} />;
      }
      case "media":
        return data.url ? (
          <figure className="space-y-3">
            <Media measuring={measuring} lang={lang} src={data.url} type={data.mediaType} label={data.caption || (id ? "Media proyek" : "Project media")} inDialog={inDialog} aspectRatio={data.aspectRatio} objectFit={data.objectFit} />
            {data.caption && <figcaption className="text-center text-sm text-muted-foreground">{data.caption}</figcaption>}
          </figure>
        ) : null;
      case "table": {
        const padding = data.cellPadding === "compact" ? "p-2" : data.cellPadding === "spacious" ? "p-6" : "p-4";
        const refCanvasW = Math.max(320, Number(block.position?.w) || canvasWidth);
        const resolveColWidth = (raw?: string) => {
          if (!raw) return undefined;
          if (!inDialog) return raw;
          const m = raw.trim().match(/^([\d.]+)px$/i);
          if (!m) return raw;
          const pct = (parseFloat(m[1]) / refCanvasW) * 100;
          return `${Math.round(pct * 10) / 10}%`;
        };
        return (
          <div tabIndex={0} role="region" aria-label={id ? "Tabel proyek" : "Project table"}
            className="overflow-x-auto rounded-lg border focus-visible:outline-2 focus-visible:outline-ring">
            <table className={cn("w-full border-collapse text-left [overflow-wrap:normal]", !inDialog && "text-sm")}>
              <thead className="border-b bg-muted/60" style={data.headerBg ? { backgroundColor: data.headerBg } : undefined}>
                <tr>{data.headers.map((header: string, i: number) => (
                  <th key={i} scope="col" className={padding} style={{ width: resolveColWidth(data.columnWidths?.[i]) }}>{header}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y">
                {data.rows.map((row: string[], i: number) => (
                  <tr key={i} style={{ height: data.rowHeights?.[i] || data.rowHeight }}>
                    {row.map((value, j) => <td key={j} className={padding}>{value}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      case "grid":
        return (
          <div className={cn("grid gap-5", !inDialog && "@lg:grid-cols-2", !inDialog && data.columns === 3 && "@2xl:grid-cols-3")}>
            {data.items.map((item: Item & { continuation?: boolean }, i: number) => (
              <div key={i} className={cn("min-w-0 space-y-2", !item.continuation && "border-t pt-4")}>
                {item.title && <h3 className="font-display text-xl font-bold tracking-tight">{item.title}</h3>}
                <Body html={item.content} />
              </div>
            ))}
          </div>
        );
      case "carousel":
        return data.images?.length ? <ProjectGallery measuring={measuring} images={data.images} lang={lang} title={id ? "Galeri proyek" : "Project gallery"} aboveDialog={inDialog} /> : null;
      case "accordion":
        return (
          <div className="divide-y border-y">
            {data.items.map((item: Item, i: number) => (
              <details key={i} className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold focus-visible:outline-2 focus-visible:outline-ring">
                  {item.title}<ChevronDown className="size-5 shrink-0 text-accent-foreground group-open:rotate-180 motion-safe:transition-transform" />
                </summary>
                <div className="pb-5"><Body html={item.content} /></div>
              </details>
            ))}
          </div>
        );
      case "split-banner":
        return (
          <div className={cn("grid items-center gap-4", !inDialog && data.mediaUrl && "@lg:grid-cols-2")}>
            {data.mediaUrl && <div className={!inDialog && data.layout === "right" ? "@lg:order-last" : ""}>
              <Media measuring={measuring} lang={lang} src={data.mediaUrl} type={data.mediaType} label={data.title} inDialog={inDialog} aspectRatio={data.aspectRatio} objectFit={data.objectFit} />
            </div>}
            <div className="min-w-0 space-y-2">
              <h3 className="font-display text-2xl leading-tight font-bold tracking-tight">{data.title}</h3>
              <Body html={data.content} />
            </div>
          </div>
        );
      case "shape": {
        const kind = (data.kind || "rectangle") as string;
        const fillColor = data.fill || "rgba(59, 130, 246, 0.16)";
        const strokeColor = data.stroke || "#3b82f6";
        const sw = Number(data.strokeWidth ?? 2);
        const radius = Number(data.radius ?? 8);
        if (kind === "rectangle") {
          return (
            <div
              className="flex h-full min-h-14 w-full items-center justify-center px-3 py-2 text-xs font-medium"
              style={{
                backgroundColor: fillColor,
                border: sw > 0 ? `${sw}px solid ${strokeColor}` : undefined,
                borderRadius: `${radius}px`,
              }}
            >
              {data.label ? <span className="truncate">{data.label}</span> : null}
            </div>
          );
        }
        if (kind === "line") {
          return (
            <div className="flex h-full w-full items-center px-0.5 overflow-hidden">
              <div
                className="w-full rounded-full"
                style={{ height: `${Math.max(2, sw)}px`, backgroundColor: strokeColor }}
              />
            </div>
          );
        }
        if (kind === "arrow") {
          return (
            <div className="flex h-full w-full items-center px-0.5 overflow-hidden">
              <div
                className="flex-1 rounded-l-full"
                style={{ height: `${Math.max(2, sw)}px`, backgroundColor: strokeColor }}
              />
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="-ml-1.5 shrink-0">
                <path
                  d="M5 3.5L12 8L5 12.5"
                  stroke={strokeColor}
                  strokeWidth={Math.max(2, sw)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          );
        }
        return (
          <div className="flex h-full w-full items-center justify-center overflow-hidden">
            <svg
              viewBox={data.viewBox || "0 0 100 100"}
              preserveAspectRatio="none"
              className="h-full w-full"
            >
              {kind === "ellipse" && (
                <ellipse cx="50" cy="50" rx="46" ry="46" fill={fillColor} stroke={strokeColor} strokeWidth={sw} vectorEffect="non-scaling-stroke" />
              )}
              {kind === "polygon" && (
                <polygon points="50,4 95,38 78,94 22,94 5,38" fill={fillColor} stroke={strokeColor} strokeWidth={sw} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              )}
              {kind === "star" && (
                <polygon points="50,4 63,34 96,38 71,60 78,93 50,77 22,93 29,60 4,38 37,34" fill={fillColor} stroke={strokeColor} strokeWidth={sw} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              )}
              {(kind === "pen" || kind === "pencil") && data.pathData && (
                <path d={data.pathData} fill="none" stroke={strokeColor} strokeWidth={Math.max(1.5, sw)} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              )}
            </svg>
          </div>
        );
      }
    }
  };

  const inner = renderContent();
  if (!inner) return null;
  const rot = !inEditor ? block.position?.rotation : undefined;
  const transformParts: string[] = [];
  if (typeof rot === "number" && rot !== 0) transformParts.push(`rotate(${rot}deg)`);
  if (block.style?.flipX) transformParts.push("scaleX(-1)");
  if (block.style?.flipY) transformParts.push("scaleY(-1)");
  const finalCss: CSSProperties | undefined =
    transformParts.length > 0
      ? { ...(blockCss || {}), transform: transformParts.join(" "), transformOrigin: "center center" }
      : blockCss;
  if (!finalCss) return inner;
  return <div style={finalCss} className={cn("min-w-0", block.type === "shape" && "h-full w-full")}>{inner}</div>;
}, (prev, next) =>
  prev.block.id === next.block.id &&
  prev.block.data === next.block.data &&
  prev.block.style === next.block.style &&
  prev.lang === next.lang &&
  prev.inDialog === next.inDialog &&
  prev.measuring === next.measuring &&
  prev.inEditor === next.inEditor &&
  (prev.inEditor || prev.block.position?.rotation === next.block.position?.rotation));

export function ProjectBlocks({ blocks, lang, frameWidth = canvasWidth }: { blocks: BlockItem[]; lang: ProjectLanguage; frameWidth?: number }) {
  const safeWidth = Math.max(320, frameWidth || canvasWidth);
  const positioned = blocks.every((block) => block.position);
  const ordered = positioned ? [...blocks].sort((a, b) =>
    a.position!.y - b.position!.y || a.position!.x - b.position!.x) : blocks;

  // Use the saved coordinates against actual frameWidth so live sub-pages scale proportionally.
  const lines = [...new Set(ordered.flatMap(({ position: pos }) =>
    pos ? [Number(pos.y), Number(pos.y) + Number(pos.h)] : []))].sort((a, b) => a - b);
  const rows = lines.slice(1).map((end, i) =>
    `minmax(${(end - lines[i]) / safeWidth * 100}cqw, auto)`).join(" ");

  return (
    <div className="@container">
      <div className={cn("flex flex-col gap-5", positioned && "@2xl:grid @2xl:grid-cols-1 @2xl:gap-0")}
        style={positioned ? { gridTemplateRows: rows } : undefined}>
        {ordered.map((block) => {
          const pos = positioned && block.position;
          const style = pos ? {
            gridColumn: 1,
            gridRow: `${lines.indexOf(Number(pos.y)) + 1} / ${lines.indexOf(Number(pos.y) + Number(pos.h)) + 1}`,
            "--block-left": `${pos.x / safeWidth * 100}%`,
            "--block-width": `${pos.w / safeWidth * 100}%`,
          } as CSSProperties : undefined;
          return (
            <div key={block.id} style={style}
              className={cn("@container min-w-0", pos && "@2xl:ml-[var(--block-left)] @2xl:w-[var(--block-width)]")}>
              <BlockRenderer block={block} lang={lang} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
