import { useEffect, useRef } from "react";
import { useSectionActivity } from "../../hooks/useSectionActivity";

// Fixed letter shapes keep the dot grid consistent before and after web fonts load.
const outlines: Record<string, [number, string]> = {
 I:[23,'M0 0H23V100H0Z'],
 Z:[80,'M2 0H80V18L30 80H80V100H0V82L50 20H2Z'],
 U:[90,'M0 0H23V58C23 73 31 81 45 81S67 73 67 58V0H90V59C90 86 74 101 45 101S0 86 0 59Z'],
 L:[70,'M0 0H23V80H70V100H0Z'],
 S:[84,'M82 29H59C58 22 51 18 41 18C31 18 25 22 25 28C25 35 33 37 49 40C74 45 84 53 84 70C84 90 67 101 42 101C17 101 1 89 0 68H23C24 77 31 82 43 82C54 82 61 79 61 72C61 65 51 63 36 60C12 55 2 47 2 30C2 11 17 -1 42 -1C65 -1 80 10 82 29Z'],
 A:[101,'M0 100L38 0H64L101 100H77L70 81H31L24 100ZM37 62H64L50.5 24Z'],
 M:[113,'M0 100V0H28L56.5 61L85 0H113V100H91V35L65 90H48L22 35V100Z']
};

