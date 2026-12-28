import { useSectionPreload } from "../../hooks/useSectionPreload";
import { useSectionActivity } from "../../hooks/useSectionActivity";
import { isVideoMediaUrl } from "@/src/lib/mediaTypes";
import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type MouseEvent, type Ref, type RefObject } from "react";
import { ArrowDownRight } from "lucide-react";
import { useLenis } from "lenis/react";
import { animate, cubicBezier, motion, transform, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionStyle, type MotionValue } from "motion/react";
import { AssetImage } from "../ui/creative-ledger/AssetImage";
import { DEFAULT_WORK_APPROACH, getWorkApproachSteps, type WorkApproachContent } from "@/src/types/workApproachContent";
import type { PortfolioMode } from "@/src/types/portfolioMode";

const photos = {
  analyst: { asset: "izzul-2", height: 595, position: "object-[25%_85%]" },
  creator: { asset: "izzul-1", height: 599, position: "object-[50%_85%]" },
};

const revealEase = cubicBezier(0.4, 0, 0.25, 1);
const revealTiming = {
  sectionTitle: 0,
  headline: 0.32,
  description: 0.8,
  stepStagger: 0.48,
  projects: 1.96,
  entranceDuration: 0.64,
  lineStagger: 0.11,
};
const revealTrigger = 0.1;
const mobilePhotoSpring = { stiffness: 210, damping: 30, restDelta: 0.0005, restSpeed: 0.01 };

function useTimedReveal(time: MotionValue<number>, start: number, distance = "100%") {
  const end = start + revealTiming.entranceDuration;
  const opacity = useTransform(() => transform(time.get(), [start, end], [0, 1], { ease: revealEase }));
  const y = useTransform(() => transform(opacity.get(), [0, 1], [distance, "0%"]));
  return { opacity, y };
}

function WorkApproachLine({ text, time, start }: {
  text: string;
  time: MotionValue<number>;
  start: number;
}) {
  const reveal = useTimedReveal(time, start);

  return (
    <span className="block overflow-hidden">
      <motion.span style={reveal} className="block whitespace-nowrap">{text}</motion.span>
    </span>
  );
}

function WorkApproachText({ text, time, start, className }: {
  text: string;
  time?: MotionValue<number>;
  start: number;
  className: string;
}) {
  return time
    ? <AnimatedWorkApproachText text={text} time={time} start={start} className={className} />
    : <p className={className}>{text}</p>;
}

function AnimatedWorkApproachText({ text, time, start, className }: {
  text: string;
  time: MotionValue<number>;
  start: number;
  className: string;
}) {
  const textRef = useRef<HTMLSpanElement>(null);
  const near = useSectionPreload(textRef, 2.2);
  const reduced = useReducedMotion();
  const [lines, setLines] = useState<string[]>([]);
  const lineStagger = Math.min(revealTiming.lineStagger,
    (revealTiming.projects - start - revealTiming.entranceDuration) / Math.max(1, lines.length - 1));

  useLayoutEffect(() => {
    if (!near || reduced) return;
    const element = textRef.current;
    const node = element?.firstChild;
    if (!element || !node) return;

    const range = document.createRange();
    const measureLines = () => {
      const nextLines: string[] = [];
      let lineTop: number | undefined;
      let lineStart = 0;
      for (const word of text.matchAll(/\S+/g)) {
        const index = word.index;
        range.setStart(node, index);
        range.setEnd(node, index + word[0].length);
        const { top } = range.getBoundingClientRect();
        if (lineTop !== undefined && Math.abs(top - lineTop) > 1) {
          nextLines.push(text.slice(lineStart, index).trimEnd());
          lineStart = index;
        }
        lineTop = top;
      }
      nextLines.push(text.slice(lineStart));
      setLines(previous =>
        previous.length === nextLines.length && previous.every((line, i) => line === nextLines[i])
          ? previous
          : nextLines,
      );
    };

    // The first ResizeObserver delivery also measures the initial line breaks.
    const observer = new ResizeObserver(measureLines);
    observer.observe(element);
    document.fonts.addEventListener("loadingdone", measureLines);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", measureLines);
    };
  }, [text, near, reduced]);

  return (
    <p className={`relative ${className}`}>
      <span ref={textRef} className="block opacity-0 motion-reduce:opacity-100">{text}</span>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 motion-reduce:hidden">
        {lines.map((line, index) => (
          <WorkApproachLine
            key={index}
            text={line}
            time={time}
            start={start + index * lineStagger}
          />
        ))}
      </span>
    </p>
  );
}

