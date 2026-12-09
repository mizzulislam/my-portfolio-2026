import * as Dialog from "@radix-ui/react-dialog";
import { useLenis } from "lenis/react";
import { motion, useReducedMotion } from "motion/react";
import { useLayoutEffect, useState } from "react";
import { useSiteSettings } from "../../hooks/useSiteSettings";
import { getSafeImageUrl } from "../../lib/imageHelper";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import { Tooltip } from "../ui/Tooltip";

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

export function WorkIdCard({ lang, disabled }: { lang: "id" | "en"; disabled: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const lenis = useLenis();
  const { full_name: fullName, landing_content: content } = useSiteSettings();
  const reducedMotion = useReducedMotion();
  const isIndonesian = lang === "id";
  const label = isIndonesian ? "Lihat Status Kerja" : "Check Work Status";
  const cardImage = getSafeImageUrl(content.work_id_card_image_url);
  const customHolderImage = getSafeImageUrl(content.work_id_card_holder_url);
  const holderImage = customHolderImage || "/assets/creative-ledger/work/id-card-holder.webp";

  useLayoutEffect(() => {
    if (!isOpen) return;

    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    const wasScrollingEnabled = lenis && !lenis.isStopped;

    root.style.overflow = "hidden";
    if (wasScrollingEnabled) lenis.stop();

    return () => {
      root.style.overflow = previousOverflow;
      if (wasScrollingEnabled) lenis.start();
    };
  }, [isOpen, lenis]);

  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
      <Tooltip
        label={label}
        side="top"
        delay={60}
        triggerClassName="pointer-events-none absolute left-[8%] top-[6%] z-10 block w-[80%] rounded-md transition-[filter] duration-200 motion-reduce:transition-none has-[button:hover]:drop-shadow-[0_0_7px_rgba(255,255,255,0.5)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary"
      >
        <Dialog.Trigger asChild>
          <motion.button
            type="button"
            disabled={disabled}
            aria-label={label}
            whileHover={disabled || reducedMotion ? undefined : { y: -5, scale: 1.03 }}
            transition={{ type: "spring", stiffness: 520, damping: 28 }}
            style={{ clipPath: lanyardHitArea }}
            className="pointer-events-auto block w-full cursor-pointer focus-visible:outline-none disabled:pointer-events-none"
          >
            <AssetImage
              src="/assets/creative-ledger/work/lanyard-id.webp"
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
            transition={{ duration: 0.28, ease: "easeOut" }}
            className="fixed inset-0 z-[1100] bg-slate-950/55 backdrop-blur-[2px]"
          />
        </Dialog.Overlay>
        <Dialog.Content
          data-lenis-prevent
          style={{
            maxWidth: customHolderImage
              ? "min(21rem, calc((100dvh - 4rem) * 2 / 3))"
              : "min(28rem, calc((100dvh - 4rem) * 1800 / 2109))",
          }}
          className="fixed left-1/2 top-1/2 z-[1101] w-[calc(100%_-_2rem)] -translate-x-1/2 -translate-y-1/2 overflow-visible outline-none"
        >
          <Dialog.Title className="sr-only">
            {isIndonesian ? "Kartu Profil" : "Profile Card"}
          </Dialog.Title>
          <Dialog.Description className="sr-only">
            {isIndonesian ? "Klik di luar kartu untuk menutup." : "Click outside the card to close."}
          </Dialog.Description>
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, x: -36, rotate: -3, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, rotate: 0, scale: 1 }}
            transition={{
              duration: 0.42,
              ease: [0.22, 1, 0.36, 1],
              opacity: { duration: 0.26, ease: "easeOut" },
            }}
            className={`relative origin-top ${customHolderImage ? "aspect-[2/3]" : "aspect-[1800/2109]"}`}
          >
            {cardImage && (
              <AssetImage
                src={cardImage}
                alt={isIndonesian ? `Desain kartu profil ${fullName}` : `Profile card design for ${fullName}`}
                className={`absolute ${customHolderImage
                  ? "left-[10%] top-[15%] h-[80%] w-[80%] object-contain"
                  : "left-[18%] top-[14.5%] h-[79.5%] w-[64%] rounded-[3%] object-cover"}`}
              />
            )}
            <AssetImage
              src={holderImage}
              alt=""
              className="pointer-events-none absolute inset-0 size-full object-contain"
              fallback={
                <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                  <div className="absolute left-[6%] top-[5%] h-[10%] w-[88%] rounded-t-xl border border-b-0 border-slate-400 bg-slate-200">
                    <div className="absolute left-1/2 top-1/2 h-1.5 w-[18%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-600" />
                  </div>
                  <div className="absolute bottom-[2%] left-[6%] top-[15%] w-[88%] rounded-b-xl border-x-[10px] border-b-[12px] border-slate-300" />
                </div>
              }
            />
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
