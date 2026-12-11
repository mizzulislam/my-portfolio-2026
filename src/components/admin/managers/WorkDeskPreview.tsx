import { useState } from "react";
import { AdminDraftPreview, DraftContentCard } from "../AdminDraftPreview";
import { Button } from "@/src/components/ui/button";
import { AssetImage } from "@/src/components/ui/creative-ledger/AssetImage";
import { getSafeImageUrl } from "@/src/lib/imageHelper";
import type { SiteSettings } from "@/src/types/siteSettings";

const views = { notes: "Catatan", stickers: "Stiker", card: "ID Card" } as const;

export function WorkDeskPreview({ settings }: { settings: SiteSettings }) {
  const [view, setView] = useState<keyof typeof views>("notes");
  const [selectedNote, setSelectedNote] = useState<string>();
  const landing = settings.landing_content;
  const desk = landing.work_desk;
  const note = desk.notes.find(({ id }) => id === selectedNote) ?? desk.notes[0];
  const design = getSafeImageUrl(landing.work_id_card_image_url);
  const customHolder = getSafeImageUrl(landing.work_id_card_holder_url);
  const holder = customHolder || "/assets/creative-ledger/work/id-card-holder.webp";

  return (
    <AdminDraftPreview bilingual>
      {(lang) => (
        <>
          <div role="group" aria-label="Tampilan meja kerja" className="flex flex-wrap gap-1.5 border-b border-border p-3">
            {(Object.keys(views) as (keyof typeof views)[]).map((key) => (
              <Button key={key} type="button" size="sm" variant={view === key ? "default" : "outline"} aria-pressed={view === key} onClick={() => setView(key)}>{views[key]}</Button>
            ))}
          </div>
          {view === "notes" && (note ? <>
            <div className="min-h-40 border-l-2 border-primary bg-background">
              <DraftContentCard title={note.title[lang]} subtitle={desk.labels.notesTitle[lang]} detail={note.text[lang]} image={note.avatar} imageStyle="icon" />
            </div>
            <div className="flex flex-wrap justify-end gap-1 border-t border-border p-3">
              {desk.notes.map((entry, index) => <Button key={entry.id} type="button" size="sm" variant={note.id === entry.id ? "default" : "outline"} aria-label={`Slide ${index + 1}`} onClick={() => setSelectedNote(entry.id)}>{index + 1}</Button>)}
            </div>
          </> : <p className="p-4 text-sm text-muted-foreground">Belum ada slide.</p>)}
          {view === "stickers" && <div className="p-4">
            <p className="mb-3 text-sm font-medium">{desk.labels.organizationTitle[lang]}</p>
            <div className="grid grid-cols-3 gap-3">
              {desk.stickers.filter((entry) => entry.image).map((entry) => <AssetImage key={entry.id} src={entry.image} alt={entry.name} className="aspect-square w-full rounded-lg bg-background object-contain p-2" />)}
            </div>
          </div>}
          {view === "card" && <div className="p-4">
            <div className={`relative mx-auto w-40 ${customHolder || !desk.showCardHolder ? "aspect-[2/3]" : "aspect-[1800/2109]"}`}>
              {design && <AssetImage src={design} alt={desk.labels.profileTitle[lang]} className={`absolute ${!desk.showCardHolder ? "inset-0 size-full object-contain" : customHolder ? "left-[10%] top-[15%] h-[80%] w-[80%] object-contain" : "left-[18%] top-[14.5%] h-[79.5%] w-[64%] rounded-[3%] object-cover"}`} />}
              {desk.showCardHolder && <AssetImage src={holder} alt="" className="absolute inset-0 size-full object-contain" />}
            </div>
          </div>}
        </>
      )}
    </AdminDraftPreview>
  );
}
