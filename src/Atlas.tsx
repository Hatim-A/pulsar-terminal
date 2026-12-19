import { useState, useMemo } from "react";
import {
  Globe2,
  ChevronLeft,
  ChevronRight,
  Radio,
  RotateCcw,
  ArrowUpRight,
  ChartNoAxesCombined,
  MapPin,
  Move,
  Clock3,
} from "lucide-react";
import { useDesk, tape, select, set, seek, live } from "./store";
import { wire, response } from "./events";
import { dir, pct, time, quote, compactUnits } from "./market";
import { Trace } from "./Trace";
import { Logo } from "./Common";
import Earth from "./Earth";
import "./atlas.css";

export default function Atlas() {
  const frame = useDesk((s) => s.frame);
  const events = useMemo(() => wire(tape, frame.t), [frame]);
  const [pin, pick] = useState<number | null>(null);
  const [filter, sort] = useState(0);

  const filtered = events.filter(
    (e) => !filter || Math.sign(e.shock) === filter,
  );
  const pool = filtered.length ? filtered : events;
  const current = pool.find((e) => e.tick === pin) ?? pool[0];
  const index = pool.indexOf(current);
  function changeReport(tick: number) {
    pick(tick);
    if (window.innerWidth < 960)
      document.querySelector(".globe")?.scrollIntoView({ block: "start" });
  }
  if (!current)
    return (
      <section className="space">
        <div className="no-data flex-col">
          <Globe2 size={38} />
          No reports yet at {time(frame.t)} UTC.{" "}
          {live && (
            <small>
              Large moves in live prices appear here as they happen.
            </small>
          )}
          {(!live || frame.t < tape.length - 1) && (
            <button
              className="option"
              onClick={() => seek(tape.length - 1, true)}
            >
              {live ? "Return to live prices" : "Return to live simulation"}
            </button>
          )}
        </div>
      </section>
    );
  const { rows, points, end } = response(tape, current, frame.t);
  const impact = points.at(-1)!.value,
    sign = dir(impact);
  const openEvent = (symbol: string) => {
    set({ playing: false });
    seek(current.tick);
    select(symbol);
  };
  const mark = (current.tick - points[0].tick) / (end - points[0].tick);
  const span = end - current.tick;
  return (
    <main className="atlas deck-view">
      <section className="wire">
        <div className="heading">
          <Radio />
          News wire
          <small className="num ml-auto">{filtered.length} events</small>
        </div>
        <div className="compact-tabs">
          {[0, 1, -1].map((v, i) => (
            <button
              key={v}
              className={filter === v ? "chosen" : ""}
              aria-pressed={filter === v}
              onClick={() => {
                sort(v);
                pick(null);
              }}
              disabled={
                v !== 0 && !events.some((e) => Math.sign(e.shock) === v)
              }
            >
              {["All", "Positive", "Negative"][i]}
            </button>
          ))}
        </div>
        <div className="dispatches">
          {filtered.length ? (
            filtered.map((e) => (
              <button
                key={e.tick}
                data-event={e.tick}
                className={e.tick === current.tick ? "picked" : ""}
                onClick={() => changeReport(e.tick)}
              >
                <div>
                  <time>{time(e.tick, true)}</time>
                  <span className={dir(e.shock) + " num"}>
                    {pct(e.shock * 100)}
                  </span>
                </div>
                <strong>{e.headline}</strong>
                <small>
                  <MapPin />
                  {e.city} <i /> {e.tag}
                </small>
              </button>
            ))
          ) : (
            <div className="no-data">No matching reports</div>
          )}
        </div>
      </section>
      <section className="globe">
        <div className="heading">
          <Globe2 />
          Market atlas
          <div className="event-step ml-auto">
            <button
              aria-label="Older report"
              disabled={index >= pool.length - 1}
              onClick={() => pick(pool[index + 1].tick)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label="Newer report"
              disabled={index === 0}
              onClick={() => pick(pool[index - 1].tick)}
            >
              <ChevronRight />
            </button>
          </div>
          <button
            className={"follow " + (pin === null ? "on" : "")}
            onClick={() => pick(null)}
          >
            <i />
            {pin === null ? "Latest" : "Follow latest"}
          </button>
        </div>
        <div className="earth-meta">
          <span>GLOBAL WIRE</span>
          <time>{time(frame.t, true)} UTC</time>
        </div>
        <Earth events={pool} selected={current} pick={pick} />
        <div className="globe-caption">
          <span>
            <Move />
            Drag to rotate
          </span>
          <span>
            <i className="up" />
            Positive <i className="down" />
            Negative
          </span>
        </div>
        <div className="dateline" key={current.tick}>
          <div>
            <MapPin />
            <b>{current.city}</b>
            <span className="num ml-auto">
              {Math.abs(current.lat).toFixed(2)}°{current.lat > 0 ? "N" : "S"} ·{" "}
              {Math.abs(current.lon).toFixed(2)}°{current.lon > 0 ? "E" : "W"}
            </span>
          </div>
          <h2>{current.headline}</h2>
          <div>
            <span>{current.tag}</span>
            <span>·</span>
            <time>{time(current.tick, true)} UTC</time>
            <span className={"num ml-auto " + dir(current.shock)}>
              {pct(current.shock * 100)} {current.observed ? "move" : "shock"}
            </span>
          </div>
        </div>
      </section>
      <div className="atlas-panels">
        <section className="reaction">
          <div className="heading">
            <ChartNoAxesCombined />
            Price reaction
          </div>
          <div className="reaction-inner" key={current.tick}>
            <div className="flex items-center justify-between">
              <b className={"num " + sign}>{pct(impact)}</b>
              <small>
                {span === 60
                  ? "5 min after"
                  : span
                    ? span * 5 + "s after"
                    : "At release"}
              </small>
            </div>
            <small>
              {rows.length === 1 ? current.tag : current.tag + " average"} ·
              From pre-event price
            </small>
            <div className="event-plot">
              <Trace
                title="Event response"
                points={points}
                format={pct}
                shade={"var(--" + sign + ")"}
              />
              <i style={{ left: 0.5 + 99 * mark + "%" }} />
            </div>
            <div className="flex justify-between text-xs">
              <time>{time(points[0].tick, true)}</time>
              <time>{time(end, true)}</time>
            </div>
            <button
              className="enter-market event-replay"
              onClick={() => openEvent(rows[0].s.id)}
            >
              <RotateCcw size={15} />
              Replay on {rows[0].s.id}
            </button>
          </div>
        </section>
        <section className="affected">
          <div className="heading">
            <Clock3 />
            Affected assets
            <small className="num ml-auto">{time(end, true)} UTC</small>
          </div>
          <div className="affected-scroll">
            {rows.map(({ s, move }) => (
              <button
                key={s.id}
                onClick={() => select(s.id)}
                title={"Open " + s.id + " in terminal"}
              >
                <Logo id={s.id} size={28} />
                <div>
                  <strong>{s.id}</strong>
                  <small>{s.name}</small>
                </div>
                <div className="ml-auto text-right num">
                  <b>{quote(s.id, tape[end].quotes[s.id].p)}</b>
                  <small className={dir(move)}>{pct(move)}</small>
                </div>
                <ArrowUpRight size={14} />
              </button>
            ))}
            {rows.length === 1 && (
              <WindowStats
                symbol={rows[0].s.id}
                tick={current.tick}
                end={end}
              />
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function WindowStats({
  symbol,
  tick,
  end,
}: {
  symbol: string;
  tick: number;
  end: number;
}) {
  const initial = tape[tick - 1].quotes[symbol];
  const range = tape.slice(tick, end + 1).map((f) => f.quotes[symbol].p);
  const last = tape[end].quotes[symbol];
  const lo = Math.min(...range),
    hi = Math.max(...range);
  return (
    <div className="event-stats">
      <div>
        <small>Before release</small>
        <span className="num">${quote(symbol, initial.p)}</span>
      </div>
      <div>
        <small>Volume · {symbol}</small>
        <span className="num">{compactUnits(symbol, last.v - initial.v)}</span>
      </div>
      <div className="event-range">
        <small>Range since release</small>
        <i>
          <i
            style={{
              left: (hi === lo ? 50 : (100 * (last.p - lo)) / (hi - lo)) + "%",
            }}
          />
        </i>
        <div className="num flex justify-between">
          <span>${quote(symbol, lo)}</span>
          <span>${quote(symbol, hi)}</span>
        </div>
      </div>
    </div>
  );
}
