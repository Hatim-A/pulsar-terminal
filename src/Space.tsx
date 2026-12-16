import { useState, useEffect, useRef, lazy, Suspense, memo } from "react";
import {
  ArrowUpRight,
  Orbit,
  Grid2X2,
  RotateCcw,
  ChevronRight,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import {
  sectors,
  stocks,
  rng,
  pct,
  price,
  dir,
  move,
  byId,
  type Stock,
} from "./market";
import { momentum } from "./analytics";
import { useDesk, select, set, tape } from "./store";
import { Spark } from "./Spark";
import { Logo } from "./Common";

const Scene = lazy(() => import("./Scene"));
const centers = [
  [0.23, 0.34],
  [0.5, 0.22],
  [0.78, 0.36],
  [0.75, 0.7],
  [0.46, 0.78],
  [0.18, 0.7],
];
export const stars = stocks.map((s, i) => {
  const group = stocks.filter((o) => o.sector === s.sector),
    j = group.indexOf(s);
  const a = ((j - 1) * Math.PI * 2) / (group.length - 1) + s.sector * 0.48;
  const [x, y] = centers[s.sector];
  return {
    ...s,
    x: x + (j ? Math.cos(a) * 0.104 : 0),
    y: y + (j ? Math.sin(a) * 0.104 : 0),
    z: Math.sin(i * 17) * 0.09,
    first: j === 0,
    r: 3 + Math.sqrt(s.cap) * 0.169,
  };
});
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
    ctx.scale(1, 0.42);
    cloud(0, 0, 530, haze, 0.28);
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.3;
      ctx.globalAlpha = 0.58;
      ctx.beginPath();
      ctx.arc(0, 0, 133 + i * 111, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 38500; i++) {
      const distance = random() ** 1.24 * 550,
        angle =
          distance * 0.011 + ((i % 3) * Math.PI * 2) / 3 + random() ** 2 * 1.3;
      const jitter = distance * 0.145 + 14;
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
    cloud(0, 0, 170, haze, 0.56);
    cloud(0, 0, 94, accent, 0.94);
    cloud(0, 0, 53, "#ffe9ff", 0.96);
    ctx.restore();
    cloud(0, 0, 36, "#ffffff", 0.67);
  }, [theme, alarm, mini]);
  return <canvas className="nebula" ref={el} />;
});
export function Preview() {
  const frame = useDesk((s) => s.frame);
  const symbol = useDesk((s) => s.symbol);
  const target = stars.find((star) => star.id === symbol)!;
  const x = 350 * (target.x - 0.5) * 1.04 + 175,
    y = (target.y - 0.5) * 164 + 114;
  return (
    <button
      className="preview"
      title="Open market galaxy"
      aria-label={"Fly to " + symbol + " in the market galaxy"}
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
        {stars.map((s) => {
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
                opacity=".36"
                strokeWidth=".7"
              />
              <circle
                cx={x}
                cy={y}
                r={s.r * 0.3}
                className={dir(move(s, frame.quotes[s.id].p))}
                fill="currentColor"
              />
            </g>
          );
        })}
        <motion.g
          initial={false}
          animate={{ x, y }}
          transition={{ type: "spring", stiffness: 200, damping: 25 }}
        >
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
        37 stocks <i /> 6 sectors <ChevronRight className="ml-auto" size={14} />
      </div>
    </button>
  );
}
function Info({ stock: s, minutes = 0 }: { stock: Stock; minutes?: number }) {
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
        <b className="num">${price(p)}</b>
        <small className={"num " + dir(change)}>{pct(change)}</small>
      </div>
      <div>
        <strong>${s.cap}B</strong>
        <small>{sectors[s.sector]}</small>
      </div>
      <button className="option chosen" onClick={() => select(s.id)}>
        Trade {s.id}
        <ArrowUpRight size={16} />
      </button>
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
  const { symbol, frame, flyTo } = useDesk();
  const [focus, fly] = useState(flyTo),
    [canRender] = useState(WebGL);
  useEffect(() => {
    if (flyTo) set({ flyTo: "" });
  }, [flyTo]);
  const current = stars.find((s) => s.id === focus);
  const [ready, display] = useState(false);
  const labels = useRef<HTMLDivElement>(null);
  return (
    <section className="space">
      <div className="map-top">
        <h2>
          <Orbit /> Market galaxy
        </h2>
        <span>Size by market cap · Color by daily move</span>
        <button className="option ml-auto" onClick={() => fly("")}>
          <RotateCcw size={14} />
          Reset view
        </button>
      </div>
      <div
        className={"universe" + (current ? " tracking" : "")}
        onClick={() => fly("")}
        style={
          {
            "--dx": current ? (0.5 - current.x) * 29 + "%" : "0%",
            "--dy": current ? (0.5 - current.y) * 29 + "%" : "0%",
          } as React.CSSProperties
        }
      >
        <Nebula />
        {canRender && (
          <Suspense>
            <Scene focus={focus} labels={labels} display={display} />
          </Suspense>
        )}
        <div
          className={"constellation " + (!ready ? "fallback" : "")}
          ref={labels}
          style={
            !ready && current
              ? {
                  transformOrigin: "center",
                  transform:
                    "scale(2.7) translate(" +
                    (50 - current.x * 100) +
                    "%," +
                    (50 - current.y * 100) +
                    "%)",
                }
              : {}
          }
        >
          {stars.map((s) => {
            const v = move(s, frame.quotes[s.id].p);
            return (
              <button
                key={s.id}
                className={
                  "star " + dir(v) + (s.id === focus ? " focused" : "")
                }
                aria-label={"Fly to " + s.id}
                title={s.name + " · " + pct(v)}
                onClick={(e) => {
                  e.stopPropagation();
                  fly(s.id);
                }}
                style={{ left: s.x * 100 + "%", top: s.y * 100 + "%" }}
              >
                <i style={{ width: s.r * 2, height: s.r * 2 }} />
                <span>
                  {s.id}
                  {s.id === focus && <b className={dir(v)}>{pct(v)}</b>}
                </span>
                {s.id === focus && (
                  <svg
                    viewBox="-90 -90 180 180"
                    className="reticle"
                    aria-hidden="true"
                  >
                    <circle r="75" strokeWidth="6" strokeDasharray="1 4.89" />
                    <circle
                      r="65"
                      strokeWidth="1.4"
                      strokeDasharray="28 40.07"
                    />
                    <path d="M-90 0h26 M90 0h-26 M0 -90v26" strokeWidth="2" />
                  </svg>
                )}
              </button>
            );
          })}
          {centers.map(([x, y], i) => (
            <small
              className="sector-tag"
              style={{
                left: x * 100 + "%",
                top: (y - 0.188) * 100 + "%",
                opacity: focus ? 0 : 1,
              }}
              key={i}
            >
              {sectors[i]}
            </small>
          ))}
        </div>
      </div>
      <div className="map-bottom">
        <select
          className="option"
          value={focus}
          aria-label="Fly to stock"
          onChange={(e) => fly(e.target.value)}
        >
          <option value="">All sectors</option>
          {stars.map((s) => (
            <option key={s.id}>{s.id}</option>
          ))}
        </select>
        <Info stock={current ?? byId[symbol]} />
      </div>
    </section>
  );
}
export function Heatmap() {
  const { frame, symbol } = useDesk();
  const [mode, layout] = useState("Sector"),
    [active, pick] = useState(symbol);
  const [minutes, period] = useState(0);
  const scale = minutes === 5 ? 0.5 : minutes === 30 ? 1.5 : 4;
  const returns = Object.fromEntries(
    stocks.map((s) => [s.id, momentum(tape, s, frame.t, minutes)]),
  );
  const ranking = minutes ? minutes + "m move" : "Daily move";
  const reduced = useReducedMotion();
  const order =
    mode === "Sector"
      ? stocks.slice().sort((a, b) => a.sector - b.sector || b.cap - a.cap)
      : stocks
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
  return (
    <section className="space heat">
      <div className="map-top">
        <h2>
          <Grid2X2 /> Sector heatmap
        </h2>
        <div className="compact-tabs heat-window">
          {[5, 30, 0].map((n) => (
            <button
              key={n}
              className={minutes === n ? "chosen" : ""}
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
              key={t}
              onClick={() => layout(t)}
            >
              {t === "Daily move" ? ranking : t}
            </button>
          ))}
        </div>
      </div>
      <div className={"tiles " + (mode === "Sector" ? "" : "ordered")}>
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
                const v = returns[s.id];
                return (
                  <motion.button
                    key={s.id}
                    layoutId={s.id}
                    title={s.name + " · " + ranking + " " + pct(v)}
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
                      flexGrow: Math.pow(s.cap, 0.55),
                    }}
                  >
                    <strong>{s.id}</strong>
                    <span className="num">{pct(v)}</span>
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
