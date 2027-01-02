import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/src/components/ui/field";
import { ValidatedInput } from "../AdminValidatedInput";
import { WorkApproachComposition } from "@/src/components/sections/WorkApproachSection";
import { workImageUrl } from "@/src/features/work-experience/workDeskContent";
import { isMediaCarouselValue, parseMediaList } from "@/src/lib/mediaCarousel";
import type { Bilingual } from "@/src/types/siteSettings";
import type { WorkApproachContent, WorkApproachModeContent, WorkApproachStep } from "@/src/types/workApproachContent";
import { portfolioModeLabels, type PortfolioMode } from "@/src/types/portfolioMode";
import { BilingualInput } from "../AdminBilingualInput";
import { ImageUpload } from "../AdminSharedUI";
import { CollectionEditor, moveEntry } from "./WorkDeskContentEditor";

interface WorkApproachContentEditorProps {
  content: WorkApproachContent;
  language: keyof Bilingual;
  mode: PortfolioMode;
  onLabelChange: (label: Bilingual) => void;
  onChange: (update: (current: WorkApproachModeContent) => WorkApproachModeContent) => void;
}

export function WorkApproachContentEditor({ content, language, mode, onLabelChange, onChange }: WorkApproachContentEditorProps) {
  const copy = content[mode];
  const prefix = `work-approach-${mode}`;
  const photoId = `${prefix}-photo`;
  const setModeField = <K extends keyof WorkApproachModeContent>(key: K, value: WorkApproachModeContent[K]) =>
    onChange((current) => ({ ...current, [key]: value }));
  const updateSteps = (update: (steps: WorkApproachStep[]) => WorkApproachStep[]) =>
    onChange((current) => ({ ...current, steps: update(current.steps) }));
  const setStepField = (id: string, key: "title" | "description", value: Bilingual) =>
    updateSteps((steps) => steps.map((step) => step.id === id ? { ...step, [key]: value } : step));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)]">
      <div className="min-w-0 space-y-6">
        <FieldGroup>
          <BilingualInput
            id="work-approach-label"
            label="Label bagian"
            value={content.label}
            onChange={onLabelChange}
            hint="Label ini berlaku untuk Mode FAT dan Mode Seni."
          />
          <BilingualInput id={`${prefix}-title`} label="Judul utama" value={copy.title} onChange={(value) => setModeField("title", value)} />
          <BilingualInput id={`${prefix}-description`} label="Deskripsi Singkat" value={copy.description} onChange={(value) => setModeField("description", value)} multiline />
        </FieldGroup>
        <Field>
          <FieldLabel htmlFor={photoId}>Media bagian ini</FieldLabel>
          <ImageUpload
            label="Foto atau video"
            allowVideo
            value={workImageUrl(copy.photoUrl)}
            onChange={(value) => setModeField("photoUrl", value)}
            className="mb-0"
          />
        </Field>
      </div>
      <Field className="lg:col-start-1 lg:row-start-2">
        {isMediaCarouselValue(copy.photoUrl) && workImageUrl(copy.photoUrl) ? (
          <FieldDescription id={`${photoId}-hint`}>
            Mode carousel aktif ({parseMediaList(copy.photoUrl).length} slide). Kelola urutan atau tambah media pada panel di atas.
          </FieldDescription>
        ) : (
          <>
            <ValidatedInput
              id={photoId}
              aria-label="URL atau path media"
              aria-describedby={`${photoId}-hint`}
              value={copy.photoUrl}
              onChange={(event) => setModeField("photoUrl", event.target.value)}
              placeholder="https://… atau /assets/…"
            />
            <FieldDescription id={`${photoId}-hint`}>Unggah foto atau video, pilih Mode Carousel untuk beberapa foto, atau isi URL. Kosongkan untuk menyembunyikan media.</FieldDescription>
          </>
        )}
      </Field>
      <WorkApproachPreview content={content} language={language} mode={mode} />
      <BilingualInput
        id={`${prefix}-alt`}
        label="Teks Alternatif Media"
        hint="Teks alternatif atau deskripsi media untuk pembaca layar."
        value={copy.photoAlt}
        onChange={(value) => setModeField("photoAlt", value)}
        className="lg:col-start-2 lg:row-start-2"
      />
      <div className="min-w-0 lg:col-span-2">
        <h3 className="text-sm font-semibold">Langkah Kerja</h3>
        <CollectionEditor
          name="Langkah"
          items={copy.steps}
          itemsClassName="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          collapsible={false}
          iconActions
          getTitle={(step, index) => step.title[language] || step.title.id || step.title.en || `Langkah ${index + 1}`}
          onAdd={() => {
            const id = crypto.randomUUID();
            updateSteps((steps) => [...steps, { id, title: { id: "", en: "" }, description: { id: "", en: "" } }]);
          }}
          onRemove={(id) => updateSteps((steps) => steps.filter((step) => step.id !== id))}
          onMove={(id, direction) => updateSteps((steps) => moveEntry(steps, id, direction))}
          renderFields={(step) => (
            <FieldGroup>
              <BilingualInput id={`${prefix}-${step.id}-title`} label="Judul Langkah" value={step.title} onChange={(value) => setStepField(step.id, "title", value)} />
              <BilingualInput id={`${prefix}-${step.id}-description`} label="Deskripsi Langkah" value={step.description} onChange={(value) => setStepField(step.id, "description", value)} multiline />
            </FieldGroup>
          )}
        />
      </div>
    </div>
  );
}

