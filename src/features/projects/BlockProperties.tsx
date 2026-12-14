import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { ImageUpload } from "@/src/components/admin/AdminSharedUI";
import type { BlockItem } from "./editorBlockTypes";
import { blockLabel } from "./ProjectCanvas";
import { constrainPosition } from "./CanvasBlockWrapper";
import { CustomColorPicker } from "./CustomColorPicker";
import { ProjectImage } from "./ProjectGallery";

type Position = NonNullable<BlockItem["position"]>;

function Coordinate({ label, value, commit }: { label: string; value: number; commit: (v: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <label className="grid gap-1.5 text-xs text-muted-foreground">
      {label}
      <Input type="number" min={0} step={1} value={draft ?? value} onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
        onBlur={() => {
          if (draft && Number.isFinite(Number(draft))) commit(Number(draft));
          setDraft(null);
        }} />
    </label>
  );
}

export function BlockProperties({ block, update }: { block: BlockItem; update: (changes: Partial<BlockItem>) => void }) {
  const { type, data } = block;
  const pos = block.position!;
  const change = (patch: Record<string, unknown>) => update({ data: { ...data, ...patch } });
  const mediaKey = type === "media" ? "url" : "mediaUrl";
  const image = !data.mediaType || data.mediaType === "image";
  const table = type === "table";
  const fields: [keyof Position, string][] = [["x", "Posisi X"], ["y", "Posisi Y"], ["w", "Lebar"], ["h", "Tinggi"]];
  return (
    <div className="space-y-5 text-sm">
      <h3 className="font-semibold">{blockLabel(block)}</h3>
      {type === "text" && <p className="text-sm leading-relaxed text-muted-foreground">Klik teks di kanvas untuk menulis dan mengatur formatnya.</p>}
      {type === "divider" && <>
        <label className="grid gap-2">Gaya garis
          <select className="h-10 rounded-xl border bg-field-bg px-3" value={data.style || "line"} onChange={(e) => change({ style: e.target.value })}>
            <option value="line">Utuh</option><option value="dashed">Putus-putus</option>
            <option value="double">Ganda</option><option value="dots">Titik</option>
          </select>
        </label>
        <div className="flex items-center gap-2">
          <CustomColorPicker value={data.color || "#e2e8f0"} onChange={(color) => change({ color })} />
          <Input aria-label="Warna garis" value={data.color || ""} onChange={(e) => change({ color: e.target.value })} />
        </div>
      </>}
      {(type === "media" || type === "split-banner") && <>
        {type === "split-banner" && (
          <div role="group" aria-label="Posisi media" className="grid grid-cols-2 gap-2">
            {["left", "right"].map((layout) => (
              <Button key={layout} variant={data.layout === layout ? "secondary" : "outline"} aria-pressed={data.layout === layout}
                onClick={() => change({ layout })}>Media {layout === "left" ? "kiri" : "kanan"}</Button>
            ))}
          </div>
        )}
        <label className="grid gap-2">Jenis media
          <select className="h-10 rounded-xl border bg-field-bg px-3" value={data.mediaType || "image"} onChange={(e) => change({ mediaType: e.target.value })}>
            <option value="image">Gambar</option><option value="video">Video</option>
            {type === "media" && <option value="audio">Audio</option>}
          </select>
        </label>
        <label className="grid gap-2">Alamat media
          <Input type="url" placeholder="https://…" value={data[mediaKey] || ""} onChange={(e) => change({ [mediaKey]: e.target.value })} />
        </label>
        {image && <ImageUpload label="Unggah gambar" value={data[mediaKey] || ""} onChange={(url) => change({ [mediaKey]: url })} />}
        {type === "media" && <label className="grid gap-2">Keterangan
          <Input value={data.caption || ""} onChange={(e) => change({ caption: e.target.value })} />
        </label>}
      </>}
      {table && (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => change({ rows: [...data.rows, Array(data.headers.length).fill("")] })}><Plus /> Baris</Button>
          <Button variant="outline" onClick={() => change({ headers: [...data.headers, "Kolom baru"], rows: data.rows.map((row: string[]) => [...row, ""]) })}><Plus /> Kolom</Button>
          <Button variant="ghost" className="text-status-danger-fg" disabled={data.rows.length < 2} aria-label="Hapus baris terakhir"
            onClick={() => change({ rows: data.rows.slice(0, -1) })}><Trash2 /> Baris</Button>
          <Button variant="ghost" className="text-status-danger-fg" disabled={data.headers.length < 2} aria-label="Hapus kolom terakhir"
            onClick={() => change({ headers: data.headers.slice(0, -1), rows: data.rows.map((row: string[]) => row.slice(0, -1)) })}><Trash2 /> Kolom</Button>
        </div>
      )}
      {type === "grid" && (
        <div className="grid grid-cols-2 gap-2">
          {[2, 3].map((columns) => <Button key={columns} variant={data.columns === columns ? "secondary" : "outline"} aria-pressed={data.columns === columns}
            onClick={() => change({ columns })}>{columns} kolom</Button>)}
        </div>
      )}
      {(type === "grid" || type === "accordion") && (
        <Button variant="outline" className="w-full" onClick={() => change({
          items: [...data.items, { title: type === "grid" ? "Judul baru" : "Pertanyaan baru", content: "" }],
        })}><Plus /> {type === "grid" ? "Tambah poin" : "Tambah pertanyaan"}</Button>
      )}
      {type === "carousel" && <>
        <ImageUpload value="" resetKey={data.images?.length} label="Unggah gambar galeri"
          onChange={(url) => { if (url) change({ images: [...(data.images || []), url] }); }} />
        <div className="grid grid-cols-2 gap-2">
          {(data.images ?? []).map((url: string, index: number) => (
            <div key={index} className="relative aspect-video overflow-hidden rounded-lg">
              <ProjectImage src={url} alt={`Gambar ${index + 1}`} />
              <Button variant="outline" size="icon" className="absolute top-1 right-1 text-status-danger-fg"
                aria-label={`Hapus gambar ${index + 1}`} onClick={() => change({ images: data.images.filter((_: string, i: number) => i !== index) })}><Trash2 /></Button>
            </div>
          ))}
        </div>
      </>}
      <fieldset className="grid grid-cols-2 gap-3 border-t pt-3">
        <legend className="pr-2 text-xs font-semibold">Posisi dan ukuran (px)</legend>
        {fields.map(([key, label]) => <Coordinate key={key} label={label} value={pos[key]} commit={(value) => {
          const next = { ...pos, [key]: value };
          if (key === "x") next.x = Math.min(800 - pos.w, value);
          update({ position: constrainPosition(next) });
        }} />)}
      </fieldset>
    </div>
  );
}
