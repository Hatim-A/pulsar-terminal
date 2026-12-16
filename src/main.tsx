import { createRoot } from "react-dom/client";
import { useEffect } from "react";
import "@fontsource/orbitron/latin-900.css";
import "./style.css";
import { List, Plus, Radio } from "lucide-react";
import { useDesk, advance, set, tape, select } from "./store";
import { dir, move, byId, pct, stocks, time } from "./market";
import { Logo, Last } from "./Common";
import Chart from "./Chart";
import { Book, Ticket, Portfolio } from "./Trading";

function Spark({ id, t, color }: { id: string; t: number; color: string }) {
  const points = Array.from(
    { length: 56 },
    (_, i) => tape[Math.floor((t * i) / 55)].quotes[id].p,
  );
  const min = Math.min(...points),
    max = Math.max(...points);
  const path = points
    .map(
      (p, i) =>
        (i ? "L" : "M") +
        i * 2 +
        " " +
        (28 - (25 * (p - min)) / (max - min || 1)),
    )
    .join("");
  return (
    <svg className="spark" viewBox="0 0 110 32" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={color} stopOpacity=".28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path + "V32H0Z"} fill={"url(#" + id + ")"} />
      <path
        d={path}
        vectorEffect="non-scaling-stroke"
        fill="none"
        stroke={color}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function Watch() {
  const { watch, symbol, frame } = useDesk();
  return (
    <>
      <div className="heading">
        <List /> Watchlist
        <button
          className="ml-auto"
          title="Edit watchlist"
          onClick={() => set({ overlay: "symbols" })}
        >
          <Plus />
        </button>
      </div>
      <div className="watch">
        {watch.map((id) => {
          const p = frame.quotes[id].p,
            s = byId[id],
            v = move(s, p);
          return (
            <button
              key={id}
              onClick={() => select(id)}
              className={symbol === id ? "selected" : ""}
            >
              <Logo id={id} />
              <div>
                <b>{id}</b>
                <small>
                  {s.name
                    .replace(" Corporation", "")
                    .replace(", Inc.", "")
                    .replace(" Inc.", "")}
                </small>
              </div>
              <Spark id={id} t={frame.t} color={"var(--" + dir(v) + ")"} />
              <div className="text-right">
                <Last p={p} />
                <span className={"num " + dir(v)}>{pct(v)}</span>
              </div>
            </button>
          );
        })}
      </div>
    </>
  );
}
function News() {
  const t = useDesk((s) => s.frame.t);
  return (
    <>
      <div className="heading">
        <Radio />
        Market news
      </div>
      <div className="news">
        {tape
          .slice(0, t + 1)
          .filter((x) => x.news)
          .reverse()
          .map((f) => (
            <div key={f.t}>
              <time>{time(f.t)}</time>
              {f.news?.headline}
            </div>
          ))}
      </div>
    </>
  );
}
function App() {
  const { frame, toast, overlay } = useDesk();
  useEffect(() => {
    const id = setInterval(advance, 1600);
    return () => clearInterval(id);
  }, []);
  return (
    <>
      <header>
        <div className="brand">
          <img src="./pulsar.svg" />
          PULSAR
        </div>
        <span className="micro">Simulated</span>
      </header>
      <main>
        <section>
          <Watch />
        </section>
        <section>
          <Chart />
        </section>
        <section>
          <Book />
        </section>
        <section>
          <News />
        </section>
        <section>
          <Portfolio />
        </section>
        <section>
          <Ticket />
        </section>
      </main>
      <footer>Simulated market · {time(frame.t, true)} ET</footer>
      {overlay && (
        <div className="back" onClick={() => set({ overlay: "" })}>
          <div className="modal">
            {stocks.map((s) => (
              <button key={s.id} className="p-3" onClick={() => select(s.id)}>
                {s.id}
              </button>
            ))}
          </div>
        </div>
      )}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
