// Synthesize the orbital sunrise used in Pulsar's account view. Run with Node + ImageMagick.
import { execFileSync } from "node:child_process";
const width = 1280,
  height = 640;
const rgb = Buffer.alloc(width * height * 3);
let seed = 44123;
const random = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
const tex = Float32Array.from({ length: 256 ** 2 }, random);
const at = (u, v) => tex[(u & 255) + (v & 255) * 256];
const blend = (a, b, k) => a + (b - a) * k;
const ease = (x) => x * x * (3 - 2 * x);
function noise(x, y) {
  const a = Math.floor(x),
    b = Math.floor(y),
    w = ease(x - a);
  return blend(
    blend(at(a, b), at(a + 1, b), w),
    blend(at(a, b + 1), at(a + 1, b + 1), w),
    ease(y - b),
  );
}
function field(x, y) {
  let a = 0.5,
    s = 0;
  for (let i = 0; i < 9; i++) {
    s += a * noise(x, y);
    a *= 0.55;
    const old = x;
    x = x * 1.85 - y * 0.86 + 17;
    y = old * 0.86 + 1.85 * y - 13;
  }
  return s;
}
const exp = Math.exp,
  abs = Math.abs;
const cx = 2.07,
  cy = 1.63,
  r = 1.41;
const sx = 1.57,
  sy = cy - Math.sqrt(r * r - (cx - sx) ** 2);
for (let j = 0; j < height; j++)
  for (let i = 0; i < width; i++) {
    const x = i / height,
      y = j / height,
      dx = x - cx,
      dy = y - cy;
    const d = Math.hypot(dx, dy) - r,
      u = x - sx,
      v = y - sy,
      dist = Math.hypot(u, v);
    let red = 10,
      green = 10,
      blue = 20;
    const add = (r, g, b, m) => {
      red += r * m;
      green += g * m;
      blue += b * m;
    };
    if (d > 0) {
      const f = field(3 * x, 4 * y + x * 1.9);
      add(33, 16, 85, f * f * (0.5 + exp(-d * 3)));
      add(85, 46, 224, exp(-d * 8) * (0.42 + 0.66 * exp(-dist * 1.7)));
      add(104, 89, 212, exp(-d * 36));
      const star = random();
      if (star < 0.0045) add(255, 232, 255, random() ** 2 * 1.45);
    } else {
      const a = Math.atan2(dy, dx),
        z = Math.sqrt(-d);
      const f = field(a * 4, z * 6);
      const n = field(a * 15 + 3 * f, z * 19 + f * 0.7);
      const h = field(a * 127, f + z * 106);
      const cloud = Math.max(0, n - 0.34) * (0.22 + h * 2);
      const sun = 0.3 + exp(-dist * 1.4);
      add(80, 52, 183, (0.31 + cloud) * sun * exp(4.9 * d));
      add(102, 76, 178, sun * exp(28 * d));
      add(109, 66, 161, cloud * sun * sun * exp(10 * d));
      const cities =
        noise(a * 100, z * 95) * Math.max(0, field(a * 39, z * 47) - 0.32);
      if (random() < cities * 0.47 && h > 0.51)
        add(234, 211, 255, Math.min(1, cities * 5) * random() * sun);
    }
    add(187, 154, 252, exp(-abs(d) * 180) * (0.6 + exp(-dist * 1.8)));
    add(113, 86, 187, exp(-dist * 7));
    add(230, 213, 245, exp(-dist * 29));
    add(168, 134, 220, exp(-abs(v) * 220 - abs(u) * 6));
    add(190, 175, 255, exp(-abs(u) * 315 - abs(v) * 21));
    const grain = (random() - 0.5) * 5,
      p = (i + j * width) * 3;
    for (const [k, c] of [red, green, blue].entries())
      rgb[p + k] = Math.min(255, c + grain);
  }
execFileSync(
  "convert",
  [
    "-size",
    width + "x" + height,
    "-depth",
    "8",
    "rgb:-",
    "-quality",
    "91",
    "public/horizon.webp",
  ],
  { input: rgb },
);
