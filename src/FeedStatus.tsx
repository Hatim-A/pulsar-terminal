import { useEffect } from "react";
import { useDesk, set, feedInfo, live, notify } from "./store";
import { assets } from "./market";
import { chooseMode } from "./feed";

const labels = {
  sim: "Simulated",
  connecting: "Connecting",
  live: "Live",
  stale: "Delayed",
  offline: "Reconnecting",
} as const;
const details = {
  sim: "Simulated market. Open settings to switch to live prices.",
  connecting: "Opening the Binance price stream.",
  live: "Live prices from Binance public market data.",
  stale: "No price update for over ten seconds. Showing the last prices.",
  offline: "The price stream dropped. Reconnecting.",
} as const;

// Says where prices come from. Opens the market data settings.
export function FeedBadge() {
  const feed = useDesk((s) => s.feed);
  return (
    <button
      className="sim micro"
      data-feed={feed}
      title={
        feed === "sim" && feedInfo.fallback
          ? "Live prices unavailable: " + feedInfo.fallback
          : details[feed]
      }
      onClick={() => set({ overlay: "settings" })}
    >
      <i />
      {labels[feed]}
      {feed === "live" && <span className="feed-source">Binance</span>}
    </button>
  );
}

// Explain a fallback or left-out pairs once the intro has cleared.
export function FeedNotice() {
  useEffect(() => {
    const message = feedInfo.fallback
      ? "Live prices unavailable · " +
        feedInfo.fallback +
        " · Running the simulation"
      : feedInfo.missing.length
        ? new Intl.ListFormat("en").format(feedInfo.missing) +
          (feedInfo.missing.length > 1 ? " aren't" : " isn't") +
          " trading on Binance and left this session"
        : "";
    if (!message) return;
    const timer = setTimeout(() => notify(message), 2200);
    return () => clearTimeout(timer);
  }, []);
  return null;
}

export function MarketSource() {
  const feed = useDesk((s) => s.feed);
  return (
    <>
      <h4>Market data</h4>
      <div className="flex gap-2" role="group" aria-label="Market data">
        <button
          className={"option flex-1 " + (live ? "chosen" : "")}
          aria-pressed={live}
          onClick={() => !live && chooseMode("live")}
        >
          <i className="feed-dot" data-feed={live ? feed : "connecting"} />
          Live · Binance
        </button>
        <button
          className={"option flex-1 " + (live ? "" : "chosen")}
          aria-pressed={!live}
          onClick={() => live && chooseMode("sim")}
        >
          <i />
          Simulation
        </button>
      </div>
      <p className="feed-note">
        {live
          ? (feed === "live" || feed === "sim" ? "" : details[feed] + " ") +
            assets.length +
            " pairs stream from Binance's public market data, with no account or key. " +
            "Orders on the pair on screen fill against its live order book; other pairs use a model book around the last price. " +
            "Switching restarts the paper session."
          : feedInfo.fallback
            ? "Live prices did not start: " +
              feedInfo.fallback +
              ". Choose Live to try again."
            : "A deterministic market with scripted news and a crash button. Switching restarts the paper session."}
      </p>
    </>
  );
}
