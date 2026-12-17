# Pulsar

A browser-based paper trading terminal for a single simulated US trading day. The prices, books, news, index baskets, positions and fills are fictional. The app runs locally without keys, a broker, logins or market-data requests.

![Pulsar with a simulated NVIDIA chart, watchlist, market galaxy, order book, positions and paper order entry](docs/images/terminal.png)

## See it in motion

Start with NVIDIA beside a simulated index and a peer. Follow a paper order through its execution receipt, inspect liquidity in Flow, set linked exits and simulate a crash. The recording also visits the depth landscape, market galaxy, heatmap, sector radar, portfolio and news globe.

![Recorded walkthrough of all seven views](docs/demo.gif)

## Run locally

Use Node.js 22.12 or later and npm. The lockfile pins the dependency tree.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. To test and preview the optimized build, run the following commands.

```sh
npm test
npm run build
npm run preview -- --port 4173 --strictPort
```

## Trace a paper fill

1. Open **History** and select **Filled** on one of the three starting trades. For a new order, choose **View fill** in the confirmation. The Portfolio ledger and the **Last fill receipt** command also open receipts.
2. Check how many shares traded at each price. The chart ends at the execution. The dashed line marks the weighted average. The cost beyond the best price compares the actual total with a hypothetical fill entirely at the best bid or ask at that instant.
3. Select **Replay fill in Flow** to see the book at execution. Trading stays disabled until you exit replay. Press **R** to return to the latest simulated quote.

For example, the [sample receipt](docs/images/receipt.webp) shows 2,700 shares bought across three levels. At the best ask of $28.00, the order would have cost $75,600.00. Only 1,788 shares were available there. The other 912 shares brought the total to $75,612.15. The average was $28.0045 per share.

## Read order flow

Press **7** or choose **Flow** in the order book. Choose a 2, 5, 10 or 15 minute window. Brighter cells indicate larger resting orders. Each vertical column represents five seconds. The white line tracks price, bubbles highlight high-volume intervals and the lower bars keep every interval. Use the layer buttons to isolate individual signals.

Select the map or a time-and-sales row to freeze the window. Step through snapshots with **←** and **→** on the chart. **Home** and **End** jump to the edges. The book shows the best quotes and the size imbalance across 16 levels per side. **Replay here** rewinds the account to that instant. **Resume** releases the snapshot. While the market is running, selecting a bid or ask prepares a limit ticket for review.

Volume delta is uptick volume minus downtick volume. A flat price carries the previous direction. The engine aggregates simulated trades into five-second samples, so direction is an estimate. The point of control (POC) shows the bottom of the price band with the most volume.

## Inside the terminal

- **Workspace.** The navigation rail links all seven views. Press **F** on desktop to give the chart more space alongside depth, the ticket and positions. Press it again to restore your layout. On a phone, scroll to reveal the panel shortcuts.
- **Account and market.** Select the orbital equity card to inspect performance. The eye masks the card and footer totals. The breadth strip counts advancing and declining stocks and opens Radar. Each bar represents one stock, with height tied to the size of its move.
- **Tracking.** Use the arrows above the watchlist to cycle through gainers, decliners and your saved sequence. The targeting ring in the galaxy preview follows the selected symbol. Click the preview to fly to it.
- **Chart exports.** The camera button saves a simulated PNG on desktop and mobile with the symbol, interval, exchange time, visible indicators and drawings. Turn off **Trades, orders & alerts** to omit those levels. The ruler and news popovers are interactive overlays and stay out of the export.
- **Order sizing.** The Buy and Sell controls show the best ask and bid. The meter shows how much available cash or how many available shares the order uses. **10%**, **25%**, **50%** and **Max** prepare a whole-share quantity from available buying power or unreserved shares. Market buys use the current asks. Limit buys use the entered price. Review the quantity before submitting. A later tick can change the amount that will fill. The submit button explains invalid quantities, insufficient buying power and unavailable shares. Limit prices use whole cents.

