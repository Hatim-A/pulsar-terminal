import { quote, quoteInput, dayMove } from "./market";
import { findPairs, filters } from "./pairSearch";
import { Spark } from "./Spark";
import { WatchStar } from "./WatchStar";
import { useShallow } from "zustand/react/shallow";
import { useEffect, useState, useRef } from "react";
import {
  ChartNoAxesCombined,
  Waves,
  ReceiptText,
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
  ArrowUpRight,
} from "lucide-react";
import {
  get,
  inspectFill,
  set,
  useDesk,
  select,
  compareWith,
  chooseSide,
  tape,
  crash,
  replay,
  seek,
  latestNews,
  live,
  toggleSound,
  submit,
  type View,
} from "./store";
import { price, money, assets, dir, pct, time, sectors } from "./market";
import { STARTING_CASH, summary, inventory } from "./broker";
import { Receipt } from "./Receipt";
import { Alerts } from "./Alerts";
import { Exits } from "./Exits";
import "./exits.css";
import { Timeline } from "./Timeline";
import { Logo } from "./Common";
import { motion } from "framer-motion";
import { benchmarkFor } from "./studies";
import { Ticker } from "./Benchmarks";
import { Session, Breadth } from "./Equity";
import { MarketSource } from "./FeedStatus";

export const open = (overlay: string) =>
  set({ overlay, unread: overlay === "alerts" ? false : get().unread });
export function navigate(view: View) {
  set({ view, overlay: "", editing: false });
  window.scrollTo(0, 0);
}
const editable = () => matchMedia("(min-width: 960px)").matches;
// Label shortcuts with the modifier the visitor's keyboard actually has.
const modifier = /Mac|iPhone|iPad|iPod/.test(
  navigator.platform || navigator.userAgent,
)
  ? "⌘"
  : "Ctrl";
