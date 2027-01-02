import { ValidatedInput } from "../AdminValidatedInput";
import { AdminInfoPanel } from "../AdminTitleInfo";
import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { isMediaCarouselValue, parseMediaList } from "@/src/lib/mediaCarousel";
import { BilingualInput } from "../AdminBilingualInput";
import type { Bilingual } from "@/src/types/siteSettings";
import {
  noteAccents, workAssetFields, workImageUrl, workTextFields,
  type WorkDeskContent, type WorkNote, type WorkSticker,
} from "@/src/features/work-experience/workDeskContent";
import { ImageUpload } from "../AdminSharedUI";
import { isExperienceCopy } from "./siteEditorScope";

const blank = () => ({ id: "", en: "" });
const disclosureClass = "rounded-lg border border-border px-4 py-3";
const summaryClass = "cursor-pointer break-words font-semibold";
const fieldGrid = "grid gap-4 sm:grid-cols-2";
const selectClass = "h-9 w-full rounded-xl border border-input bg-card px-2 text-sm";

function CopyField({ id, title, value, onChange, multiline = false }: {
  id: string;
  title: string;
  value: Bilingual;
  onChange: (next: Bilingual) => void;
  multiline?: boolean;
}) {
  return <BilingualInput id={id} label={title} value={value} onChange={onChange} multiline={multiline} />;
}

export function WorkDeskImageField({ id, label, value, onChange, portraitPreview }: {
  id: string; label: string; value: string; onChange: (url: string) => void; portraitPreview?: boolean;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <ImageUpload label={label} value={workImageUrl(value)} onChange={onChange} portraitPreview={portraitPreview} />
      {isMediaCarouselValue(value) && workImageUrl(value) ? (
        <FieldDescription>Mode carousel aktif ({parseMediaList(value).length} slide).</FieldDescription>
      ) : (
        <ValidatedInput id={id} value={value} onChange={(event) => onChange(event.target.value)} placeholder="https://… atau /assets/…" />
      )}
    </Field>
  );
}

function PositionField({ id, label, value, onChange }: { id: string; label: string; value: number; onChange: (next: number) => void }) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} type="number" step="any" value={value} onChange={(event) => {
        const number = event.target.valueAsNumber;
        if (Number.isFinite(number)) onChange(number);
      }} />
    </Field>
  );
}

export function CollectionEditor<T extends { id: string }>({
  name, items, getTitle, onAdd, onRemove, onMove, renderFields, itemsClassName = "space-y-3", collapsible = true, iconActions = false,
}: {
  name: string;
  items: T[];
  getTitle: (entry: T, index: number) => string;
  onAdd: () => void;
  onRemove: (id: string) => void;
  onMove: (id: string, step: -1 | 1) => void;
  renderFields: (entry: T) => ReactNode;
  itemsClassName?: string;
  collapsible?: boolean;
  iconActions?: boolean;
}) {
  const Item = collapsible ? "details" : "div";
  const actionSize = iconActions ? "icon" : "sm";
  const removeLabel = `Hapus ${name}`;
  return (
    <div className="mt-4 space-y-3">
      {items.length > 0 ? (
        <div className={itemsClassName}>
          {items.map((item, index) => (
            <Item key={item.id} className={collapsible ? disclosureClass : `${disclosureClass} flex min-w-0 flex-col`}>
              {collapsible
                ? <summary className={summaryClass}>{getTitle(item, index)}</summary>
                : <h4 className="font-semibold wrap-anywhere">{getTitle(item, index)}</h4>}
              <div className={collapsible ? "mt-4 space-y-4" : "mt-4 flex flex-1 flex-col gap-4"}>
                {renderFields(item)}
                <div className={`mt-auto flex justify-end gap-2 border-t border-border pt-3 ${iconActions ? "" : "flex-wrap"}`}>
                  <Button type="button" size={actionSize} variant="outline" aria-label={`Naik ${getTitle(item, index)}`} title={iconActions ? "Naik" : undefined} disabled={index === 0} onClick={() => onMove(item.id, -1)}>
                    <ArrowUp aria-hidden="true" />{!iconActions && "Naik"}
                  </Button>
                  <Button type="button" size={actionSize} variant="outline" aria-label={`Turun ${getTitle(item, index)}`} title={iconActions ? "Turun" : undefined} disabled={index === items.length - 1} onClick={() => onMove(item.id, 1)}>
                    <ArrowDown aria-hidden="true" />{!iconActions && "Turun"}
                  </Button>
                  <Button type="button" size={actionSize} variant="outline" aria-label={`${removeLabel} · ${getTitle(item, index)}`} title={iconActions ? removeLabel : undefined} className="text-destructive" onClick={() => onRemove(item.id)}>
                    <Trash2 aria-hidden="true" />{!iconActions && removeLabel}
                  </Button>
                </div>
              </div>
            </Item>
          ))}
        </div>
      ) : <p className="text-sm text-muted-foreground">Daftar kosong.</p>}
      <div className="flex justify-end">
        <Button type="button" size="sm" variant="outline" onClick={onAdd}><Plus /> Tambah {name}</Button>
      </div>
    </div>
  );
}

