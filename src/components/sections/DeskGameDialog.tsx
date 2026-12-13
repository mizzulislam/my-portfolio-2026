import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "../../lib/utils";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import { DeskDialogClose } from "./DeskObjectControls";
import type { WorkNote } from "@/src/features/work-experience/workDeskContent";

export const deskGameDialogControl =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-sm px-3 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40";

interface DeskGameDialogPanelProps {
  title: string;
  hideTitle?: boolean;
  description: string;
  closeLabel: string;
  onClose: () => void;
  onCloseAutoFocus?: ComponentProps<typeof Dialog.Content>["onCloseAutoFocus"];
  reducedMotion: boolean;
  nested?: boolean;
  avatar?: Pick<WorkNote, "avatar" | "left" | "top" | "width">;
  children: ReactNode;
  footer: ReactNode;
}

export function DeskGameDialogPanel({
  title,
  hideTitle,
  description,
  closeLabel,
  onClose,
  onCloseAutoFocus,
  reducedMotion,
  nested,
  avatar,
  children,
  footer,
}: DeskGameDialogPanelProps) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className={cn("fixed inset-0 bg-black/45 dark:bg-black/65", nested ? "z-[1200]" : "z-[1100]")} />
      <Dialog.Content asChild onCloseAutoFocus={onCloseAutoFocus}>
        <motion.div
          data-lenis-prevent
          initial={reducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.22 }}
          className={cn(
            "fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] mx-auto max-w-[720px] rounded-sm border border-border bg-card/95 text-card-foreground shadow-2xl backdrop-blur-xs sm:bottom-8",
            nested ? "z-[1201]" : "z-[1101]",
          )}
        >
          <Dialog.Title className={hideTitle ? "sr-only" : "absolute -top-3.5 left-4 max-w-[calc(100%-2rem)] truncate rounded-sm border border-border bg-card px-3 py-1 text-xs font-bold"}>
            {title}
          </Dialog.Title>
          <Dialog.Description className="sr-only">{description}</Dialog.Description>
          <DeskDialogClose label={closeLabel} onClick={onClose} className="top-2 right-2 lg:hidden" />
          <Dialog.Close aria-label={closeLabel} className={cn(deskGameDialogControl, "absolute right-1.5 top-1.5 z-10 hidden w-10 px-0 lg:inline-flex")}>
            <X className="size-4" aria-hidden="true" />
          </Dialog.Close>

          <div className={cn(
            "grid max-h-[65dvh] items-start gap-3 overflow-y-auto px-4 pb-4 pt-7 sm:items-end sm:gap-5 sm:px-6 sm:pb-5",
            avatar?.avatar ? "grid-cols-[3rem_minmax(0,1fr)] sm:grid-cols-[7rem_minmax(0,1fr)]" : "grid-cols-1",
          )}>
            {avatar?.avatar && (
              <AssetImage
                src={avatar.avatar}
                alt=""
                className="relative h-16 select-none object-contain object-bottom sm:h-28"
                style={{ left: `${avatar.left}%`, top: `${avatar.top}px`, width: `${avatar.width}%` }}
                draggable={false}
              />
            )}
            {children}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-1.5 sm:px-5">
            {footer}
          </div>
        </motion.div>
      </Dialog.Content>
    </Dialog.Portal>
  );
}

export function DeskGameDialogText({ text, reducedMotion }: { text: string; reducedMotion: boolean }) {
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
    <p className="relative leading-relaxed" onClick={() => setSkipped(true)}>
      <span className="invisible" aria-hidden="true">{text}</span>
      <span className="absolute inset-0" aria-hidden="true">
        {complete ? text : text.slice(0, count)}
        {!complete && <span className="ml-0.5 inline-block h-[0.95em] w-0.5 translate-y-0.5 bg-primary motion-safe:animate-pulse" />}
      </span>
      <span className="sr-only">{text}</span>
    </p>
  );
}
