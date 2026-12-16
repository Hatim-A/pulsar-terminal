import { useState, useMemo } from "react";
import {
  Globe2,
  Radio,
  RotateCcw,
  ArrowUpRight,
  ChartNoAxesCombined,
  MapPin,
  Move,
  Clock3,
} from "lucide-react";
import { useDesk, tape, select, set, seek } from "./store";
import { wire, response } from "./events";
import { dir, pct, time, price } from "./market";
import { Trace } from "./Trace";
import { Logo } from "./Common";
import Earth from "./Earth";
import "./atlas.css";

export default function Atlas() {
  const frame = useDesk((s) => s.frame);
  const events = useMemo(() => wire(tape, frame.t), [frame]);
  const [pin, pick] = useState<number | null>(null);
  const [filter, sort] = useState(0);
  const current = events.find((e) => e.tick === pin) ?? events[0];
  const filtered = events.filter(
    (e) => !filter || Math.sign(e.shock) === filter,
  );
  if (!current)
    return (
      <section className="space">
        <div className="no-data flex-col">
          <Globe2 size={38} />
          No reports yet at {time(frame.t)} ET.{" "}
          <button
            className="option"
            onClick={() => seek(tape.length - 1, true)}
          >
            Return to live simulation
          </button>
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
              onClick={() => sort(v)}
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
                onClick={() => pick(e.tick)}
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
          <button
            className={"follow ml-auto " + (pin === null ? "on" : "")}
            onClick={() => pick(null)}
          >
            <i />
            {pin === null ? "Latest" : "Follow latest"}
          </button>
        </div>
        <div className="earth-meta">
          <span>GLOBAL WIRE</span>
          <time>{time(frame.t, true)} ET</time>
        </div>
        <Earth events={events} selected={current} pick={pick} />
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
            <time>{time(current.tick, true)} ET</time>
            <span className={"num ml-auto " + dir(current.shock)}>
              {pct(current.shock * 100)} shock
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
            Affected stocks
            <small className="num ml-auto">{time(end, true)} ET</small>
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
                  <b>{price(tape[end].quotes[s.id].p)}</b>
                  <small className={dir(move)}>{pct(move)}</small>
                </div>
                <ArrowUpRight size={14} />
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
