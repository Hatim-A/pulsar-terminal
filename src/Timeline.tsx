import { useMemo } from "react";
import { sampleSeries } from "./analytics";
import { tape, useDesk, seek, set } from "./store";
import { time, utcDate } from "./market";

// A retrospective overview of the paused session. Events never include ungenerated ticks.
export function Timeline({ tick }: { tick: number }) {
  const symbol = useDesk((s) => s.symbol);
  const end = tape.length - 1;
  const track = useMemo(() => {
    const points = sampleSeries(0, end, (t) => tape[t].quotes[symbol].p, 430);
    const marks = points.map((p) => p.value),
      lo = Math.min(...marks),
      range = Math.max(...marks) - lo || 1;
    const d = points
      .map(
        ({ tick, value }, i) =>
          (i ? "L" : "M") +
          ((1000 * tick) / end).toFixed(1) +
          " " +
          (28 - (24 * (value - lo)) / range).toFixed(2),
      )
      .join(" ");
    return { d, events: tape.flatMap((f) => (f.news ? [f.news] : [])) };
  }, [end, symbol]);
  const percent = (100 * tick) / end + "%";
  function go(t: number) {
    set({ playing: false });
    seek(t);
  }
  return (
    <div className="timeline">
      <div className="history-plot" aria-hidden="true">
        <svg viewBox="0 0 1000 32" preserveAspectRatio="none">
          <defs>
            <clipPath id="elapsed">
              <rect width={percent} height="32" />
            </clipPath>
            <linearGradient id="timeline-color" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="var(--accent)" stopOpacity=".52" />
              <stop offset="1" stopColor="var(--accent)" stopOpacity=".12" />
            </linearGradient>
          </defs>
          <path
            d={track.d}
            strokeWidth="1.5"
            fill="none"
            stroke="var(--dim)"
            strokeOpacity=".8"
            vectorEffect="non-scaling-stroke"
          />
          <g clipPath="url(#elapsed)">
            <path d={track.d + " V32H0Z"} fill="url(#timeline-color)" />
            <path
              d={track.d}
              strokeWidth="1.5"
              fill="none"
              stroke="var(--accent)"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        </svg>
        <i className="time-needle" style={{ left: percent }} />
      </div>
      <input
        type="range"
        aria-label="Replay time"
        aria-valuetext={utcDate(tick) + " " + time(tick, true) + " UTC"}
        title={symbol + " · " + utcDate(tick) + " UTC · drag to rewind"}
        min={0}
        max={end}
        value={tick}
        onChange={(e) => go(+e.target.value)}
      />
      <div className="news-pins">
        {track.events.map((event) => (
          <button
            key={event.tick}
            title={time(event.tick) + " · " + event.headline}
            onClick={() => go(event.tick)}
            style={{ left: (100 * event.tick) / end + "%" }}
            className={event.shock < 0 ? "down" : "up"}
            aria-label={"Jump to " + event.headline}
          />
        ))}
      </div>
    </div>
  );
}
