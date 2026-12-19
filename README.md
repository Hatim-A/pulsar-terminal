# Pulsar · Crypto terminal

Watch 37 USDT pairs on live Binance prices, fly through a galaxy of coins and practice spot trading with a 100,000 USDT paper wallet. Prices and order books stream from Binance's public market data straight into the browser, with no API key, account or wallet. Orders are paper trades that never reach an exchange. A built-in simulation takes over when Binance can't be reached, and you can choose it in Settings.

**[Open the live demo](https://hatim-a.github.io/pulsar-terminal/)**. GitHub Pages publishes it from `main`.

![Pulsar with a DOGE/USDT chart, crypto watchlist, depth, open positions and paper order entry](docs/images/terminal.png)

## Explore the galaxy

Press **2**. Each planet represents one token. Its radius scales logarithmically with simulated market cap, and its atmosphere shows the direction of the return. Pick **5m**, **30m** or **Day** to change the time window. Choose a sector to zoom into its cluster or a coin to fly straight to it.

![The six crypto clusters around a procedurally drawn accretion disk](docs/images/galaxy.webp)

**Tour movers** visits the six largest absolute moves, spending five seconds on each. The route stays fixed while quotes update. Select a planet to leave the tour, choose a different return window, or use **Esc** to return to all sectors. The close-up has three return windows, one-click peer navigation on desktop and a shortcut to the paper ticket.

![A ringed Bitcoin planet with three return traces and nearby major coins](docs/images/flight.webp)

## See it in motion

The walkthrough opens the Memes filter, sets a 100 USDT cap on a PEPE draft, compares the meme basket, fills a DOGE paper order, inspects depth and flies into the galaxy. It also visits the heatmap, radar, portfolio, news globe, replay and crash simulation.

![Recorded walkthrough of all seven views](docs/demo.gif)

## Run locally

Use Node.js 22.12 or later and npm.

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

## Market data

**Live (default).** On load, the browser asks Binance's public REST API for one-minute candles from the last four to five hours, the exchange's price increment for each pair, and today's open, high, low and volume. It rebuilds five-second observations from the candles so one-minute bars match the exchange. A WebSocket then streams one-second candles for every pair and a 20-level order book for the pair on screen. A tick closes every five seconds, and the forming tick refreshes every second.

- The badge left of the index strip shows **Live**, **Delayed** (no update for ten seconds), **Reconnecting** or **Simulated**. Select it to open the market data settings. A silent or dropped stream reconnects with backoff.
- Pairs Binance does not list leave the session, and a notice names them.
- Orders on the pair on screen fill against Binance's book. Orders on other pairs, and Flow's liquidity history, use a model book around the last price, because the public stream keeps no book history.
- There is no newsroom in live mode. The wire reports large moves it sees in prices: a coin over five minutes, a sector or the whole market over fifteen. Atlas pins each move to the trading session under way.
- The market crash button exists only in the simulation.
- After a tab sleeps in the background, the ticks it missed are rebuilt from the prices the stream delivered meanwhile.

**Simulation.** If Binance is unreachable, times out or blocks the region, the app starts a deterministic simulation and explains why. Add `?feed=sim` or `?feed=live` to the address to choose a source for one visit. The settings toggle remembers your choice. The browser checks below always use `?feed=sim`.

The endpoints are `data-api.binance.vision` and `data-stream.binance.vision`, Binance's market-data-only hosts. Binance blocks some regions, including the United States. There the app runs the simulation.

## Find a pair

Press **Ctrl / Cmd + K** and type `BTC/USDT`, `SOLUSDT`, `ETH-USDT` or `$PEPE`. Exact symbols appear first, even when a command also mentions the coin. Press **Enter** to select it. The four shortcuts show the current coin followed by favorites, with other markets filling any gaps.

Use **+** above Watchlist to open Markets. Filter by sector, **Memes** or **Starred**. The same star button saves a token from Galaxy or Heatmap without opening an order. Each miniature chart and percentage shows the simulated UTC day in the picker.

| Markets | Spend cap |
| --- | --- |
| ![Ten memecoins with USDT prices, daily movement and watchlist stars](docs/images/markets.webp) | ![A PEPE buy sized by a 100 USDT spending cap](docs/images/budget.webp) |

## Try a trade

1. Select **Memes** above the watchlist. It shows DOGE, PEPE, SHIB, WIF, BONK, FLOKI, TURBO, BRETT, PENGU and POPCAT. A live session leaves out any pair that isn't trading on Binance. Return to **Watchlist** to see your own saved list. Use the arrows to sort by gain or loss.
2. Pick **PEPE**, select **Buy** and choose **USDT** above the size field. Enter `100`. The estimated quantity follows the book and the fill cannot exceed 100 USDT. To lock the token count instead, switch back to **PEPE**. Review the total before submitting.
3. Choose **View fill** after submitting a market order. The execution receipt shows the quantity taken at each price, weighted average, total cost and difference from the best quote. Select **Replay fill in Flow** to jump to the exact book used for the fill. Press **R** to return to the current quote.
4. Choose DOGE, open **Exits**, enter 10 and link a stop and target. The pair reserves those ten tokens once. In the simulation, trigger **Market crash** and inspect History. A stop can execute below its trigger if prices gap down. Clearing alert mode keeps the simulated price movement and fills.
5. Open **Portfolio** to see the equity curve, allocation, realized and unrealized P&L. Export a CSV journal of the current account. Refreshing the page starts a new paper session.

### How the cap works

- A market buy takes the largest valid quantity the visible asks can fill within your cap, subject to the per-order lot limit. The amount is recalculated when you submit. Rounding down can leave a small amount unspent.
- A limit buy uses the limit price to size and reserve funds. For example, at `0.0000100000` USDT a cap of 125 USDT buys up to 12,500,000 PEPE. A better execution price saves the difference. Click a book level or right-click the chart to prepare a limit.
- The budget accepts six decimal places. Values above available buying power or below one trading increment are rejected. Switching pairs clears the cap. Sells always use token quantities.

### Prices and quantities

Every pair has its own price tick and quantity step. The app uses `$` as a short display label for USDT. The table shows the simulation's increments, which are fictional exchange rules. In live mode each pair adopts Binance's price tick, and the quantity step follows from it.

| Pair | Price tick in USDT | Quantity step |
| --- | ---: | ---: |
| BTC/USDT | 0.1 | 0.00001 BTC |
| ETH/USDT | 0.01 | 0.0001 ETH |
| SOL/USDT | 0.001 | 0.001 SOL |
| DOGE/USDT | 0.00001 | 0.1 DOGE |
| PEPE/USDT | 0.0000000001 | 10,000 PEPE |

The broker works in integer ticks and lots. The product of one tick and one lot is one millionth of a USDT. Market orders must fill completely by walking up to 16 levels. A resting limit reserves USDT or tokens until a complete fill becomes available or you cancel it. There are no trading fees, shorts or leverage. The book is a seeded snapshot, so two orders at the same instant can encounter identical liquidity.

## Explore the desk

| View | What to try |
| --- | --- |
| Terminal | Adjust candles from 1m to 1h, inspect EMA 9, SMA 20, VWAP and volume, mark levels, draw rays and trend lines, measure between closes or export a PNG. The clock beside the price shows the simulated time until the next candle on wide panels. |
| Galaxy | Click the watchlist preview to center the active pair, then follow a peer, select another sector or start the tour. The map remains selectable without WebGL. |
| Heatmap | Switch between sector groups, a treemap sized by market cap and a return ranking. Changing the time window updates the tiles, ranks and sparklines together. |
| Radar | Pick a sector or filter the ranking by direction. Distance from the center measures the magnitude of the move. |
| Portfolio | Select a ring segment to see its weight. Switch between the last 15 minutes, hour and session. Select a ledger entry for the full receipt. |
| Atlas | Rotate the globe, choose a headline and inspect the price reaction. Arcs lead to a fictional venue in Singapore. Live moves are pinned to the trading session under way. The reaction window grows to five minutes as observations arrive. Replay an event to inspect its effect. |
| Flow | Freeze a liquidity snapshot on the chart or tape. Use the arrow keys to step through time and Home or End to inspect a boundary. Replay from any snapshot, or return to the latest book to prepare a limit order. |

**Chart and research.** The volume profile recalculates on pan and zoom. POC marks the busiest price band. Compare overlays a second token and a synthetic basket. TOTAL covers all pairs, MEME covers the Memecoins cluster, SOL ECO covers the Solana cluster and DEFI covers decentralized finance. Their capitalization weights start at the opening marks. The broader Memes watchlist also includes Solana tokens. Lightning pins show fictional news and provide a direct route into replay.

**Liquidity.** Each column in Flow spans five simulated seconds. Brighter cells indicate more resting liquidity. Bubbles highlight high volume. Volume delta estimates buying and selling from upticks and downticks, carrying the last direction through unchanged prices. The 3D depth landscape shows resting size by price and time. Expand it and click a level to pin the snapshot. Arrow keys step through prices and time.

**Workspace.** On desktop, use Layout to drag panels, resize with dividers and save the arrangement. Press F for a larger chart. On phones, scroll to reveal panel shortcuts. The first-load intro is skippable. Pulsar, Solar and Glacier restyle the desk. Alerts can be set from a chart level or the bell. Optional sound starts off.

**Replay.** Scrubbing restores quotes, balances, positions, orders and history at the selected observation. Paper trading pauses in replay. The UTC clock runs continuously through midnight. At midnight UTC, the previous closing mark becomes the new Day baseline. Daily ranges, volume and VWAP restart. Your wallet and open orders carry forward. Early 5m and 30m windows use the first available print when less history exists.

## Screens

| Order flow | Execution receipt |
| --- | --- |
| ![Liquidity by time and price, volume profile and five-second trades](docs/images/flow.webp) | ![A fractional BTC order across multiple ask levels with average cost and a replay action](docs/images/receipt.webp) |

| Benchmark and peer | Chart price actions |
| --- | --- |
| ![Comparison of DOGE, MEME and BTC](docs/images/compare.webp) | ![An exact price selected on the chart with buy limit, sell limit and alert controls](docs/images/price-actions.webp) |
| [Candle measurement](docs/images/ruler.webp) | [Price alert preview](docs/images/alerts.webp) |

| Liquidity history | Market capitalization |
| --- | --- |
| ![Pinned order book level on an expanded depth surface](docs/images/liquidity.webp) | ![Treemap of 37 simulated tokens grouped by relative size](docs/images/mosaic.webp) |

| Focus mode | Ranked watchlist |
| --- | --- |
| ![Expanded chart beside the order book and paper trading ticket](docs/images/focus.webp) | ![Watchlist sorted by daily performance](docs/images/leaders.webp) |
| [Chart export](docs/images/chart.webp) | [Theme previews](docs/images/themes.webp) |

| Atlas | Linked exits |
| --- | --- |
| ![Globe showing the route of a fictional Dogecoin payment report and its price reaction](docs/images/atlas-focus.webp) | ![Linked stop and target preview for a paper holding](docs/images/exits.webp) |
| [Sector news](docs/images/atlas.webp) | [Open exits on the chart](docs/images/protected.webp) |

| Radar | Portfolio |
| --- | --- |
| ![Live sector sweep, market breadth and momentum leaders](docs/images/radar.webp) | ![Historical equity and position weights](docs/images/portfolio.webp) |
| [Focus on AI and infrastructure](docs/images/sector.webp) | [Inspect a holding and total P&L](docs/images/allocation.webp) |

| Galaxy | Heatmap |
| --- | --- |
| ![Sector clusters around a procedural galaxy](docs/images/galaxy.webp) | ![Six sectors with intraday sparklines](docs/images/heatmap.webp) |
| [Fly to Bitcoin](docs/images/flight.webp) | [Daily return](docs/images/rank.webp) · [Five-minute moves](docs/images/momentum.webp) |

| Replay | Crash |
| --- | --- |
| ![Replay with read-only order entry](docs/images/replay.webp) | ![Simulated market crash and repriced positions](docs/images/crash.webp) |

[Depth](docs/images/depth.webp) · [Paper fill](docs/images/trade.webp) · [Layout editor](docs/images/layout.webp) · [Command palette](docs/images/command.webp) · [Solar](docs/images/Solar.webp) · [Glacier](docs/images/Glacier.webp) · [Phone terminal](docs/images/mobile.png) · [Phone galaxy](docs/images/mobile-galaxy.webp) · [Phone radar](docs/images/mobile-radar.webp) · [Phone portfolio](docs/images/mobile-portfolio.webp)

## Keys

| Key | Action |
| --- | --- |
| Ctrl / Cmd + K | Search pairs, coin names and commands. Use arrows and Enter to select |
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
| [binance.ts](src/binance.ts), [feed.ts](src/feed.ts) and [live.ts](src/live.ts) | Binance REST and stream clients, the live session's history rebuilt from candles, retuned increments, simulation fallback, reconnects and tick clock |
| [detect.ts](src/detect.ts) | Large moves detected in live prices, reported as headlines |
| [market.ts](src/market.ts) | Seeded five-second observations for 37 crypto pairs, shared market and sector factors, token-specific noise, volume, catalysts, OHLCV aggregation and synthetic depth |
| [broker.ts](src/broker.ts) | Pure TypeScript matching, USDT and token reservations, weighted cost basis, realized gains, unrealized mark-to-market and cancellation |
| [flow.ts](src/flow.ts) and [volumeProfile.ts](src/volumeProfile.ts) | Trade direction, price bands, volume delta and a chart primitive drawn behind the visible candles |
| [Flow.tsx](src/Flow.tsx) and [flowMap.ts](src/flowMap.ts) | Time and price canvas, decaying book history, selectable snapshots, tape and replay |
| [Receipt.tsx](src/Receipt.tsx) | Execution trace, per-level breakdown, price improvement, realized P&L and a shortcut to historical depth |
| [store.ts](src/store.ts) | Zustand session, account snapshots, replay clock, alerts, sound and crash injection |
| [Equity.tsx](src/Equity.tsx) and [orbit.css](src/orbit.css) | Account horizon, continuous UTC clock, breadth and responsive navigation |
| [Chart.tsx](src/Chart.tsx) and [snapshot.ts](src/snapshot.ts) | TradingView Lightweight Charts, indicator calculations, crosshair readouts, time/price drawings and local PNG exports |
| [studies.ts](src/studies.ts), [Benchmarks.tsx](src/Benchmarks.tsx), [Compare.tsx](src/Compare.tsx) and [Studies.tsx](src/Studies.tsx) | Basket weights, replay-bounded returns, candle measurements and news pins |
| [PriceTool.tsx](src/PriceTool.tsx), [priceActions.ts](src/priceActions.ts) and [Alerts.tsx](src/Alerts.tsx) | Price picking, limit drafts shared with the ladder, alert levels and crossing previews |
| [Trading.tsx](src/Trading.tsx), [Landscape.tsx](src/Landscape.tsx) and [depthMesh.ts](src/depthMesh.ts) | Price ladder, paper ticket, account tables and projected 3D depth with level selection |
| [Space.tsx](src/Space.tsx) and [Scene.tsx](src/Scene.tsx) | Procedural star field, Framer Motion tile transitions and lazy Three.js scene via React Three Fiber |
| [Planet.tsx](src/Planet.tsx), [singularity.ts](src/singularity.ts) and [treemap.ts](src/treemap.ts) | Seeded shader terrain, orbital rings, gravitational lensing artwork and an aspect-aware partition of market capitalization |
| [analytics.ts](src/analytics.ts), [Radar.tsx](src/Radar.tsx) and [Performance.tsx](src/Performance.tsx) | Windowed returns, sector breadth, transaction-aware equity sampling and inspectable allocation weights |
| [Motion.tsx](src/Motion.tsx), [Trace.tsx](src/Trace.tsx) and [Timeline.tsx](src/Timeline.tsx) | Quote changes, cumulative depth, SVG traces, event markers and replay controls |
| [preload.ts](src/preload.ts) and [flip.ts](src/flip.ts) | Views that download while the page is idle, and reordered rows that slide on the compositor |
| [Exits.tsx](src/Exits.tsx) and [journal.ts](src/journal.ts) | Linked sell exits, reward and risk preview, CSV journal of open orders, fills and cancellations |
| [Atlas.tsx](src/Atlas.tsx), [Earth.tsx](src/Earth.tsx) and [events.ts](src/events.ts) | Interactive globe, news filters, price reaction measurement and event replay |
| [pairSearch.ts](src/pairSearch.ts) and [WatchStar.tsx](src/WatchStar.tsx) | USDT aliases, filters, shared Memes list and watchlist editing across views |
| [Layout.tsx](src/Layout.tsx), [Controls.tsx](src/Controls.tsx) and [style.css](src/style.css) | React panels, layout persistence, keyboard commands, dialogs, Tailwind utilities, responsive rules and theme variables |

The simulated clock advances five seconds every 1.6 real seconds. The live clock follows real time and redraws the forming tick every second. Replay plays 30 simulated seconds every 150 ms. Quote updates use the chart's incremental series API. Depth bars, breadth ticks, radar blips and the radar needle, rolling digits, price flashes and the depth ribbon animate only `transform` and `opacity`, so the compositor runs them without repainting the page. Radar's ranking slides reordered rows with a transform animation from [flip.ts](src/flip.ts) instead of animating layout in script. The galaxy renders on demand, CSS animates the ticker, and sparklines sample less frequently than the ledger. The other views download while the page is idle. All fonts are bundled.

## Reproduce the browser checks

With the production preview running on port 4173, use another shell. The scripts use Playwright Core with an installed Chromium and open the simulation with `?feed=sim`, so results don't depend on the network. Set `CHROME` to the executable path when it differs from `/usr/bin/chromium`. Set `URL` to test a different local server.

```sh
npm run check:flows
npm run check:ui
npm run check:upgrade
npm run check:next
npm run check:orbit
npm run check:studies
npm run check:prices
npm run check:flow
npm run check:crypto
npm run check:budget
npm run check:galaxy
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
| `check:prices` | Touch and right-click selection, tick-level adjustments, draft-only behavior, alert presets, replay locks and treemap count |
| `check:flow` | Volume profile, snapshot controls, tape boundaries, limit drafting, budget guards, fill reconciliation and receipt replay on desktop and phone |
| `check:crypto` | Fractional BTC, memecoin lists, ten-decimal PEPE quotes, limit drafts, receipts, replay, alerts, exits and overflow |
| `check:budget` | Pair aliases, watchlist filters, quote sizing, rejected shortcuts, market fill ceiling, limit reservation, cancellation and cross-view stars at four widths |
| `check:galaxy` | Planet count, return windows, peer navigation, tour progression, keyboard escape, narrow screens and the 2D fallback |
| `demo` | Records the walkthrough and main screenshots using Chromium, Bash and FFmpeg |

The unit tests need only Node and npm. Browser scripts save captures locally. The demo script also updates the recorded GIF and the main README screenshots.

The bundled orbital sunrise is generated offline. To regenerate it with Node and ImageMagick, run `node scripts/horizon.mjs`. The website uses a single local WebP texture and adjusts its hue for each theme.

The map uses public-domain [Natural Earth](https://www.naturalearthdata.com/) land polygons distributed by [world-atlas](https://github.com/topojson/world-atlas) under its [license](public/world-atlas-LICENSE.txt). The repository includes compact land data. Run `npm run map` to regenerate it. The browser does not call a map provider.

## Deploy

The production output is a static site. The [Pages workflow](.github/workflows/pages.yml) tests and builds every pull request, then publishes each push to `main` at [hatim-a.github.io/pulsar-terminal](https://hatim-a.github.io/pulsar-terminal/). Use the included [Vercel](vercel.json) or [Netlify](netlify.toml) configuration with the repository root as the site root, or serve `dist/` from any static HTTP server after `npm run build`. Relative asset paths support a subdirectory. No environment variables are needed for a normal deployment.

See [HANDOFF.md](HANDOFF.md) for design reviews, validation, limitations and the session model.

Token icons are bundled as local SVGs. The project uses [Web3icons](https://github.com/0xa3k5/web3icons) under the [MIT license](public/web3icons-LICENSE.txt) alongside seven custom badges. Names and marks identify simulated instruments and imply no affiliation.

TradingView Lightweight Charts™ © 2026 TradingView, Inc. Distributed under Apache License 2.0. [TradingView](https://www.tradingview.com/) · [Library license](https://github.com/tradingview/lightweight-charts/blob/master/LICENSE).