function WorkApproachStep({
  title, description, index, time, progress,
}: {
  title: string;
  description: string;
  index: number;
  time: MotionValue<number>;
  progress: MotionValue<number>;
}) {
  const start = revealTiming.headline + index * revealTiming.stepStagger;
  const reveal = useTimedReveal(time, start);

  return (
    <motion.li
      style={{ opacity: reveal.opacity }}
      className="group/step relative overflow-hidden border-b border-current/15 motion-safe:transition-colors motion-safe:duration-200 motion-reduce:opacity-100! @min-[64rem]:hover:bg-primary/5"
    >
      {index === 0 && (
        <motion.span
          aria-hidden="true"
          style={{ scaleX: progress }}
          className="pointer-events-none absolute inset-x-0 top-0 h-px origin-left bg-primary motion-reduce:hidden"
        />
      )}
      <motion.div
        style={{ y: reveal.y }}
        className="grid grid-cols-[1.75rem_minmax(0,1fr)] items-baseline gap-2 py-3.5 motion-reduce:transform-none! @min-[40rem]:py-4"
      >
        <span
          aria-hidden="true"
          className="text-xs font-medium tabular-nums motion-safe:transition-colors motion-safe:duration-200 @min-[64rem]:group-hover/step:text-primary"
        >
          {String(index + 1).padStart(2, "0")}
        </span>
        <div>
          {title && <h3 className="font-display text-base font-bold wrap-anywhere">{title}</h3>}
          {description && <p className="mt-0.5 text-sm leading-relaxed opacity-75 wrap-anywhere motion-safe:transition-opacity motion-safe:duration-200 @min-[64rem]:group-hover/step:opacity-90">{description}</p>}
        </div>
      </motion.div>
    </motion.li>
  );
}

interface WorkApproachSectionProps {
  lang: "id" | "en";
  mode: PortfolioMode;
  isDark: boolean;
  content: WorkApproachContent;
}

