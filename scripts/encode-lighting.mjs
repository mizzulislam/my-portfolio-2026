// Run with Node 22+ after editing the gradient stops. These are transparent
// light layers only. The browser still applies the desk masks and blend modes.
import { mkdirSync, writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";

const output = new URL("../src/assets/lighting/", import.meta.url);
mkdirSync(output, { recursive: true });

// Write lossless RGBA with the PNG Sub filter for smooth ramps.
function chunk(name, data) {
  const bytes = Buffer.alloc(data.length + 12);
  bytes.writeUInt32BE(data.length);
  bytes.write(name, 4);
  data.copy(bytes, 8);
  bytes.writeUInt32BE(crc32(bytes.subarray(4, -4)), bytes.length - 4);
  return bytes;
}

function texture(name, width, height, position, stops) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  let offset = 0;
  for (let y = 0; y < height; y++) {
    raw[offset++] = 1;
    const prev = [0, 0, 0, 0];
    for (let x = 0; x < width; x++) {
      const t = position((x + .5) / width, (y + .5) / height);
      let i = 1;
      while (i < stops.length - 1 && t > stops[i][0]) i++;
      const [lo, a, alpha] = stops[i - 1];
      const [hi, b, beta] = stops[i];
      // CSS gradients interpolate premultiplied colors, including transparent stops.
      const f = Math.min(1, Math.max(0, (t - lo) / (hi - lo)));
      const left = alpha * (1 - f), right = beta * f, opacity = left + right;
      for (let c = 0; c < 4; c++) {
        const value = c === 3 ? opacity * 255 : opacity ? (a[c] * left + b[c] * right) / opacity : 0;
        const byte = Math.round(value);
        raw[offset++] = byte - prev[c];
        prev[c] = byte;
      }
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header.set([8, 6], 8);
  writeFileSync(new URL(name + ".png", output), Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0)),
  ]));
}

const clear = [0, 0, 0];
// Alpha masks for the pointer grid. The hotspot still follows the pointer
// and the edge fade stretches to each section's actual height.
texture("grid-fade", 1, 1024, (_, y) => y, [
  [0, clear, 0], [.15, clear, 1], [.85, clear, 1], [1, clear, 0],
]);
texture("grid-spot", 280, 280, (x, y) => 2 * Math.hypot(x - .5, y - .5), [
  [0, clear, 1], [1, clear, 0],
]);

const angle = 245 * Math.PI / 180;
for (const [desk, width, height] of [["study", 1024, 683], ["office", 2067, 737]]) {
  const study = desk === "study";
  const dx = width * Math.sin(angle), dy = -height * Math.cos(angle);
  const linear = (x, y) => .5 + ((x - .5) * dx + (y - .5) * dy) / (Math.abs(dx) + Math.abs(dy));
  // Only the smooth color ramp is sampled. The live full-resolution image
  // mask defines the edges, independent of these samples.
  const samples = study ? 384 : 512;
  const rows = Math.round(samples * height / width);
  texture(desk + "-dark", samples, rows, linear, [
    [0, [147, 197, 253], study ? .24 : .22], [study ? .28 : .30, [59, 130, 246], study ? .12 : .10],
    [study ? .58 : .60, [15, 23, 42], .08], [1, [2, 6, 23], study ? .42 : .38],
  ]);
  texture(desk + "-light", samples, rows, linear, [
    [0, [255, 248, 214], study ? .34 : .30], [study ? .30 : .32, [254, 240, 138], study ? .14 : .12],
    [.62, clear, 0], [1, [120, 53, 15], study ? .12 : .10],
  ]);
}

// Farthest-corner ellipse centered on the window. The sweep uses CSS angles
// clockwise from 12 o'clock, and rotates independently of the button mask.
const radial = (x, y) => Math.hypot((x - .92) / .92, (y - .42) / .58) / Math.SQRT2;
const sweep = (x, y) => (Math.atan2(x - .5, .5 - y) * 180 / Math.PI + 360) % 360;
for (const theme of ["dark", "light"]) {
  const dark = theme === "dark";
  texture("rim-" + theme, 384, 256, radial, [
    [0, dark ? [96, 165, 250] : [255, 251, 235], dark ? .12 : .16], [.55, clear, 0],
  ]);
  texture("sweep-" + theme, 768, 768, sweep, [
    [0, clear, 0], [190, clear, 0], [265, dark ? [96, 165, 250] : [56, 189, 248], 1],
    [330, dark ? [255, 255, 255] : [37, 99, 235], 1], [360, clear, 0],
  ]);
}
