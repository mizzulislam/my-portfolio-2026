let locks = 0;
let restoreOverflow: (() => void) | undefined;

export function lockPageScroll() {
  if (locks === 0) {
    const html = document.documentElement.style;
    const htmlOverflow = html.overflow;
    const htmlOverscroll = html.overscrollBehavior;
    // Keep body overflow untouched so sticky sections and mobile toolbars do not re-layout/flicker.
    html.overflow = "hidden";
    html.overscrollBehavior = "none";
    restoreOverflow = () => {
      html.overflow = htmlOverflow;
      html.overscrollBehavior = htmlOverscroll;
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
