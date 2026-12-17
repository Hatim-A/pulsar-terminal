import { createRoot } from "react-dom/client";
import {
  useState,
  useRef,
  useEffect,
  useSyncExternalStore,
  lazy,
  Suspense,
} from "react";
import "@fontsource/orbitron/latin-900.css";
import "./style.css";
import {
  List,
  Plus,
  ArrowDownUp,
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
} from "lucide-react";
import { useDesk, start, set, select } from "./store";
import { dir, move, byId, pct } from "./market";
import { Logo, Last } from "./Common";
import { MotionConfig, motion } from "framer-motion";
import { MobileNav } from "./MobileNav";
import { Layout } from "./Layout";
import { Header, Footer, Modal, keys } from "./Controls";
import { Notice } from "./Motion";
import "./polish.css";
const Performance = lazy(() => import("./Performance"));
const Radar = lazy(() => import("./Radar"));
import "./deck.css";
import "./navigation.css";
import Boot from "./Boot";
import { Preview, Galaxy, Heatmap } from "./Space";
import Chart from "./Chart";
import { Book, Ticket, Portfolio } from "./Trading";

import { Spark } from "./Spark";
import { useShallow } from "zustand/react/shallow";
const Flow = lazy(() => import("./Flow"));
const Atlas = lazy(() => import("./Atlas"));
import "./bridge.css";
import "./orbit.css";
import "./studies.css";
import "./price.css";
import "./instruments.css";
import { Equity } from "./Equity";
const mobileScreen = matchMedia("(max-width:959px)");
function subscribeMobile(change: () => void) {
  mobileScreen.addEventListener("change", change);
  return () => mobileScreen.removeEventListener("change", change);
}
function Watch({ mobile }: { mobile: boolean }) {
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
  const change = (id: string) => move(byId[id], frame.quotes[id].p);
  const entries = direction
    ? [...watch].sort((a, b) => direction * (change(b) - change(a)))
    : watch;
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
        <List /> Watchlist
        <span className="counter num">{watch.length}</span>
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
          onClick={() => set({ overlay: "symbols" })}
        >
          <Plus />
        </button>
      </div>
      <div className="watch" ref={list}>
        {!watch.length && (
          <button onClick={() => set({ overlay: "symbols" })}>
            Add stocks
          </button>
        )}
        {entries.map((id) => {
          const p = frame.quotes[id].p,
            s = byId[id],
            v = move(s, p);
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
                <small>
                  {(
                    {
                      AMZN: "Amazon",
                      META: "Meta",
                      AMD: "AMD",
                      GOOGL: "Alphabet",
                    } as Record<string, string>
                  )[id] ??
                    s.name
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
    </MotionConfig>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
