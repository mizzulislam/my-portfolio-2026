import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import { Tooltip } from "../ui/Tooltip";

const notes = [
  {
    avatar: "Animated Speaker with Blue Jacket and Book.webp",
    avatarSize: "w-full h-16 sm:h-28",
    avatarPosition: "left-0 top-0",
    accent: "text-amber-600 dark:text-amber-300",
    id: { title: "Cara saya bekerja", text: "Kalau datanya berantakan, saya mulai dengan merapikannya. Setelah cek silang angkanya, saya cari cara paling sederhana untuk menjelaskan hasilnya." },
    en: { title: "How I work", text: "When the data is messy, I start by tidying it up. After cross-checking the numbers, I look for the simplest way to explain what they show." },
  },
  {
    avatar: "Thoughtful Anime Character with Tablet.webp",
    avatarSize: "w-full h-16 sm:h-28",
    avatarPosition: "left-0 top-0",
    accent: "text-blue-600 dark:text-blue-300",
    id: { title: "Hal yang bikin saya penasaran", text: "Kalau satu tugas di spreadsheet terus berulang, saya jadi penasaran: bagian mana yang bisa diotomasi supaya sisanya lebih enak dikerjakan?" },
    en: { title: "What makes me curious", text: "When a spreadsheet task keeps coming back, I wonder which part I could automate to make the rest easier." },
  },
  {
    avatar: "Dynamic Presenter with Heart Pin.webp",
    avatarSize: "w-full h-16 sm:h-28",
    avatarPosition: "left-0 top-0",
    accent: "text-emerald-700 dark:text-emerald-300",
    id: { title: "Fun fact", text: "Di portofolio ini, laptop dan stiker organisasi bisa dibuka. Sticky notes ini juga punya dialognya sendiri. Selamat datang di meja kerja versi ilustrasi!" },
    en: { title: "Fun fact", text: "On this portfolio, you can open the laptop and the organization stickers. These sticky notes have their own dialogue too. Welcome to the illustrated version of my desk!" },
  },
  {
    avatar: "Focused Coder Typing in Perspective.webp",
    avatarSize: "w-full h-16 sm:h-28",
    avatarPosition: "left-0 top-0",
    accent: "text-rose-600 dark:text-rose-300",
    id: { title: "Sedang saya kerjakan", text: "Saya sedang mengembangkan portofolio interaktif ini. Tiap benda punya peran sendiri, dan saya lagi merapikan bagaimana semuanya terasa menyatu di satu meja." },
    en: { title: "What I’m working on", text: "I’m building this interactive portfolio. Each object has its own role, and I’m refining how they all fit together on one desk." },
  },
] as const;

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

export function StickyNotesGameDialog({ lang, disabled }: { lang: "id" | "en"; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const reducedMotion = useReducedMotion() ?? false;
  const isIndonesian = lang === "id";
  const triggerLabel = isIndonesian ? "Catatan & Aktivitas" : "Notes & Activities";
  const note = notes[index];
  const copy = note[lang];
  const isLast = index === notes.length - 1;

  return (
    <Dialog.Root
      open={open && !disabled}
      onOpenChange={(nextOpen) => {
        if (nextOpen) setIndex(0);
        setOpen(nextOpen);
      }}
    >
      <Tooltip label={triggerLabel} side="top" delay={60} triggerClassName="absolute left-[30%] top-[11%] z-20 block w-[18%]">
        <Dialog.Trigger asChild>
          <motion.button
            type="button"
            disabled={disabled}
            aria-label={triggerLabel}
            whileHover={disabled || reducedMotion ? undefined : { y: -3, scale: 1.03 }}
            transition={{ type: "spring", stiffness: 480, damping: 28 }}
            className="block w-full cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default"
          >
            <AssetImage
              src="/assets/creative-ledger/work/sticky-notes.webp"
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
            <Dialog.Title className="absolute -top-3.5 left-4 rounded-sm border border-border bg-card px-3 py-1 text-xs font-bold">
              Muhammad Izzul Islam
            </Dialog.Title>
            <Dialog.Description className="sr-only">
              {isIndonesian ? "Empat catatan singkat dari Izzul." : "Four short notes from Izzul."}
            </Dialog.Description>
            <Dialog.Close aria-label={isIndonesian ? "Tutup" : "Close"} className={`${controlClass} absolute right-1.5 top-1.5 z-10 w-10 px-0`}>
              <X className="size-4" aria-hidden="true" />
            </Dialog.Close>

            <div className="grid max-h-[65dvh] grid-cols-[3rem_minmax(0,1fr)] items-start gap-3 overflow-y-auto px-4 pb-4 pt-7 sm:grid-cols-[7rem_minmax(0,1fr)] sm:items-end sm:gap-5 sm:px-6 sm:pb-5">
              <img
                src={`/assets/creative-ledger/work/avatars/${encodeURIComponent(note.avatar)}`}
                alt=""
                className={`relative select-none object-contain object-bottom ${note.avatarSize} ${note.avatarPosition}`}
                draggable={false}
              />
              <div aria-live="polite" aria-atomic="true">
                <h3 className={`mb-1 pr-7 text-base font-semibold ${note.accent}`}>{copy.title}</h3>
                <NoteText key={`${lang}-${index}`} text={copy.text} reducedMotion={reducedMotion} />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-1.5 sm:px-5">
              <button
                type="button"
                className={controlClass}
                disabled={index === 0}
                onClick={() => setIndex(index - 1)}
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                {isIndonesian ? "Kembali" : "Back"}
              </button>
              <span className="text-xs tabular-nums text-muted-foreground">{index + 1} / {notes.length}</span>
              <button
                type="button"
                className={controlClass}
                onClick={() => isLast ? setOpen(false) : setIndex(index + 1)}
              >
                {isLast ? (isIndonesian ? "Selesai" : "Done") : (isIndonesian ? "Lanjut" : "Next")}
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
