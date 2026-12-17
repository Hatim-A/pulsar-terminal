import { depth, price, type Level } from "./market";

export type Side = "bids" | "asks";
export type Sample = ReturnType<typeof depth> & { tick: number };
export type Cursor = { side: Side; index: number; tick: number };
type Point = { x: number; y: number };
export type Hit = Cursor & Point & { floorY: number };
const sides: Side[] = ["bids", "asks"];

// Orthographic view. Each column follows one rank in the order book, so the
// front labels are current prices, and the probe reports each older row's price.
export function drawMesh(
  canvas: HTMLCanvasElement,
  rows: Sample[],
  angle: number,
) {
  const hits: Hit[] = [];
  const ctx = canvas.getContext("2d")!;
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  if (!width || !height) return hits;
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  ctx.scale(scale, scale);
  const css = getComputedStyle(canvas);
  const color = (name: string) => css.getPropertyValue("--" + name).trim();
  const ink = color("ink"),
    muted = color("muted"),
    accent = color("accent"),
    grid = color("border"),
    floor = color("deep");
  const wide = width >= 550 && height >= 240;
  const labels = width >= 245 && height >= 132;
  const radians = (angle * Math.PI) / 180;
  const sine = Math.sin(radians),
    cosine = Math.cos(radians),
    sign = angle < 0 ? -1 : 1;
  const left = wide ? 60 : labels ? 24 : 8,
    bottom = wide ? 38 : labels ? 22 : 9,
    top = wide ? 24 : labels ? 12 : 8;
  const W = width - 2 * left,
    H = height - bottom - top;
  const ceiling =
    Math.ceil(
      Math.max(
        ...rows.flatMap((r) =>
          sides.flatMap((side) => r[side].map((l) => l.size)),
        ),
      ) / 1000,
    ) * 1000;
  const project = (x: number, shares: number, z: number): Point => ({
    x:
      width / 2 +
      (W * (x * cosine + (z - 0.5) * sine)) / (2 * cosine + Math.abs(sine)),
    y:
      height -
      bottom -
      H *
        ((0.53 * shares) / ceiling +
          (0.47 * (z * cosine - x * sine + Math.abs(sine))) /
            (cosine + 2 * Math.abs(sine))),
  });
  const line = (
    pts: Point[],
    stroke: string,
    opacity: number,
    thickness = 1,
    fill?: CanvasGradient | string,
  ) => {
    ctx.beginPath();
    pts.forEach((pt, i) =>
      i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y),
    );
    ctx.globalAlpha = opacity;
    if (fill) {
      ctx.fillStyle = fill;
      ctx.closePath();
      ctx.fill();
    }
    if (thickness) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = thickness;
      ctx.stroke();
    }
  };
  const label = (
    text: string,
    pt: Point,
    padX = 0,
    padY = 0,
    tint = muted,
    align: CanvasTextAlign = "center",
  ) => {
    ctx.globalAlpha = 1;
    ctx.fillStyle = tint;
    ctx.textAlign = align;
    ctx.fillText(text, pt.x + padX, pt.y + padY);
  };
  const dot = (pt: Point, r: number, tint: string) => {
    ctx.fillStyle = tint;
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  ctx.font = (wide ? 11 : 9) + "px " + color("mono");
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const rear = -sign;
  // Graticule behind the book. Shares use the same scale on both sides.
  for (let i = 0; i <= 16; i++) {
    const x = i / 8 - 1;
    line([project(x, 0, 0), project(x, 0, 1)], grid, 0.75);
    if (i % 2 === 0)
      line([project(x, 0, 1), project(x, ceiling, 1)], grid, 0.57);
    if (i % 4 === 0)
      line(
        [project(rear, 0, i / 16), project(rear, ceiling, i / 16)],
        grid,
        0.6,
      );
  }
  for (let i = 0; i <= 8; i++) {
    line([project(-1, 0, i / 8), project(1, 0, i / 8)], grid, 0.7);
  }
  for (let i = 0; i <= ceiling; i += 1000) {
    line(
      [project(rear, i, 0), project(rear, i, 1), project(-rear, i, 1)],
      grid,
      0.9,
    );
    if (wide || (labels && (i === 0 || i === ceiling))) {
      const position = project(rear, i, angle === 0 ? 1 : 0);
      label(
        i ? i / 1000 + "k" : "0",
        position,
        7 * rear,
        3,
        muted,
        rear < 0 ? "right" : "left",
      );
    }
  }
  if (wide) {
    const position = project(rear, ceiling, angle === 0 ? 1 : 0);
    label(
      "Shares",
      position,
      5 * rear,
      -17,
      muted,
      rear < 0 ? "right" : "left",
    );
    for (const z of [0, 0.5, 1]) {
      const elapsed = Math.round((rows.length - 1) * z) * 5;
      const pos = project(-rear, 0, z);
      if (rows.length > 1 && z !== 0)
        label(
          "−" + elapsed + "s",
          pos,
          -rear * 9,
          4,
          muted,
          rear < 0 ? "left" : "right",
        );
    }
  }
  // Depth rank one sits just to either side of the midpoint.
  const xAt = (side: Side, i: number) =>
    ((side === "bids" ? -1 : 1) * (i + 1)) / 16;
  const zAt = (j: number) => j / Math.max(1, rows.length - 1);
  const sideColor = (side: Side) => color(side === "bids" ? "up" : "down");
  const vertex = (level: Level, index: number, side: Side, j: number) =>
    project(xAt(side, index), level.size, zAt(j));
  const sequence: Side[] = sign > 0 ? sides : [...sides].reverse();
  for (const side of sequence) {
    const tint = sideColor(side);
    const mesh = rows.map((row, j) =>
      row[side].map((l, i) => vertex(l, i, side, j)),
    );
    for (let j = rows.length - 1; j >= 0; j--) {
      const points = mesh[j],
        z = zAt(j);
      const levels = rows[j][side];
      // Opaque base occludes hidden ridges. Semi-transparent facets are shaded by
      // depth and elevation, with brighter contours toward the current snapshot.
      const curtain = [
        ...points,
        project(xAt(side, 15), 0, z),
        project(xAt(side, 0), 0, z),
      ];
      line(curtain, tint, 0.5, 0, floor);
      if (j < rows.length - 1) {
        for (let i = 0; i < 15; i++) {
          const h = (levels[i].size + levels[i + 1].size) / (2 * ceiling);
          const slope = (levels[i + 1].size - levels[i].size) / ceiling;
          const face = [
            points[i],
            points[i + 1],
            mesh[j + 1][i + 1],
            mesh[j + 1][i],
          ];
          line(face, tint, 0.05 + 0.33 * h + 0.1 * slope, 0, tint);
        }
      }
      if (!j) {
        const crest = Math.min(...points.map((p) => p.y));
        const glint = ctx.createLinearGradient(0, crest, 0, height - bottom);
        glint.addColorStop(0, tint + "76");
        glint.addColorStop(0.72, tint + "16");
        glint.addColorStop(1, tint + "05");
        line(curtain, tint, 1, 0, glint);
      }
      points.forEach((point, index) => {
        hits.push({
          ...point,
          side,
          index,
          tick: rows[j].tick,
          floorY: project(xAt(side, index), 0, z).y,
        });
        if (j < rows.length - 1)
          line(
            [point, mesh[j + 1][index]],
            tint,
            0.5 - 0.24 * z,
            wide ? 0.8 : 0.5,
          );
        if (!j) {
          const foot = project(xAt(side, index), 0, 0);
          line([point, foot], tint, 0.25, 0.9);
          if (wide || index % 4 === 0) dot(foot, 1, tint);
        }
      });
      if (!j) {
        ctx.shadowBlur = wide ? 12 : 6;
        ctx.shadowColor = tint;
      }
      line(
        points,
        tint,
        j === 0 ? 1 : 0.78 - z * 0.48,
        j === 0 ? (wide ? 2.2 : 1.6) : wide ? 1 : 0.65,
      );
      if (!j) {
        ctx.shadowBlur = 0;
        if (wide) points.forEach((p) => dot(p, 2, ink));
      }
    }
    line(
      [project(xAt(side, 0), 0, 0), project(xAt(side, 15), 0, 0)],
      tint,
      0.7,
      1.1,
    );
    for (const i of wide ? [3, 8, 13] : [10]) {
      label(
        "$" + price(rows[0][side][i].p),
        project(xAt(side, i), 0, 0),
        0,
        wide ? 20 : 15,
        tint,
      );
    }
  }
  ctx.setLineDash([4, 5]);
  line([project(0, 0, 1), project(0, 0, 0)], accent, 0.9);
  ctx.setLineDash([]);
  const mid = project(0, 0, 0);
  dot(mid, 2, accent);
  if (labels) label("MID", mid, 0, wide ? 20 : 15, accent);
  return hits;
}
