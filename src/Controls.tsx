import { useShallow } from "zustand/react/shallow";
import { useEffect, useState, useRef } from "react";
import {
  Palette,
  Radar as RadarIcon,
  Globe2,
  Wallet,
  Bell,
  Search,
  Settings2,
  Volume2,
  VolumeX,
  LayoutDashboard,
  Orbit,
  Grid2X2,
  TriangleAlert,
  RotateCcw,
  Play,
  Pause,
  X,
  Focus,
  Command,
  ArrowDownRight,
  ShieldCheck,
  Keyboard,
  Radio,
  PanelTop,
  Activity,
  Star,
  ArrowUpRight,
} from "lucide-react";
import {
  get,
  set,
  useDesk,
  select,
  tape,
  crash,
  replay,
  seek,
  toggleSound,
  submit,
  type View,
} from "./store";
import {
  price,
  money,
  move,
  stocks,
  dir,
  pct,
  time,
  byId,
  sectors,
} from "./market";
import { STARTING_CASH, summary, shares } from "./broker";
import { Exits } from "./Exits";
import "./exits.css";
import { Timeline } from "./Timeline";
import { Logo } from "./Common";
import { motion } from "framer-motion";
import { Session, Breadth } from "./Equity";

export const open = (overlay: string) =>
  set({ overlay, unread: overlay === "alerts" ? false : get().unread });
