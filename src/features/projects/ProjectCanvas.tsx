import { useLayoutEffect, useRef, useState } from "react";
import { Columns2, Copy, Eye, EyeOff, FileText, GalleryHorizontal, Image, Layers, Minus, PanelTop, Plus, Settings2, Table, Trash2, type LucideIcon } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Textarea } from "@/src/components/ui/textarea";
import RichTextEditor from "@/src/components/admin/RichTextEditor";
import { cn } from "@/src/lib/utils";
import { BlockRenderer } from "./ProjectBlocks";
import { CanvasBlockWrapper } from "./CanvasBlockWrapper";
import { canvasWidth } from "./projectContent";
import type { BlockItem, BlockType } from "./editorBlockTypes";
import type { ProjectLanguage } from "./ProjectPage";

export const elementTypes: { type: BlockType; label: string; icon: LucideIcon }[] = [
  { type: "text", label: "Teks", icon: FileText },
  { type: "media", label: "Foto atau video", icon: Image },
  { type: "grid", label: "Kolom", icon: Columns2 },
  { type: "split-banner", label: "Teks dan media", icon: PanelTop },
  { type: "table", label: "Tabel", icon: Table },
  { type: "accordion", label: "Tanya jawab", icon: Layers },
  { type: "carousel", label: "Galeri", icon: GalleryHorizontal },
  { type: "divider", label: "Garis pemisah", icon: Minus },
];

export function blockLabel(block: BlockItem) {
  return elementTypes.find(({ type }) => type === block.type)?.label ?? "Elemen";
}

type UpdateBlock = (id: string, changes: Partial<BlockItem>) => void;

function BlockFields({ block, update, lang }: { block: BlockItem; update: UpdateBlock; lang: ProjectLanguage }) {
  const { data, type } = block;
  const change = (changes: Record<string, unknown>) => update(block.id, { data: { ...data, ...changes } });
  switch (type) {
    case "text":
      return <RichTextEditor value={data.html || ""} onChange={(html) => change({ html })} minHeight={80} />;
    case "table":
      return (
        <table className="w-full text-sm">
          <thead><tr>{data.headers.map((header: string, i: number) => (
            <th className="min-w-32 p-1" key={i}>
              <Input aria-label={`Judul kolom ${i + 1}`} value={header}
                onChange={(e) => change({ headers: data.headers.map((v: string, j: number) => i === j ? e.target.value : v) })} />
            </th>
          ))}</tr></thead>
          <tbody>{data.rows.map((row: string[], i: number) => (
            <tr key={i}>{row.map((cell, j) => (
              <td key={j} className="p-1">
                <Input aria-label={`Baris ${i + 1}, kolom ${j + 1}`} value={cell}
                  onChange={(e) => change({ rows: data.rows.map((r: string[], n: number) =>
                    n === i ? r.map((v, m) => m === j ? e.target.value : v) : r) })} />
              </td>
            ))}</tr>
          ))}</tbody>
        </table>
      );
    case "grid":
    case "accordion": {
      const grid = type === "grid";
      const editItem = (index: number, key: string, value: string) => change({
        items: data.items.map((item: object, i: number) => i === index ? { ...item, [key]: value } : item),
      });
      return (
        <div className={cn("grid gap-3", grid && "@lg:grid-cols-2", grid && data.columns === 3 && "@2xl:grid-cols-3")}>
          {data.items.map((item: { title: string; content: string }, i: number) => (
            <div key={i} className="space-y-2">
              <Input aria-label={`${grid ? "Judul" : "Pertanyaan"} ${i + 1}`} className="font-semibold" value={item.title} onChange={(e) => editItem(i, "title", e.target.value)} />
              <Textarea aria-label={`${grid ? "Isi" : "Jawaban"} ${i + 1}`} rows={3} value={item.content} onChange={(e) => editItem(i, "content", e.target.value)} />
            </div>
          ))}
        </div>
      );
    }
    case "split-banner":
      return (
        <div className="grid items-center gap-4 @lg:grid-cols-2">
          <div className={data.layout === "right" ? "@lg:order-last" : ""}>
            {data.mediaUrl ? <BlockRenderer block={{ ...block, type: "media", data: { url: data.mediaUrl, mediaType: data.mediaType } }} lang={lang} />
              : <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Pilih media di Properti</p>}
          </div>
          <div className="space-y-2">
            <Input aria-label="Judul sorotan" value={data.title} onChange={(e) => change({ title: e.target.value })} />
            <Textarea aria-label="Isi sorotan" rows={4} value={data.content} onChange={(e) => change({ content: e.target.value })} />
          </div>
        </div>
      );
    default:
      return <BlockRenderer block={block} lang={lang} />;
  }
}

