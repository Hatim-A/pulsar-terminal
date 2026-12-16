import { useLayoutEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { Minus, Plus, LocateFixed } from "lucide-react";
import land from "./land.json";
import { rng } from "./market";
import { exchange, type Report } from "./events";
import { useDesk } from "./store";

const rad = Math.PI / 180;
type Vec = [number, number, number];
type Location = { lon: number; lat: number };
const latlon = ({ lon, lat }: Location): Vec => [
  Math.sin(lon * rad) * Math.cos(lat * rad),
  Math.sin(lat * rad),
  Math.cos(lon * rad) * Math.cos(lat * rad),
];
const wrap = (d: number) => ((((d + 540) % 360) + 360) % 360) - 180;
const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));
const points: Vec[] = [];
land.forEach((row, j) => {
  const lat = j * 0.8 - 89.6,
    step = 0.8 / Math.cos(lat * rad);
  for (let i = 0; i < row.length; i += 2) {
    const start = step * Math.ceil(row[i] / 100 / step);
    for (let lon = start; lon < row[i + 1] / 100; lon += step)
      points.push(latlon({ lon, lat }));
  }
});
const mesh: Vec[][] = [];
for (let lon = -180; lon < 180; lon += 15)
  mesh.push(
    Array.from({ length: 91 }, (_, i) => latlon({ lon, lat: i * 2 - 90 })),
  );
for (let lat = -75; lat <= 75; lat += 15)
  mesh.push(
    Array.from({ length: 181 }, (_, i) => latlon({ lat, lon: i * 2 - 180 })),
  );
