import type { CSSProperties } from "react";
import { ChevronDown } from "lucide-react";
import { sanitizeRichText } from "@/src/lib/sanitizeRichText";
import { ProjectVideoFrame } from "./ProjectVideoFrame";
import { ProjectGallery } from "./ProjectGallery";
import type { BlockItem } from "./editorBlockTypes";
import type { ProjectLanguage } from "./ProjectPage";
import { canvasWidth } from "./projectContent";
import { cn } from "@/src/lib/utils";

function Body({ html }: { html: string }) {
  return <div className="case-study-content min-w-0 text-foreground/85 [--case-study-accent:var(--accent-foreground)] [--case-study-accent-strong:var(--foreground)]"
    dangerouslySetInnerHTML={{ __html: sanitizeRichText(html || "") }} />;
}

function Media({ src, type, label, lang }: { src: string; type: string; label: string; lang: ProjectLanguage }) {
  if (!src) return null;
  if (type === "audio") return <audio controls preload="none" src={src} aria-label={label} className="max-w-full" />;
  if (type !== "video") return <ProjectGallery images={[src]} title={label || (lang === "id" ? "Media proyek" : "Project media")} lang={lang} />;
  return (
    <div className="aspect-video overflow-hidden rounded-lg border bg-muted">
      <ProjectVideoFrame url={src} title={label} className="size-full" />
    </div>
  );
}

type Item = { title: string; content: string };

export function BlockRenderer({ block, lang }: { block: BlockItem; lang: ProjectLanguage }) {
  const { data } = block;
  const id = lang === "id";
  switch (block.type) {
    case "text":
      return <Body html={data.html} />;
    case "divider":
      return <hr className={cn("my-4", data.style === "dashed" && "border-dashed",
        data.style === "double" && "border-t-4 border-double", data.style === "dots" && "border-dotted")}
        style={{ borderColor: data.color }} />;
    case "media":
      return data.url ? (
        <figure className="space-y-3">
          <Media lang={lang} src={data.url} type={data.mediaType} label={data.caption || (id ? "Media proyek" : "Project media")} />
          {data.caption && <figcaption className="text-center text-sm text-muted-foreground">{data.caption}</figcaption>}
        </figure>
      ) : null;
    case "table": {
      const padding = data.cellPadding === "compact" ? "p-2" : data.cellPadding === "spacious" ? "p-6" : "p-4";
      return (
        <div tabIndex={0} role="region" aria-label={id ? "Tabel proyek" : "Project table"}
          className="overflow-x-auto rounded-lg border focus-visible:outline-2 focus-visible:outline-ring">
          <table className="w-full border-collapse text-left text-sm [overflow-wrap:normal]">
            <thead className="border-b bg-muted/60">
              <tr>{data.headers.map((header: string, i: number) => (
                <th key={i} scope="col" className={padding} style={{ width: data.columnWidths?.[i] }}>{header}</th>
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
        <div className={cn("grid gap-5 @lg:grid-cols-2", data.columns === 3 && "@2xl:grid-cols-3")}>
          {data.items.map((item: Item, i: number) => (
            <div key={i} className="min-w-0 space-y-3 border-t pt-5">
              <h3 className="font-display text-xl font-bold tracking-tight">{item.title}</h3>
              <Body html={item.content} />
            </div>
          ))}
        </div>
      );
    case "carousel":
      return data.images?.length ? <ProjectGallery images={data.images} lang={lang} title={id ? "Galeri proyek" : "Project gallery"} /> : null;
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
        <div className={cn("grid items-center gap-6", data.mediaUrl && "@lg:grid-cols-2")}>
          {data.mediaUrl && <div className={data.layout === "right" ? "@lg:order-last" : ""}>
            <Media lang={lang} src={data.mediaUrl} type={data.mediaType} label={data.title} />
          </div>}
          <div className="min-w-0 space-y-3">
            <h3 className="font-display text-2xl leading-tight font-bold tracking-tight">{data.title}</h3>
            <Body html={data.content} />
          </div>
        </div>
      );
  }
}

export function ProjectBlocks({ blocks, lang }: { blocks: BlockItem[]; lang: ProjectLanguage }) {
  const positioned = blocks.every((block) => block.position);
  const ordered = positioned ? [...blocks].sort((a, b) =>
    a.position!.y - b.position!.y || a.position!.x - b.position!.x) : blocks;

  // Use the saved coordinates as grid lines. Rows can grow for translated copy
  // and opened answers. Narrow containers reflow in reading order at normal type size.
  const lines = [...new Set(ordered.flatMap(({ position: pos }) =>
    pos ? [Number(pos.y), Number(pos.y) + Number(pos.h)] : []))].sort((a, b) => a - b);
  const rows = lines.slice(1).map((end, i) =>
    `minmax(${(end - lines[i]) / canvasWidth * 100}cqw, auto)`).join(" ");

  return (
    <div className="@container">
      <div className={cn("flex flex-col gap-8", positioned && "@2xl:grid @2xl:grid-cols-1 @2xl:gap-0")}
        style={positioned ? { gridTemplateRows: rows } : undefined}>
        {ordered.map((block) => {
          const pos = positioned && block.position;
          const style = pos ? {
            gridColumn: 1,
            gridRow: `${lines.indexOf(Number(pos.y)) + 1} / ${lines.indexOf(Number(pos.y) + Number(pos.h)) + 1}`,
            "--block-left": `${pos.x / canvasWidth * 100}%`,
            "--block-width": `${pos.w / canvasWidth * 100}%`,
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
