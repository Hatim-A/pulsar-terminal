import { quote } from "./market";
import { useMemo, useRef, useState, type CSSProperties } from "react";
import {
  Radio,
  ChartNoAxesCombined,
  ArrowUpRight,
  ArrowDownRight,
  ScanLine,
  Focus,
  Crosshair,
} from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { useFlip } from "./flip";
import { byId, sectors, windowStart, dir, pct, time } from "./market";
import { tape, useDesk, select } from "./store";
import { radarData, sampleSeries } from "./analytics";
import { Logo } from "./Common";
import { Readout } from "./Motion";
import { Trace } from "./Trace";

const polar = (a: number, d: number) => ({
  x: 300 + Math.cos((a * Math.PI) / 180) * d,
  y: 300 + Math.sin((a * Math.PI) / 180) * d,
});
const bearing = (a: number, d: number) => {
  const { x, y } = polar(a, d);
  return { left: x / 6 + "%", top: y / 6 + "%" };
};
// Blips move often, so they travel by transform, which the compositor animates.
const position = (a: number, d: number) => {
  const { x, y } = polar(a, d);
  return { "--x": x.toFixed(2), "--y": y.toFixed(2) };
};
const captions = sectors;
// The farthest a blip sits from the center, out of 600.
const REACH = 242;
function rangeTitle(span: number) {
  return span ? span + "m" : "Day";
}
function Dial({
  span,
  symbol,
  focus,
  pick,
  filter,
}: {
  span: number;
  symbol: string;
  focus: number;
  pick: (v: string) => void;
  filter: (v: number) => void;
}) {
  const frame = useDesk((s) => s.frame);
  const { rows, ceiling } = useMemo(
    () => radarData(tape, frame.t, span),
    [span, frame],
  );
  const distance = (v: number) => 70 + (Math.abs(v) / ceiling) * 172;
  const active = rows.find((row) => row.s.id === symbol)!;
  const tip = polar(active.angle, distance(active.value));
  // The needle turns the short way when the selection changes.
  const [needle, setNeedle] = useState({ id: symbol, angle: active.angle });
  let angle = needle.angle;
  if (needle.id !== symbol) {
    angle =
      active.angle + 360 * Math.round((needle.angle - active.angle) / 360);
    setNeedle({ id: symbol, angle });
  }
  const replay = useDesk((s) => s.replay);
  return (
    <div className="scope-wrap">
      <div
        className="scope"
        style={{ "--phase": frame.t * 30 + "deg" } as React.CSSProperties}
      >
        <div
          className={"scan " + (replay ? "frozen" : "")}
          key={replay ? frame.t : 0}
        />
        <svg viewBox="0 0 600 600" className="dial-grid" aria-hidden="true">
          <defs>
            <radialGradient id="disc">
              <stop stopColor="var(--primary)" stopOpacity=".14" />
              <stop
                offset=".62"
                stopColor="var(--primary)"
                stopOpacity=".025"
              />
              <stop offset="1" stopColor="var(--primary)" stopOpacity=".13" />
            </radialGradient>
          </defs>
          <circle
            cx="300"
            cy="300"
            r="251"
            fill="url(#disc)"
            stroke="var(--accent)"
            strokeOpacity=".52"
          />
          <circle
            cx="300"
            cy="300"
            r="259"
            fill="none"
            stroke="var(--accent)"
            strokeOpacity=".6"
            strokeDasharray="1 5.78"
            strokeWidth="5"
          />
          <circle
            cx="300"
            cy="300"
            r="248"
            fill="none"
            stroke="var(--primary)"
            strokeOpacity=".76"
            strokeDasharray="40 219.7"
            strokeWidth="2"
          />
          {[70, 113, 156, 199, 242].map((r, i) => (
            <circle
              key={r}
              cx="300"
              cy="300"
              r={r}
              fill="none"
              stroke="var(--accent)"
              strokeOpacity={i % 2 ? 0.22 : 0.39}
              strokeDasharray={i % 2 ? "3 5" : "none"}
            />
          ))}
          {Array.from({ length: 36 }, (_, i) => {
            const { x, y } = polar(i * 10, 251),
              a = polar(i * 10, 53);
            return (
              <line
                key={i}
                x1={x}
                y1={y}
                x2={a.x}
                y2={a.y}
                stroke="var(--accent)"
                strokeOpacity={i % 6 ? 0.08 : 0.45}
                strokeDasharray={i % 6 ? "2 6" : "none"}
              />
            );
          })}
          {rows.map(({ s, value, angle }) => {
            const r = distance(value),
              { x, y } = polar(angle, r),
              a = polar(angle, 68);
            return (
              <line
                key={s.id}
                x1={a.x}
                y1={a.y}
                x2={x}
                y2={y}
                className={dir(value)}
                stroke="currentColor"
                strokeWidth="1.4"
                opacity={focus < 0 || s.sector === focus ? 0.24 : 0.03}
              />
            );
          })}
        </svg>
        {/* An HTML needle, so its turn and reach animate on the compositor. */}
        <div
          className="needle"
          aria-hidden="true"
          style={
            {
              "--angle": angle + "deg",
              "--reach": (distance(active.value) / REACH).toFixed(4),
            } as CSSProperties
          }
        />
        {rows.map(({ s, angle, value }) => (
          <button
            className={
              "blip " +
              dir(value) +
              (s.id === symbol ? " locked" : "") +
              (focus !== -1 && s.sector !== focus ? " faint" : "")
            }
            style={
              {
                ...position(angle, distance(value)),
                width: 7 + Math.sqrt(s.cap) * 0.12 + "px",
              } as CSSProperties
            }
            key={s.id}
            onClick={() => pick(s.id)}
            aria-label={"Inspect " + s.id + " " + pct(value)}
            title={s.id + " · " + pct(value)}
          >
            <i />
            {s.id === symbol && (
              <span className={tip.y < 300 ? "above" : ""}>
                {s.id} {pct(value)}
              </span>
            )}
          </button>
        ))}
        <div className="target-id">
          <strong>{symbol}</strong>
          <span className={"num " + dir(active.value)}>
            {pct(active.value)}
          </span>
        </div>
        {captions.map((c, i) => (
          <button
            key={c}
            className={"arc-label " + (focus === i ? "on" : "")}
            style={bearing(i * 60 - 90, 284)}
            onClick={() => filter(i)}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="scope-legend num">
        <span>0%</span>
        <i />
        <span>±{ceiling}%</span>
      </div>
    </div>
  );
}
export default function Radar() {
  const frame = useDesk((s) => s.frame);
  const [span, period] = useState(0),
    [symbol, pick] = useState(useDesk.getState().symbol),
    [focus, filter] = useState(-1);
  const [order, sort] = useState<"Movers" | "Rising" | "Falling">("Movers");
  const reduced = useReducedMotion();
  const { rows } = useMemo(() => radarData(tape, frame.t, span), [frame, span]);
  const sense = rows.filter(({ s }) => focus === -1 || s.sector === focus);
  const list = sense
    .filter(
      ({ value }) =>
        order === "Movers" || (order === "Rising" ? value > 0 : value < 0),
    )
    .sort((a, b) =>
      order === "Movers"
        ? Math.abs(b.value) - Math.abs(a.value)
        : order === "Rising"
          ? b.value - a.value
          : a.value - b.value,
    );
  // Rows slide only when the ranking changes, not on every price.
  const rankOrder = list.map(({ s }) => s.id).join();
  const ranks = useRef<HTMLDivElement>(null);
  useFlip(ranks, rankOrder, reduced ? 0 : 360);
  const avgs = sectors.map((_, i) => {
    const sector = rows.filter((r) => r.s.sector === i);
    return sector.reduce((sum, r) => sum + r.value, 0) / sector.length;
  });
  const start = windowStart(frame.t, span);
  const series = useMemo(
    () => sampleSeries(start, frame.t, (t) => tape[t].quotes[symbol].p),
    [frame, start, symbol],
  );
  const s = byId[symbol],
    p = frame.quotes[symbol].p;
  const current = rows.find((row) => row.s.id === symbol)!.value;
  const up = sense.filter((r) => r.value > 0).length,
    down = sense.filter((r) => r.value < 0).length;
  function choose(id: string) {
    pick(id);
    if (focus !== -1) filter(byId[id].sector);
  }
  function sector(i: number) {
    if (focus === i) {
      filter(-1);
      return;
    }
    filter(i);
    pick(
      rows
        .filter((r) => r.s.sector === i)
        .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))[0].s.id,
    );
  }
  return (
    <main className="radar-view deck-view">
      <section className="rank-list">
        <div className="heading">
          <ChartNoAxesCombined />
          Momentum <small className="ml-auto num">{list.length} assets</small>
        </div>
        <div className="compact-tabs">
          {(["Movers", "Rising", "Falling"] as const).map((v) => (
            <button
              key={v}
              className={order === v ? "chosen" : ""}
              aria-pressed={order === v}
              onClick={() => sort(v)}
            >
              {v}
            </button>
          ))}
        </div>
        <div className="rank-scroll" ref={ranks}>
          {!list.length && (
            <div className="no-data">No {order.toLowerCase()} assets</div>
          )}
          {list.map(({ s, value }, i) => (
            <button
              data-flip={s.id}
              className={s.id === symbol ? "marked" : ""}
              onClick={() => choose(s.id)}
              key={s.id}
            >
              <small className="num">{String(i + 1).padStart(2, "0")}</small>
              <Logo id={s.id} size={27} />
              <b>{s.id}</b>
              <span className={"num ml-auto " + dir(value)}>
                {value < 0 ? <ArrowDownRight /> : <ArrowUpRight />}
                {pct(value)}
              </span>
            </button>
          ))}
        </div>
      </section>
      <section className="scanner">
        <div className="heading">
          <Radio />
          Market radar
          <div className="compact-tabs ml-auto">
            {[5, 30, 0].map((v) => (
              <button
                key={v}
                className={span === v ? "chosen" : ""}
                aria-pressed={span === v}
                onClick={() => period(v)}
              >
                {rangeTitle(v)}
              </button>
            ))}
          </div>
        </div>
        <div className="radar-meta">
          <span>
            <ScanLine />
            {focus < 0 ? "All sectors" : sectors[focus]}
          </span>
          <time>{time(frame.t, true)} UTC</time>
        </div>
        <Dial
          span={span}
          symbol={symbol}
          focus={focus}
          pick={choose}
          filter={sector}
        />
        <div className="breadth">
          <div className="flex justify-between">
            <b className="up">{up} advancing</b>
            <span>{sense.length - up - down} flat</span>
            <b className="down">{down} declining</b>
          </div>
          <div className="breadth-strip">
            {sense
              .slice()
              .sort((a, b) => b.value - a.value)
              .map(({ s, value }) => (
                <button
                  key={s.id}
                  onClick={() => choose(s.id)}
                  title={s.id + " " + pct(value)}
                  aria-label={"Select " + s.id}
                  className={!value ? "muted" : dir(value)}
                />
              ))}
          </div>
        </div>
      </section>
      <div className="radar-side">
        <section className="radar-detail">
          <div className="heading">
            <Crosshair />
            Focus <small className="ml-auto">{sectors[s.sector]}</small>
          </div>
          <div className="radar-body" key={symbol}>
            <div className="flex items-center gap-3">
              <Logo id={symbol} size={37} />
              <div>
                <h2>{symbol}</h2>
                <small>{s.name}</small>
              </div>
            </div>
            <div className="focus-price">
              <strong className="num">
                <Readout value={p} label={quote(symbol, p)} />
              </strong>
              <span className={"num " + dir(current)}>
                {pct(current)} · {rangeTitle(span)}
              </span>
            </div>
            <Trace
              key={span}
              points={series}
              shade={"var(--" + dir(current) + ")"}
              format={(v) => quote(symbol, v)}
              title={symbol}
            />
            <div className="focus-endpoints">
              <time>{time(start)}</time>
              <span>Net {pct(current)}</span>
              <time>{time(frame.t)}</time>
            </div>
            <button className="enter-market" onClick={() => select(symbol)}>
              Trade {symbol}
            </button>
          </div>
        </section>
        <section className="sector-list">
          <div className="heading">
            <Focus />
            Sector moves{" "}
            {focus >= 0 && (
              <button className="ml-auto micro" onClick={() => filter(-1)}>
                Clear
              </button>
            )}
          </div>
          {avgs.map((n, i) => (
            <button
              key={i}
              onClick={() => sector(i)}
              className={focus === i ? "marked" : ""}
            >
              {captions[i]}
              <i>
                <i
                  className={dir(n)}
                  style={{
                    transform:
                      "scaleX(" +
                      (
                        Math.abs(n) / Math.max(0.01, ...avgs.map(Math.abs))
                      ).toFixed(4) +
                      ")",
                  }}
                />
              </i>
              <span className={"num " + dir(n)}>{pct(n)}</span>
            </button>
          ))}
        </section>
      </div>
    </main>
  );
}
