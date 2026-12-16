# Pulsar

A browser-based paper trading terminal for a single simulated US trading day. The prices, books, news, index baskets, positions and fills are fictional. The app runs locally without keys, a broker, logins or market-data requests.

![Pulsar with a simulated NVIDIA chart, watchlist, market galaxy, order book, positions and paper order entry](docs/images/terminal.png)

## See it in motion

The recording follows a paper fill through 3D depth, a flight to Apple, the heatmap, sector radar, portfolio inspection, replay and a simulated market crash.

![Recorded walkthrough of all five views](docs/demo.gif)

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

## Try a session

1. **Pick a symbol.** Click a watchlist row or the chart title. Use the stars in the instrument picker to customize the list. Click a timeframe to aggregate the same five-second observations into different candles.
2. **Mark a level.** Choose a horizontal level in the left toolbar, then click a candle. Trend lines and rays take two distinct times. Use the trash icon to clear drawings for the selected instrument. The Indicators menu controls EMA 9, SMA 20, VWAP and volume.
3. **Trade the simulation.** Enter a whole-share quantity and choose Buy or Sell. Market orders walk the opposite side of the book. Click a price row to prefill a limit order. A nonmarketable limit reserves funds or shares until filled or canceled. Check Positions, Open orders and History, then click Equity in the footer for realized and unrealized P&L.
4. **Inspect liquidity.** Move along the stepped depth curve to inspect cumulative size. Select a point to set the side and price of a limit order. Click 3D Depth and rotate the perspective view. Height represents resting shares. Distance from the center represents price levels and the receding axis represents time.
5. **Explore the market.** Select Galaxy, click a node and use Trade to bring it into the terminal. Color follows daily return, size follows market cap and clusters group sectors. The Heatmap animates between sector groups and rankings by market cap or return. Switch between 5 minutes, 30 minutes and the day to change the ranking, tile colors and price traces together.
6. **Find a mover.** Radar plots each stock in its sector. Distance from the center tracks the size of the move. Mint means up and coral means down. Select a sector to isolate its stocks or use Rising and Falling to filter the ranked list. Click a node to inspect its price history and choose Trade to open the terminal.
7. **Review performance.** Portfolio shows the equity curve, total P&L, holdings and trade history. Switch between 15 minutes, an hour and the full day. The badge beside the balance measures the change over that interval. Select an allocation ring segment or its row to see the dollar amount and weight.
8. **Stress the account.** Set a price alert from the bell and press Market crash. The selloff moves prices, can execute pending orders and switches the interface to alert colors. Exit alert clears the warning colors while retaining the simulated trades and prices.
9. **Go back.** Replay pauses the simulation and lets you scrub or play through elapsed time. Positions, quotes, order status and history reflect the selected instant. The miniature chart traces the selected terminal stock across the paused session. On desktop, use the diamonds below the curve to jump to news events. Trading is disabled. Exit replay restores the session.
10. **Make it yours.** On desktop, click Layout, drag panels to swap them and drag dividers to resize. Save layout persists the arrangement. Settings offers Pulsar, Solar and Glacier themes. Sound defaults to off. The first-load intro can be skipped.

## Screens

| Radar | Portfolio |
| --- | --- |
| ![Live sector sweep, market breadth and momentum leaders](docs/images/radar.png) | ![Historical equity and position weights](docs/images/portfolio.png) |
| [Focus on energy](docs/images/sector.png) | [Inspect a holding and total P&L](docs/images/allocation.png) |

| Galaxy | Heatmap |
| --- | --- |
| ![Sector clusters around a procedural galaxy](docs/images/galaxy.png) | ![Six sectors with intraday sparklines](docs/images/heatmap.png) |
| [Fly to AAPL](docs/images/flight.png) | [Daily return](docs/images/rank.png) · [Five-minute moves](docs/images/momentum.png) |

| Replay | Crash |
| --- | --- |
| ![Replay with read-only order entry](docs/images/replay.png) | ![Simulated market crash and repriced positions](docs/images/crash.png) |

[Depth](docs/images/depth.png) · [Paper fill](docs/images/trade.png) · [Layout editor](docs/images/layout.png) · [Command palette](docs/images/command.png) · [Solar](docs/images/Solar.png) · [Glacier](docs/images/Glacier.png) · [Phone terminal](docs/images/mobile.png) · [Phone galaxy](docs/images/mobile-galaxy.png) · [Phone radar](docs/images/mobile-radar.png) · [Phone portfolio](docs/images/mobile-portfolio.png)

