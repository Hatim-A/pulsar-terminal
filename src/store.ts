import { create } from "zustand";
import { generate, step, stocks, initialTick, type Frame } from "./market";
import {
  place,
  match,
  cancel,
  starter,
  type Account,
  type Request,
  type Side,
} from "./broker";

export const tape = generate();
type View = "Terminal" | "Galaxy" | "Heatmap";
type Desk = {
  frame: Frame;
  account: Account;
  symbol: string;
  side: Side;
  qty: string;
  limit: string;
  kind: "Market" | "Limit";
  tab: number;
  toast: string;
  view: View;
  theme: string;
  watch: string[];
  overlay: string;
  replay: boolean;
  crash: number;
};
export const useDesk = create<Desk>(() => ({
  frame: tape[initialTick],
  account: starter(tape),
  symbol: "NVDA",
  side: "Buy",
  qty: "10",
  limit: "",
  kind: "Market",
  tab: 0,
  toast: "",
  view: "Terminal",
  theme: "Pulsar",
  watch: stocks.slice(0, 8).map((s) => s.id),
  overlay: "",
  replay: false,
  crash: -1,
}));
export const set = useDesk.setState,
  get = useDesk.getState;
let timer: number;
export function notify(toast: string) {
  set({ toast });
  clearTimeout(timer);
  timer = window.setTimeout(() => set({ toast: "" }), 3000);
}
export function select(symbol: string) {
  set({ symbol, limit: "", overlay: "", view: "Terminal" });
}
export function advance() {
  const s = get();
  if (s.replay || s.frame.t >= 4679) return;
  const frame = step(
    s.frame,
    false,
    s.crash < 0 ? Infinity : s.frame.t - s.crash,
  );
  tape.push(frame);
  const account = match(s.account, frame);
  set({ frame, account });
  if (account !== s.account)
    notify("Limit order filled · " + account.history[0].symbol);
}
export function request(s: Desk): Request {
  return {
    symbol: s.symbol,
    qty: Number(s.qty),
    side: s.side,
    limit: s.kind === "Limit" ? Math.round(Number(s.limit) * 100) : undefined,
  };
}
export function submit() {
  const s = get();
  if (s.replay || s.frame.t >= 4679) return;
  try {
    const account = place(s.account, request(s), s.frame);
    const filled = account.history !== s.account.history;
    set({ account, tab: filled ? 0 : 1 });
    notify(
      s.side +
        " " +
        s.qty +
        " " +
        s.symbol +
        " · " +
        (filled ? "Filled" : "Limit order open"),
    );
  } catch (error) {
    notify((error as Error).message);
  }
}
export function removeOrder(id: number) {
  const s = get();
  if (!s.replay) set({ account: cancel(s.account, id, s.frame.t) });
}
