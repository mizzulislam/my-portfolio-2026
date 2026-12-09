import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "../../lib/utils";

interface WorkDialogScrollAreaProps {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  thumbClassName?: string;
}

export function WorkDialogScrollArea({
  children,
  className,
  contentClassName,
  thumbClassName,
}: WorkDialogScrollAreaProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    const thumb = thumbRef.current;
    if (!viewport || !content || !thumb) return;

    const updateThumb = () => {
      const { clientHeight, scrollHeight, scrollTop } = viewport;
      const maxScroll = scrollHeight - clientHeight;
      thumb.hidden = maxScroll <= 0;
      if (maxScroll <= 0) return;

      const height = Math.max(8, (clientHeight / scrollHeight) * 100);
      const progress = Math.max(0, Math.min(1, scrollTop / maxScroll));
      thumb.style.height = `${height}%`;
      thumb.style.top = `${progress * (100 - height)}%`;
    };

    const observer = new ResizeObserver(updateThumb);
    observer.observe(viewport);
    observer.observe(content);
    viewport.addEventListener("scroll", updateThumb, { passive: true });
    updateThumb();

    return () => {
      observer.disconnect();
      viewport.removeEventListener("scroll", updateThumb);
    };
  }, []);

  return (
    <div className={cn("relative flex min-h-0 flex-col", className)}>
      <div
        ref={viewportRef}
        data-lenis-prevent
        data-work-dialog-scroll-viewport
        className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <div ref={contentRef} className={contentClassName}>
          {children}
        </div>
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-2 right-2 w-1.5">
        <div
          ref={thumbRef}
          hidden
          className={cn("absolute inset-x-0 rounded-full", thumbClassName)}
        />
      </div>
    </div>
  );
}