## Work directly on the chart

| Task | Controls |
| --- | --- |
| Find volume by price | Enable **Volume profile** in Indicators. The horizontal bars on the left recalculate for the candles in view as you pan or zoom. The highlighted band marks the busiest range. The profile also appears in PNG exports. |
| Compare performance | Press **C**, choose **Compare** or select a benchmark in the ticker. Pick another stock in the third card. Drag across the plot or focus it and use the arrow keys. The readout shows the gap to the benchmark in percentage points. |
| Measure a move | Choose the ruler and select two candle closes in either direction. The readout includes price change, return, elapsed minutes and total volume across both endpoints and the bars between them. |
| Check a news reaction | Select a lightning bolt above the time axis. Read the headline and price reaction, then choose **Replay event** to jump to the release. The **News events** indicator controls the pins. |
| Prepare a limit | Right-click the plot or select the circled plus and tap a level. Fine-tune the price in cents. **Buy limit** or **Sell limit** fills the ticket for review. Submit separately. |
| Set a price alert | Pick a price and choose **Alert**, or open the bell. Use the percentage presets or type a target and choose **Create alert**. The bell shows active levels, their distance from the current quote and recent activity. |

The benchmarks are fictional baskets of the 37 simulated stocks. The day view uses the prior close. The shorter windows use the first observation in the visible period. Replay limits the comparison to the selected point in the session.

## Try a session

1. **Pick a symbol.** Click a watchlist row or the chart title. Use the stars in the instrument picker to customize the list. Choose a timeframe to aggregate five-second observations into candles. Narrow screens group the six intervals into a picker.
2. **Mark a level.** Choose a horizontal level in the left toolbar, then click a candle. Trend lines and rays take two distinct times. Use the trash icon to clear drawings for the selected instrument. The Indicators menu controls EMA 9, SMA 20, VWAP, volume, volume profile and trade overlays. Alerts and news pins can be hidden independently.
3. **Trade the simulation.** Enter a whole-share quantity and choose Buy or Sell. Market orders walk the opposite side of the book. Click a price row to prefill a limit order. A nonmarketable limit reserves funds or shares until filled or canceled. Check Positions, Open orders and History, then click Equity in the footer for realized and unrealized P&L.
4. **Inspect liquidity.** Move along the stepped depth curve to inspect cumulative size. Select a point to set the side and price of a limit order. Click 3D Depth and rotate the perspective view. Height represents resting shares. Distance from the center represents price levels and the receding axis represents time. Expand the surface and select a level to pin a snapshot for inspection. Left and right arrows step through prices, up and down step through time. Clear the pin to resume live updates.
5. **Explore the market.** Select Galaxy, fly into a sector, choose a planet and use Trade to bring it into the terminal. Color follows daily return, size follows market cap and clusters group sectors. The Heatmap animates between sector groups, a treemap with area proportional to market cap, and a return ranking. Switch between 5 minutes, 30 minutes and the day to change the ranking, tile colors and price traces together.
6. **Find a mover.** Radar plots each stock in its sector. Distance from the center tracks the size of the move. Mint means up and coral means down. Select a sector to isolate its stocks or use Rising and Falling to filter the ranked list. Click a node to inspect its price history and choose Trade to open the terminal.
7. **Review performance.** Portfolio shows the equity curve, total P&L, holdings and trade history. Switch between 15 minutes, an hour and the full day. The badge beside the balance measures the change over that interval. Select an allocation ring segment or its row to see the dollar amount and weight.
8. **Stress the account.** Set a price alert from the bell and press Market crash. The selloff moves prices, can execute pending orders and switches the interface to alert colors. Exit alert clears the warning colors while retaining the simulated trades and prices.
9. **Go back.** Replay pauses the simulation and lets you scrub or play through elapsed time. Positions, quotes, order status and history reflect the selected instant. The miniature chart traces the selected terminal stock across the paused session. On desktop, use the diamonds below the curve to jump to news events. Trading is disabled. Exit replay restores the session.
10. **Make it yours.** On desktop, click Layout, drag panels to swap them and drag dividers to resize. Save layout persists the arrangement. Settings offers Pulsar, Solar and Glacier themes. Sound defaults to off. The first-load intro can be skipped.

