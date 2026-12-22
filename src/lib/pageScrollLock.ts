let locks = 0;
let restoreOverflow: (() => void) | undefined;

export function lockPageScroll() {
  if (locks === 0) {
    const html = document.documentElement.style;
    const body = document.body.style;
    const htmlOverflow = html.overflow;
    const htmlOverscroll = html.overscrollBehavior;
    const bodyOverflow = body.overflow;
    const isMobile = typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
    html.overflow = "hidden";
    if (isMobile) {
      // Keep body overflow untouched on mobile so sticky sections and browser toolbars do not flicker.
      html.overscrollBehavior = "none";
    } else {
      body.overflow = "hidden";
    }
    restoreOverflow = () => {
      html.overflow = htmlOverflow;
      html.overscrollBehavior = htmlOverscroll;
      if (!isMobile) body.overflow = bodyOverflow;
    };
  }

  locks += 1;
  let released = false;

  return () => {
    if (released) return;
    released = true;
    locks -= 1;
    if (locks === 0) {
      restoreOverflow?.();
      restoreOverflow = undefined;
    }
  };
}
