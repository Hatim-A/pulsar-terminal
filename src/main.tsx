import { createRoot } from "react-dom/client";
import { useEffect, useSyncExternalStore, lazy, Suspense } from "react";
import "@fontsource/orbitron/latin-900.css";
import "./style.css";
import { List, Plus } from "lucide-react";
import { useDesk, start, set, select } from "./store";
import { dir, move, byId, pct } from "./market";
import { Logo, Last } from "./Common";
import { MotionConfig } from "framer-motion";
import { MobileNav } from "./MobileNav";
import { Layout } from "./Layout";
import { Header, Footer, Modal, keys } from "./Controls";
import { Notice } from "./Motion";
import "./polish.css";
import Performance from "./Performance";
import Radar from "./Radar";
import "./deck.css";
import "./navigation.css";
import Boot from "./Boot";
import { Preview, Galaxy, Heatmap } from "./Space";
import Chart from "./Chart";
import { Book, Ticket, Portfolio } from "./Trading";

import { Spark } from "./Spark";
import { useShallow } from "zustand/react/shallow";
const Atlas = lazy(() => import("./Atlas"));
import "./bridge.css";
import "./orbit.css";
import { Equity } from "./Equity";
const mobileScreen = matchMedia("(max-width:959px)");
function subscribeMobile(change: () => void) {
  mobileScreen.addEventListener("change", change);
  return () => mobileScreen.removeEventListener("change", change);
}
function Watch({ mobile }: { mobile: boolean }) {
  const { watch, symbol, frame } = useDesk(
    useShallow(({ watch, symbol, frame }) => ({ watch, symbol, frame })),
  );
  return (
    <>
      {!mobile && <Equity />}
      <div className="heading">
        <List /> Watchlist
        <span className="counter num">{watch.length}</span>
        <button
          className="ml-auto add-symbol"
          title="Edit watchlist"
          onClick={() => set({ overlay: "symbols" })}
        >
          <Plus />
        </button>
      </div>
      <div className="watch">
        {!watch.length && (
          <button onClick={() => set({ overlay: "symbols" })}>
            Add stocks
          </button>
        )}
        {watch.map((id) => {
          const p = frame.quotes[id].p,
            s = byId[id],
            v = move(s, p);
          return (
            <button
              key={id}
              onClick={() => select(id)}
              className={symbol === id ? "selected" : ""}
            >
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
            </button>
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
      ) : view === "Galaxy" ? (
        <Galaxy />
      ) : view === "Radar" ? (
        <Radar />
      ) : view === "Atlas" ? (
        <Suspense
          fallback={
            <section className="space">
              <div className="no-data">Loading map…</div>
            </section>
          }
        >
          <Atlas />
        </Suspense>
      ) : view === "Portfolio" ? (
        <Performance />
      ) : (
        <Heatmap />
      )}
      {view === "Terminal" && <MobileNav />}
      <Footer />
      {overlay && <Modal key={overlay} />}
      <Notice message={toast} />
    </MotionConfig>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