### Test a linked exit

1. Start with the seeded NVDA position. Select **Exits** in Order entry or the shield beside the holding. Choose 10 shares and review the two levels. The projected dollar changes use the current mark. Realized P&L uses the position’s cost basis.
2. Choose **Link paper exits**. The pair reserves 10 shares. The chart shows the stop and target if they are within the visible price range. You can cancel the pair from Open orders to release the shares.
3. With the pair still open, press **Market crash**. A stop that triggers sells into the available bids, so a gap can move the fill below the chosen stop. Check History and the Portfolio ledger. **CSV** downloads the simulated journal for the displayed point in time.

### Investigate an event

Press **6** to open Atlas. Drag the globe, zoom with the controls, or choose a report from the wire. Arcs connect fictional reporting locations to New York. The reaction chart measures the affected stocks from the last quote before release. The diamond marks the event. The window grows to five minutes as observations arrive. Choose **Replay on** to rewind the terminal to that report. On phones, use the arrows above the map to switch reports and the floating terminal controls to jump between panels.

## Screens

| Order flow | Execution receipt |
| --- | --- |
| ![Liquidity by time and price, volume profile and five-second trades](docs/images/flow.webp) | ![Paper execution across three price levels with average cost and a replay action](docs/images/receipt.webp) |

| Benchmark and peer | Chart price actions |
| --- | --- |
| ![Comparison of a stock, a synthetic index and a second stock](docs/images/compare.webp) | ![An exact price selected on the chart with buy limit, sell limit and alert controls](docs/images/price-actions.webp) |
| [Candle measurement](docs/images/ruler.webp) | [Price alert preview](docs/images/alerts.webp) |

| Liquidity history | Market capitalization |
| --- | --- |
| ![Pinned order book level on an expanded depth surface](docs/images/liquidity.webp) | ![Treemap of 37 simulated stocks grouped by relative size](docs/images/mosaic.webp) |

| Focus mode | Ranked watchlist |
| --- | --- |
| ![Expanded chart beside the order book and paper trading ticket](docs/images/focus.webp) | ![Watchlist sorted by daily performance](docs/images/leaders.webp) |
| [Chart export](docs/images/chart.webp) | [Theme previews](docs/images/themes.webp) |

| Atlas | Linked exits |
| --- | --- |
| ![Globe showing the route of a simulated chip contract report and its price reaction](docs/images/atlas-focus.webp) | ![Linked stop and target preview for a paper holding](docs/images/exits.webp) |
| [Sector news](docs/images/atlas.webp) | [Open exits on the chart](docs/images/protected.webp) |

| Radar | Portfolio |
| --- | --- |
| ![Live sector sweep, market breadth and momentum leaders](docs/images/radar.webp) | ![Historical equity and position weights](docs/images/portfolio.webp) |
| [Focus on energy](docs/images/sector.webp) | [Inspect a holding and total P&L](docs/images/allocation.webp) |

| Galaxy | Heatmap |
| --- | --- |
| ![Sector clusters around a procedural galaxy](docs/images/galaxy.webp) | ![Six sectors with intraday sparklines](docs/images/heatmap.webp) |
| [Fly to AAPL](docs/images/flight.webp) | [Daily return](docs/images/rank.webp) · [Five-minute moves](docs/images/momentum.webp) |

| Replay | Crash |
| --- | --- |
| ![Replay with read-only order entry](docs/images/replay.webp) | ![Simulated market crash and repriced positions](docs/images/crash.webp) |

