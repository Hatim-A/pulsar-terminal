# Pulsar handoff · Crypto edition

## What shipped

Pulsar is a client-side paper trading terminal for 37 crypto/USDT pairs. DOGE is the opening market. By default, prices and the order book of the pair on screen come from Binance's public market data, read directly by the browser. The simulation takes over when Binance can't be reached, and visitors can also choose it in Settings. Orders, P&L, baskets and capitalization figures are paper values, and simulated news is fictional. No secret, login, API key, wallet extension or real-money path is required. Orders never reach an exchange.

The [README](README.md) contains setup, keyboard shortcuts, the architecture, the [37.9-second walkthrough](docs/demo.gif), 40 screenshots and instructions for the browser suites. The application builds as a static site with Vite. The [Pages workflow](.github/workflows/pages.yml) tests every pull request and publishes `main` to the [live demo](https://hatim-a.github.io/pulsar-terminal/). Keep the existing [Netlify](netlify.toml) and [Vercel](vercel.json) settings for automatic builds.

| View | Delivered |
| --- | --- |
| Terminal | First-load intro, scrolling ticker, four synthetic baskets, editable watchlist, a ten-token Memes tab, chart, indicators, drawings, measurement, price actions, event pins, comparison, chart export, animated order book, depth history, paper ticket, positions and history |
| Galaxy | Six sector clusters, local coin artwork, custom shader terrain, tilted rings, a procedural accretion disk, return windows, clickable peers, six-stop tour, trade handoff and selectable fallback map |
| Heatmap | Sector, market-cap and return layouts with animated changes, 5m, 30m and UTC day returns, traces and trade handoff |
| Radar | Market breadth, ranked gainers and losers, sector filters, price history and instrument selection |
| Portfolio | Paper equity and P&L, asset allocation, realized and open returns, position details, trade ledger and CSV export |
| Atlas | Draggable globe, fictional reporting locations, event filters, price response and replay |
| Flow | Liquidity by time and price, volume profile, time and sales, imbalance, volume delta, pinned snapshots and replay from receipts |

The command palette, shortcuts, settings, sound, three themes, alerts, market crash and replay operate across the workspace. The desktop layout editor supports panel swaps, resized rows and columns and one saved arrangement. Mobile uses a stacked layout with jump controls.

## Latest changes

- **Live market data.** [feed.ts](src/feed.ts) loads one-minute candles for the last four to five hours, Binance's price increments and the UTC day's statistics, then rebuilds five-second observations. [live.ts](src/live.ts) streams one-second candles for every pair and a 20-level book for the selected pair over one WebSocket. The clock closes a tick every five seconds and refreshes the forming one every second. A silent stream turns the badge to Delayed after ten seconds and reconnects after thirty, with backoff. Ticks missed while a background tab slept are rebuilt from the prices received. Unlisted pairs leave the session. Any failure at startup falls back to the simulation with the reason in a notice and in Settings. `?feed=sim` or `?feed=live` picks a source for one visit.
- **Live news** comes from [detect.ts](src/detect.ts): large coin moves over five minutes, sector and market moves over fifteen, with cooldowns and at most one report every five minutes. Atlas pins them to the trading session under way. The crash button and command are simulation-only.
- **Smoothness.** Per-tick animations now use only `transform` and `opacity`: depth bars, breadth ticks, the bid share, the day range marker, radar blips, sector bars, P&L meters, rolling digits and price flashes. The depth ribbon crossfades instead of morphing its path in script. The chart updates the forming bar in place. Lazy views download when the page is idle and render without a loading flash. At four times CPU throttling in live mode, Terminal long tasks fell from 1,028 ms to about 800 ms per eight seconds and Radar's from 882 ms to about 300 ms.
- [Markets](docs/images/markets.webp) accepts pair names, token names and cashtags. Search gives an exact ticker priority over commands and keeps the input in place when the result list shrinks. A shared star updates the watchlist in Markets, Galaxy and Heatmap.
- [Order entry](docs/images/budget.webp) has a token or USDT switch on buys. A budget is a ceiling in micro-USDT. The ticket recalculates at submission, walks the current asks for a market order and sizes a limit order at its full limit price. Decimal parsing rejects off-step values even if a floating-point conversion would have rounded them onto a valid tick.
- Changing coins resets the budget and draft size. Reselecting the same coin preserves the entered limit. Switching to a sell converts the current estimate to tokens and drops the cap. Keyboard submission checks the same limits and locks as the ticket.
- Day returns now reset at 00:00 UTC against the previous close. Daily ranges, volume and VWAP start fresh while the wallet, resting orders and history carry over. Short return windows in early replay start at the first available quote. The CSV includes a UTC date and time on every order.

## Decisions

- **Quote currency** is USDT. The dollar sign is a compact display convention. The clock is continuous UTC. A live session starts its tape on the whole hour four to five hours back and follows real time. A simulated session opens at 04:04 UTC on 14 November 2026 with more than four hours of generated history and advances five seconds every 1.6 seconds while active.
- **Live source** is Binance's market-data hosts, `data-api.binance.vision` and `data-stream.binance.vision`. They need no key and allow browser requests. Binance blocks some regions, including the United States, and those visitors get the simulation. Each live pair adopts Binance's price tick, and the lot follows from it so a tick times a lot stays one micro-USDT. The day's open is Binance's UTC open, and trading before the tape began feeds the day's high, low and volume.
- **Live fills** use Binance's book for the pair on screen. Other pairs and Flow's history use the deterministic model book around the real last price, because the public stream has no book history. The starter positions are bought inside the loaded history at real prices.
- **Market model** uses seed 152, shared market and sector moves, per-token volatility, a decaying drift and fictional catalysts. The wire repeats on a 4,560-observation cycle. A crash adds an immediate shock and a short period of elevated volatility. Clearing the warning colors keeps all price and account changes.
- **Asset grouping** assigns each token to one sector so each has one position on the map. WIF, BONK, POPCAT and PENGU appear in the Solana cluster and in the broader Memes watchlist. The MEME basket tracks the six tokens in the Memecoins cluster. Compare defaults to a sector basket where available and otherwise TOTAL.
- **Paper wallet** starts at 100,000 USDT. Three generated purchases establish 0.075 BTC, 40 SOL and 40,000 DOGE before the first live observation. Replay can step back before any of these purchases.
- **Precision** is pair-specific. The [market model](src/market.ts) holds prices in ticks and quantities in lots. Each tick times one lot is one micro-USDT. The [broker](src/broker.ts) uses integer cash and a BigInt intermediate when splitting cost basis. It allocates the rounded basis to a sale and keeps the remainder on the position. The journal exports quantities in tokens and account values to six decimal places.
- **Matching** walks the opposite side of the 16-level synthetic book. Market orders need enough volume to fill entirely. Limits wait for a full fill at the requested price or better. Linked exits reserve inventory once. A triggered stop takes precedence, stays triggered if liquidity is insufficient and may fill below the trigger. Pending orders can be canceled.
- **Receipt example** in the [BTC execution capture](docs/images/receipt.webp) shows a 0.7 BTC purchase through eight levels. At the best ask of 96,066.5 USDT, this would have cost 67,246.55 USDT. The actual simulated cost rounds to 67,259.21 USDT. The extra 12.66 USDT reflects the depth of the book.
- **Replay** pauses live advancement, restores the preceding account snapshot and prevents new orders and alert triggers. It plays 30 simulated seconds every 150 milliseconds. Preferences and notification activity stay outside the replay timeline.
- **Galaxy** compresses the range of market caps logarithmically. The heatmap's market-cap layout uses proportional area. Camera motion follows coin selection, return color follows the chosen window and a user-started tour snapshots the six largest absolute moves. The first six stops stay fixed even if rankings change. Escape or manual navigation stops the tour. No order is submitted by visiting a token.
- **Rendering** uses demand-driven React Three Fiber, static seeded sky artwork, lazy scene loading and incremental chart updates. The dense chart is the primary interaction surface. Reduced-motion mode removes continuous ticker movement, price flashes and animated camera interpolation. Sound starts off.
- **Persistence** keeps the theme, crypto watchlist, saved panel layout and market data choice in local storage. The intro runs once per tab session. The old watchlist key is ignored. Trades, alerts, drawings, crash state, sound and tour progress reset on reload.

## Visual reviews

| Pass | Finding and change |
| --- | --- |
| [1 · Pair migration](docs/reviews/crypto-01.jpg) | Full precision pushed PEPE's session range past the chart edge. The ticket squeezed its two prices into one row. Added adaptive quote layouts and stacked micro-price buttons. Fixed the seventh Solana tile and added a dedicated Memes list. |
| [2 · Readability and navigation](docs/reviews/crypto-02.jpg) | Market caps made small nodes hard to identify. Reworked their radius, added icons, separated the major-coin orbits and adjusted contrast on dark marks. The original bright central glow became a dark core and a layered luminous disk. Added a guided flight and live return comparisons. |
| [3 · Focus and execution](docs/reviews/crypto-03.jpg) | Neighboring planets competed with the selected one. Dimmed the periphery, added return traces and peer shortcuts and used a compact phone selector. Reflowed long spread and quantity fields on compact laptops. Reduced receipt row height for long fills and kept PEPE tape prices on a single line. |

The follow-up review covered three more passes.

1. Checked token quantities and USDT caps in desktop and stacked tickets. Concentrated the unit switch above the amount field to preserve space for the book.
2. The [390 px palette comparison](docs/reviews/command-390.jpg) shows how shared sizing rules squeezed the coin badges and miniature charts. Each sparkline now has its own SVG gradient, so different time windows can show opposite trends on the same token. The input stays in place as the number of results changes.
3. The [320 px limit ticket comparison](docs/reviews/ticket-320.jpg) shows how the bottom navigation covered the order button after a new price field appeared. The panel now centers when editing would obscure it and enough space is available. Phone notifications moved to the top and can be dismissed. The fill timer pauses while View fill is focused or hovered. The Flow check holds keyboard focus beyond the normal timeout before opening a receipt. The browser test checks icon dimensions, notification placement and whether a tap reaches the order button.

## Verification

- The production TypeScript and Vite build passed. All 57 Vitest tests passed across thirteen files. They cover matching, reservations, stops, allocation of the cost basis, P&L reconciliation, replay cutoffs, indicator math, sector behavior, per-pair units, price precision, comparison defaults, USDT ceilings across all 37 assets, pair aliases and UTC rollover. For live data they cover rebuilding candles, adopting exchange increments, move detection, session labels, quote and book handling, pair switching, rebuilding missed ticks, stale and silent streams, reconnect backoff and REST error mapping.
- A mocked Binance in Chromium checked the live path end to end: startup in under a second, a book within 200 ms of a pair change, a market fill against it, a region block falling back to the simulation with its notice, detected moves reaching Atlas and a silent stream reconnecting.
- Chromium ran the browser checks listed in the README against the simulation with `?feed=sim`, so their prices stay deterministic. Desktop and phone checks covered all seven views, keyboard trading, mobile navigation, alerts, layouts, portfolio history, chart tools, depth, crash, linked exits, journal export and replay.
- The crypto and budget checks exercised 320, 390, 960 and 1440 pixel widths. They reject an off-step BTC order and cover a 0.001 BTC buy, a 50,000,000 PEPE purchase and a ten-decimal limit draft. They also check a 100 USDT market buy against its fill receipt and a 125 USDT limit for 12,500,000 PEPE. The layout checks span 320 to 1920 pixels.
- The galaxy suite captured eight states each with WebGL and with WebGL disabled, including peer changes, tour progression in 3D, reset, the Memecoins cluster and phone close-ups. The 2D path retains the map, controls and trade action.

## Remaining work and known limits

- Live mode was built against a recorded-format mock of Binance's REST and stream APIs, then checked against the real hosts as described under Verification. Binance can change symbols, limits or regional access. A failure at startup falls back to the simulation, and a later outage shows Reconnecting.
- A live tab keeps every five-second tick since it opened, about 17,000 a day. Sessions of many days would need bounded storage, as noted for replay below.
- Confirm animation pacing, sustained frame rate, battery use and touch ergonomics on physical phones, Safari and integrated GPUs. The visual checks used Chromium with software graphics and emulated screen sizes. A sustained 60 fps has not been verified.
- The simulation is designed for a portfolio session. Memory grows with the retained replay history. An extended multi-day session would benefit from bounded replay storage and more date labels on the timeline.
- The synthetic book has no queue position, partial execution, market impact, fees, leverage or funding. Orders at the same tick can reuse displayed liquidity. The per-order cap is 20 million internal lots. Quantities and prices follow the simulator's own increments.
- On very narrow screens, some secondary statistics and step controls are hidden. Large journals and deep receipts scroll. Small tokens in the proportional treemap have limited label space. Sector and return layouts give them larger targets.
- The hosted demo includes a source ZIP and a GIF in Settings. For another host, a normal build omits those links. Set `VITE_DOWNLOADS=1` at build time only when also serving `pulsar.zip` and `demo.gif` from the output root.
