import {
  byId,
  amount,
  amountInput,
  toMicros,
  quoteInput,
  toLots,
  toTicks,
} from "./market";
import { create } from "zustand";
import { generate, step, assets, initialTick, type Frame } from "./market";
import {
  place,
  sizeIssue,
  lotsForBudget,
  available,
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
  budget: string | null;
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
  symbol: "DOGE",
  comparison: "",
  flyTo: "",
  focusMode: false,
  privateMode: false,
  side: "Buy",
  qty: byId.DOGE.defaultQty,
  budget: null,
  limit: "",
  kind: "Market",
  tab: 0,
  toast: "",
  noticeFill: 0,
  receipt: 0,
  view: "Terminal",
  theme: localStorage.theme || "Pulsar",
  watch: localStorage.cryptoWatch
    ? JSON.parse(localStorage.cryptoWatch)
    : assets.slice(0, 8).map((s) => s.id),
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
let timer: number | undefined;
let expiresAt = 0;
let remaining = 0;

function expireNoticeIn(ms: number) {
  clearTimeout(timer);
  expiresAt = performance.now() + ms;
  timer = window.setTimeout(() => {
    timer = undefined;
    set({ toast: "", noticeFill: 0 });
  }, ms);
}

// A new fill can replace the previous notice while it is animating out.
// Ignore pointer and focus events from the old receipt in that case.
export function holdReceipt(id: number, hold: boolean) {
  if (!id || id !== get().noticeFill) return;
  if (hold && timer !== undefined) {
    remaining = Math.max(0, expiresAt - performance.now());
    clearTimeout(timer);
    timer = undefined;
  } else if (!hold && timer === undefined) expireNoticeIn(remaining);
}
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
  expireNoticeIn(noticeFill ? 5200 : 3000);
}
export function compareWith(id: string) {
  set({ view: "Terminal", comparison: id, overlay: "", editing: false });
  if (window.innerWidth < 960)
    requestAnimationFrame(() =>
      document.querySelector(".instrument")?.scrollIntoView({ block: "start" }),
    );
}
export function select(symbol: string) {
  const s = get();
  const same = s.symbol === symbol;
  set({
    symbol,
    qty: same ? s.qty : byId[symbol].defaultQty,
    budget: same ? s.budget : null,
    limit: same
      ? s.limit
      : s.kind === "Limit"
        ? quoteInput(symbol, s.frame.quotes[symbol].p)
        : "",
    comparison: s.view === "Terminal" ? s.comparison : "",
    editing: false,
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
  if (s.replay) return;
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
    alertUser(a.symbol + " reached $" + quoteInput(a.symbol, a.threshold)),
  );
  for (const o of account.history.slice(
    0,
    account.history.length - s.account.history.length,
  )) {
    if (o.status === "Filled")
      alertUser(
        orderLabel(o) + " filled · " + amount(o.symbol, o.qty) + " " + o.symbol,
        o.id,
      );
  }
}
export function request(s: Desk): Request {
  const limit = s.kind === "Limit" ? toTicks(s.symbol, s.limit) : undefined;
  return {
    symbol: s.symbol,
    side: s.side,
    limit,
    qty:
      s.budget !== null && s.side === "Buy"
        ? lotsForBudget(s.symbol, toMicros(s.budget), s.frame, limit)
        : toLots(s.symbol, s.qty),
  };
}
export function chooseSide(side: Side) {
  const s = get();
  if (side === "Sell" && s.budget !== null) {
    const qty = request(s).qty;
    set({ side, budget: null, qty: qty ? amountInput(s.symbol, qty) : "" });
  } else set({ side });
}
export function budgetIssue(s: Desk, draft: Request) {
  if (s.side !== "Buy" || s.budget === null) return "";
  const cap = toMicros(s.budget);
  if (!Number.isSafeInteger(cap) || cap <= 0)
    return "Enter a valid USDT budget";
  if (cap > available(s.account)) return "Insufficient buying power";
  if (
    draft.limit !== undefined &&
    (!Number.isSafeInteger(draft.limit) || draft.limit < 1 || draft.limit > 1e8)
  )
    return "Enter a valid limit price";
  if (!draft.qty) return "Budget below minimum";
  return "";
}
export function submit() {
  const s = get();
  if (s.replay || s.editing) return;
  try {
    const draft = request(s);
    const issue =
      budgetIssue(s, draft) ||
      (s.side === "Buy" && s.budget !== null
        ? ""
        : sizeIssue(s.symbol, s.qty, draft.qty));
    if (issue) throw Error(issue);
    const account = place(s.account, draft, s.frame);
    const filled = account.history !== s.account.history;
    set({ account, tab: filled ? 0 : 1 });
    notify(
      s.side +
        " " +
        amount(s.symbol, draft.qty) +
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
  if (s.watch !== old.watch) localStorage.cryptoWatch = JSON.stringify(s.watch);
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
  if (get().replay || Date.now() - last < 1000) return;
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
  if (s.replay) throw Error("Trading paused");
  const account = protect(s.account, s.symbol, qty, stop, target, s.frame);
  set({ account, tab: 1, overlay: "" });
  notify("Linked exit open · " + amount(s.symbol, qty) + " " + s.symbol);
}