[Depth](docs/images/depth.webp) · [Paper fill](docs/images/trade.webp) · [Layout editor](docs/images/layout.webp) · [Command palette](docs/images/command.webp) · [Solar](docs/images/Solar.webp) · [Glacier](docs/images/Glacier.webp) · [Phone terminal](docs/images/mobile.png) · [Phone galaxy](docs/images/mobile-galaxy.webp) · [Phone radar](docs/images/mobile-radar.webp) · [Phone portfolio](docs/images/mobile-portfolio.webp)

## Keys

| Key | Action |
| --- | --- |
| Ctrl / Cmd + K | Search commands and symbols. Use arrows and Enter to select |
| C | Toggle comparison on the terminal |
| F | Toggle Focus mode on the desktop terminal |
| B / S | Focus the buy or sell ticket |
| M / L | Choose market or limit |
| Shift + Enter | Submit the current paper order from the terminal |
| 1 / 2 / 3 / 4 / 5 / 6 / 7 | Terminal, Galaxy, Heatmap, Radar, Portfolio, Atlas, Flow |
| R | Enter or exit replay |
| ? / Esc | Open settings or dismiss the active overlay |

Letter shortcuts pause while typing into a field. The ticker stops on hover or keyboard focus. Reduced-motion mode disables automatic ticker travel, quote flashes and camera interpolation.

## Architecture

| Module | Responsibility |
| --- | --- |
| [market.ts](src/market.ts) | Seeded five-second observations for 37 stocks, shared market and sector factors, company noise, volume, catalysts, OHLCV aggregation and synthetic depth |
| [broker.ts](src/broker.ts) | Pure TypeScript matching, cash and share reservations, weighted cost basis, realized gains, unrealized mark-to-market and cancellation |
| [flow.ts](src/flow.ts) and [volumeProfile.ts](src/volumeProfile.ts) | Trade direction, price bands, volume delta and a chart primitive drawn behind the visible candles |
| [Flow.tsx](src/Flow.tsx) and [flowMap.ts](src/flowMap.ts) | Time and price canvas, decaying book history, selectable snapshots, tape and replay |
| [Receipt.tsx](src/Receipt.tsx) | Execution trace, per-level breakdown, price improvement, realized P&L and a shortcut to historical depth |
| [store.ts](src/store.ts) | Zustand session, account snapshots, replay clock, alerts, sound and crash injection |
| [Equity.tsx](src/Equity.tsx) and [orbit.css](src/orbit.css) | Account horizon, exchange session, breadth and responsive navigation |
| [Chart.tsx](src/Chart.tsx) and [snapshot.ts](src/snapshot.ts) | TradingView Lightweight Charts, indicator calculations, crosshair readouts, time/price drawings and local PNG exports |
| [studies.ts](src/studies.ts), [Benchmarks.tsx](src/Benchmarks.tsx), [Compare.tsx](src/Compare.tsx) and [Studies.tsx](src/Studies.tsx) | Basket weights, replay-bounded returns, candle measurements and news pins |
| [PriceTool.tsx](src/PriceTool.tsx), [priceActions.ts](src/priceActions.ts) and [Alerts.tsx](src/Alerts.tsx) | Price picking, limit drafts shared with the ladder, alert levels and crossing previews |
| [Trading.tsx](src/Trading.tsx), [Landscape.tsx](src/Landscape.tsx) and [depthMesh.ts](src/depthMesh.ts) | Price ladder, paper ticket, account tables and projected 3D depth with level selection |
| [Space.tsx](src/Space.tsx) and [Scene.tsx](src/Scene.tsx) | Procedural star field, Framer Motion tile transitions and lazy Three.js scene via React Three Fiber |
| [Planet.tsx](src/Planet.tsx) and [treemap.ts](src/treemap.ts) | Seeded shader terrain and an aspect-aware partition of market capitalization |
| [analytics.ts](src/analytics.ts), [Radar.tsx](src/Radar.tsx) and [Performance.tsx](src/Performance.tsx) | Windowed returns, sector breadth, transaction-aware equity sampling and inspectable allocation weights |
| [Motion.tsx](src/Motion.tsx), [Trace.tsx](src/Trace.tsx) and [Timeline.tsx](src/Timeline.tsx) | Quote changes, cumulative depth, SVG traces, event markers and replay controls |
| [Exits.tsx](src/Exits.tsx) and [journal.ts](src/journal.ts) | Linked sell exits, reward and risk preview, CSV journal of open orders, fills and cancellations |
| [Atlas.tsx](src/Atlas.tsx), [Earth.tsx](src/Earth.tsx) and [events.ts](src/events.ts) | Interactive globe, news filters, price reaction measurement and event replay |
| [Layout.tsx](src/Layout.tsx), [Controls.tsx](src/Controls.tsx) and [style.css](src/style.css) | React panels, layout persistence, keyboard commands, dialogs, Tailwind utilities, responsive rules and theme variables |

