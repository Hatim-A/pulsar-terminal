import { create } from "zustand";
import { generate, step, stocks, initialTick, type Frame } from "./market";
import {
  place,
  protect,
  orderLabel,
  match,
  cancel,
  starter,
  emptyAccount,
  type Account,
  type Request,
  type Side,
} from "./broker";

export const tape = generate();
export type View =
  "Terminal" | "Galaxy" | "Heatmap" | "Radar" | "Portfolio" | "Atlas" | "Flow";
type Desk = {
  comparison: string;
  flyTo: string;
  focusMode: boolean;
  privateMode: boolean;
  frame: Frame;
  account: Account;
  symbol: string;
  side: Side;
  qty: string;
  limit: string;
  kind: "Market" | "Limit";
  tab: number;
  toast: string;
  noticeFill: number;
  receipt: number;
  view: View;
  theme: string;
  watch: string[];
  overlay: string;
  replay: boolean;
  crash: number;
  alarm: boolean;
  sound: boolean;
  playing: boolean;
  editing: boolean;
  alerts: { symbol: string; threshold: number; above: boolean }[];
  messages: string[];
  unread: boolean;
};
export const useDesk = create<Desk>(() => ({
  frame: tape[initialTick],
  account: starter(tape),
  symbol: "NVDA",
  comparison: "",
  flyTo: "",
  focusMode: false,
  privateMode: false,
  side: "Buy",
  qty: "10",
  limit: "",
  kind: "Market",
  tab: 0,
  toast: "",
  noticeFill: 0,
  receipt: 0,
  view: "Terminal",
  theme: localStorage.theme || "Pulsar",
  watch: localStorage.watch
    ? JSON.parse(localStorage.watch)
    : stocks.slice(0, 8).map((s) => s.id),
  overlay: "",
  replay: false,
  crash: -1,
  alarm: false,
  sound: false,
  playing: false,
  editing: false,
  alerts: [],
  messages: [],
  unread: false,
}));
export const set = useDesk.setState,
  get = useDesk.getState;
let timer: number;
export function inspectFill(id: number) {
  if (get().account.history.some((o) => o.id === id && o.status === "Filled"))
    set({
      overlay: "receipt",
      receipt: id,
      playing: false,
      toast: "",
      noticeFill: 0,
    });
}
export function notify(toast: string, noticeFill = 0) {
  set({ toast, noticeFill });
  clearTimeout(timer);
  timer = window.setTimeout(
    () => set({ toast: "", noticeFill: 0 }),
    noticeFill ? 5200 : 3000,
  );
}
export function compareWith(id: string) {
  set({ view: "Terminal", comparison: id, overlay: "", editing: false });
  if (window.innerWidth < 960)
    requestAnimationFrame(() =>
      document.querySelector(".instrument")?.scrollIntoView({ block: "start" }),
    );
}
export function select(symbol: string) {
  set({
    symbol,
    limit:
      get().kind === "Limit"
        ? (get().frame.quotes[symbol].p / 100).toFixed(2)
        : "",
    overlay: "",
    view: "Terminal",
  });
  if (window.innerWidth < 960)
    requestAnimationFrame(() =>
      document.querySelector(".instrument")?.scrollIntoView({ block: "start" }),
    );
}
export function advance(force = false) {
  const s = get();
  if (s.replay || s.frame.t >= 4679) return;
  const frame = step(
    s.frame,
    force,
    s.crash < 0 ? Infinity : s.frame.t - s.crash,
  );
  tape.push(frame);
  const account = match(s.account, frame);
  const fired = s.alerts.filter((a) =>
    a.above
      ? frame.quotes[a.symbol].p >= a.threshold
      : frame.quotes[a.symbol].p <= a.threshold,
  );
  set({
    frame,
    account,
    crash: force ? frame.t : s.crash,
    alarm: force || s.alarm,
    alerts: fired.length
      ? s.alerts.filter((a) => !fired.includes(a))
      : s.alerts,
  });
  if (frame.news) alertUser(frame.news.headline);
  fired.forEach((a) =>
    alertUser(a.symbol + " reached $" + (a.threshold / 100).toFixed(2)),
  );
  for (const o of account.history.slice(
    0,
    account.history.length - s.account.history.length,
  )) {
    if (o.status === "Filled")
      alertUser(orderLabel(o) + " filled · " + o.qty + " " + o.symbol, o.id);
  }
}
export function request(s: Desk): Request {
  // Apply the same penny increment to the form and the Shift+Enter shortcut.
  const dollars = Number(s.limit);
  const cents = Math.round(dollars * 100);
  return {
    symbol: s.symbol,
    qty: Number(s.qty),
    side: s.side,
    limit:
      s.kind === "Limit" ? (dollars === cents / 100 ? cents : NaN) : undefined,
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
      filled ? account.history[0].id : 0,
    );
  } catch (error) {
    notify((error as Error).message);
  }
}
export function removeOrder(id: number) {
  const s = get();
  if (!s.replay) set({ account: cancel(s.account, id, s.frame.t) });
}