const views = [
  ["Terminal", LayoutDashboard],
  ["Galaxy", Orbit],
  ["Heatmap", Grid2X2],
  ["Radar", RadarIcon],
  ["Portfolio", Wallet],
  ["Atlas", Globe2],
  ["Flow", Waves],
] as const;
const shortcuts = [
  [modifier + " K", "Command palette"],
  ["F", "Toggle focused trading view"],
  ["C", "Toggle market comparison"],
  ["B", "Buy ticket"],
  ["S", "Sell ticket"],
  ["M", "Market order type"],
  ["L", "Limit order type"],
  ["Shift Enter", "Submit paper order"],
  ["R", "Toggle replay"],
  ["1 – 7", "Terminal / Galaxy / Heatmap / Radar / Portfolio / Atlas / Flow"],
  ["?", "Settings and shortcuts"],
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
  chooseSide(buy ? "Buy" : "Sell");
  set({ editing: false, overlay: "", view: "Terminal" });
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
    if (!s.overlay && s.view === "Terminal" && s.comparison)
      set({ comparison: "" });
    else open("");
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
  if (k === "c" && s.view === "Terminal" && !s.editing)
    compareWith(s.comparison ? "" : benchmarkFor(s.symbol));
  if (k === "r") replay();
  if (k === "f" && s.view === "Terminal" && !s.editing) toggleFocus();
  if (k === "m" || k === "l")
    set({
      kind: k === "m" ? "Market" : "Limit",
      limit: quoteInput(s.symbol, s.frame.quotes[s.symbol].p),
      view: "Terminal",
    });
  if (["1", "2", "3", "4", "5", "6", "7"].includes(k))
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
  } = useDesk(
    useShallow(
      ({ view, sound, unread, editing, focusMode, alarm, replay }) => ({
        editing,
        focusMode,
        view,
        sound,
        unread,
        alarm,
        replay,
      }),
    ),
  );
  return (
    <>
      <header>
        <h1 className="sr-only">
          {live
            ? "Pulsar crypto paper trading on live prices"
            : "Pulsar simulated crypto terminal"}
        </h1>
        <button className="brand" onClick={() => navigate("Terminal")}>
          <img src="./pulsar.svg" alt="" />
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
          <span>Search pairs or commands</span>
          <kbd>{modifier} K</kbd>
        </button>
        <div className="actions">
          <button
            className={"replay " + (back ? "chosen" : "")}
            aria-pressed={back}
            onClick={replay}
            title="Replay"
          >
            <RotateCcw />
            <span>Replay</span>
          </button>
          {!live && (
            <button
              className="crash"
              disabled={back}
              onClick={() => (alarm ? set({ alarm: false }) : crash())}
              title="Market crash"
            >
              <TriangleAlert />
              <span>{alarm ? "Exit alert" : "Market crash"}</span>
            </button>
          )}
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
export function Footer() {
  const {
    frame,
    account,
    alarm,
    replay: back,
    playing,
    privateMode,
  } = useDesk(
    useShallow(({ frame, account, alarm, replay, playing, privateMode }) => ({
      frame,
      account,
      alarm,
      replay,
      playing,
      privateMode,
    })),
  );
  const { total, pnl } = summary(account, frame);
  const news = latestNews(frame.t);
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
          {alarm ? "Crash alert" : back ? "Replay" : "Spot · 24/7"}
        </span>
        <span className="num">{time(frame.t, true)} UTC</span>
        <button
          className="headline"
          title="Market news"
          onClick={() => open("news")}
        >
          <Radio /> <b>News</b>
          <span>
            {news?.headline ??
              (live
                ? "Watching live prices for large moves"
                : "Opening auction complete")}
          </span>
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
  symbols: "Markets",
  command: "Command palette",
  settings: "Settings",
  news: "Market news",
  alerts: "Alerts",
  account: "Paper account",
  theme: "Appearance",
  exits: "Linked exits",
  receipt: "Fill receipt",
};
function ActionIcon({ title }: { title: string }) {
  const Icon =
    views.find(([name]) => name === title)?.[1] ??
    (
      {
        Compare: ChartNoAxesCombined,
        Last: ReceiptText,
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
    { overlay, theme, watch, frame, symbol, account } = s;
  const [query, search] = useState(""),
    [cursor, highlight] = useState(0),
    [group, filterGroup] = useState("All");
  const finder = useRef<HTMLInputElement>(null);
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
  }, [cursor, query, group, watch]);
  const lastFill = account.history.find((o) => o.status === "Filled");
  const commands: [string, () => void, string?][] = [
    ...views.map(([v], i): [string, () => void, string] => [
      v,
      () => navigate(v),
      String(i + 1),
    ]),
    [
      "Compare " + symbol + " with " + benchmarkFor(symbol),
      () => compareWith(benchmarkFor(symbol)),
      "C",
    ],
    ["Buy " + symbol, () => trade(true), "B"],
    ["Sell " + symbol, () => trade(false), "S"],
    ...(inventory(account, symbol) > 0 && !s.replay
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
    ...(lastFill
      ? [
          [
            "Last fill receipt · " + lastFill.symbol,
            () => inspectFill(lastFill.id),
          ] as [string, () => void],
        ]
      : []),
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
    ...(live ? [] : [["Market crash", crash] as [string, () => void]]),
  ];
  const filter = (t: string) =>
    t.toLowerCase().includes(query.trim().toLowerCase());
  const actions =
    overlay === "command" ? commands.filter(([title]) => filter(title)) : [];
  // An exact ticker wins over actions that happen to mention the symbol.
  // Keep the keyboard index in the same order as the visible results.
  const { exact, tickers } = findPairs(query, group, watch);
  const quickPairs = [
    ...new Set([symbol, ...watch, ...assets.map((a) => a.id)]),
  ].slice(0, 4);
  const offset = exact ? 1 : 0;
  const items = [
    ...(exact ? [() => select(exact.id)] : []),
    ...actions.map((a) => a[1]),
    ...tickers.map((st) => () => select(st.id)),
  ];
  const activeIndex = Math.min(cursor, items.length - 1);
  const stockRow = ({ id, name }: (typeof assets)[number], i: number) => {
    const change = dayMove(tape, id, frame.t);
    return (
      <div
        key={id}
        className={
          "result pair-result " + (activeIndex === i ? "highlight" : "")
        }
      >
        <button onClick={() => select(id)}>
          <Logo id={id} size={29} />
          <span className="pair-identity">
            <b>
              {id}
              <i>/USDT</i>
            </b>
            <small>{name}</small>
          </span>
          <Spark id={id} t={frame.t} color={"var(--" + dir(change) + ")"} />
          <span className="pair-quote num">
            <b>{quote(id, frame.quotes[id].p)}</b>
            <small className={dir(change)}>{pct(change)}</small>
          </span>
        </button>
        <WatchStar id={id} />
      </div>
    );
  };
  const resetFinder = () => {
    search("");
    highlight(0);
    finder.current?.focus({ preventScroll: true });
  };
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
          {titles[overlay]}{" "}
          <small className="micro">{live ? "Live prices" : "Simulated"}</small>
          <button className="icon ml-auto" title="Close" onClick={close}>
            <X />
          </button>
        </div>
        {(overlay === "symbols" || overlay === "command") && (
          <>
            <div className="finder">
              <Search />
              <input
                ref={finder}
                autoFocus
                aria-label="Search pairs and commands"
                value={query}
                placeholder={
                  overlay === "symbols"
                    ? "Search coins or pairs…"
                    : "Search pairs and commands…"
                }
                onChange={(e) => {
                  search(e.target.value);
                  highlight(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    items[activeIndex]?.();
                  }
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    highlight(
                      Math.max(
                        0,
                        Math.min(
                          items.length - 1,
                          activeIndex + (e.key === "ArrowDown" ? 1 : -1),
                        ),
                      ),
                    );
                  }
                }}
              />
              {query && (
                <button
                  className="clear-search"
                  onClick={resetFinder}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>
            {overlay === "symbols" && (
              <div
                className="pair-filters"
                role="group"
                aria-label="Filter markets"
              >
                {filters.map((label) => (
                  <button
                    key={label}
                    aria-pressed={label === group}
                    onClick={(e) => {
                      filterGroup(label);
                      highlight(0);
                      e.currentTarget.scrollIntoView({
                        block: "nearest",
                        inline: "nearest",
                      });
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            {overlay === "command" && !query.trim() && (
              <div className="quick-pairs">
                {quickPairs.map((id) => {
                  const change = dayMove(tape, id, frame.t);
                  return (
                    <button
                      key={id}
                      onClick={() => select(id)}
                      title={id + "/USDT · UTC day"}
                      className={dir(change)}
                    >
                      <span>
                        <Logo id={id} size={19} />
                        <b>{id}</b>
                      </span>
                      <span className="num">{pct(change)}</span>
                      <Spark
                        id={id}
                        t={frame.t}
                        color={"var(--" + dir(change) + ")"}
                      />
                    </button>
                  );
                })}
              </div>
            )}
            <div className="results">
              {exact && stockRow(exact, 0)}
              {actions.length > 0 && <h4>Commands</h4>}
              {actions.map(([title, action, key], i) => (
                <button
                  className={
                    "result " + (activeIndex === i + offset ? "highlight" : "")
                  }
                  key={title}
                  onClick={action}
                >
                  <ActionIcon title={title} />
                  {title}
                  {key && <kbd className="ml-auto">{key}</kbd>}
                </button>
              ))}
              {actions.length > 0 && tickers.length > 0 && <h4>Coins</h4>}
              {tickers.map((stock, i) =>
                stockRow(stock, i + actions.length + offset),
              )}
              {!items.length && (
                <div className="pair-empty">
                  <b>
                    {group === "Starred" && !watch.length
                      ? "No starred pairs yet"
                      : "No matches"}
                  </b>
                  <button
                    onClick={() => {
                      filterGroup("All");
                      resetFinder();
                    }}
                  >
                    Browse all pairs
                  </button>
                </div>
              )}
            </div>
            <div className="finder-footer">
              <span>
                <kbd>↑ ↓</kbd>Navigate
              </span>
              <span>
                <kbd>Enter</kbd>Select
              </span>
              <span>
                <kbd>Esc</kbd>Close
              </span>
              <span>USDT · UTC day</span>
            </div>
          </>
        )}
        {overlay === "receipt" && <Receipt />}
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
            <MarketSource />
            <h4>Theme</h4>
            <div className="flex gap-2">
              {["Pulsar", "Solar", "Glacier"].map((t, i) => (
                <button
                  key={t}
                  className={"option flex-1 " + (t === theme ? "chosen" : "")}
                  aria-pressed={t === theme}
                  onClick={() => set({ theme: t })}
                >
                  <i
                    style={{ background: ["#ac92ff", "#ffc068", "#5eeaff"][i] }}
                  />
                  {t}
                </button>
              ))}
            </div>
            <button
              className="result sound-setting"
              role="switch"
              aria-checked={s.sound}
              onClick={toggleSound}
            >
              Sound effects
              <span className="ml-auto" aria-hidden="true">
                {s.sound ? "On" : "Off"}
              </span>
              <i className="switch" aria-hidden="true" />
            </button>
            {editable() && (
              <button
                className="result"
                onClick={() =>
                  set({
                    overlay: "",
                    view: "Terminal",
                    editing: true,
                    focusMode: false,
                  })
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
              {live
                ? "Prices are live. Orders are paper trades that never reach an exchange. Reload to restart this paper session."
                : "All data and orders are simulated. Reload to restart this paper session."}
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
        {overlay === "alerts" && <Alerts />}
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
                      {pct(n!.shock * 100)} {live ? "move" : "shock"}
                    </small>
                  </span>
                </div>
              ))}
            <p>
              {live
                ? (latestNews(frame.t)
                    ? "Large moves detected in live prices"
                    : "No large moves yet. A coin that moves sharply in five minutes, or a sector or the whole market in fifteen, appears here") +
                  " · All times UTC"
                : "Simulated events · All times UTC"}
            </p>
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
              "Starting USDT": STARTING_CASH,
              USDT: account.cash,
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
            <p>
              {live ? "Paper USDT on live prices" : "Simulated USDT"} · Long
              only · Full fills · No fees
            </p>
          </div>
        )}
      </motion.div>
    </dialog>
  );
}
