/** Deliver the most recent pointer position at most once per display frame. */
export function listenToSectionPointer(
  target: HTMLElement,
  update: (clientX: number, clientY: number) => void,
  onLeave?: () => void,
  mouseOnly = false,
) {
  let frame = 0;
  let clientX = 0;
  let clientY = 0;
  const paint = () => {
    frame = 0;
    update(clientX, clientY);
  };
  const move = (point: MouseEvent | Touch) => {
    clientX = point.clientX;
    clientY = point.clientY;
    if (!frame) frame = requestAnimationFrame(paint);
  };
  const touch = (event: TouchEvent) => {
    if (event.touches.length === 1) move(event.touches[0]);
  };
  const leave = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    onLeave?.();
  };
  target.addEventListener("mousemove", move, { passive: true });
  if (!mouseOnly) target.addEventListener("touchmove", touch, { passive: true });
  if (onLeave) {
    target.addEventListener("mouseleave", leave);
    target.addEventListener("touchend", leave);
    target.addEventListener("touchcancel", leave);
  }
  return () => {
    leave();
    target.removeEventListener("mousemove", move);
    target.removeEventListener("touchmove", touch);
    target.removeEventListener("mouseleave", leave);
    target.removeEventListener("touchend", leave);
    target.removeEventListener("touchcancel", leave);
  };
}
