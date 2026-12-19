import { createRoot } from "react-dom/client";
import {
  useState,
  useRef,
  useEffect,
  useSyncExternalStore,
  Suspense,
} from "react";
import "@fontsource/orbitron/latin-900.css";
import "./style.css";
import {
  Flame,
  List,
  Plus,
  ArrowDownUp,
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
} from "lucide-react";
import { useDesk, start, set, select, tape } from "./store";
import { dir, dayMove, byId, pct } from "./market";
import { Logo, Last } from "./Common";
import { MotionConfig, motion } from "framer-motion";
import { MobileNav } from "./MobileNav";
import { Layout } from "./Layout";
import { Header, Footer, Modal, keys } from "./Controls";
import { Notice } from "./Motion";
import "./polish.css";
const Performance = preloadable(() => import("./Performance"));
const Radar = preloadable(() => import("./Radar"));
import "./deck.css";
import "./navigation.css";
import Boot from "./Boot";
import { Preview, Galaxy, Heatmap, Scene } from "./Space";
import Chart from "./Chart";
import { Book, Ticket, Portfolio } from "./Trading";

import { Spark } from "./Spark";
import { useShallow } from "zustand/react/shallow";
const Flow = preloadable(() => import("./Flow"));
const Atlas = preloadable(() => import("./Atlas"));
import "./bridge.css";
import "./orbit.css";
import "./studies.css";
import "./price.css";
import "./instruments.css";
import "./crypto.css";
import "./finder.css";
import { memeWatch } from "./pairSearch";
import { Equity } from "./Equity";
import { FeedNotice } from "./FeedStatus";
import { preloadable, preloadWhenIdle } from "./preload";
const mobileScreen = matchMedia("(max-width:959px)");
function subscribeMobile(change: () => void) {
  mobileScreen.addEventListener("change", change);
  return () => mobileScreen.removeEventListener("change", change);
}
function Watch({ mobile }: { mobile: boolean }) {
  const [memes, filter] = useState(false);
  const [direction, sort] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = list.current!;
    const resize = new ResizeObserver(([entry]) => {
      const rows = Math.min(
        8,
        Math.max(1, Math.floor(entry.contentRect.height / (mobile ? 50 : 39))),
      );
      node.style.setProperty("--count", String(rows));
    });
    resize.observe(node);
    return () => resize.disconnect();
  }, [mobile]);
  const { watch, symbol, frame } = useDesk(
    useShallow(({ watch, symbol, frame }) => ({ watch, symbol, frame })),
  );
  const change = (id: string) => dayMove(tape, id, frame.t);
  const ids = memes ? memeWatch : watch;
  const entries = direction
    ? [...ids].sort((a, b) => direction * (change(b) - change(a)))
    : ids;
  const rowOrder = entries.join(",");
  const SortIcon =
    direction === 0
      ? ArrowDownUp
      : direction > 0
        ? ArrowDownWideNarrow
        : ArrowUpWideNarrow;
  return (
    <>
      {!mobile && <Equity />}
      <div className="heading">
        <button
          className="watch-tab"
          aria-pressed={!memes}
          onClick={() => {
            filter(false);
            list.current?.scrollTo(0, 0);
          }}
        >
          <List /> Watchlist
        </button>
        <button
          className="watch-tab meme-tab"
          aria-pressed={memes}
          title="Track ten memecoins"
          onClick={() => {
            filter(true);
            list.current?.scrollTo(0, 0);
          }}
        >
          <Flame /> Memes
        </button>
        <button
          title={
            direction === 0
              ? "Sort by daily gain"
              : direction > 0
                ? "Sort by daily loss"
                : "Restore watchlist order"
          }
          className={
            "ml-auto watch-sort " +
            (direction === 0 ? "" : direction > 0 ? "up" : "down")
          }
          onClick={() => {
            sort(direction === 0 ? 1 : direction > 0 ? -1 : 0);
            list.current?.scrollTo(0, 0);
          }}
        >
          <SortIcon />
        </button>
        <button
          className="add-symbol"
          title="Edit watchlist"
          onClick={() => {
            filter(false);
            set({ overlay: "symbols" });
          }}
        >
          <Plus />
        </button>
      </div>
      <div className="watch" ref={list}>
        {!ids.length && (
          <button onClick={() => set({ overlay: "symbols" })}>Add coins</button>
        )}
        {entries.map((id) => {
          const p = frame.quotes[id].p,
            s = byId[id],
            v = change(id);
          return (
            <motion.button
              layout="position"
              layoutDependency={rowOrder}
              transition={{ layout: { duration: 0.3 } }}
              key={id}
              onClick={() => select(id)}
              className={symbol === id ? "selected" : ""}
            >
              {symbol === id && (
                <motion.i
                  className="watch-indicator"
                  layoutId="watch-selection"
                  transition={{ type: "spring", stiffness: 430, damping: 34 }}
                />
              )}
              <Logo id={id} />
              <div>
                <b>{id}</b>
                <small>{s.name}</small>
              </div>
              <Spark id={id} t={frame.t} color={"var(--" + dir(v) + ")"} />
              <div className="text-right">
                <Last id={id} p={p} />
                <span className={"num " + dir(v)}>{pct(v)}</span>
              </div>
            </motion.button>
          );
        })}
      </div>
    </>
  );
}
function App() {
  const mobile = useSyncExternalStore(
    subscribeMobile,
    () => mobileScreen.matches,
  );
  const { overlay, toast, view } = useDesk(
    useShallow(({ overlay, toast, view }) => ({ overlay, toast, view })),
  );
  useEffect(() => {
    preloadWhenIdle([Performance, Radar, Flow, Atlas, Scene]);
    const stop = start();
    window.addEventListener("keydown", keys);
    return () => {
      stop();
      window.removeEventListener("keydown", keys);
    };
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <Boot />
      <Header />
      {view === "Terminal" ? (
        <>
          {mobile && <Equity />}
          <Layout>
            <Watch mobile={mobile} />
            <Chart />
            <Book />
            <Preview />
            <Portfolio />
            <Ticket />
          </Layout>
        </>
      ) : (
        <Suspense
          fallback={
            <section className="space">
              <div className="no-data" role="status">
                Loading {view}…
              </div>
            </section>
          }
        >
          {view === "Galaxy" ? (
            <Galaxy />
          ) : view === "Flow" ? (
            <Flow />
          ) : view === "Radar" ? (
            <Radar />
          ) : view === "Atlas" ? (
            <Atlas />
          ) : view === "Portfolio" ? (
            <Performance />
          ) : (
            <Heatmap />
          )}
        </Suspense>
      )}
      {view === "Terminal" && <MobileNav />}
      <Footer />
      {overlay && <Modal key={overlay} />}
      <Notice message={toast} />
      <FeedNotice />
    </MotionConfig>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
