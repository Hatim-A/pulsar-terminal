// Keep the primary image at its existing URL. Encode the larger gallery losslessly.
import { copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
export function gallery(name, path) {
  if (name === "terminal" || name === "mobile") {
    copyFileSync(path, "docs/images/" + name + ".png");
    return;
  }
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-y",
    "-i",
    path,
    "-frames:v",
    "1",
    "-c:v",
    "libwebp",
    "-lossless",
    "1",
    "-compression_level",
    "3",
    "docs/images/" + name + ".webp",
  ]);
}