function route(from: Location) {
  const a = latlon(from),
    b = latlon(exchange);
  const theta = Math.acos(
    clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1),
  );
  if (theta < 0.0001) return [];
  return Array.from({ length: 85 }, (_, i) => {
    const t = i / 84;
    const h = (1 + 0.22 * Math.sin(Math.PI * t)) / Math.sin(theta);
    return a.map(
      (q, j) =>
        h * (Math.sin((1 - t) * theta) * q + Math.sin(t * theta) * b[j]),
    ) as Vec;
  });
}
const aim = (location: Location) => ({
  lon: wrap(location.lon + wrap(exchange.lon - location.lon) * 0.36),
  lat: clamp(location.lat * 0.66 + exchange.lat * 0.28, -60, 60),
  zoom: 1,
});
export default function Earth({
  events,
  selected,
  pick,
}: {
  events: Report[];
  selected: Report;
  pick: (v: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const theme = useDesk((s) => s.theme + Number(s.alarm));
  const view = useRef(aim(selected));
  const command = useRef<(zoom: number) => void>(() => {});
  useLayoutEffect(() => {
    const el = canvas.current!,
      box = layer.current!,
      ctx = el.getContext("2d")!;
    const css = getComputedStyle(el);
    const color = (key: string) => css.getPropertyValue("--" + key).trim();
    const accent = color("accent"),
      primary = color("primary"),
      blue = color("blue"),
      up = color("up"),
      down = color("down");
    const visible = events.filter(
      (o, i) => events.findIndex((a) => a.city === o.city) === i,
    );
    const cities = visible.map((item) => ({
      item,
      position: latlon(item),
      path: route(item),
    }));
    const random = rng(391);
    const stars = Array.from({ length: 680 }, () => [
      random(),
      random(),
      random(),
    ]);
    let w = 0,
      h = 0,
      raf = 0,
      drag: { x: number; y: number; lon: number; lat: number } | undefined;
    const current = view.current;
    const paint = (progress = 1) => {
      const r = Math.min(w, h) * 0.395 * current.zoom,
        cx = w / 2,
        cy = h / 2;
      const sy = Math.sin(current.lon * rad),
        cyaw = Math.cos(current.lon * rad),
        sx = Math.sin(current.lat * rad),
        cp = Math.cos(current.lat * rad);
      const project = ([a, b, c]: Vec): Vec => {
        const z = a * sy + c * cyaw;
        return [
          cx + r * (a * cyaw - c * sy),
          cy + r * (sx * z - b * cp),
          z * cp + b * sx,
        ];
      };
      const disc = (
        x: number,
        y: number,
        size: number,
        fill: string | CanvasGradient,
      ) => {
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
      };
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = accent;
      for (const [x, y, z] of stars) {
        ctx.globalAlpha = 0.11 + 0.6 * z;
        ctx.fillRect(x * w, y * h, 0.5 + z, 0.5 + z);
      }
      ctx.globalAlpha = 1;
      const aura = ctx.createRadialGradient(cx, cy, r * 0.76, cx, cy, r * 1.37);
      aura.addColorStop(0, primary + "10");
      aura.addColorStop(0.39, primary + "70");
      aura.addColorStop(0.56, primary + "22");
      aura.addColorStop(1, primary + "00");
      disc(cx, cy, r * 1.37, aura);
      ctx.save();
      for (const [scale, width, dash, gap] of [
        [1.025, 0.8, 0, 0],
        [1.105, 4, 1, 6],
        [1.17, 0.8, 28, 21],
      ]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * scale, 0, Math.PI * 2);
        ctx.setLineDash([dash, gap]);
        ctx.globalAlpha = scale === 1.105 ? 0.42 : 0.23;
        ctx.lineWidth = width;
        ctx.strokeStyle = accent;
        ctx.stroke();
      }
      ctx.restore();
      const ocean = ctx.createRadialGradient(
        cx - r * 0.24,
        cy - r * 0.38,
        0,
        cx,
        cy,
        r,
      );
      ocean.addColorStop(0, primary + "56");
      ocean.addColorStop(0.57, "#0b1029");
      ocean.addColorStop(0.91, "#080b22");
      ocean.addColorStop(0.99, primary + "85");
      ocean.addColorStop(1, accent);
      disc(cx, cy, r, "#050817");
      disc(cx, cy, r, ocean);
      function trace(path: Vec[], arc = false) {
        ctx.beginPath();
        let connected = false;
        for (const v of path) {
          const [x, y, z] = project(v);
          if (z < 0 && (!arc || (x - cx) ** 2 + (y - cy) ** 2 < r * r)) {
            connected = false;
            continue;
          }
          if (connected) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
          connected = true;
        }
        ctx.stroke();
      }
      ctx.strokeStyle = accent + "3d";
      ctx.lineWidth = 0.62;
      for (const line of mesh) trace(line);
      // Project the land once per drag or flight. The resting globe consumes no frames.
      const ink = ctx.createLinearGradient(
        cx - r,
        cy - r,
        cx + r,
        cy + r * 0.8,
      );
      ink.addColorStop(0, blue);
      ink.addColorStop(0.37, accent);
      ink.addColorStop(0.72, primary);
      ink.addColorStop(1, blue);
      ctx.fillStyle = ink;
      const dot = Math.max(0.95, r * 0.0067);
      for (const v of points) {
        const [x, y, z] = project(v);
        if (z < 0) continue;
        const d = dot * (0.58 + 0.52 * z);
        ctx.fillRect(x - d / 2, y - d / 2, d, d);
      }
      for (const { item, path } of cities) {
        if (item.city === selected.city) continue;
        ctx.strokeStyle = accent + "60";
        ctx.lineWidth = 0.88;
        trace(path, true);
      }
      for (const [i, { item, position, path }] of cities.entries()) {
        const [x, y, z] = project(position);
        const active = item.city === selected.city;
        const tint = item.shock >= 0 ? up : down;
        const label = labels.current?.children[i] as HTMLElement | undefined;
        if (label) {
          label.hidden = z < 0.02 || x < 2 || x > w - 2 || y < 2 || y > h - 2;
          label.style.left = x + "px";
          label.style.top = y + "px";
          label.style.setProperty("--offset", clamp(x, 48, w - 48) - x + "px");
        }
        if (active && path.length) {
          ctx.save();
          ctx.shadowColor = tint;
          ctx.shadowBlur = 9;
          ctx.strokeStyle = tint;
          ctx.lineWidth = 1.8;
          const track = path.slice(0, Math.ceil(path.length * progress));
          trace(track, true);
          if (track.length && progress < 1) {
            const [u, v, z] = project(track.at(-1)!);
            if (z > 0) disc(u, v, 3, "white");
          }
          ctx.restore();
        }
        if (z <= 0) continue;
        const glow = ctx.createRadialGradient(x, y, 1, x, y, active ? 33 : 16);
        glow.addColorStop(0, tint + "db");
        glow.addColorStop(1, tint + "00");
        disc(x, y, active ? 33 : 16, glow);
        disc(x, y, active ? 5 : 3, tint);
        disc(x, y, active ? 2.8 : 1.5, "white");
      }
      const [ax, ay, az] = project(latlon(exchange));
      if (az > 0 && selected.city !== exchange.city) {
        disc(ax, ay, 8, blue + "60");
        disc(ax, ay, 3.5, "white");
        ctx.font = '10px "JetBrains Mono Variable",monospace';
        ctx.textAlign = "center";
        ctx.fillStyle = "#d9e5ff";
        ctx.fillText("NYSE", ax, ay + 20);
      }
    };
    const resize = () => {
      const dpr = Math.min(devicePixelRatio, 1.75);
      w = box.clientWidth;
      h = box.clientHeight;
      el.width = Math.max(1, w * dpr);
      el.height = Math.max(1, h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (w && h) paint();
    };
    function fly(dest: typeof current, drawArc = false) {
      cancelAnimationFrame(raf);
      const at = performance.now(),
        from = { ...current },
        delta = wrap(dest.lon - from.lon);
      const run = (now: number) => {
        const t = reduced ? 1 : clamp((now - at) / (drawArc ? 960 : 360), 0, 1),
          k = 1 - (1 - t) ** 3;
        current.lon = wrap(from.lon + delta * k);
        current.lat = from.lat + (dest.lat - from.lat) * k;
        current.zoom = from.zoom + (dest.zoom - from.zoom) * k;
        if (w && h) paint(drawArc ? t : 1);
        if (t < 1) raf = requestAnimationFrame(run);
      };
      raf = requestAnimationFrame(run);
    }
    command.current = (delta) =>
      fly(
        delta
          ? { ...current, zoom: clamp(current.zoom + delta, 0.72, 2.4) }
          : aim(selected),
      );
    const start = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      el.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, lon: current.lon, lat: current.lat };
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      current.lon = wrap(
        drag.lon - ((e.clientX - drag.x) * 135) / Math.min(w, h) / current.zoom,
      );
      current.lat = clamp(
        drag.lat + ((e.clientY - drag.y) * 110) / Math.min(w, h) / current.zoom,
        -85,
        85,
      );
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => paint());
    };
    const end = () => {
      drag = undefined;
    };
    el.addEventListener("pointerdown", start);
    el.addEventListener("pointermove", move);
    el.addEventListener("lostpointercapture", end);
    const observer = new ResizeObserver(resize);
    observer.observe(box);
    resize();
    fly(aim(selected), true);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      el.removeEventListener("pointerdown", start);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("lostpointercapture", end);
    };
  }, [selected.tick, events.length, theme, reduced]);
  return (
    <div className="earth" ref={layer}>
      <canvas
        ref={canvas}
        aria-label="Drag to rotate the globe. Choose a marker to inspect a simulated report."
      />
      <div className="earth-pins" ref={labels}>
        {events
          .filter((o, i) => events.findIndex((a) => a.city === o.city) === i)
          .map((o) => (
            <button
              key={o.city}
              className={
                (o.shock < 0 ? "down" : "up") +
                (selected.city === o.city ? " hot" : "")
              }
              onClick={() => pick(o.tick)}
              title={o.city + " · " + o.headline}
              aria-label={"Inspect " + o.city}
            >
              {selected.city === o.city && <span>{o.city}</span>}
            </button>
          ))}
      </div>
      <div className="earth-tools">
        {[Plus, Minus, LocateFixed].map((Icon, i) => (
          <button
            key={i}
            onClick={() => command.current([0.24, -0.24, 0][i])}
            title={["Zoom globe in", "Zoom globe out", "Center report"][i]}
          >
            <Icon size={16} />
          </button>
        ))}
      </div>
    </div>
  );
}