const desktopPreviewWidth = 1280;
const desktopPreviewHeight = 640;

function WorkApproachPreview({ content, language, mode }: { content: WorkApproachContent; language: keyof Bilingual; mode: PortfolioMode }) {
  const panel = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ scale: 1, height: desktopPreviewHeight });
  const copy = content[mode];
  const previewContent = {
    ...content,
    [mode]: { ...copy, photoUrl: workImageUrl(copy.photoUrl.trim()) },
  };

  useLayoutEffect(() => {
    const element = panel.current;
    const scene = canvas.current;
    if (!element || !scene) return;

    const fitPreview = () => {
      const scale = Math.min(1, element.clientWidth / desktopPreviewWidth);
      const height = scene.offsetHeight * scale;
      setSize((current) => current.scale === scale && current.height === height ? current : { scale, height });
    };
    fitPreview();
    const observer = new ResizeObserver(fitPreview);
    observer.observe(element);
    observer.observe(scene);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="flex min-w-0 flex-col lg:col-start-2 lg:row-start-1 lg:[contain:size]">
      <h4 className="mb-1.5 text-xs font-medium">Pratinjau Langsung</h4>
      <div
        ref={panel}
        role="region"
        aria-label={`Pratinjau Cara Saya Bekerja ${portfolioModeLabels[mode]}`}
        tabIndex={0}
        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-neutral-950 font-sans text-white focus-visible:outline-2 focus-visible:outline-ring lg:overflow-y-auto"
      >
        <div className="relative my-auto w-full shrink-0 lg:h-[var(--preview-height)]" style={{ "--preview-height": `${size.height}px` } as CSSProperties}>
          <div
            ref={canvas}
            className="@container w-full [--primary:#3b82f6] lg:absolute lg:top-0 lg:left-1/2 lg:w-[var(--preview-width)] lg:origin-top lg:-translate-x-1/2 lg:[transform:scale(var(--preview-scale))] lg:[--work-approach-preview-height:var(--preview-desktop-height)]"
            style={{
              "--preview-width": `${desktopPreviewWidth}px`,
              "--preview-desktop-height": `${desktopPreviewHeight}px`,
              "--preview-scale": size.scale,
            } as CSSProperties}
          >
            <WorkApproachComposition content={previewContent} lang={language} mode={mode} isDark />
          </div>
        </div>
      </div>
    </div>
  );
}
