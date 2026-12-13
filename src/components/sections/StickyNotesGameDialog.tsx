import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import { Tooltip } from "../ui/Tooltip";
import { cn } from "../../lib/utils";
import { deskTouchGlow } from "./DeskObjectControls";
import { DeskGameDialogPanel, DeskGameDialogText, deskGameDialogControl } from "./DeskGameDialog";
import { captureDeskView, restoreDeskView, type DeskView } from "../../lib/deskView";
import type { DeskObjectPreview } from "@/src/features/desk-tour/useDeskObjectPreview";
import { DEFAULT_WORK_DESK, noteAccents, type WorkDeskContent } from "@/src/features/work-experience/workDeskContent";

export function StickyNotesGameDialog({ lang, disabled, content, touch }: {
  lang: "id" | "en";
  disabled: boolean;
  content: WorkDeskContent;
  touch: DeskObjectPreview;
}) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const viewRef = useRef<DeskView | null>(null);
  const reducedMotion = useReducedMotion() ?? false;
  const { labels, assets, notes } = content;
  const page = Math.min(index, notes.length - 1);
  const note = notes[page];
  if (!note) return null;
  const text = (key: keyof typeof labels) => labels[key][lang];
  const accessible = (key: keyof typeof labels) => text(key) || DEFAULT_WORK_DESK.labels[key][lang];
  const isLast = page === notes.length - 1;

  return (
    <Dialog.Root
      open={open && !disabled}
      onOpenChange={(nextOpen) => {
        if (nextOpen) setIndex(0);
        setOpen(nextOpen);
      }}
    >
      <Tooltip label={text("notesTooltip")} side="top" delay={60} deskTrigger triggerClassName="absolute left-[30%] top-[11%] z-20 block w-[18%]">
        <Dialog.Trigger asChild>
          <motion.button
            type="button"
            data-desk-tour="notes"
            data-desk-object="notes"
            disabled={disabled}
            aria-label={accessible("notesTooltip")}
            onClick={(event) => {
              if (touch.activate(event, accessible("notesTooltip"))) viewRef.current = captureDeskView(event.currentTarget);
            }}
            whileHover={disabled || reducedMotion ? undefined : { y: -3, scale: 1.03 }}
            transition={{ type: "spring", stiffness: 480, damping: 28 }}
            className="block w-full cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default"
          >
            <AssetImage
              src={assets.stickyNotes}
              alt=""
              draggable={false}
              className={cn(
                "block h-auto w-full select-none",
                touch.preview?.object === "notes" ? deskTouchGlow : "drop-shadow-[0_3px_6px_rgba(15,23,42,0.22)]",
              )}
            />
          </motion.button>
        </Dialog.Trigger>
      </Tooltip>

      <DeskGameDialogPanel
        title={accessible("notesTitle")}
        hideTitle={!text("notesTitle")}
        description={text("notesDescription")}
        closeLabel={accessible("close")}
        onClose={() => setOpen(false)}
        onCloseAutoFocus={(event) => {
          if (!viewRef.current) return;
          event.preventDefault();
          const view = viewRef.current;
          viewRef.current = null;
          window.requestAnimationFrame(() => restoreDeskView(view));
        }}
        reducedMotion={reducedMotion}
        avatar={note}
        footer={(
          <>
            <button
              type="button"
              className={deskGameDialogControl}
              disabled={page === 0}
              aria-label={accessible("notesBack")}
              onClick={() => setIndex(page - 1)}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              {text("notesBack")}
            </button>
            <span className="text-xs tabular-nums text-muted-foreground">{page + 1} / {notes.length}</span>
            <button
              type="button"
              className={deskGameDialogControl}
              aria-label={accessible(isLast ? "notesDone" : "notesNext")}
              onClick={() => isLast ? setOpen(false) : setIndex(page + 1)}
            >
              {text(isLast ? "notesDone" : "notesNext")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </>
        )}
      >
        <div aria-live="polite" aria-atomic="true">
          {note.title[lang] && <h3 className={`mb-1 pr-10 text-base font-semibold lg:pr-7 ${noteAccents[note.accent]}`}>{note.title[lang]}</h3>}
          {note.text[lang] && (
            <DeskGameDialogText key={`${lang}-${note.id}-${note.text[lang]}`} text={note.text[lang]} reducedMotion={reducedMotion} />
          )}
        </div>
      </DeskGameDialogPanel>
    </Dialog.Root>
  );
}