The exchange clock advances five simulated seconds every 1.6 real seconds. Replay plays 30 simulated seconds every 150 ms. A browser may throttle timers in a background tab. Live quote updates use the chart's incremental series API. The galaxy renders on demand, CSS animates the ticker, and sparklines sample less frequently than the ledger. All fonts are bundled.

## Reproduce the browser checks

With the production preview running on port 4173, use another shell. The scripts use Playwright Core with an installed Chromium. Set `CHROME` to the executable path when it differs from `/usr/bin/chromium`. Set `URL` to test a different local server.

```sh
npm run check:flows
npm run check:ui
npm run check:upgrade
npm run check:next
npm run check:orbit
npm run check:studies
npm run check:prices
npm run check:flow
npm run demo
```

| Script | Checks |
| --- | --- |
| `check:flows` | Paper orders, shortcuts, replayed account state, drawings, layout persistence, alerts and overflow |
| `check:ui` | Desktop and phone screenshots of views, dialogs, themes and crash mode in `captures/review/` |
| `check:upgrade` | Depth curve, Radar filters, ticket navigation and portfolio replay |
| `check:next` | Linked exits, crash fills, phone navigation, Atlas, event replay and CSV |
| `check:orbit` | Layout fit, sorting, galaxy tracking, sizing, Focus, PNG, privacy, breadth and themes |
| `check:studies` | Quotes, comparisons, ruler, news pins, depth inspection and sector flights |
| `check:prices` | Touch and right-click selection, cent-level adjustments, draft-only behavior, alert presets, replay locks and treemap count |
| `check:flow` | Volume profile, snapshot controls, tape boundaries, limit drafting, budget guards, fill reconciliation and receipt replay on four viewport sizes |
| `demo` | Records the walkthrough and main screenshots using Chromium, Bash and FFmpeg |

The unit tests need only Node and npm.

The bundled orbital sunrise is generated offline. To regenerate it with Node and ImageMagick, run `node scripts/horizon.mjs`. The website uses a single local WebP texture and adjusts its hue for each theme.

The map uses public-domain [Natural Earth](https://www.naturalearthdata.com/) land polygons distributed by [world-atlas](https://github.com/topojson/world-atlas) under its [license](public/world-atlas-LICENSE.txt). The repository includes compact land data. Run `npm run map` to regenerate it. The browser does not call a map provider.

## Deploy

The production output is a static site. Use the included [Vercel](vercel.json) or [Netlify](netlify.toml) configuration with the repository root as the site root, or serve `dist/` from any static HTTP server after `npm run build`. Relative asset paths support a subdirectory. No environment variables are needed for a normal deployment.

See [HANDOFF.md](HANDOFF.md) for design reviews, validation, limitations and the session model.

TradingView Lightweight Charts™ © 2026 TradingView, Inc. Distributed under Apache License 2.0. [TradingView](https://www.tradingview.com/) · [Library license](https://github.com/tradingview/lightweight-charts/blob/master/LICENSE). Company names and marks identify simulated instruments. Pulsar has no affiliation with those companies.