## Keys

| Key | Action |
| --- | --- |
| Ctrl / Cmd + K | Search commands and symbols. Use arrows and Enter to select |
| B / S | Focus the buy or sell ticket |
| M / L | Choose market or limit |
| Shift + Enter | Submit the current paper order from the terminal |
| 1 / 2 / 3 / 4 / 5 | Terminal, Galaxy, Heatmap, Radar, Portfolio |
| R | Enter or exit replay |
| ? / Esc | Open settings or dismiss the active overlay |

Letter shortcuts pause while typing into a field. The ticker stops on hover or keyboard focus. Reduced-motion mode disables automatic ticker travel, quote flashes and camera interpolation.

## Architecture

| Module | Responsibility |
| --- | --- |
| [market.ts](src/market.ts) | Seeded five-second observations for 37 stocks, shared market and sector factors, company noise, volume, catalysts, OHLCV aggregation and synthetic depth |
| [broker.ts](src/broker.ts) | Pure TypeScript matching, cash and share reservations, weighted cost basis, realized gains, unrealized mark-to-market and cancellation |
| [store.ts](src/store.ts) | Zustand session, account snapshots, replay clock, alerts, sound and crash injection |
| [Chart.tsx](src/Chart.tsx) | TradingView Lightweight Charts, indicator calculations, crosshair readouts and time/price drawings |
| [Trading.tsx](src/Trading.tsx) and [Landscape.tsx](src/Landscape.tsx) | Price ladder, paper ticket, account tables and a projected 3D depth surface |
| [Space.tsx](src/Space.tsx) and [Scene.tsx](src/Scene.tsx) | Procedural star field, Framer Motion tile transitions and lazy Three.js scene via React Three Fiber |
| [analytics.ts](src/analytics.ts), [Radar.tsx](src/Radar.tsx) and [Performance.tsx](src/Performance.tsx) | Windowed returns, sector breadth, transaction-aware equity sampling and inspectable allocation weights |
| [Motion.tsx](src/Motion.tsx), [Trace.tsx](src/Trace.tsx) and [Timeline.tsx](src/Timeline.tsx) | Quote changes, cumulative depth, SVG traces, event markers and replay controls |
| [Layout.tsx](src/Layout.tsx), [Controls.tsx](src/Controls.tsx) and [style.css](src/style.css) | React panels, layout persistence, keyboard commands, dialogs, Tailwind utilities, responsive rules and theme variables |

The exchange clock advances five simulated seconds every 1.6 real seconds. Replay plays 30 simulated seconds every 150 ms. A browser may throttle timers in a background tab. Live quote updates use the chart's incremental series API. The galaxy renders on demand, CSS animates the ticker, and sparklines sample less frequently than the ledger. All fonts are bundled.

## Reproduce the browser checks

With the production preview running on port 4173, use another shell. The scripts use Playwright Core with an installed Chromium. Set `CHROME` to the executable path when it differs from `/usr/bin/chromium`. Set `URL` to test a different local server.

```sh
npm run check:flows
npm run check:ui
npm run check:upgrade
npm run demo
```

The first command checks the paper account and interactions. The second writes desktop and mobile screenshots to `captures/review/`. The third checks the depth curve, Radar filters, ticket navigation and portfolio replay at four widths. The last command recreates the README recording and its main screenshots using Bash and FFmpeg. The unit tests need only Node and npm.

## Deploy

The production output is a static site. Use the included [Vercel](vercel.json) or [Netlify](netlify.toml) configuration with the repository root as the site root, or serve `dist/` from any static HTTP server after `npm run build`. Relative asset paths support a subdirectory. No environment variables are needed for a normal deployment.

See [HANDOFF.md](HANDOFF.md) for design reviews, validation, limitations and the session model.

TradingView Lightweight Charts™ © 2026 TradingView, Inc. Distributed under Apache License 2.0. [TradingView](https://www.tradingview.com/) · [Library license](https://github.com/tradingview/lightweight-charts/blob/master/LICENSE). Company names and marks identify simulated instruments. Pulsar has no affiliation with those companies.
