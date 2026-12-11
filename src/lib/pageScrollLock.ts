let locks = 0;
let restoreOverflow: (() => void) | undefined;

export function lockPageScroll() {
  if (locks === 0) {
    const html = document.documentElement.style;
    const body = document.body.style;
    const htmlOverflow = html.overflow;
    const bodyOverflow = body.overflow;
    html.overflow = "hidden";
    body.overflow = "hidden";
    restoreOverflow = () => {
      html.overflow = htmlOverflow;
      body.overflow = bodyOverflow;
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
