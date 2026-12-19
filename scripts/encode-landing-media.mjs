// Run with Node and FFmpeg when replacing one of the bundled illustrations.
// These renditions are for the public page. Keep the CMS sources intact.
import { execFileSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const input = join(root, "public/assets/creative-ledger");
const output = join(root, "src/assets/landing");
const images = {
  "hero/backdrop": [1672, 86],
  "work/office-desk": [2067, 88],
  "work/office-backdrop-expanded": [1672, 86],
  "work/office-backdrop-light-expanded": [2000, 86],
  "work/notebook": [640, 88],
  "work/lanyard-id": [640, 90],
  "work/mousepad": [640, 88],
  "work/laptop-closed": [960, 88],
  "work/laptop-open": [1080, 88],
  "certificates/cert-bnsp": [640, 90],
  "certificates/cert-psc": [768, 90],
  "certificates/cert-google-ai": [768, 90],
  "contact/postage-stamp": [256, 88],
  "contact/footer-landscape": [2172, 84],
  "map/base-map": [1440, 88],
  "map/vinyl-cover": [192, 88],
};
for (const name of ["tax-center", "hmpsaks", "saf", "fertilizer"]) images[`work/org-${name}-sticker`] = [512, 90];
for (const name of ["camera", "compass", "film-clap", "fountain-pen", "guitar-pick", "ledger-calc"]) images[`hero/props/${name}`] = [120, 90];
for (const name of ["camera", "cinema", "guitar", "sketch", "travel"]) images[`map/pins/pin-${name}`] = [90, 90];

function encode(source, target, options) {
  const file = join(output, target);
  mkdirSync(dirname(file), { recursive: true });
  execFileSync(process.env.FFMPEG_PATH || "ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-i", join(input, source),
    "-map_metadata", "-1", "-an", ...options, file,
  ], { stdio: "inherit", windowsHide: true });
  console.log(target, Math.round(statSync(file).size / 1024), "KiB");
}

for (const [name, [width, quality]] of Object.entries(images)) {
  const file = name + ".webp";
  encode(file, file, [
    "-vf", `scale=${width}:-1:flags=lanczos,format=bgra`,
    "-frames:v", "1", "-c:v", "libwebp", "-quality", String(quality), "-compression_level", "5",
  ]);
}
encode("hero/mode-fat.webm", "hero/mode-poster.webp", [
  "-frames:v", "1", "-vf", "scale=1280:720", "-c:v", "libwebp", "-quality", "82",
]);
encode("hero/mode-fat.webm", "hero/mode-mobile.webm", [
  "-vf", "scale=1280:720:flags=lanczos", "-c:v", "libvpx-vp9", "-crf", "31", "-b:v", "0",
  "-row-mt", "1", "-threads", "4", "-deadline", "good", "-cpu-used", "4",
]);