export function moveEntry<T extends { id: string }>(items: T[], id: string, step: -1 | 1) {
  const index = items.findIndex((item) => item.id === id);
  const target = index + step;
  if (index < 0 || target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

interface WorkDeskContentEditorProps {
  content: WorkDeskContent;
  mode: "experience" | "settings";
  onChange: (update: (current: WorkDeskContent) => WorkDeskContent) => void;
}

export function WorkDeskContentEditor({ content, mode, onChange }: WorkDeskContentEditorProps) {
  const editNote = (id: string, patch: Partial<WorkNote>) => onChange((current) => ({
    ...current, notes: current.notes.map((item) => item.id === id ? { ...item, ...patch } : item),
  }));
  const editSticker = (id: string, patch: Partial<WorkSticker>) => onChange((current) => ({
    ...current, stickers: current.stickers.map((item) => item.id === id ? { ...item, ...patch } : item),
  }));
  const renderAvatarPosition = (item: WorkNote) => (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <PositionField id={`note-left-${item.id}`} label="Kiri / kanan (%)" value={item.left} onChange={(left) => editNote(item.id, { left })} />
      <PositionField id={`note-top-${item.id}`} label="Atas / bawah (px)" value={item.top} onChange={(top) => editNote(item.id, { top })} />
      <PositionField id={`note-width-${item.id}`} label="Lebar (%)" value={item.width} onChange={(width) => editNote(item.id, { width })} />
    </div>
  );
  const renderStickerPosition = (item: WorkSticker) => (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {([["left", "Kiri (%)"], ["top", "Atas (%)"], ["width", "Lebar (%)"], ["rotation", "Rotasi (°)"]] as const).map(([key, label]) => (
        <PositionField key={key} id={`sticker-${key}-${item.id}`} label={label} value={item[key]} onChange={(value) => editSticker(item.id, { [key]: value })} />
      ))}
    </div>
  );

  return (
    <div className="space-y-3">
      {mode === "experience" && <>
      <AdminInfoPanel label="Sticky notes dan slide dialog" info="Hapus semua slide untuk menyembunyikan pemicu sticky notes." className="rounded-lg">
        <CollectionEditor
          name="slide"
          items={content.notes}
          getTitle={(item, index) => item.title.id || item.title.en || `Slide ${index + 1}`}
          onAdd={() => {
            const note: WorkNote = { id: crypto.randomUUID(), title: blank(), text: blank(), avatar: "", accent: "amber", left: 0, top: 0, width: 100 };
            onChange((current) => ({ ...current, notes: [...current.notes, note] }));
          }}
          onRemove={(id) => onChange((current) => ({ ...current, notes: current.notes.filter((item) => item.id !== id) }))}
          onMove={(id, step) => onChange((current) => ({ ...current, notes: moveEntry(current.notes, id, step) }))}
          renderFields={(item) => (<>
            <CopyField id={`note-title-${item.id}`} title="Judul slide" value={item.title} onChange={(title) => editNote(item.id, { title })} />
            <CopyField id={`note-text-${item.id}`} title="Isi dialog" value={item.text} onChange={(text) => editNote(item.id, { text })} multiline />
            <div className={fieldGrid}>
              <WorkDeskImageField id={`note-avatar-${item.id}`} label="Avatar" value={item.avatar} onChange={(avatar) => editNote(item.id, { avatar })} />
              <Field>
                <FieldLabel htmlFor={`note-accent-${item.id}`}>Warna judul</FieldLabel>
                <select id={`note-accent-${item.id}`} className={selectClass} value={item.accent} onChange={(event) => editNote(item.id, { accent: event.target.value as WorkNote["accent"] })}>
                  {Object.entries({ amber: "Kuning", blue: "Biru", emerald: "Hijau", rose: "Merah muda" } satisfies Record<keyof typeof noteAccents, string>).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </Field>
            </div>
          </>)}
        />
      </AdminInfoPanel>

      <AdminInfoPanel label="Stiker organisasi" info="Jika semua stiker dihapus, riwayat organisasi tetap dapat dibuka melalui tombol di meja kerja." className="rounded-lg">
        <CollectionEditor
          name="stiker"
          items={content.stickers}
          getTitle={(item, index) => item.name || `Stiker ${index + 1}`}
          onAdd={() => {
            const sticker = { id: crypto.randomUUID(), name: "", image: "", left: 20, top: 20, width: 40, rotation: 0 };
            onChange((current) => ({ ...current, stickers: [...current.stickers, sticker] }));
          }}
          onRemove={(id) => onChange((current) => ({ ...current, stickers: current.stickers.filter((item) => item.id !== id) }))}
          onMove={(id, step) => onChange((current) => ({ ...current, stickers: moveEntry(current.stickers, id, step) }))}
          renderFields={(item) => (<>
            <div className={fieldGrid}>
              <Field>
                <FieldLabel htmlFor={`sticker-name-${item.id}`}>Nama stiker di CMS</FieldLabel>
                <Input id={`sticker-name-${item.id}`} value={item.name} onChange={(event) => editSticker(item.id, { name: event.target.value })} />
              </Field>
              <WorkDeskImageField id={`sticker-image-${item.id}`} label="Gambar stiker" value={item.image} onChange={(image) => editSticker(item.id, { image })} />
            </div>
          </>)}
        />
      </AdminInfoPanel>

      </>}

      <details className={disclosureClass}>
        <summary className={summaryClass}>{mode === "experience" ? "Judul dan teks konten" : "Tooltip dan label kontrol"}</summary>
        {mode === "settings" && <p className="mt-2 text-sm text-muted-foreground">Kosongkan tooltip untuk menyembunyikannya. Kontrol tetap memiliki label aksesibel.</p>}
        <div className="mt-4 space-y-5">
          {(Object.keys(workTextFields) as (keyof typeof workTextFields)[]).filter((key) => isExperienceCopy(key) === (mode === "experience")).map((key) => (
            <CopyField key={key} id={`work-copy-${key}`} title={workTextFields[key][0]} value={content.labels[key]} onChange={(value) => onChange((current) => ({
              ...current, labels: { ...current.labels, [key]: value },
            }))} />
          ))}
        </div>
      </details>

      {mode === "settings" && <>
      <details className={disclosureClass}>
        <summary className={summaryClass}>Posisi avatar dan stiker</summary>
        <div className="mt-4 space-y-4">
          {content.notes.map((item) => <fieldset className="space-y-2" key={item.id}><legend className="text-sm font-medium">{item.title.id || item.title.en || "Avatar slide"}</legend>{renderAvatarPosition(item)}</fieldset>)}
          {content.stickers.map((item) => <fieldset className="space-y-2" key={item.id}><legend className="text-sm font-medium">{item.name || "Stiker"}</legend>{renderStickerPosition(item)}</fieldset>)}
        </div>
      </details>
      <details className={disclosureClass}>
        <summary className={summaryClass}>Gambar meja kerja dan pemicu</summary>
        <p className="mt-2 text-sm text-muted-foreground">Hapus gambar laptop tertutup, sticky notes, atau lanyard untuk menyembunyikan pemicu terkait.</p>
        <div className={`mt-4 ${fieldGrid}`}>
          {(Object.keys(workAssetFields) as (keyof typeof workAssetFields)[]).map((key) => (
            <WorkDeskImageField key={key} id={`work-asset-${key}`} label={workAssetFields[key][0]} value={content.assets[key]} onChange={(value) => onChange((current) => ({
              ...current, assets: { ...current.assets, [key]: value },
            }))} />
          ))}
        </div>
      </details>
      </>}
    </div>
  );
}