function sampleLetters(width: number, height: number, text: string) {
  const letters = [...text];
  const gap = 10;
  const advance = (letter: string) => (outlines[letter]?.[0] ?? 26) + gap;
  const units = letters.reduce((sum, char) => sum + advance(char), 0) - gap;
  const mask = document.createElement("canvas");
  mask.width = Math.round(Math.min(36, Math.max(18, height / 4.8)) * width / height);
  mask.height = Math.round(mask.width * height / width);
  const context = mask.getContext("2d")!;
  if (letters.every(char => char === " " || Object.hasOwn(outlines, char))) {
    context.scale(mask.width / units, mask.height / 102);
    context.translate(0, 1);
    for (const char of letters) {
      if (char !== " ") context.fill(new Path2D(outlines[char][1]), "evenodd");
      context.translate(advance(char), 0);
    }
  } else {
    // Keep the same dot animation for names outside the original seven glyphs.
    context.font = "900 100px Arial, sans-serif";
    const metrics = context.measureText(text);
    const glyphHeight = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
    context.scale(mask.width / Math.max(1, metrics.width), mask.height / Math.max(1, glyphHeight + 2));
    context.fillText(text, 0, metrics.actualBoundingBoxAscent + 1);
  }
  const pixels = context.getImageData(0, 0, mask.width, mask.height).data;
  const step = width / mask.width;
  const points = [];
  for (let i = 0; i < pixels.length / 4; i++) {
    if (pixels[4 * i + 3] < 112) continue;
    const x = (i % mask.width + 0.5) * step;
    const v = (Math.floor(i / mask.width) + 0.5) / mask.height;
    const radius = step * ((width < 550 ? 0.40 : 0.36) - 0.045 * v);
    points.push({ x, y: v * height, radius, dx: 0, dy: 0, vx: 0, vy: 0, glow: 0 });
  }
  return points;
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (t: number) => Math.max(0, Math.min(1, t));

export function FooterWordmark({ dark, reduced, text }: { dark: boolean; reduced: boolean; text: string }) {
  const area = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const seen = useRef(false);
  const active = useSectionActivity(area);

  useEffect(() => {
    const box = area.current;
    const canvas = surface.current;
    const ctx = canvas?.getContext("2d");
    if (!active || !box || !canvas || !ctx) return;

    const intro = !seen.current && !reduced ? performance.now() : -Infinity;
    seen.current = true;
    let points: ReturnType<typeof sampleLetters> = [];
    let width = 0, height = 0;
    let last = 0, frame = 0;
    let cursor: { x: number; y: number; vx: number; vy: number; time: number } | undefined;
    const ink = dark ? "#fff" : "#000";
    const resting = dark ? "#aebace" : "#394452";

    const paint = (time: number) => {
      frame = 0;
      const dt = Math.min(2, Math.max(0.25, (time - last) / 16.67));
      last = time;
      const progress = (time - intro) / 1040;
      const radius = Math.min(190, Math.max(54, height * 0.94));
      const decay = Math.pow(0.69, dt);
      if (cursor && time - cursor.time > 82) cursor = undefined;
      let moving = false;
      ctx.clearRect(-width, -height, width * 3, height * 3);
      for (const p of points) {
        let k = 0, dx = 0, dy = 0;
        if (cursor) {
          const x = p.x - cursor.x, y = p.y - cursor.y;
          const distance = Math.hypot(x, y) / radius;
          if (distance < 1) {
            k = smooth(1 - distance);
            if (!reduced) {
              const ripple = Math.sin(distance * 6.4) * 0.09;
              dx = (cursor.vx + x * ripple) * k;
              dy = (cursor.vy + y * ripple + radius * 0.086 * Math.sin(x / radius * 4.3)) * k;
            }
          }
        }
        if (k || Math.abs(p.dx) + Math.abs(p.dy) + Math.abs(p.vx) + Math.abs(p.vy) + p.glow > 0.01) {
          p.vx = p.vx * decay + (dx - p.dx) * 0.105 * dt;
          p.vy = p.vy * decay + (dy - p.dy) * 0.105 * dt;
          p.dx += p.vx * dt;
          p.dy += p.vy * dt;
          p.glow += (k - p.glow) * (1 - Math.pow(k ? 0.46 : 0.82, dt));
          moving = true;
        }
        const enter = progress >= 1 ? 1 : smooth(clamp((progress - 0.5 * p.x / width - 0.06 * p.y / height) / 0.44));
        if (!enter) continue;
        const shine = clamp(p.glow * 1.95);
        const x = p.x + p.dx, y = p.y + p.dy + (1 - enter) * height * 0.23;
        const size = p.radius * (reduced ? 1 : 1 + shine * 0.16) * enter;
        // Only the crest casts a soft halo. Idle dots never illuminate the whole canvas.
        if (shine > 0.3) {
          ctx.fillStyle = ink;
          ctx.globalAlpha = 0.066 * shine;
          ctx.beginPath();
          ctx.arc(x, y, size * 3.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = shine > 0.15 ? ink : resting;
        ctx.globalAlpha = 0.59 + 0.41 * shine;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
      }
      if (moving || progress < 1 || cursor) frame = requestAnimationFrame(paint);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const resize = () => {
      const bounds = box.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      if (!width || !height) return;
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(2.5, Math.max(1.5, window.devicePixelRatio));
      canvas.width = Math.round(rect.width * ratio);
      canvas.height = Math.round(rect.height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, (rect.width - width) * ratio / 2, (rect.height - height) * ratio / 2);
      points = sampleLetters(width, height, text);
      box.dataset.ready = "true";
      schedule();
    };
    const move = (event: PointerEvent) => {
      const bounds = box.getBoundingClientRect();
      const x = event.clientX - bounds.left, y = event.clientY - bounds.top;
      const time = performance.now();
      let vx = 0, vy = 0;
      if (!reduced && cursor) {
        const dx = x - cursor.x, dy = y - cursor.y;
        const distance = Math.hypot(dx, dy);
        if (!distance) return;
        const speed = distance / Math.max(9, time - cursor.time);
        const force = Math.min(88, height * 0.4) * Math.tanh(speed * 0.62) / distance;
        vx = dx * force;
        vy = dy * force;
      }
      cursor = { x, y, vx, vy, time };
      schedule();
    };
    const leave = () => { cursor = undefined; };
    const observer = new ResizeObserver(resize);
    observer.observe(box);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerdown", move);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("pointercancel", leave);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("pointercancel", leave);
    };
  }, [active, dark, reduced, text]);

  return (
    <div className="footer-wordmark" ref={area} aria-hidden="true">
      <span style={{ fontSize: Math.min(15, 165 / text.length) + "cqi" }}>{text}</span>
      <canvas ref={surface} />
    </div>
  );
}
