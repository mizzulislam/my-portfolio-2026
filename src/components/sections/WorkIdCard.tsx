import * as Dialog from "@radix-ui/react-dialog";
import { useLenis } from "lenis/react";
import { motion, useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { MOTION_DURATIONS } from "../../lib/motion-tokens";
import { lockPageScroll } from "../../lib/pageScrollLock";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import { Tooltip } from "../ui/Tooltip";
import { cn } from "../../lib/utils";
import { DeskDialogClose, deskTouchGlow } from "./DeskObjectControls";
import { captureDeskView, restoreDeskView, type DeskView } from "../../lib/deskView";
import type { DeskObjectPreview } from "@/src/features/desk-tour/useDeskObjectPreview";
import { deskAssetPlacement } from "@/src/features/work-experience/deskAssets";
import { WorkBadge } from "@/src/features/work-experience/WorkBadge";
import { DEFAULT_WORK_DESK, workImageUrl } from "@/src/features/work-experience/workDeskContent";
import type { LandingContent } from "@/src/types/siteSettings";

// Trace the lanyard's silhouette and strap opening so exposed notebook pixels pass through.
const lanyardHitArea = `polygon(evenodd,
  70% 8%, 63% 6%, 50% 8%, 31% 17%, 28% 20%, 25% 24%, 23% 36%,
  25% 39%, 29% 41%, 29% 45%, 21% 48%, 19.5% 51%, 32% 93%,
  34% 95%, 37% 95%, 65% 87.5%, 67% 85.5%, 67% 81.5%, 51% 42.5%,
  48% 41%, 38% 43%, 39% 41%, 44% 39%, 66% 37.5%, 72% 35.5%,
  76% 32%, 78% 27%, 78% 21%, 75% 12%, 70% 8%,
  70.5% 21.5%, 68% 23.5%, 64% 25%, 44% 26.8%, 38% 29%,
  35.5% 31%, 34.5% 30%, 35.5% 28%, 40% 25%, 57% 18.8%,
  65% 18.6%, 70.5% 21.5%, 70% 8%
)`;

export function WorkIdCard({ lang, disabled, content, fullName, touch }: {
  lang: "id" | "en";
  disabled: boolean;
  content: LandingContent;
  fullName: string;
  touch: DeskObjectPreview;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const viewRef = useRef<DeskView | null>(null);
  const lenis = useLenis();
  const reducedMotion = useReducedMotion();
  const isIndonesian = lang === "id";
  const { labels, assets, showCardHolder } = content.work_desk;
  const label = labels.profileTooltip[lang];
  const triggerLabel = label || DEFAULT_WORK_DESK.labels.profileTooltip[lang];
  const title = labels.profileTitle[lang] || DEFAULT_WORK_DESK.labels.profileTitle[lang];
  const available = showCardHolder || Boolean(workImageUrl(content.work_id_card_image_url));
  const showDialog = isOpen && available && !disabled;

  useLayoutEffect(() => {
    if (!showDialog) return;

    const wasScrollingEnabled = lenis && !lenis.isStopped;

    const releaseScroll = lockPageScroll();
    if (wasScrollingEnabled) lenis.stop();

    return () => {
      releaseScroll();
      if (wasScrollingEnabled) lenis.start();
    };
  }, [showDialog, lenis]);

  if (!available) return null;

  return (
    <Dialog.Root open={showDialog} onOpenChange={setIsOpen}>
      <Tooltip
        label={label}
        side="top"
        delay={60}
        deskTrigger
        triggerClassName={cn(
          "pointer-events-none absolute z-10 block rounded-md transition-[filter] duration-200 motion-reduce:transition-none has-[button:hover]:drop-shadow-[0_0_7px_rgba(255,255,255,0.5)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary",
          deskAssetPlacement.lanyard,
          touch.preview?.object === "id-card" && deskTouchGlow,
        )}
      >
        <Dialog.Trigger asChild>
          <motion.button
            type="button"
            data-desk-tour="id-card"
            data-desk-object="id-card"
            disabled={disabled}
            aria-label={triggerLabel}
            onClick={(event) => {
              if (touch.activate(event, triggerLabel)) viewRef.current = captureDeskView(event.currentTarget);
            }}
            whileHover={disabled || reducedMotion ? undefined : { y: -5, scale: 1.03 }}
            transition={{ type: "spring", stiffness: 520, damping: 28 }}
            style={{ clipPath: lanyardHitArea }}
            className="pointer-events-auto block w-full cursor-pointer focus-visible:outline-none disabled:pointer-events-none"
          >
            <AssetImage
              src={assets.lanyard}
              alt=""
              draggable={false}
              className="pointer-events-none block h-auto w-full select-none"
            />
          </motion.button>
        </Dialog.Trigger>
      </Tooltip>

      <Dialog.Portal>
        <Dialog.Overlay asChild>
          <motion.div
            data-lenis-prevent
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: MOTION_DURATIONS.relaxed, ease: "easeOut" }}
            className="fixed inset-0 z-[1100] bg-slate-950/55 backdrop-blur-[2px]"
          />
        </Dialog.Overlay>
        <Dialog.Content
          data-lenis-prevent
          onCloseAutoFocus={(event) => {
            if (!viewRef.current) return;
            event.preventDefault();
            const view = viewRef.current;
            viewRef.current = null;
            window.requestAnimationFrame(() => restoreDeskView(view));
          }}
          style={{ pointerEvents: "none" }}
          className="fixed inset-0 z-[1101] outline-none"
        >
          <Dialog.Title className="sr-only">
            {title}
          </Dialog.Title>
          <Dialog.Description className="sr-only">
            {labels.profileDescription[lang]}
          </Dialog.Description>
          <DeskDialogClose
            label={isIndonesian ? "Tutup kartu profil" : "Close profile card"}
            onClick={() => setIsOpen(false)}
            className="pointer-events-auto border-white/25 bg-slate-950/40 text-white hover:bg-slate-950/70"
          />
          <WorkBadge content={content} fullName={fullName} lang={lang} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
