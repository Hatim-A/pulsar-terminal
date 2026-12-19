import { quote, compactUnits, windowStart } from "./market";
import { useState, useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ChartNoAxesCombined,
  ChartPie,
  ClipboardList,
  ChevronRight,
  Download,
  Wallet,
  ArrowUpRight,
  Activity,
} from "lucide-react";
import { tape, select, inspectFill, useDesk, snapshots } from "./store";
import { price, money, pct, dir, time, byId } from "./market";
import { STARTING_CASH, summary, available } from "./broker";
import { saveJournal } from "./journal";
import { perfSeries } from "./analytics";
import { Logo, Last } from "./Common";
import { Trace } from "./Trace";
import { Readout } from "./Motion";

const palette = [
  "var(--accent)",
  "var(--blue)",
  "var(--up)",
  "var(--gold)",
  "#ef85c6",
  "#6492ff",
  "#b2df7f",
];
const cash = (value: number) => "$" + price(value);
type Slice = { name: string; amount: number; color: string };
function Allocation({ slices, total }: { slices: Slice[]; total: number }) {
  const [selected, setSlice] = useState("USDT");
  const reduced = useReducedMotion();
  const active = slices.find((row) => row.name === selected) ?? slices[0];
  let offset = 0;
  return (
    <section className="allocation">
      <div className="heading">
        <ChartPie />
        Allocation
        <small className="ml-auto">
          {slices.length - 1} {slices.length === 2 ? "position" : "positions"}
        </small>
      </div>
      <div className="ring-space">
        <div className="donut">
          <svg
            viewBox="0 0 240 240"
            role="img"
            aria-label={"Portfolio weights. Selected " + active.name}
          >
            <circle
              cx="120"
              cy="120"
              r="115"
              fill="none"
              stroke="var(--muted)"
              strokeOpacity=".52"
              strokeDasharray="1 4.02"
              strokeWidth="4"
            />
            <circle
              cx="120"
              cy="120"
              r="77"
              fill="none"
              stroke="var(--border)"
            />
            <circle
              cx="120"
              cy="120"
              r="94"
              fill="none"
              stroke="var(--deep)"
              strokeWidth="23"
            />
            {slices.map(({ amount, name, color }) => {
              const frac = amount / total,
                deg = offset * 360 - 90;
              offset += frac;
              const len = Math.max(0, frac - Math.min(frac * 0.12, 0.007));
              return (
                <motion.circle
                  key={name}
                  cx="120"
                  cy="120"
                  r="94"
                  stroke={color}
                  strokeWidth={active.name === name ? 23 : 16}
                  fill="none"
                  initial={{ pathLength: reduced ? len : 0 }}
                  animate={{
                    pathLength: len,
                    rotate: deg,
                    opacity: active.name === name ? 1 : 0.78,
                  }}
                  style={{ transformOrigin: "120px 120px", cursor: "pointer" }}
                  transition={{
                    duration: reduced ? 0 : 0.8,
                    type: "tween",
                    ease: [0.2, 0.7, 0.3, 1],
                  }}
                  onPointerEnter={() => setSlice(name)}
                  onClick={() => setSlice(name)}
                />
              );
            })}
          </svg>
          <div className="donut-readout" key={active.name}>
            <b style={{ color: active.color }}>{active.name}</b>
            <strong className="num">
              {((100 * active.amount) / total).toFixed(1)}%
            </strong>
            <span className="num">{cash(active.amount)}</span>
          </div>
        </div>
      </div>
      <div className="allocation-list">
        {slices.map(({ amount, name, color }) => (
          <button
            key={name}
            className={active.name === name ? "marked" : ""}
            onClick={() => setSlice(name)}
          >
            <i style={{ background: color }} />
            {name}
            <b className="num ml-auto">{cash(amount)}</b>
            <span className="num">{((100 * amount) / total).toFixed(1)}%</span>
          </button>
        ))}
      </div>
    </section>
  );
}
export default function Performance() {
  const account = useDesk((s) => s.account),
    frame = useDesk((s) => s.frame);
  const { total, open, pnl } = summary(account, frame);
  const [window, setWindow] = useState(0);
  const [display, mode] = useState<"Equity" | "P&L">("Equity");
  const start = windowStart(frame.t, window);
  const curve = useMemo(
    () => perfSeries(tape, snapshots, frame.t, start),
    [frame, start, account],
  );
  const points =
    display === "Equity"
      ? curve
      : curve.map((p) => ({ ...p, value: p.value - STARTING_CASH }));
  const first = curve[0].value;
  const rows = Object.entries(account.positions)
    .map(([id, pos]) => ({ id, ...pos, value: frame.quotes[id].p * pos.qty }))
    .sort((a, b) => b.value - a.value);
  const slices = [
    { name: "USDT", amount: account.cash, color: palette[0] },
    ...rows.map(({ id, value }, i) => ({
      name: id,
      amount: value,
      color: palette[(i % 6) + 1],
    })),
  ];
  const metrics = [
    ["Buying power", available(account)],
    ["Market value", total - account.cash],
    ["Unrealized P&L", open],
    ["Realized P&L", account.realized],
  ] as const;
  return (
    <main className="performance deck-view">
      <section className="equity">
        <div className="heading">
          <ChartNoAxesCombined />
          Performance
          <div className="compact-tabs ml-auto">
            {[15, 60, 0].map((value) => (
              <button
                key={value}
                className={window === value ? "chosen" : ""}
                aria-pressed={window === value}
                onClick={() => setWindow(value)}
              >
                {value === 15 ? "15m" : value ? "1h" : "Day"}
              </button>
            ))}
          </div>
        </div>
        <div className="equity-content">
          <div className="equity-bar">
            <div>
              <small>
                {display === "Equity"
                  ? "Account equity"
                  : "Total profit & loss"}
              </small>
              <div className="equity-total">
                <strong className="num">
                  <Readout
                    value={display === "Equity" ? total : pnl}
                    label={display === "Equity" ? cash(total) : money(pnl)}
                  />
                </strong>
                <span className={"num " + dir(total - first)}>
                  {money(total - first)} ({pct(((total - first) / first) * 100)}
                  )
                </span>
              </div>
            </div>
            <div className="compact-tabs">
              {(["Equity", "P&L"] as const).map((m) => (
                <button
                  key={m}
                  className={display === m ? "chosen" : ""}
                  aria-pressed={display === m}
                  onClick={() => mode(m)}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <Trace
            key={display + window}
            points={points}
            format={display === "Equity" ? cash : money}
            title={display}
            axis
          />
        </div>
        <div className="perf-stats">
          {metrics.map(([label, value], i) => (
            <div key={label}>
              <small>{label}</small>
              <b className={"num " + (i > 1 ? dir(value) : "")}>
                {i > 1 ? money(value) : cash(value)}
              </b>
            </div>
          ))}
        </div>
      </section>
      <Allocation slices={slices} total={total} />
      <section className="performance-table">
        <div className="heading">
          <Wallet />
          Holdings <small className="ml-auto">Paper wallet · USDT</small>
        </div>
        {rows.length ? (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  {[
                    "Symbol",
                    "Amount",
                    "Average",
                    "Last",
                    "Value",
                    "P&L",
                    "Return",
                  ].map((name) => (
                    <th key={name}>{name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ id, value, cost, qty }) => (
                  <tr key={id}>
                    <td>
                      <button onClick={() => select(id)}>
                        <Logo id={id} size={25} />
                        {id}
                        <ArrowUpRight size={14} />
                      </button>
                    </td>
                    <td>{compactUnits(id, qty)}</td>
                    <td>{quote(id, cost / qty)}</td>
                    <td>
                      <Last id={id} p={frame.quotes[id].p} />
                    </td>
                    <td>{cash(value)}</td>
                    <td className={dir(value - cost)}>{money(value - cost)}</td>
                    <td className={dir(value - cost)}>
                      {pct((100 * (value - cost)) / cost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="no-data">
            <Wallet />
            The account is all in USDT.
          </div>
        )}
      </section>
      <section className="ledger">
        <div className="heading">
          <ClipboardList />
          Activity{" "}
          <small className="ml-auto">{account.history.length} events</small>
          <button
            className="export-csv"
            onClick={() => saveJournal(account, frame.t)}
            title="Export simulated orders"
            aria-label="CSV trade journal"
          >
            <Download />
            CSV
          </button>
        </div>
        <div className="ledger-items">
          {account.history.length ? (
            account.history.map((o) => (
              <button
                key={o.id}
                title={
                  o.status === "Filled"
                    ? "View fill #" + o.id
                    : "Chart " + o.symbol
                }
                onClick={() =>
                  o.status === "Filled" ? inspectFill(o.id) : select(o.symbol)
                }
              >
                <Logo id={o.symbol} size={28} />
                <div>
                  <b>
                    {o.status === "Canceled" ? "Canceled" : o.side} {o.symbol}
                  </b>
                  <small>
                    {compactUnits(o.symbol, o.qty)} {o.symbol} ·{" "}
                    {time(o.tick, true)}
                  </small>
                </div>
                <div className="ml-auto text-right">
                  <strong className="num">
                    {o.value ? cash(o.value) : "—"}
                  </strong>
                  <small className={o.profit ? dir(o.profit) : ""}>
                    {o.profit ? money(o.profit) : byId[o.symbol].name}
                  </small>
                </div>
                <ChevronRight size={14} className="muted" />
              </button>
            ))
          ) : (
            <div className="no-data">
              <Activity />
              No trades yet.
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
