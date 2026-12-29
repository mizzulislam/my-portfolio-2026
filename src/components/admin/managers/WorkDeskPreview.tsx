import { useState } from "react";
import { AdminDraftPreview, DraftContentCard } from "../AdminDraftPreview";
import { Button } from "@/src/components/ui/button";
import { AssetImage } from "@/src/components/ui/creative-ledger/AssetImage";
import { WorkBadge } from "@/src/features/work-experience/WorkBadge";
import type { SiteSettings } from "@/src/types/siteSettings";

const views = { notes: "Catatan", stickers: "Stiker", card: "ID Card" } as const;

export function WorkDeskPreview({ settings }: { settings: SiteSettings }) {
  const [view, setView] = useState<keyof typeof views>("notes");
  const [selectedNote, setSelectedNote] = useState<string>();
  const landing = settings.landing_content;
  const desk = landing.work_desk;
  const note = desk.notes.find(({ id }) => id === selectedNote) ?? desk.notes[0];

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
          {view === "card" && (desk.showCardHolder || landing.work_id_card_image_url
            ? <div className="h-[clamp(22rem,58dvh,34rem)] bg-slate-700">
                <WorkBadge content={landing} fullName={settings.full_name} lang={lang} />
              </div>
            : <p className="p-4 text-sm text-muted-foreground">Unggah desain ID Card atau aktifkan casing untuk melihat kartu.</p>)}
        </>
      )}
    </AdminDraftPreview>
  );
}
