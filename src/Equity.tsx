import { useShallow } from "zustand/react/shallow";
import {
  ArrowUpRight,
  Eye,
  EyeOff,
  ChevronRight,
  Activity,
} from "lucide-react";
import { useDesk, set, tape } from "./store";
import {
  money,
  price,
  pct,
  dir,
  time,
  assets,
  dayMove,
  utcDate,
} from "./market";
import { summary, STARTING_CASH } from "./broker";
import { Readout } from "./Motion";

export function Equity() {
  const { frame, account, privateMode } = useDesk(
    useShallow(({ frame, account, privateMode }) => ({
      frame,
      account,
      privateMode,
    })),
  );
  const { total, pnl } = summary(account, frame);
  return (
    <div className="equity-card">
      <button
        className="equity-info"
        title="View account performance"
        onClick={() => {
          set({ view: "Portfolio", editing: false });
          window.scrollTo(0, 0);
        }}
      >
        <span className="eq-title">Account equity</span>
        <strong className="num">
          {privateMode ? (
            "$•••,•••.••"
          ) : (
            <Readout value={total} label={"$" + price(total)} />
          )}
        </strong>
        <span className="eq-gain">
          <span className={"num " + dir(pnl)}>
            {privateMode ? "••••" : money(pnl)}
            <span>{pct((100 * pnl) / STARTING_CASH)}</span>
          </span>{" "}
          Session
        </span>
        <ArrowUpRight className="eq-open" />
      </button>
      <button
        title={privateMode ? "Show equity total" : "Hide equity total"}
        className="mask-button"
        onClick={() => set({ privateMode: !privateMode })}
      >
        {privateMode ? <EyeOff /> : <Eye />}
      </button>
    </div>
  );
}
export function Session() {
  const { t, replay, alarm } = useDesk(
    useShallow(({ frame, replay, alarm }) => ({ t: frame.t, replay, alarm })),
  );
  return (
    <button
      className={"exchange " + (alarm ? "down" : replay ? "in-replay" : "up")}
      title="Open market wire"
      onClick={() => set({ overlay: "news" })}
    >
      <i />
      <span>{alarm ? "Crash alert" : replay ? "Replay" : "Crypto · 24/7"}</span>
      <time title={utcDate(t) + " UTC"}>{time(t, true)} UTC</time>
    </button>
  );
}
export function Breadth() {
  const frame = useDesk((s) => s.frame);
  const values = assets
    .map((s) => dayMove(tape, s.id, frame.t))
    .sort((a, b) => b - a);
  const adv = values.filter((n) => n > 0).length,
    dec = values.filter((n) => n < 0).length;
  return (
    <button
      className="breadth-link"
      title="Market breadth · Open radar"
      onClick={() => {
        set({ view: "Radar", editing: false });
        window.scrollTo(0, 0);
      }}
    >
      <Activity />
      <span>Market breadth</span>
      <b className="num up">{adv}</b>
      <span className="ticks">
        {values.map((v, i) => (
          <i
            key={i}
            className={v === 0 ? "muted" : dir(v)}
            style={{
              transform:
                "scaleY(" +
                (0.44 + Math.min(0.56, Math.abs(v) * 0.18)).toFixed(3) +
                ")",
            }}
          />
        ))}
      </span>
      <b className="num down">{dec}</b>
      <ChevronRight />
    </button>
  );
}
