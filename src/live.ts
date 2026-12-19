import {
  MICRO,
  byId,
  start,
  type Book,
  type Level,
  type Quote,
} from "./market";
import {
  STREAM,
  coinOf,
  depthStream,
  klineStream,
  type StreamDepth,
  type StreamKline,
} from "./binance";

export type Status = "connecting" | "live" | "stale" | "offline";
type Listener = {
  // Called about once a second with the tick the clock is in and every quote.
  // Ticks that closed while timers slept come first, in order, without a book.
  tick(
    tick: number,
    quotes: Record<string, Quote>,
    book?: [string, Book],
  ): void;
  status(status: Status): void;
};
type Running = { p: number; v: number; second: number; inSecond: number };

const STALE_AFTER = 10_000;
const RECONNECT_AFTER = 30_000;
const BACKOFF = [1000, 2000, 5000, 10000, 20000, 30000];

// Streams one-second candles for every pair and the top of the book for the
// selected one. Quotes are kept in the app's integer units: price ticks and
// cumulative lots. The clock, not the socket, decides when a tick closes.
export class LiveFeed {
  status: Status = "connecting";
  private socket?: WebSocket;
  private running: Record<string, Running> = {};
  private attempts = 0;
  private heard = 0;
  private opened = 0;
  private clock?: number;
  private retry?: number;
  private watched = "";
  private book?: [string, Book];
  private stopped = false;
  private nextId = 1;
  // Quotes as of the end of the last tick passed on, and those the stream
  // delivered in later ticks. Background tabs run timers as rarely as once a
  // minute, so the ticks that closed meanwhile are rebuilt from these.
  private closing: Record<string, Quote>;
  private marks = new Map<number, Record<string, Quote>>();
  constructor(
    initial: Record<string, Quote>,
    private listener: Listener,
    private emitted: number,
  ) {
    this.closing = { ...initial };
    for (const [id, q] of Object.entries(initial))
      this.running[id] = { p: q.p, v: q.v, second: 0, inSecond: 0 };
  }
  start() {
    this.connect();
    this.clock = window.setInterval(() => this.beat(), 1000);
    window.addEventListener("online", this.reconnectNow);
    return () => this.stop();
  }
  stop() {
    this.stopped = true;
    clearInterval(this.clock);
    clearTimeout(this.retry);
    window.removeEventListener("online", this.reconnectNow);
    this.forget();
  }
  // Follow the order book of one pair at a time.
  watch(id: string) {
    if (id === this.watched || !byId[id]) return;
    const old = this.watched;
    this.watched = id;
    this.book = undefined;
    if (this.socket?.readyState !== WebSocket.OPEN) return;
    if (old) this.send("UNSUBSCRIBE", [depthStream(old)]);
    this.send("SUBSCRIBE", [depthStream(id)]);
  }
  private send(method: string, params: string[]) {
    this.socket?.send(JSON.stringify({ method, params, id: this.nextId++ }));
  }
  private setStatus(status: Status) {
    if (status === this.status) return;
    this.status = status;
    this.listener.status(status);
  }
  private reconnectNow = () => {
    if (this.status === "live") return;
    this.attempts = 0;
    clearTimeout(this.retry);
    this.forget();
    this.connect();
  };
  private connect() {
    if (this.stopped) return;
    const streams = Object.keys(this.running).map(klineStream);
    if (this.watched) streams.push(depthStream(this.watched));
    const socket = new WebSocket(STREAM + "?streams=" + streams.join("/"));
    this.socket = socket;
    this.opened = Date.now();
    socket.onmessage = (event) => this.receive(String(event.data));
    socket.onclose = socket.onerror = () => this.drop(socket);
  }
  // Let go of the socket without waiting for its close handshake, which a
  // silent server may never finish.
  private forget() {
    const socket = this.socket;
    this.socket = undefined;
    if (!socket) return;
    socket.onmessage = socket.onclose = socket.onerror = null;
    socket.close();
  }
  private drop(socket: WebSocket) {
    if (this.socket !== socket || this.stopped) return;
    this.forget();
    this.setStatus("offline");
    const wait = BACKOFF[Math.min(this.attempts++, BACKOFF.length - 1)];
    clearTimeout(this.retry);
    this.retry = window.setTimeout(() => this.connect(), wait);
  }
  private receive(text: string) {
    let message: { stream?: string; data?: unknown };
    try {
      message = JSON.parse(text);
    } catch {
      return;
    }
    if (!message.stream || !message.data) return;
    this.heard = Date.now();
    this.attempts = 0;
    if (this.status !== "live") this.setStatus("live");
    if (message.stream.endsWith("@kline_1s"))
      this.candle(message.data as StreamKline);
    else if (message.stream.includes("@depth"))
      this.depth(message.stream, message.data as StreamDepth);
  }
  private candle({ s, k }: StreamKline) {
    const id = coinOf(s),
      state = this.running[id],
      asset = byId[id];
    if (!state || !asset) return;
    const p = Math.round(Number(k.c) * asset.scale);
    const lots = (Number(k.v) * MICRO) / asset.scale;
    if (!(p > 0) || !Number.isFinite(lots)) return;
    // A one-second candle may update several times. Count only the growth.
    if (k.t === state.second) state.v += lots - state.inSecond;
    else if (k.t > state.second) {
      state.v += lots;
      state.second = k.t;
    } else return;
    state.inSecond = lots;
    state.p = p;
    const tick = Math.floor((k.t / 1000 - start) / 5);
    if (tick < this.emitted) return;
    let mark = this.marks.get(tick);
    if (!mark) this.marks.set(tick, (mark = {}));
    mark[id] = { p, v: Math.round(state.v) };
  }
  private depth(stream: string, data: StreamDepth) {
    const id = coinOf(stream.split("@")[0].toUpperCase());
    if (id !== this.watched || !byId[id]) return;
    const { scale } = byId[id];
    // Merge exchange levels that round to the same app price tick.
    const side = (rows: [string, string][], sign: 1 | -1) => {
      const levels: Level[] = [];
      let total = 0;
      for (const [price, qty] of rows) {
        const p = Math.round(Number(price) * scale);
        const size = Math.floor((Number(qty) * MICRO) / scale);
        if (!(p > 0) || size < 1) continue;
        const prev = levels.at(-1);
        if (prev && prev.p === p) {
          prev.size += size;
          prev.total = total += size;
        } else if (!prev || (p - prev.p) * sign > 0)
          levels.push({ p, size, total: (total += size) });
      }
      return levels;
    };
    const bids = side(data.bids, -1),
      asks = side(data.asks, 1);
    if (!bids.length || !asks.length) return;
    const first = this.book?.[0] !== id;
    this.book = [id, { bids, asks }];
    // Show a newly watched book now rather than at the next beat.
    if (first) this.beat();
  }
  private beat() {
    const now = Date.now();
    if (this.status === "live" && now - this.heard > STALE_AFTER)
      this.setStatus("stale");
    // A socket can stay open, or keep opening, without data behind some
    // proxies. Start over.
    if (
      this.socket &&
      now - Math.max(this.heard, this.opened) > RECONNECT_AFTER
    )
      this.drop(this.socket);
    const tick = Math.floor((now / 1000 - start) / 5);
    for (let t = this.emitted; t < tick; t++) {
      const mark = this.marks.get(t);
      if (mark) Object.assign(this.closing, mark);
      if (t > this.emitted) this.listener.tick(t, { ...this.closing });
    }
    for (const t of this.marks.keys()) if (t < tick) this.marks.delete(t);
    const quotes: Record<string, Quote> = {};
    for (const [id, s] of Object.entries(this.running))
      quotes[id] = { p: s.p, v: Math.round(s.v) };
    this.closing = quotes;
    this.emitted = tick;
    this.listener.tick(tick, quotes, this.book);
  }
}