export function navigate(view: View) {
  set({ view, overlay: "", editing: false });
  window.scrollTo(0, 0);
}
const editable = () => matchMedia("(min-width: 960px)").matches;
const views = [
  ["Terminal", LayoutDashboard],
  ["Galaxy", Orbit],
  ["Heatmap", Grid2X2],
  ["Radar", RadarIcon],
  ["Portfolio", Wallet],
  ["Atlas", Globe2],
] as const;
const shortcuts = [
  ["⌘ / Ctrl K", "Command palette"],
  ["F", "Toggle focused trading view"],
  ["B", "Buy ticket"],
  ["S", "Sell ticket"],
  ["M", "Market order type"],
  ["L", "Limit order type"],
  ["Shift Enter", "Submit paper order"],
  ["R", "Toggle replay"],
  ["1 – 6", "Terminal / Galaxy / Heatmap / Radar / Portfolio / Atlas"],
  ["Esc", "Close panel"],
];
function toggleFocus() {
  if (editable())
    set({
      view: "Terminal",
      overlay: "",
      editing: false,
      focusMode: !get().focusMode,
    });
}
function trade(buy: boolean) {
  set({ side: buy ? "Buy" : "Sell", overlay: "", view: "Terminal" });
  requestAnimationFrame(() => {
    const input = document.querySelector<HTMLInputElement>(".ticket input");
    input?.focus();
    input?.select();
  });
}
export function keys(e: KeyboardEvent) {
  const k = e.key.toLowerCase(),
    s = get();
  if (e.repeat || document.querySelector(".boot")) return;
  if (k === "escape") {
    open("");
    return;
  }
  if ((e.ctrlKey || e.metaKey) && k === "k") {
    e.preventDefault();
    open(s.overlay === "command" ? "" : "command");
    return;
  }
  if (
    s.overlay ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    document.querySelector(".expanded")
  )
    return;
  if (k === "enter" && e.shiftKey && s.view === "Terminal") {
    e.preventDefault();
    submit();
    return;
  }
  if (
    (e.target as HTMLElement).matches("input,select,textarea,[contenteditable]")
  )
    return;
  if (k === "b" || k === "s") trade(k === "b");
  if (k === "r") replay();
  if (k === "f" && s.view === "Terminal" && !s.editing) toggleFocus();
  if (k === "m" || k === "l")
    set({
      kind: k === "m" ? "Market" : "Limit",
      limit: (s.frame.quotes[s.symbol].p / 100).toFixed(2),
      view: "Terminal",
    });
  if (["1", "2", "3", "4", "5", "6"].includes(k))
    navigate(views[Number(k) - 1][0]);
  if (k === "?") open("settings");
}
export function Header() {
  const {
    view,
    sound,
    unread,
    editing,
    focusMode,
    alarm,
    replay: back,
    closed,
  } = useDesk(
    useShallow(
      ({ view, sound, unread, editing, focusMode, alarm, replay, frame }) => ({
        editing,
        focusMode,
        view,
        sound,
        unread,
        alarm,
        replay,
        closed: frame.t >= 4679,
      }),
    ),
  );
  return (
    <>
      <header>
        <button className="brand" onClick={() => navigate("Terminal")}>
          <img src="./pulsar.svg" />
          PULSAR
        </button>
        <Session />
        <div className="rail">
          <nav aria-label="Views">
            {views.map(([name, Icon]) => (
              <button
                key={name}
                title={
                  name + " · " + (views.findIndex(([v]) => v === name) + 1)
                }
                aria-current={view === name ? "page" : undefined}
                className={view === name ? "current" : ""}
                onClick={() => navigate(name)}
              >
                {view === name && (
                  <motion.i
                    className="nav-track"
                    layoutId="navigation"
                    transition={{ type: "spring", stiffness: 410, damping: 34 }}
                  />
                )}
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          <div className="rail-tools">
            {view === "Terminal" && (
              <button
                title="Focus mode (F)"
                disabled={editing}
                className={focusMode ? "on" : ""}
                aria-pressed={focusMode}
                onClick={toggleFocus}
              >
                <Focus />
                <span>Focus</span>
              </button>
            )}
            {view === "Terminal" && (
              <button
                title={editing ? "Finish editing" : "Edit panel layout"}
                className={"layoutBtn " + (editing ? "on" : "")}
                onClick={() => set({ focusMode: false, editing: !editing })}
              >
                <PanelTop />
                <span>Layout</span>
              </button>
            )}
            <button title="Switch theme" onClick={() => open("theme")}>
              <Palette />
              <span>Theme</span>
            </button>
            <button title="Keyboard shortcuts" onClick={() => open("settings")}>
              <Keyboard />
              <span>Keys</span>
            </button>
          </div>
        </div>
        <button
          className="search"
          title="Command palette"
          onClick={() => open("command")}
        >
          <Search />
          <span>Search symbols or commands</span>
          <kbd>⌘ K</kbd>
        </button>
        <div className="actions">
          <button
            className={"replay " + (back ? "chosen" : "")}
            onClick={replay}
            title="Replay"
          >
            <RotateCcw />
            <span>Replay</span>
          </button>
          <button
            className="crash"
            disabled={back || (closed && !alarm)}
            onClick={() => (alarm ? set({ alarm: false }) : crash())}
            title="Market crash"
          >
            <TriangleAlert />
            <span>{alarm ? "Exit alert" : "Market crash"}</span>
          </button>
          <i />
          <button
            className="audio icon"
            title={sound ? "Mute sound" : "Enable sound"}
            onClick={toggleSound}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            className="icon relative"
            title="Alerts"
            onClick={() => open("alerts")}
          >
            <Bell />
            {unread && <em />}
          </button>
          <button
            className="icon"
            title="Settings"
            onClick={() => open("settings")}
          >
            <Settings2 />
          </button>
          <button
            className="profile"
            title="Paper account overview"
            onClick={() => open("account")}
          >
            <span />
          </button>
        </div>
      </header>
      <Ticker />
    </>
  );
}
function Ticker() {
  const frame = useDesk((s) => s.frame);
  const indices: [string, number, number[]][] = [
    ["S&P 500", 646835, [0, 1, 2, 3, 4, 5]],
    ["NASDAQ", 2167530, [0, 2]],
    ["DOW", 4538571, [1, 3, 4, 5]],
    ["RUSSELL", 231742, [1, 5]],
  ];
  const values = indices
    .map(([name, price, sectors]) => {
      const basket = stocks.filter((s) => sectors.includes(s.sector));
      const v =
        basket.reduce((n, s) => n + s.cap * move(s, frame.quotes[s.id].p), 0) /
        basket.reduce((n, s) => n + s.cap, 0);
      return { id: name, p: Math.round(price * (1 + v / 100)), v };
    })
    .concat(
      stocks.slice(0, 8).map((s) => ({
        id: s.id,
        p: frame.quotes[s.id].p,
        v: move(s, frame.quotes[s.id].p),
      })),
    );
  return (
    <div className="ticker">
      <div className="sim micro">
        <i />
        Simulated
      </div>
      <div className="tape">
        <div>
          {[0, 1].map((i) => (
            <div className="strip" key={i} aria-hidden={!!i}>
              {values.map(({ id, p, v }) => (
                <button
                  key={id}
                  tabIndex={i ? -1 : 0}
                  disabled={!byId[id]}
                  onClick={() => select(id)}
                >
                  <strong>{id}</strong>
                  <span className="num">{price(p)}</span>
                  <span className={"num " + dir(v)}>
                    {v >= 0 ? "▴" : "▾"} {pct(v)}
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
export function Footer() {
  const s = useDesk();
  const { frame, account, alarm, replay: back, playing, privateMode } = s;
  const { total, pnl } = summary(account, frame);
  const news = tape.slice(0, frame.t + 1).findLast((f) => f.news);
  return (
    <>
      {back && (
        <div className="playbar">
          <button
            className="icon"
            title="Play / Pause"
            onClick={() => {
              if (frame.t === tape.length - 1) seek(0);
              set({ playing: !playing });
            }}
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <strong>Replay</strong>
          <span className="num">{time(frame.t, true)}</span>
          <Timeline tick={frame.t} />
          <button onClick={replay}>Exit replay</button>
        </div>
      )}
      <footer>
        <span className={alarm ? "down" : "up"}>
          <Activity />
          {alarm
            ? "Crash alert"
            : back
              ? "Replay"
              : frame.t >= 4679
                ? "Session closed"
                : "System online"}
        </span>
        <span className="num">{time(frame.t, true)} ET</span>
        <button
          className="headline"
          title="Market news"
          onClick={() => open("news")}
        >
          <Radio /> <b>News</b>
          <span>{news?.news?.headline ?? "Opening auction complete"}</span>
        </button>
        <button
          className="ml-auto"
          title="Account"
          onClick={() => open("account")}
        >
          Equity{" "}
          <strong className="num">
            ${privateMode ? "•••,•••.••" : price(total)}
          </strong>{" "}
          <span className={"num " + dir(pnl)}>
            {privateMode ? "••••" : money(pnl)}
          </span>
        </button>
        <Breadth />
      </footer>
    </>
  );
}
const titles: Record<string, string> = {
  symbols: "Instruments",
  command: "Command palette",
  settings: "Settings",
  news: "Market news",
  alerts: "Alerts",
  account: "Paper account",
  theme: "Appearance",
  exits: "Linked exits",
};
function ActionIcon({ title }: { title: string }) {
  const Icon =
    views.find(([name]) => name === title)?.[1] ??
    (
      {
        Buy: ArrowUpRight,
        Sell: ArrowDownRight,
        Link: ShieldCheck,
        Price: Bell,
        Paper: Wallet,
        Settings: Settings2,
        Edit: PanelTop,
        Focus,
        Exit: Focus,
        "Market news": Radio,
        "Market crash": TriangleAlert,
        "Toggle replay": RotateCcw,
        "Toggle sound": Volume2,
      } as Record<string, typeof Wallet>
    )[
      title.startsWith("Market") || title.startsWith("Toggle")
        ? title
        : title.split(" ")[0]
    ] ??
    Command;
  return <Icon aria-hidden size={16} />;
}
export function Modal() {
  const s = useDesk(),
    { overlay, theme, watch, frame, alerts, messages, symbol, account } = s;
  const [query, search] = useState(""),
    [cursor, highlight] = useState(0),
    [threshold, value] = useState("");
  const panel = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = panel.current!;
    node.showModal();
    node
      .querySelector<HTMLInputElement>(".finder input")
      ?.focus({ preventScroll: true });
    return () => node.close();
  }, []);
  useEffect(() => {
    panel.current
      ?.querySelector(".highlight")
      ?.scrollIntoView({ block: "nearest" });
  }, [cursor]);
  const commands: [string, () => void, string?][] = [
    ...views.map(([v], i): [string, () => void, string] => [
      v,
      () => navigate(v),
      String(i + 1),
    ]),
    ["Buy " + symbol, () => trade(true), "B"],
    ["Sell " + symbol, () => trade(false), "S"],
    ...(shares(account, symbol) > 0 && !s.replay && frame.t < 4679
      ? [
          ["Link exits for " + symbol, () => open("exits")] as [
            string,
            () => void,
          ],
        ]
      : []),
    ["Price alerts", () => open("alerts")],
    ["Market news", () => open("news")],
    ["Paper account", () => open("account")],
    ["Toggle replay", replay, "R"],
    ["Settings & themes", () => open("settings"), "?"],
    [
      "Toggle sound",
      () => {
        toggleSound();
        open("");
      },
    ],
    ...(editable()
      ? [
          [
            "Edit layout",
            () =>
              set({
                view: "Terminal",
                overlay: "",
                editing: true,
                focusMode: false,
              }),
          ] as [string, () => void],
        ]
      : []),
    ...(editable()
      ? [
          [
            s.focusMode ? "Exit focus mode" : "Focus mode",
            toggleFocus,
            "F",
          ] as [string, () => void, string],
        ]
      : []),
    ["Market crash", crash],
  ];
  const filter = (t: string) =>
    t.toLowerCase().includes(query.trim().toLowerCase());
  const actions =
    overlay === "command" ? commands.filter(([title]) => filter(title)) : [];
  const tickers = stocks.filter((s) => filter(s.id + " " + s.name));
  const items = [
    ...actions.map((a) => a[1]),
    ...tickers.map((st) => () => select(st.id)),
  ];
  const { total, open: unreal, pnl } = summary(account, frame);
  const close = () => open("");
  return (
    <dialog
      ref={panel}
      className="dialog"
      onCancel={close}
      onClick={(e) => e.target === panel.current && close()}
    >
      <motion.div
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.15 }}
        className="sheet"
      >
        <div className="heading">
          {titles[overlay]} <small className="micro">Simulated</small>
          <button className="icon ml-auto" title="Close" onClick={close}>
            <X />
          </button>
        </div>
        {(overlay === "symbols" || overlay === "command") && (
          <>
            <div className="finder">
              <Search />
              <input
                autoFocus
                value={query}
                placeholder={
                  overlay === "symbols"
                    ? "Find a stock · star to edit watchlist"
                    : "Search symbols and commands…"
                }
                onChange={(e) => {
                  search(e.target.value);
                  highlight(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    items[cursor]?.();
                  }
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    highlight(
                      Math.max(
                        0,
                        Math.min(
                          items.length - 1,
                          cursor + (e.key === "ArrowDown" ? 1 : -1),
                        ),
                      ),
                    );
                  }
                }}
              />
            </div>
            <div className="results">
              {actions.length > 0 && <h4>Commands</h4>}
              {actions.map(([title, action, key], i) => (
                <button
                  className={"result " + (cursor === i ? "highlight" : "")}
                  key={title}
                  onClick={action}
                >
                  <ActionIcon title={title} />
                  {title}
                  {key && <kbd className="ml-auto">{key}</kbd>}
                </button>
              ))}
              {actions.length > 0 && tickers.length > 0 && <h4>Stocks</h4>}
              {tickers.map(({ id, name }, i) => (
                <div
                  key={id}
                  className={
                    "result " +
                    (cursor === i + actions.length ? "highlight" : "")
                  }
                >
                  <button onClick={() => select(id)}>
                    <Logo id={id} size={25} />
                    {id}
                    <small>{name}</small>
                    <span className="num ml-auto">
                      {price(frame.quotes[id].p)}
                    </span>
                  </button>
                  <button
                    className="icon"
                    title={
                      watch.includes(id)
                        ? "Remove from watchlist"
                        : "Add to watchlist"
                    }
                    onClick={() =>
                      set({
                        watch: watch.includes(id)
                          ? watch.filter((v) => v !== id)
                          : [...watch, id],
                      })
                    }
                  >
                    <Star
                      size={15}
                      fill={watch.includes(id) ? "var(--accent)" : "none"}
                    />
                  </button>
                </div>
              ))}
              {!items.length && <p>No results</p>}
            </div>
          </>
        )}
        {overlay === "exits" && <Exits key={symbol} />}
        {overlay === "theme" && (
          <div className="lookbook">
            {["Pulsar", "Glacier", "Solar"].map((t) => (
              <button
                className={theme === t ? "applied" : ""}
                key={t}
                data-look={t}
                aria-pressed={theme === t}
                onClick={() => set({ theme: t })}
              >
                <span />
                <strong>{t}</strong>
                <i />
              </button>
            ))}
          </div>
        )}
        {overlay === "settings" && (
          <div className="settings">
            <h4>Theme</h4>
            <div className="flex gap-2">
              {["Pulsar", "Solar", "Glacier"].map((t, i) => (
                <button
                  key={t}
                  className={"option flex-1 " + (t === theme ? "chosen" : "")}
                  onClick={() => set({ theme: t })}
                >
                  <i
                    style={{ background: ["#ac92ff", "#ffc068", "#5eeaff"][i] }}
                  />
                  {t}
                </button>
              ))}
            </div>
            <button className="result" onClick={toggleSound}>
              Sound effects
              <span className="ml-auto">{s.sound ? "On" : "Off"}</span>
            </button>
            {editable() && (
              <button
                className="result"
                onClick={() =>
                  set({ overlay: "", view: "Terminal", editing: true })
                }
              >
                Edit panel layout <PanelTop className="ml-auto" />
              </button>
            )}
            <h4>Keyboard shortcuts</h4>
            {shortcuts.map(([key, name]) => (
              <div key={key} className="shortcut">
                {name}
                <kbd>{key}</kbd>
              </div>
            ))}
            <p>
              All data and orders are simulated. Reload to restart this paper
              session.
            </p>
            {import.meta.env.VITE_DOWNLOADS && (
              <div className="downloads">
                <a href="./pulsar.zip" download>
                  Download source and docs ↓
                </a>
                <a href="./demo.gif" target="_blank">
                  Demo GIF ↗
                </a>
              </div>
            )}
            <a
              href="https://www.tradingview.com/"
              rel="noreferrer"
              target="_blank"
            >
              Lightweight Charts™ © 2026 TradingView, Inc. ↗
            </a>
          </div>
        )}
        {overlay === "alerts" && (
          <div className="settings">
            <h4>
              {symbol} price alert · ${price(frame.quotes[symbol].p)}
            </h4>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const target = Math.round(Number(threshold) * 100);
                set({
                  alerts: [
                    ...alerts,
                    {
                      symbol,
                      threshold: target,
                      above: target >= frame.quotes[symbol].p,
                    },
                  ],
                });
                value("");
              }}
            >
              <input
                type="number"
                className="field m-0 px-3 min-w-0 flex-1"
                step=".01"
                required
                placeholder="Target price ($)"
                min=".01"
                value={threshold}
                onChange={(e) => value(e.target.value)}
              />
              <button className="option chosen" disabled={s.replay}>
                Create alert
              </button>
            </form>
            {alerts.map((a, i) => (
              <div className="result" key={i}>
                {a.symbol} {a.above ? "≥" : "≤"} ${price(a.threshold)}
                <button
                  className="icon ml-auto"
                  title="Delete alert"
                  onClick={() => set({ alerts: alerts.filter((x) => x !== a) })}
                >
                  <X />
                </button>
              </div>
            ))}
            <h4>Activity</h4>
            {messages.length ? (
              messages.map((t, i) => <p key={i}>{t}</p>)
            ) : (
              <p>Price crossings, limit fills and news will appear here.</p>
            )}
            <button className="option" onClick={() => open("news")}>
              View market news <ArrowUpRight size={16} />
            </button>
          </div>
        )}
        {overlay === "news" && (
          <div className="news">
            {tape
              .slice(0, frame.t + 1)
              .filter((f) => f.news)
              .reverse()
              .map(({ t, news: n }) => (
                <div key={t}>
                  <time>{time(t)}</time>
                  <span>
                    {n!.headline}
                    <small className={dir(n!.shock)}>
                      {n!.id ?? sectors[n!.sector!] ?? "All sectors"} ·{" "}
                      {pct(n!.shock * 100)} shock
                    </small>
                  </span>
                </div>
              ))}
            <p>Simulated events · All times ET</p>
            <button
              className="option open-atlas"
              onClick={() => navigate("Atlas")}
            >
              <Globe2 />
              Explore in Atlas
            </button>
          </div>
        )}
        {overlay === "account" && (
          <div className="settings">
            {Object.entries({
              "Starting cash": STARTING_CASH,
              Cash: account.cash,
              Holdings: total - account.cash,
              Equity: total,
              "Realized P&L": account.realized,
              "Unrealized P&L": unreal,
              "Total P&L": pnl,
            }).map(([label, n], i) => (
              <div className="result" key={label}>
                {label}
                <strong className={"ml-auto num " + (i > 3 ? dir(n) : "")}>
                  {i > 3 ? money(n) : "$" + price(n)}
                </strong>
              </div>
            ))}
            <p>Simulated USD · Long only · Full fills · No fees</p>
          </div>
        )}
      </motion.div>
    </dialog>
  );
}