export function ProjectCanvas({ blocks, selected, select, update, duplicate, remove, openPanel, lang }: {
  blocks: BlockItem[];
  selected?: BlockItem;
  select: (block: BlockItem | null) => void;
  update: UpdateBlock;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
  openPanel: (panel: "insert" | "properties") => void;
  lang: ProjectLanguage;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(canvasWidth);
  const [actualSize, setActualSize] = useState(false);
  const hasBlocks = blocks.length > 0;
  useLayoutEffect(() => {
    const node = viewport.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasBlocks]);
  const flow = !actualSize && width < 560;
  const scale = actualSize ? 1 : Math.min(1, width / canvasWidth);
  const height = Math.max(420, ...blocks.map(({ position }) => position!.y + position!.h + 64));
  const ordered = flow ? [...blocks].sort((a, b) => a.position!.y - b.position!.y || a.position!.x - b.position!.x) : blocks;
  return (
    <section className="min-w-0 rounded-2xl border bg-card" aria-label="Kanvas editor proyek">
      <div className="sticky top-12 z-20 flex min-h-14 flex-wrap items-center justify-between gap-2 rounded-t-2xl border-b bg-card px-3 py-2 sm:px-4 lg:top-28">
        <h2 className={cn("flex items-center gap-2 text-sm font-semibold", selected && "max-sm:sr-only")}>
          Kanvas <span className="text-xs font-normal text-muted-foreground">{selected ? blockLabel(selected) : `${blocks.length} elemen`}</span>
        </h2>
        <div className={cn("flex items-center gap-1", selected && "max-sm:w-full max-sm:justify-between")}>
          {selected && <>
            <Button variant="ghost" size="icon" title="Properti elemen" aria-label="Properti elemen" onClick={() => openPanel("properties")}><Settings2 /></Button>
            <Button variant="ghost" size="icon" title={selected.isHidden ? "Tampilkan" : "Sembunyikan"} aria-label={selected.isHidden ? "Tampilkan" : "Sembunyikan"}
              onClick={() => update(selected.id, { isHidden: !selected.isHidden })}>{selected.isHidden ? <EyeOff /> : <Eye />}</Button>
            <Button variant="ghost" size="icon" title="Duplikat" aria-label="Duplikat" onClick={() => duplicate(selected.id)}><Copy /></Button>
            <Button variant="ghost" size="icon" title="Hapus elemen" aria-label="Hapus elemen" onClick={() => remove(selected.id)}
              className="text-status-danger-fg hover:bg-status-danger-bg hover:text-status-danger-fg"><Trash2 /></Button>
          </>}
          {hasBlocks && width < canvasWidth && (
            <Button size="sm" variant="outline" className="px-2" aria-pressed={actualSize} onClick={() => setActualSize(!actualSize)}
              title={actualSize ? "Sesuaikan dengan lebar layar" : "Ukuran asli"}>
              {actualSize ? "Pas" : "100%"}
            </Button>
          )}
        </div>
      </div>
      <div className="project-workspace rounded-b-2xl bg-muted/40 py-4 pr-7 pl-4 sm:py-6 sm:pl-6">
        {blocks.length === 0 ? (
          <div className="grid min-h-80 place-items-center rounded-xl border border-dashed border-field-border bg-card px-4 text-center">
            <div>
              <Layers className="mx-auto mb-4 text-accent-foreground" />
              <h3 className="font-semibold">Mulai menyusun detail proyek</h3>
              <p className="mt-1 mb-5 text-sm text-muted-foreground">Tambahkan elemen pertama atau pilih templat.</p>
              <Button onClick={() => openPanel("insert")}><Plus /> Tambah elemen</Button>
            </div>
          </div>
        ) : (
          <div ref={viewport} className="min-w-0 overflow-x-auto" tabIndex={0} aria-label="Area kerja" role="region">
            <div className={cn("relative mx-auto", !flow && "overflow-clip")} style={flow ? undefined : { width: canvasWidth * scale, height: height * scale }}>
              <div className={cn("bg-background", flow ? "grid gap-4 rounded-xl p-2" : "absolute top-0 left-0 origin-top-left")}
                style={flow ? undefined : { width: canvasWidth, height, transform: `scale(${scale})` }}
                onClick={() => select(null)}>
                {ordered.map((block, i) => {
                  const emptyMedia = (block.type === "media" && !block.data.url) || (block.type === "carousel" && !block.data.images?.length);
                  return (
                    <CanvasBlockWrapper key={`${lang}-${block.id}`} label={`${blockLabel(block)} ${i + 1}`} block={block}
                      selected={selected?.id === block.id} onSelect={() => select(block)} scale={scale} flow={flow}
                      onPosition={(position) => update(block.id, { position })}>
                      {emptyMedia ? (
                        <button type="button" onClick={() => openPanel("properties")}
                          className="grid min-h-24 h-full w-full cursor-pointer place-items-center rounded-lg border border-dashed text-sm text-muted-foreground hover:bg-muted">
                          Tambah media di Properti
                        </button>
                      ) : selected?.id === block.id ? (
                        <BlockFields block={block} update={update} lang={lang} />
                      ) : (
                        <div className={cn("pointer-events-none", block.type === "text" && "p-4")} inert>
                          <BlockRenderer block={block} lang={lang} />
                        </div>
                      )}
                    </CanvasBlockWrapper>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
