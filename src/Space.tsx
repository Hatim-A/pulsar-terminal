import {
  useState,
  useMemo,
  useEffect,
  useRef,
  Suspense,
  memo,
} from "react";
import {
  ArrowUpRight,
  Orbit,
  Play,
  Square,
  ChevronDown,
  Grid2X2,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import {
  sectors,
  assets,
  rng,
  pct,
  quote,
  dir,
  dayMove,
  byId,
  type Asset,
} from "./market";
import { momentum } from "./analytics";
import { useDesk, select, set, tape } from "./store";
import { useShallow } from "zustand/react/shallow";
import { WatchStar } from "./WatchStar";
import { Spark } from "./Spark";
import { preloadable } from "./preload";
import "./galaxy.css";
import "./treemap.css";
import { capMap } from "./treemap";
import { Logo, coinIcon } from "./Common";
import { singularity } from "./singularity";

export const Scene = preloadable(() => import("./Scene"));
const centers = [
  [0.19, 0.268],
  [0.5, 0.244],
  [0.81, 0.268],
  [0.81, 0.715],
  [0.5, 0.738],
  [0.19, 0.715],
];
const portraitCenters = [
  [0.25, 0.199],
  [0.75, 0.199],
  [0.226, 0.522],
  [0.774, 0.522],
  [0.25, 0.846],
  [0.75, 0.846],
];
function galaxyPoints(portrait = false, compact = false) {
  return assets.map((s, i) => {
    const group = assets.filter((o) => o.sector === s.sector),
      j = group.indexOf(s);
    const a =
      ((j - 1) * Math.PI * 2) / (group.length - 1) +
      (s.sector === 1 ? 0.98 : s.sector * 0.48);
    const [x, y] = (portrait ? portraitCenters : centers)[s.sector];
    return {
      ...s,
      x: x + (j ? Math.cos(a) * (portrait ? 0.139 : 0.104) : 0),
      y: y + (j ? Math.sin(a) * (portrait ? 0.085 : 0.111) : 0),
      z: Math.sin(i * 17) * 0.075,
      r: (compact ? 0.69 : 1) * (10.3 + Math.log1p(s.cap) * 1.95),
    };
  });
}
export type GalaxyPoint = ReturnType<typeof galaxyPoints>[number];
export const galaxyZoom = (focus: string, sector: number) =>
  focus ? 4.15 : sector >= 0 ? 2.46 : 1;
const previewStars = galaxyPoints();
// Procedural star field. Composite the dust once, independently of quote updates.
export const Nebula = memo(function Nebula({
  mini = false,
}: {
  mini?: boolean;
}) {
  const el = useRef<HTMLCanvasElement>(null);
  const theme = useDesk((s) => s.theme),
    alarm = useDesk((s) => s.alarm);
  useEffect(() => {
    const ctx = el.current!.getContext("2d")!,
      random = rng(418);
    const w = mini ? 800 : 1900,
      h = mini ? 480 : 1100;
    const accent = getComputedStyle(document.body)
      .getPropertyValue("--primary")
      .trim();
    const haze = alarm
      ? "#ed2048"
      : theme === "Solar"
        ? "#ef5624"
        : theme === "Glacier"
          ? "#117edb"
          : "#4831f2";
    ctx.canvas.width = w;
    ctx.canvas.height = h;
    ctx.scale(w / 900, h / 530);
    ctx.translate(450, 265);
    ctx.globalCompositeOperation = "lighter";
    const cloud = (
      x: number,
      y: number,
      r: number,
      c: string,
      alpha: number,
    ) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, c);
      g.addColorStop(1, c + "00");
      ctx.fillStyle = g;
      ctx.globalAlpha = alpha;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    };
    ctx.rotate(-0.32);
    for (let i = 0; i < 3600; i++) {
      const x = random() * 1200 - 600,
        y = random() * 900 - 450;
      ctx.fillStyle = i % 3 ? "#a9a8ff" : "white";
      ctx.globalAlpha = random() * 0.76;
      ctx.fillRect(x, y, 1, 1);
      if (i % 37 === 0)
        cloud(x, y, random() * 5 + 1, "#d3eaff", random() * 0.86);
    }
    ctx.save();
    ctx.scale(1, 0.48);
    cloud(0, 0, 530, haze, 0.28);
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 0.8;
      ctx.globalAlpha = 0.38;
      ctx.beginPath();
      ctx.arc(0, 0, 154 + i * 104, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Layer a narrow, brighter leading edge over each dust lane.
    for (let i = 0; i < (mini ? 620 : 1150); i++) {
      const d = 48 + random() ** 1.07 * 425;
      const theta =
        d * 0.011 + ((i % 3) * Math.PI * 2) / 3 + (random() - 0.5) * 0.36;
      const x = d * Math.cos(theta),
        y = d * Math.sin(theta);
      cloud(
        x,
        y,
        12 + random() * 47,
        i % 5 === 0 ? accent : haze,
        0.034 * (1 - d / 485),
      );
    }
    for (let i = 0; i < (mini ? 10500 : 24000); i++) {
      const distance = random() ** 1.24 * 550,
        angle =
          distance * 0.011 + ((i % 3) * Math.PI * 2) / 3 + random() ** 2 * 1.11;
      const jitter = distance * 0.118 + 13;
      const x = distance * Math.cos(angle) + (random() - 0.5) * jitter;
      const y = distance * Math.sin(angle) + (random() - 0.5) * jitter * 2.4;
      const alpha = (1 - distance / 560) ** 0.78;
      if (i % 115 === 0)
        cloud(x, y, random() * 75 + 18, i % 2 ? haze : accent, 0.068 * alpha);
      ctx.fillStyle = i % 5 ? accent : "#eeeaff";
      ctx.globalAlpha = (random() * 0.73 + 0.08) * alpha;
      const k = random() ** 4 * 2 + 0.4;
      ctx.fillRect(x, y, k, k * 2);
    }
    ctx.restore();
    singularity(ctx, random, mini, accent, theme, alarm);
  }, [theme, alarm, mini]);
  return <canvas className="nebula" ref={el} />;
});
export function Preview() {
  const frame = useDesk((s) => s.frame);
  const symbol = useDesk((s) => s.symbol);
  const target = previewStars.find((star) => star.id === symbol)!;
  const x = 350 * (target.x - 0.5) * 1.04 + 175,
    y = (target.y - 0.5) * 164 + 114;
  return (
    <button
      className="preview"
      title={"Fly to " + symbol + " in the market galaxy"}
      onClick={() => {
        window.scrollTo(0, 0);
        set({ view: "Galaxy", flyTo: symbol });
      }}
    >
      <Nebula mini />
      <div className="heading">
        <Orbit />
        Market galaxy
        <ArrowUpRight className="ml-auto" />
      </div>
      <svg
        className="mini-stars"
        viewBox="0 0 350 218"
        preserveAspectRatio="none"
      >
        {previewStars.map((s) => {
          const c = centers[s.sector];
          const x = 350 * (s.x - 0.5) * 1.04 + 175,
            y = (s.y - 0.5) * 164 + 114;
          return (
            <g key={s.id}>
              <line
                x1={x}
                y1={y}
                x2={350 * (c[0] - 0.5) * 1.04 + 175}
                y2={(c[1] - 0.5) * 164 + 114}
                stroke="var(--accent)"
                opacity=".53"
                strokeWidth=".7"
              />
              <circle
                cx={x}
                cy={y}
                r={s.r * 0.168}
                className={dir(dayMove(tape, s.id, frame.t))}
                fill="currentColor"
              />
              {s.x === c[0] && (
                <g>
                  <circle
                    cx={x}
                    cy={y}
                    r={9.5}
                    fill="#121128"
                    stroke="currentColor"
                    className={dir(dayMove(tape, s.id, frame.t))}
                    strokeWidth="1.6"
                  />
                  <image
                    x={x - 9}
                    y={y - 9}
                    width={18}
                    height={18}
                    href={coinIcon(s.id)}
                  />
                </g>
              )}
            </g>
          );
        })}
        <motion.g
          initial={false}
          animate={{ x, y }}
          transition={{ type: "spring", stiffness: 200, damping: 25 }}
        >
          <circle
            r="14"
            strokeDasharray="14 8"
            fill="none"
            stroke="white"
            opacity=".7"
            strokeWidth="1"
          />
          <circle r="10" fill="none" stroke="white" strokeWidth="1.25" />
          <path
            d="M-15 0h8 M15 0h-8 M0 -15v8 M0 15v-8"
            fill="none"
            stroke="white"
            strokeWidth="1.1"
          />
        </motion.g>
      </svg>
      <div className="space-foot">
        {assets.length} coins <i /> {sectors.length} sectors <ChevronRight className="ml-auto" size={14} />
      </div>
    </button>
  );
}
function Info({ stock: s, minutes = 0 }: { stock: Asset; minutes?: number }) {
  const p = useDesk((d) => d.frame.quotes[s.id].p);
  const tick = useDesk((d) => d.frame.t);
  const change = momentum(tape, s, tick, minutes);
  return (
    <div className="stock-info">
      <Logo id={s.id} size={34} />
      <div>
        <strong>{s.id}</strong>
        <small>{s.name}</small>
      </div>
      <div>
        <b className="num">${quote(s.id, p)}</b>
        <small className={"num " + dir(change)}>{pct(change)}</small>
      </div>
      <div>
        <strong>${s.cap}B</strong>
        <small>{sectors[s.sector]}</small>
      </div>
      <button className="option chosen" onClick={() => select(s.id)}>
        Trade <span>{s.id}</span>
        <ArrowUpRight size={16} />
      </button>
      <WatchStar id={s.id} />
    </div>
  );
}
function WebGL() {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}
export function Galaxy() {
  const { symbol, frame, flyTo, overlay, replay } = useDesk(
    useShallow(({ symbol, frame, flyTo, overlay, replay }) => ({
      symbol,
      frame,
      flyTo,
      overlay,
      replay,
    })),
  );
  const [minutes, period] = useState(0);
  const [tour, route] = useState<string[]>([]);
  const changes = useMemo(
    () =>
      Object.fromEntries(
        assets.map((s) => [s.id, momentum(tape, s, frame.t, minutes)]),
      ),
    [frame, minutes],
  );
  // Freeze the route at launch so a new quote never repeats or skips a stop.
  const toggleTour = () => {
    if (tour.length) {
      route([]);
      return;
    }
    const ids = assets
      .map((s) => s.id)
      .sort((a, b) => Math.abs(changes[b]) - Math.abs(changes[a]))
      .slice(0, 6);
    scope(-1);
    fly(ids[0]);
    route(ids);
  };
  useEffect(() => {
    if (!tour.length || overlay) return;
    const timer = window.setTimeout(() => {
      if (tour[1]) fly(tour[1]);
      route(tour.slice(1));
    }, 5000);
    return () => clearTimeout(timer);
  }, [tour, overlay]);
  useEffect(() => {
    route([]);
  }, [replay]);
  useEffect(() => {
    if (overlay) return;
    function exit(e: KeyboardEvent) {
      if (e.key === "Escape" && !(e.target instanceof HTMLSelectElement)) {
        route([]);
        fly("");
        scope(-1);
      }
    }
    window.addEventListener("keydown", exit);
    return () => window.removeEventListener("keydown", exit);
  }, [overlay]);
  const periodLabel = minutes ? minutes + "m" : "daily";
  const [focus, fly] = useState(flyTo),
    [sector, scope] = useState(-1),
    [canRender] = useState(WebGL);
  const [ready, display] = useState(false);
  const [portrait, narrow] = useState(() => innerWidth < 600),
    [compact, shrink] = useState(() => innerWidth < 800);
  const labels = useRef<HTMLDivElement>(null);
  const stars = useMemo(
    () => galaxyPoints(portrait, compact),
    [portrait, compact],
  );
  useEffect(() => {
    if (flyTo) set({ flyTo: "" });
  }, [flyTo]);
  useEffect(() => {
    const field = labels.current!;
    const resize = new ResizeObserver(
      ([
        {
          contentRect: { width, height },
        },
      ]) => {
        narrow(width < Math.min(610, height * 1.2));
        shrink(width < 800 || height < 490);
      },
    );
    resize.observe(field);
    return () => resize.disconnect();
  }, []);
  const current = stars.find((s) => s.id === focus);
  const target = current ?? stars.find((s) => s.sector === sector);
  const sectorMoves = sectors.map((_, i) => {
    const group = stars.filter((s) => s.sector === i);
    return group.reduce((sum, s) => sum + changes[s.id], 0) / group.length;
  });
  const inspected = current ?? target ?? byId[symbol];
  const value = changes[inspected.id];
  const zoom = galaxyZoom(focus, sector);
  const visit = (id: string) => {
    route([]);
    scope(-1);
    fly(id);
  };
  const explore = (index: number) => {
    route([]);
    fly("");
    scope(index);
  };
  const step = (delta: number) => {
    const i = stars.findIndex((s) => s.id === inspected.id);
    visit(stars[(i + delta + stars.length) % stars.length].id);
  };
  const shift = {
    "--dx": target ? (0.5 - target.x) * 29 + "%" : "0%",
    "--dy": target ? (0.5 - target.y) * 29 + "%" : "0%",
  } as React.CSSProperties;
  return (
    <section className="space galaxy" role="main">
      <div className="map-top">
        <h2>
          <Orbit /> Market galaxy
        </h2>
        <span className="galaxy-guide">
          Size by market cap <i /> Color by {periodLabel} move
        </span>
        <div className="galaxy-scope ml-auto">
          {target && (
            <button
              className="galaxy-parent"
              title={
                focus
                  ? "Explore " + sectors[target.sector]
                  : "Return to all sectors"
              }
              onClick={() => explore(focus ? target.sector : -1)}
            >
              {sectors[target.sector]}{" "}
              <b className={dir(sectorMoves[target.sector])}>
                {pct(sectorMoves[target.sector])}
              </b>
            </button>
          )}
          <label className="galaxy-period option">
            {minutes ? minutes + "m" : "Day"}
            <ChevronDown size={13} />
            <select
              aria-label="Galaxy return window"
              value={minutes}
              onChange={(e) => {
                period(+e.target.value);
                route([]);
              }}
            >
              <option value="5">5 min</option>
              <option value="30">30 min</option>
              <option value="0">Day</option>
            </select>
          </label>
          <button
            className="option tour"
            aria-pressed={!!tour.length}
            aria-label={
              tour.length
                ? "Stop tour " + (7 - tour.length) + "/6"
                : "Tour movers"
            }
            title="Visit the six largest moves by magnitude"
            onClick={toggleTour}
          >
            {tour.length ? (
              <>
                <Square size={12} fill="currentColor" /> {7 - tour.length}/6
              </>
            ) : (
              <>
                <Play size={13} fill="currentColor" /> Tour<span> movers</span>
              </>
            )}
          </button>
          <button
            className="option galaxy-reset"
            aria-label="Reset view"
            title="Reset view"
            onClick={() => visit("")}
          >
            <RotateCcw size={14} />
            <span>Reset view</span>
          </button>
        </div>
      </div>
      <div
        className={
          "universe" + (target ? " tracking" : "") + (focus ? " locked" : "")
        }
        onClick={() => visit("")}
        style={shift}
      >
        <Nebula />
        {canRender && (
          <Suspense>
            <Scene
              focus={focus}
              sector={sector}
              stars={stars}
              changes={changes}
              labels={labels}
              display={display}
            />
          </Suspense>
        )}
        <div
          ref={labels}
          className={"constellation " + (!ready ? "fallback" : "")}
        >
          {stars.map((s) => {
            const v = changes[s.id];
            const x =
              !ready && target?.id ? 0.5 + (s.x - target.x) * zoom : s.x;
            const y =
              !ready && target?.id ? 0.5 + (s.y - target.y) * zoom : s.y;
            const selected = s.id === focus;
            return (
              <button
                key={s.id}
                className={"star " + dir(v) + (selected ? " focused" : "")}
                aria-label={"Fly to " + s.id + " " + pct(v)}
                title={s.name + " · " + pct(v)}
                aria-pressed={selected}
                onClick={(e) => {
                  e.stopPropagation();
                  visit(s.id);
                }}
                style={
                  {
                    left: s.x * 100 + "%",
                    top: s.y * 100 + "%",
                    "--radius": s.r + "px",
                    "--fx": x * 100 + "%",
                    "--fy": y * 100 + "%",
                    "--fz": zoom,
                  } as React.CSSProperties
                }
              >
                <i />
                <img
                  className="planet-insignia"
                  data-token={s.id}
                  src={coinIcon(s.id)}
                  alt=""
                  draggable={false}
                />
                <span>
                  {s.id}
                  <b
                    className={
                      dir(v) +
                      (!selected && s.sector !== sector ? " star-detail" : "")
                    }
                  >
                    {pct(v)}
                  </b>
                </span>
                {selected && (
                  <svg
                    viewBox="-90 -90 180 180"
                    className="reticle"
                    aria-hidden="true"
                  >
                    <circle r="78" strokeWidth="4" strokeDasharray="1 4.89" />
                    <circle
                      r="84"
                      strokeWidth="1.4"
                      strokeDasharray="37 94.95"
                    />
                    <path d="M-90 0h17 M90 0h-17 M0 -90v17" strokeWidth="2" />
                  </svg>
                )}
              </button>
            );
          })}
          {!target &&
            (portrait ? portraitCenters : centers).map(([x, y], i) => (
              <button
                className="sector-tag galaxy-sector"
                key={i}
                aria-label={"Explore " + sectors[i] + " " + pct(sectorMoves[i])}
                title={
                  sectors[i] +
                  " · Average " +
                  periodLabel +
                  " move " +
                  pct(sectorMoves[i])
                }
                style={{
                  left: x * 100 + "%",
                  top:
                    (portrait ? y - 0.145 : y < 0.5 ? 0.061 : 0.945) * 100 +
                    "%",
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  explore(i);
                }}
              >
                {sectors[i]}{" "}
                <b className={dir(sectorMoves[i])}>{pct(sectorMoves[i])}</b>
                <ChevronRight size={12} />
              </button>
            ))}
        </div>
        {current && (
          <div
            className="flight-data"
            key={current.id}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flight-panel flight-windows">
              <div className="flight-caption">
                <Orbit size={15} /> {current.id} returns
              </div>
              {[5, 30, 0].map((m) => {
                const val = momentum(tape, current, frame.t, m);
                return (
                  <button
                    key={m}
                    aria-pressed={minutes === m}
                    onClick={() => {
                      period(m);
                      route([]);
                    }}
                  >
                    <span>{m ? m + "m" : "Day"}</span>
                    <Spark
                      id={focus}
                      t={frame.t}
                      minutes={m}
                      color={"var(--" + dir(val) + ")"}
                    />
                    <b className={"num " + dir(val)}>{pct(val)}</b>
                  </button>
                );
              })}
            </div>
            <div className="flight-panel flight-peers">
              <div className="flight-caption">
                <Grid2X2 size={14} />
                {sectors[current.sector]} peers
              </div>
              {stars
                .filter((s) => s.sector === current.sector && s.id !== focus)
                .sort((a, b) => changes[b.id] - changes[a.id])
                .slice(0, 3)
                .map((peer) => (
                  <button
                    key={peer.id}
                    title={"Visit " + peer.name}
                    onClick={() => visit(peer.id)}
                  >
                    <Logo id={peer.id} size={20} />
                    <span>{peer.id}</span>
                    <b className={"num " + dir(changes[peer.id])}>
                      {pct(changes[peer.id])}
                    </b>
                    <ChevronRight size={12} />
                  </button>
                ))}
            </div>
          </div>
        )}
      </div>
      <div className="map-bottom">
        <div className="galaxy-jump">
          <button title="Previous coin" onClick={() => step(-1)}>
            <ChevronLeft size={16} />
          </button>
          <select
            className="option"
            value={sector < 0 ? focus : "sector" + sector}
            aria-label="Fly to coin"
            onChange={(e) => {
              const value = e.target.value;
              if (value.startsWith("sector")) explore(Number(value.slice(6)));
              else visit(value);
            }}
          >
            <option value="">All sectors</option>
            <optgroup label="Sectors">
              {sectors.map((name, i) => (
                <option key={name} value={"sector" + i}>
                  {name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Coins">
              {stars.map((s) => (
                <option key={s.id}>{s.id}</option>
              ))}
            </optgroup>
          </select>
          <button title="Next coin" onClick={() => step(1)}>
            <ChevronRight size={16} />
          </button>
        </div>
        <div
          className="galaxy-trace"
          title={inspected.id + " · " + periodLabel + " price history"}
        >
          <Spark
            id={inspected.id}
            minutes={minutes}
            t={frame.t}
            color={"var(--" + dir(value) + ")"}
          />
        </div>
        <Info stock={inspected} minutes={minutes} />
      </div>
    </section>
  );
}
export function Heatmap() {
  const { frame, symbol } = useDesk(
    useShallow(({ frame, symbol }) => ({ frame, symbol })),
  );
  const [mode, layout] = useState("Sector"),
    [active, pick] = useState(symbol);
  const [minutes, period] = useState(0);
  const surface = useRef<HTMLDivElement>(null);
  const [size, resize] = useState({ width: 1, height: 1 });
  const aspect = size.width / size.height;
  const mosaic = mode === "Market cap";
  useEffect(() => {
    const observer = new ResizeObserver(([{ contentRect }]) => {
      if (contentRect.height > 0)
        resize({
          width: Math.round(contentRect.width),
          height: Math.round(contentRect.height),
        });
    });
    observer.observe(surface.current!);
    return () => observer.disconnect();
  }, []);
  const boxes = useMemo(() => capMap(assets, aspect), [aspect]);
  const scale = minutes === 5 ? 0.5 : minutes === 30 ? 1.5 : 4;
  const returns = Object.fromEntries(
    assets.map((s) => [s.id, momentum(tape, s, frame.t, minutes)]),
  );
  const ranking = minutes ? minutes + "m move" : "Daily move";
  const reduced = useReducedMotion();
  const order =
    mode === "Sector"
      ? assets.slice().sort((a, b) => a.sector - b.sector || b.cap - a.cap)
      : assets
          .slice()
          .sort((a, b) =>
            mode === "Market cap"
              ? b.cap - a.cap
              : returns[b.id] - returns[a.id],
          );
  const groups =
    mode === "Sector"
      ? sectors.map((_, i) => order.filter((s) => s.sector === i))
      : [order];
  // Tiles only move when the arrangement changes. Skip layout reads otherwise.
  const arrangement =
    mode + size.width + "x" + size.height + order.map((s) => s.id).join();
  return (
    <section className="space heat" role="main">
      <div className="map-top">
        <h2>
          <Grid2X2 /> Sector heatmap
        </h2>
        <div className="compact-tabs heat-window">
          {[5, 30, 0].map((n) => (
            <button
              key={n}
              className={minutes === n ? "chosen" : ""}
              aria-pressed={minutes === n}
              onClick={() => period(n)}
            >
              {n ? n + "m" : "Day"}
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-1">
          {["Sector", "Market cap", "Daily move"].map((t) => (
            <button
              className={"option " + (mode === t ? "chosen" : "")}
              aria-pressed={mode === t}
              key={t}
              onClick={() => layout(t)}
            >
              {t === "Daily move" ? ranking : t}
            </button>
          ))}
        </div>
      </div>
      <div
        ref={surface}
        className={
          "tiles " +
          (mode === "Sector" ? "" : mosaic ? "ordered mosaic" : "ordered")
        }
      >
        {groups.map((group, i) => (
          <div className="sector" key={mode === "Sector" ? sectors[i] : "rank"}>
            {mode === "Sector" && (
              <h3>
                {sectors[i]}
                <span className="num">
                  {pct(
                    group.reduce((n, s) => n + returns[s.id], 0) / group.length,
                  )}
                </span>
              </h3>
            )}
            <div className="blocks">
              {group.map((s) => {
                const v = returns[s.id],
                  rect = boxes[s.id],
                  cap =
                    "$" +
                    (s.cap >= 1000
                      ? (s.cap / 1000).toFixed(2) + "T"
                      : s.cap + "B");
                return (
                  <motion.button
                    key={s.id}
                    layoutId={s.id}
                    layoutDependency={arrangement}
                    title={
                      s.name +
                      (mosaic ? " · " + cap : "") +
                      " · " +
                      ranking +
                      " " +
                      pct(v)
                    }
                    // Follow the visible order so voice control can match it.
                    aria-label={s.id + " " + pct(v) + " · " + cap}
                    aria-pressed={active === s.id}
                    transition={{
                      duration: reduced ? 0 : 0.42,
                      ease: [0.24, 0.8, 0.2, 1],
                    }}
                    onClick={() => pick(s.id)}
                    onDoubleClick={() => select(s.id)}
                    className={
                      "block " + dir(v) + (active === s.id ? " picked" : "")
                    }
                    style={{
                      background:
                        "color-mix(in srgb, var(--" +
                        dir(v) +
                        ") " +
                        Math.min(65, 11 + (Math.abs(v) * 54) / scale) +
                        "%, var(--deep))",
                      ...(mosaic
                        ? {
                            left: rect.left + "%",
                            top: rect.top + "%",
                            width: rect.width + "%",
                            height: rect.height + "%",
                          }
                        : { flexGrow: Math.pow(s.cap, 0.55) }),
                    }}
                  >
                    <Logo id={s.id} size={mosaic ? 32 : 23} />
                    <strong>{s.id}</strong>
                    <span className="num">{pct(v)}</span>
                    {mosaic && <small className="cap-tag num">{cap}</small>}
                    <Spark
                      key={minutes}
                      minutes={minutes}
                      id={s.id}
                      color={"var(--" + dir(v) + ")"}
                      t={frame.t}
                    />
                  </motion.button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="map-bottom">
        <div className="scale">
          <span>−{scale}%</span>
          <i />
          <span>+{scale}%</span>
        </div>
        <Info stock={byId[active]} minutes={minutes} />
      </div>
    </section>
  );
}
