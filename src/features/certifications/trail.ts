import { CERTIFICATE_TRAIL, SHOWCASE_REVEAL } from "../../lib/motion-tokens";
import { listenToSectionPointer } from "../../lib/sectionPointer";

type Point = { x: number; y: number };
const { enter, hold, fade, spacing, interval } = CERTIFICATE_TRAIL;
const duration = enter + hold + fade;

export function nextTrailStep(from: Point, to: Point, width: number, height: number, elapsed: number) {
  if (elapsed < interval || !width || !height) return;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  // Measure in sheet dimensions so vertical sweeps also overlap slightly.
  const distance = Math.hypot(dx / width, dy / height);
  if (distance < spacing) return;
  const lead = .55 / distance;
  return { start: { x: to.x - dx * lead, y: to.y - dy * lead }, end: to };
}

export function trailFrames(start: Point, end: Point): Keyframe[] {
  const position = ({ x, y }: Point) => `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
  const settled = position(end);
  return [
    { transform: position(start) + " scale(.25)", opacity: 0, easing: `cubic-bezier(${SHOWCASE_REVEAL.ease})` },
    { transform: settled, opacity: 1, offset: enter / duration },
    { transform: settled, opacity: 1, offset: (enter + hold) / duration },
    { transform: settled, opacity: 0 },
  ];
}

export function listenToCertificateTrail(stage: HTMLElement, images: HTMLImageElement[]) {
  let previous: Point | undefined;
  let lastTime = -Infinity;
  let index = 0;
  let layer = 0;
  const stop = listenToSectionPointer(stage, (clientX, clientY) => {
    const rect = stage.getBoundingClientRect();
    const current = { x: clientX - rect.left, y: clientY - rect.top };
    if (!previous) {
      previous = current;
      return;
    }
    const now = performance.now();
    if (now - lastTime < interval) return;
    for (let i = 0; i < images.length; i++) {
      const image = images[(index + i) % images.length];
      if (!image.complete || !image.naturalWidth || image.getAnimations().length) continue;
      const step = nextTrailStep(previous, current, image.offsetWidth, image.offsetHeight, now - lastTime);
      if (!step) return;
      previous = current;
      lastTime = now;
      index = (index + i + 1) % images.length;
      image.style.zIndex = String(++layer);
      image.animate(trailFrames(step.start, step.end), { duration });
      break;
    }
  }, () => { previous = undefined; lastTime = -Infinity; }, true);
  return () => {
    stop();
    images.forEach(img => img.getAnimations().forEach(animation => animation.cancel()));
  };
}