export function WorkApproachSection({ lang, mode, isDark, content }: WorkApproachSectionProps) {
  const copy = content[mode];
  const label = content.label[lang].trim();
  const steps = getWorkApproachSteps(copy.steps, lang);
  const hasPhoto = !!copy.photoUrl;
  const ctaStart = revealTiming.projects + Math.max(0, steps.length - 3) * revealTiming.stepStagger;
  const revealDuration = ctaStart + revealTiming.entranceDuration;
  const sceneRef = useRef<HTMLDivElement>(null);
  const sceneSpacerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const photoTrackRef = useRef<HTMLDivElement>(null);
  const revealTrackRef = useRef<HTMLDivElement>(null);
  const photoSlotRef = useRef<HTMLDivElement>(null);
  const hasRevealed = useMotionValue(0);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress: photoProgress } = useScroll({
    target: photoTrackRef,
    offset: ["start end", "end end"],
  });
  const { scrollYProgress: revealScrollProgress } = useScroll({
    target: revealTrackRef,
    offset: ["start end", "end end"],
  });
  const revealTime = useMotionValue(0);
  const initialPhotoScale = useMotionValue(1);
  const initialPhotoX = useMotionValue(0);
  const initialPhotoY = useMotionValue(0);
  const contentOverflow = useMotionValue(0);
  const isCompactLayout = useMotionValue(false);
  const smoothPhotoProgress = useSpring(photoProgress, mobilePhotoSpring);
  const photoExpansion = useTransform(() => {
    const compact = isCompactLayout.get();
    const revealed = hasRevealed.get() === 1;
    const raw = photoProgress.get();
    const smooth = smoothPhotoProgress.get();
    if (!hasPhoto) return 0;
    const position = compact ? smooth : raw;
    // On mobile after Section 5 has revealed, wait until upward pan exposes top edge cleanly (<= 0.50) before scaling media
    const mapped = compact && revealed ? position / 0.5 : position;
    const progress = Math.min(1, Math.max(0, mapped));
    return 1 - progress * progress * (3 - 2 * progress);
  });
  const labelReveal = useTimedReveal(revealTime, revealTiming.sectionTitle);
  const stepsProgress = useTransform(() => transform(revealTime.get(), [revealTiming.headline, ctaStart], [0, 1]));
  const ctaReveal = useTimedReveal(revealTime, ctaStart, "45%");
  const revealedPointerEvents = useTransform(() => revealTime.get() >= revealDuration ? "auto" : "none");
  const contentPan = useTransform(() => {
    const compact = isCompactLayout.get();
    const revealed = hasRevealed.get() === 1;
    const rawPhoto = photoProgress.get();
    const revealPan = transform(
      revealTime.get(),
      [revealTiming.description + 0.45, ctaStart],
      [0, 1],
    );
    if (compact && revealed) {
      // Return pan to 0 across [1.0 -> 0.58] so "CARA SAYA BEKERJA" & top headline are fully visible before box scales up
      const pos = Math.min(1, Math.max(0, (rawPhoto - 0.58) / 0.42));
      return Math.min(revealPan, pos * pos * (3 - 2 * pos));
    }
    return revealPan;
  });
  const smoothContentPan = useSpring(contentPan, mobilePhotoSpring);
  const contentY = useTransform(() => {
    const pan = isCompactLayout.get() ? smoothContentPan.get() : contentPan.get();
    return -contentOverflow.get() * pan;
  });
  const photoTransform = useTransform(() => {
    const expansion = photoExpansion.get();
    const scale = 1 + (initialPhotoScale.get() - 1) * expansion;
    const x = initialPhotoX.get() * expansion;
    // Keep the full-sized photo centered while the mobile layout returns from the CTA.
    const pan = isCompactLayout.get() ? contentY.get() : 0;
    const y = (initialPhotoY.get() - pan) * expansion;
    return `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
  });
  const lenis = useLenis();

  useEffect(() => {
    if (reduceMotion) return;

    let releasePin: (() => void) | undefined;
    let waitingForPhoto = false;
    const unlock = () => {
      releasePin?.();
      releasePin = undefined;
    };
    const startReveal = () => {
      if (!waitingForPhoto || (hasPhoto && isCompactLayout.get() && photoExpansion.get() > 0.001)) return;
      waitingForPhoto = false;
      const remaining = revealDuration - revealTime.get();
      if (remaining > 0) {
        animate(revealTime, revealDuration, { duration: remaining, ease: "linear" });
      }
    };

    const updateReveal = (progress: number) => {
      if (progress === 0) {
        waitingForPhoto = false;
        unlock();
        if (hasRevealed.get() === 0) {
          revealTime.jump(0);
        }
        return;
      }

      if (hasRevealed.get() === 1 || progress < revealTrigger || revealTime.get() >= revealDuration || revealTime.isAnimating() || waitingForPhoto) return;

      const scene = sceneRef.current;
      const spacer = sceneSpacerRef.current;
      const track = revealTrackRef.current;
      const viewportHeight = document.documentElement.clientHeight;
      const section = scene?.parentElement?.getBoundingClientRect();

      // Freeze smoothly where the sticky composition already sits (clamp only if near bottom edge).
      if (scene && spacer && track && section && section.top <= 1 && section.bottom > viewportHeight / 4 && !lenis?.isStopped) {
        const trackTop = track.getBoundingClientRect().top + window.scrollY - viewportHeight;
        const maxSafePinY = Math.round(trackTop + Math.max(0, track.offsetHeight - 8));
        const pinY = Math.min(maxSafePinY, Math.round(window.scrollY));
        const needsClamp = window.scrollY > maxSafePinY + 2;
        if (lenis) {
          lenis.stop();
          if (needsClamp) {
            lenis.scrollTo(pinY, { duration: 0.16, force: true });
          }
        } else if (needsClamp) {
          window.scrollTo({ top: pinY, behavior: "smooth" });
        }

        const root = document.documentElement;
        const prevOverscroll = root.style.overscrollBehaviorY;
        root.style.overscrollBehaviorY = "none";
        const blockGesture = (event: WheelEvent | TouchEvent) => {
          if (event.ctrlKey || ("touches" in event && event.touches.length > 1)) return;
          event.preventDefault();
          event.stopPropagation();
        };
        const releaseOnNavigation = () => {
          const { top, bottom } = track.getBoundingClientRect();
          const viewportBottom = document.documentElement.clientHeight;
          if (top > viewportBottom + 2 || bottom < viewportBottom - 2) unlock();
          else if (Math.abs(window.scrollY - pinY) > 2) window.scrollTo({ top: pinY, behavior: "instant" });
        };
        const blockScrollbarDrag = (event: PointerEvent) => {
          if (!(event.target instanceof Element) || !event.target.closest("[data-overlay-scrollbar]")) return;
          event.preventDefault();
          event.stopPropagation();
        };
        window.addEventListener("wheel", blockGesture, { capture: true, passive: false });
        window.addEventListener("touchmove", blockGesture, { capture: true, passive: false });
        window.addEventListener("pointerdown", blockScrollbarDrag, true);
        window.addEventListener("scroll", releaseOnNavigation, { passive: true });
        releasePin = () => {
          window.removeEventListener("wheel", blockGesture, true);
          window.removeEventListener("touchmove", blockGesture, true);
          window.removeEventListener("pointerdown", blockScrollbarDrag, true);
          window.removeEventListener("scroll", releaseOnNavigation);
          root.style.overscrollBehaviorY = prevOverscroll;
          lenis?.start();
        };
      }

      waitingForPhoto = true;
      startReveal();
    };

    const unsubscribeScroll = revealScrollProgress.on("change", updateReveal);
    const unsubscribePhoto = photoExpansion.on("change", startReveal);
    const unsubscribeTime = revealTime.on("change", (time) => {
      if (time >= revealDuration) {
        hasRevealed.set(1);
        unlock();
      }
    });
    updateReveal(revealScrollProgress.get());
    return () => {
      unsubscribeScroll();
      unsubscribePhoto();
      unsubscribeTime();
      unlock();
      revealTime.stop();
    };
  }, [hasPhoto, hasRevealed, isCompactLayout, lenis, photoExpansion, reduceMotion, revealDuration, revealScrollProgress, revealTime]);

  useLayoutEffect(() => {
    const scene = sceneRef.current;
    const composition = contentRef.current;
    const slot = photoSlotRef.current;
    if (!scene || !composition || reduceMotion) return;

    // Measure the untransformed slot so scrolling never causes layout reads.
    const measurePhoto = () => {
      const bounds = composition.getBoundingClientRect();
      const openingHeight = scene.clientHeight;
      isCompactLayout.set(window.matchMedia("(width < 64rem)").matches);
      contentOverflow.set(Math.max(0, bounds.height - openingHeight));

      const frame = slot?.getBoundingClientRect();
      if (!frame?.width || !frame.height) return;
      // On small screens the opening photo fills the viewport before the taller layout is revealed.
      initialPhotoScale.set(Math.max(bounds.width / frame.width, openingHeight / frame.height));
      initialPhotoX.set(bounds.left + bounds.width / 2 - (frame.left + frame.width / 2));
      initialPhotoY.set(bounds.top + openingHeight / 2 - (frame.top + frame.height / 2));
      // ResizeObserver fires on initial layout right before paint without forcing sync reflow during mount.
    };
    const observer = new ResizeObserver(measurePhoto);
    observer.observe(scene);
    observer.observe(composition);
    if (slot) observer.observe(slot);
    return () => observer.disconnect();
  }, [contentOverflow, hasPhoto, initialPhotoScale, initialPhotoX, initialPhotoY, isCompactLayout, lang, mode, reduceMotion]);

  const revealFocusedCta = (event: FocusEvent<HTMLAnchorElement>) => {
    const track = revealTrackRef.current;
    if (!track || reduceMotion || !event.currentTarget.matches(":focus-visible") || revealTime.get() >= revealDuration) return;

    if (revealScrollProgress.get() < 0.99) {
      window.scrollBy({ top: track.getBoundingClientRect().bottom - window.innerHeight, behavior: "instant" });
    }
    revealTime.jump(revealDuration);
  };

  const goToProjects = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!lenis || reduceMotion || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const projects = document.getElementById("my-projects");
    if (!projects) return;

    event.preventDefault();
    if (window.location.hash !== "#my-projects") {
      window.history.pushState(window.history.state, "", "#my-projects");
    }
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    lenis.scrollTo(projects, {
      duration: 0.85,
      easing: (progress) => 1 - (1 - progress) ** 4,
      onComplete: () => projects.focus({ preventScroll: true }),
    });
  };

  return (
    <section
      id="work-approach"
      aria-labelledby={label ? "work-approach-title" : undefined}
      aria-label={label ? undefined : DEFAULT_WORK_APPROACH.label[lang]}
      className={`relative isolate ${isDark ? "bg-neutral-950 text-white" : "bg-white text-neutral-950"}`}
    >
      <div
        ref={sceneRef}
        className="@container sticky top-0 h-dvh overflow-clip bg-inherit motion-reduce:static motion-reduce:h-auto"
      >
        <WorkApproachComposition
          lang={lang}
          mode={mode}
          isDark={isDark}
          content={content}
          animation={{
            sceneRef,
            contentRef,
            photoSlotRef,
            contentY,
            labelStyle: labelReveal,
            photoTransform,
            photoExpansion,
            revealTime,
            stepsProgress,
            pointerEvents: revealedPointerEvents,
            ctaStyle: { ...ctaReveal, pointerEvents: revealedPointerEvents },
            onProjectsClick: goToProjects,
            onProjectsFocus: revealFocusedCta,
          }}
        />
      </div>
      <div ref={sceneSpacerRef} aria-hidden="true" hidden className="h-dvh" />
      <div
        ref={photoTrackRef}
        aria-hidden="true"
        className={hasPhoto ? "h-[clamp(250px,49dvh,510px)] motion-reduce:hidden" : "h-0"}
      />
      <div
        ref={revealTrackRef}
        aria-hidden="true"
        className="h-[clamp(56px,7.5dvh,80px)] motion-reduce:hidden"
      />
      {/* Hold the completed composition on screen for deliberate scrolling before PixelTransition enters */}
      <div
        aria-hidden="true"
        className="h-[clamp(960px,160dvh,1700px)] motion-reduce:hidden"
      />
    </section>
  );
}
interface WorkApproachAnimation {
  sceneRef: Ref<HTMLDivElement>;
  contentRef: Ref<HTMLDivElement>;
  photoSlotRef: Ref<HTMLDivElement>;
  contentY: MotionValue<number>;
  labelStyle: MotionStyle;
  photoTransform: MotionValue<string>;
  photoExpansion: MotionValue<number>;
  revealTime: MotionValue<number>;
  stepsProgress: MotionValue<number>;
  pointerEvents: MotionValue<"auto" | "none">;
  ctaStyle: MotionStyle;
  onProjectsClick: (event: MouseEvent<HTMLAnchorElement>) => void;
  onProjectsFocus: (event: FocusEvent<HTMLAnchorElement>) => void;
}

function WorkApproachProjectsCta({
  animation,
  isDark,
  projectsLabel,
}: {
  animation?: WorkApproachAnimation;
  isDark: boolean;
  projectsLabel: string;
}) {
  const controlRef = useRef<HTMLAnchorElement | HTMLSpanElement | null>(null);
  const isActive = useSectionActivity(controlRef as RefObject<HTMLElement | null>);
  const ProjectsControl = animation ? "a" : "span";

  return (
    <motion.div
      style={animation?.ctaStyle}
      className="mt-6 ml-auto w-fit focus-within:pointer-events-auto! focus-within:transform-none! focus-within:opacity-100! motion-reduce:pointer-events-auto! motion-reduce:transform-none! motion-reduce:opacity-100! @min-[64rem]:ml-0"
    >
      <ProjectsControl
        ref={controlRef as Ref<HTMLAnchorElement & HTMLSpanElement>}
        href={animation ? "#my-projects" : undefined}
        onClick={animation?.onProjectsClick}
        onFocus={animation?.onProjectsFocus}
        data-glow-theme={isDark ? "dark" : "light"}
        data-glow-paused={animation && !isActive ? "true" : undefined}
        className={`glow-border-control mobile-live-glow group inline-flex min-h-11 items-center gap-4 rounded-full border bg-transparent px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 ${isDark ? "border-white/35" : "border-black/35"}`}
      >
        <span aria-hidden="true" className="glow-border-stroke" />
        <span className="relative z-10">{projectsLabel}</span>
        <ArrowDownRight aria-hidden="true" className="relative z-10 size-4 motion-safe:transition-transform motion-safe:duration-160 motion-safe:group-hover:translate-x-[3px] motion-safe:group-hover:translate-y-[3px] motion-safe:group-focus-visible:translate-x-[3px] motion-safe:group-focus-visible:translate-y-[3px]" />
      </ProjectsControl>
    </motion.div>
  );
}

export function WorkApproachComposition({ lang, mode, isDark, content, animation }: WorkApproachSectionProps & {
  animation?: WorkApproachAnimation;
}) {
  const copy = content[mode];
  const label = content.label[lang].trim();
  const projectsLabel = content.projects[lang].trim();
  const title = copy.title[lang].trim();
  const description = copy.description[lang].trim();
  const steps = getWorkApproachSteps(copy.steps, lang);
  const hasPhoto = !!copy.photoUrl;
  const isVideo = isVideoMediaUrl(copy.photoUrl);
  const photo = photos[mode];
  const isDefaultPhoto = !isVideo && copy.photoUrl === DEFAULT_WORK_APPROACH[mode].photoUrl;
  const photoPath = `/assets/portfolio/${photo.asset}`;
  const completedTime = useMotionValue(Infinity);
  const completedProgress = useMotionValue(1);
  const ProjectsControl = animation ? "a" : "span";

  return (
    <motion.div
      ref={animation?.contentRef}
      style={{ y: animation?.contentY }}
      className={`relative grid content-center pt-20 pb-16 motion-reduce:transform-none! @min-[40rem]:pt-24 @min-[40rem]:pb-20 @min-[64rem]:py-24 ${animation ? "min-h-dvh" : "min-h-[var(--work-approach-preview-height,0px)]"}`}
    >
      {label && <div className="pointer-events-none absolute inset-x-0 top-10 z-30 mx-auto w-full max-w-7xl overflow-hidden px-6 @min-[40rem]:top-12 @min-[40rem]:px-10 @min-[48rem]:px-14">
        <motion.h2
          id={animation ? "work-approach-title" : undefined}
          style={animation?.labelStyle}
          className={`flex w-fit items-center gap-2 text-xs leading-4 font-semibold uppercase tracking-[0.22em] @min-[40rem]:text-sm @min-[40rem]:leading-5 motion-reduce:transform-none! motion-reduce:opacity-100! ${isDark ? "text-white/85" : "text-neutral-950/85"}`}
        >
          {label}
        </motion.h2>
      </div>}
      <div
        className={`mx-auto grid w-full max-w-7xl items-start gap-y-7 px-6 @min-[40rem]:gap-y-9 @min-[40rem]:px-10 @min-[48rem]:px-14 @min-[64rem]:items-center @min-[64rem]:gap-x-9 @min-[80rem]:gap-x-12 ${hasPhoto ? "@min-[64rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.65fr)_minmax(0,1fr)]" : "@min-[64rem]:grid-cols-2"}`}
      >
        <div className="relative z-10">
          {title && <WorkApproachText
            text={title}
            time={animation?.revealTime}
            start={revealTiming.headline}
            className="max-w-[13ch] text-balance font-display text-[clamp(1.875rem,8.5cqw,2.375rem)] leading-[1.08] font-bold tracking-[-0.04em] @min-[64rem]:text-[clamp(2rem,3.2cqw,3.25rem)]"
          />}
          {description && <WorkApproachText
            text={description}
            time={animation?.revealTime}
            start={revealTiming.description}
            className={`max-w-[42ch] text-sm leading-relaxed opacity-75 @min-[40rem]:text-base ${title ? "mt-4" : ""}`}
          />}
        </div>

        {hasPhoto && <div ref={animation?.photoSlotRef} className="relative z-20 aspect-[16/10] w-full @min-[64rem]:aspect-[4/3] @min-[64rem]:self-stretch">
          <motion.figure
            style={{ transform: animation?.photoTransform }}
            className={`absolute inset-0 overflow-hidden will-change-transform motion-reduce:transform-none! ${isDark ? "bg-black" : "bg-neutral-100"}`}
          >
            <AssetImage
              defer={!!animation}
              src={copy.photoUrl}
              srcSet={isDefaultPhoto ? `${photoPath}-approach-540.webp 540w, ${photoPath}.webp 892w` : undefined}
              sizes="100vw"
              width={isDefaultPhoto ? 892 : undefined}
              height={isDefaultPhoto ? photo.height : undefined}
              alt={copy.photoAlt[lang]}
              loading="lazy"
              decoding="async"
              className={`h-full w-full object-cover ${isVideo ? "object-center" : photo.position}`}
            />
            {animation && <motion.div
              aria-hidden="true"
              style={{ opacity: animation.photoExpansion }}
              className="pointer-events-none absolute inset-0 z-10 bg-slate-950/50 motion-reduce:hidden"
            />}
          </motion.figure>
        </div>}

        <div className="relative z-10 min-w-0 @min-[64rem]:self-end">
          {steps.length > 0 && <motion.ol
            style={{ pointerEvents: animation?.pointerEvents }}
            className="motion-reduce:pointer-events-auto!"
          >
            {steps.map(({ id, title, description }, index) => (
              <WorkApproachStep
                key={id}
                title={title}
                description={description}
                index={index}
                time={animation?.revealTime ?? completedTime}
                progress={animation?.stepsProgress ?? completedProgress}
              />
            ))}
          </motion.ol>}

          {projectsLabel && (
            <WorkApproachProjectsCta
              animation={animation}
              isDark={isDark}
              projectsLabel={projectsLabel}
            />
          )}
        </div>
      </div>
    </motion.div>
  );
}
