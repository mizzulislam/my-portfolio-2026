import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import { Tooltip } from "../ui/Tooltip";
import { DEFAULT_WORK_DESK, noteAccents, type WorkDeskContent } from "@/src/features/work-experience/workDeskContent";

const controlClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-sm px-3 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40";

function NoteText({ text, reducedMotion }: { text: string; reducedMotion: boolean }) {
  const [count, setCount] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const complete = reducedMotion || skipped || count >= text.length;

  useEffect(() => {
    if (reducedMotion || skipped) return;

    let nextCount = 0;
    const timer = window.setInterval(() => {
      nextCount += 2;
      setCount(nextCount);
      if (nextCount >= text.length) window.clearInterval(timer);
    }, 22);

    return () => window.clearInterval(timer);
  }, [text, reducedMotion, skipped]);

  return (
    <p
      className="relative leading-relaxed"
      onClick={() => setSkipped(true)}
    >
      <span className="invisible" aria-hidden="true">{text}</span>
      <span className="absolute inset-0" aria-hidden="true">
        {complete ? text : text.slice(0, count)}
        {!complete && <span className="ml-0.5 inline-block h-[0.95em] w-0.5 translate-y-0.5 bg-primary motion-safe:animate-pulse" />}
      </span>
      <span className="sr-only">{text}</span>
    </p>
  );
}

export function StickyNotesGameDialog({ lang, disabled, content }: {
  lang: "id" | "en";
  disabled: boolean;
  content: WorkDeskContent;
}) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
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
      <Tooltip label={text("notesTooltip")} side="top" delay={60} triggerClassName="absolute left-[30%] top-[11%] z-20 block w-[18%]">
        <Dialog.Trigger asChild>
          <motion.button
            type="button"
            disabled={disabled}
            aria-label={accessible("notesTooltip")}
            whileHover={disabled || reducedMotion ? undefined : { y: -3, scale: 1.03 }}
            transition={{ type: "spring", stiffness: 480, damping: 28 }}
            className="block w-full cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default"
          >
            <AssetImage
              src={assets.stickyNotes}
              alt=""
              draggable={false}
              className="block h-auto w-full select-none drop-shadow-[0_3px_6px_rgba(15,23,42,0.22)]"
            />
          </motion.button>
        </Dialog.Trigger>
      </Tooltip>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1100] bg-black/45 dark:bg-black/65" />
        <Dialog.Content asChild>
          <motion.div
            data-lenis-prevent
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[1101] mx-auto max-w-[720px] rounded-sm border border-border bg-card/95 text-card-foreground shadow-2xl backdrop-blur-xs sm:bottom-8"
          >
            <Dialog.Title className={text("notesTitle") ? "absolute -top-3.5 left-4 max-w-[calc(100%-2rem)] truncate rounded-sm border border-border bg-card px-3 py-1 text-xs font-bold" : "sr-only"}>
              {accessible("notesTitle")}
            </Dialog.Title>
            <Dialog.Description className="sr-only">
              {text("notesDescription")}
            </Dialog.Description>
            <Dialog.Close aria-label={accessible("close")} className={`${controlClass} absolute right-1.5 top-1.5 z-10 w-10 px-0`}>
              <X className="size-4" aria-hidden="true" />
            </Dialog.Close>

            <div className={`grid max-h-[65dvh] items-start gap-3 overflow-y-auto px-4 pb-4 pt-7 sm:items-end sm:gap-5 sm:px-6 sm:pb-5 ${note.avatar ? "grid-cols-[3rem_minmax(0,1fr)] sm:grid-cols-[7rem_minmax(0,1fr)]" : "grid-cols-1"}`}>
              {note.avatar && <AssetImage
                src={note.avatar}
                alt=""
                className="relative h-16 select-none object-contain object-bottom sm:h-28"
                style={{ left: `${note.left}%`, top: `${note.top}px`, width: `${note.width}%` }}
                draggable={false}
              />}
              <div aria-live="polite" aria-atomic="true">
                {note.title[lang] && <h3 className={`mb-1 pr-7 text-base font-semibold ${noteAccents[note.accent]}`}>{note.title[lang]}</h3>}
                {note.text[lang] && <NoteText key={`${lang}-${note.id}-${note.text[lang]}`} text={note.text[lang]} reducedMotion={reducedMotion} />}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-1.5 sm:px-5">
              <button
                type="button"
                className={controlClass}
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
                className={controlClass}
                aria-label={accessible(isLast ? "notesDone" : "notesNext")}
                onClick={() => isLast ? setOpen(false) : setIndex(page + 1)}
              >
                {text(isLast ? "notesDone" : "notesNext")}
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