let audio: AudioContext | undefined;
export function toggleSound() {
  if (!get().sound) {
    audio ??= new AudioContext();
    void audio.resume();
    tone();
  }
  set({ sound: !get().sound });
}
function tone() {
  if (!audio) return;
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime;
  o.type = "sine";
  o.frequency.setValueAtTime(620, t);
  o.frequency.setValueAtTime(830, t + 0.1);
  g.gain.setValueAtTime(0.035, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(t + 0.4);
}
function alertUser(text: string, id = 0) {
  set({
    messages: [text, ...get().messages].slice(0, 30),
    unread: get().overlay !== "alerts",
  });
  notify(text, id);
  if (get().sound) tone();
}
// Only retain accounts at transaction boundaries. Market replay never places orders.
export const snapshots = new Map<number, Account>([
  [0, emptyAccount()],
  [initialTick, get().account],
]);
let previous = emptyAccount();
for (const o of get().account.history.slice().reverse()) {
  previous = place(
    previous,
    { symbol: o.symbol, side: o.side, qty: o.qty },
    tape[o.tick],
  );
  snapshots.set(o.tick, previous);
}
document.documentElement.dataset.theme = get().theme;
useDesk.subscribe((s, old) => {
  if (!s.replay && s.account !== old.account)
    snapshots.set(s.frame.t, s.account);
  if (s.watch !== old.watch) localStorage.watch = JSON.stringify(s.watch);
  if (s.theme !== old.theme) {
    localStorage.theme = s.theme;
    document.documentElement.dataset.theme = s.theme;
  }
  if (s.alarm !== old.alarm) document.body.classList.toggle("alarm", s.alarm);
});
export function seek(t: number, exit = false) {
  const end = tape.length - 1;
  const tick = Math.max(0, Math.min(end, Math.floor(t)));
  let at = tick;
  while (!snapshots.has(at)) at--;
  set({
    replay: !exit,
    toast: "",
    noticeFill: 0,
    frame: tape[tick],
    account: snapshots.get(at)!,
    playing: !exit && tick < end && get().playing,
    overlay: "",
  });
}
export function replay() {
  if (get().replay) seek(tape.length - 1, true);
  else seek(tape.length - 1);
}
let last = 0;
export function crash() {
  if (get().replay || get().frame.t >= 4679 || Date.now() - last < 1000) return;
  last = Date.now();
  set({ overlay: "" });
  advance(true);
}
export function start() {
  const id = setInterval(() => {
    if (get().playing) seek(get().frame.t + 6);
  }, 150);
  const clock = setInterval(() => advance(), 1600);
  return () => {
    clearInterval(id);
    clearInterval(clock);
  };
}

export function linkExit(qty: number, stop: number, target: number) {
  const s = get();
  if (s.replay || s.frame.t >= 4679) throw Error("Trading paused");
  const account = protect(s.account, s.symbol, qty, stop, target, s.frame);
  set({ account, tab: 1, overlay: "" });
  notify("Linked exit open · " + qty + " " + s.symbol);
}
