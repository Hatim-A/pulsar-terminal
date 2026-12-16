# Pulsar handoff

## Delivery

The terminal, Galaxy and Heatmap run entirely in the browser. All twelve requested feature groups are implemented. The source includes a locked npm setup, tests, reproducible Chromium captures, a [recorded GIF](docs/demo.gif), [screenshots](README.md#screens) and deployment configs for Netlify and Vercel. No public deployment or remote repository was created.

## Decisions and boundaries

- **Identity.** Pulsar uses a tilted orbital star, graphite panels, a violet primary accent, mint bids and coral asks. The galaxy thumbnail doubles as navigation. Ticker movement communicates updates. Camera travel communicates focus. The crash changes the color system without a strobe.
- **Market.** Seed 152 drives a fixed fictional September 16, 2025 session. The app opens at 13:34 ET with observations since 09:30 and runs until 15:59:55. Times are displayed as exchange wall time. Reload restarts the same day. The four headline indices are synthetic weighted baskets drawn from the demo universe. No historical data was imported.
- **Price process.** Drift, a common factor, sector factors and per-stock noise drive returns. Timed news adds signed shocks to individual names, whole sectors or the market. Market crash injects an immediate beta-sensitive fall and about 30 subsequent ticks of stressed trading. Repeating it compounds losses. The simulation has no real-world forecasting value.
- **Account.** Starting cash is $100,000. The demo executes three seeded buys before opening the screen, so the watchlist and P&L have context. Sell orders are limited to shares owned. Market and limit requests accept 1–10,000 whole shares. The 16-level ladder uses a two-cent inside spread. Full fills sweep eligible levels and can improve on a limit. An unfilled limit reserves buying power or shares. Each request sees an independent snapshot, so competing orders do not deplete a shared queue.
- **Accounting.** Prices, trade values, cash and total cost basis are integer cents. Selling allocates a rounded fraction of weighted basis. The final exit removes any residual cents. Equity equals cash plus marked holdings. Total P&L equals realized plus unrealized gains. There are no fees, partial fills, shorts, margin, taxes or order-routing integrations.
- **Replay.** Live advancement pauses. The nearest preceding transaction snapshot restores account state, including resting and canceled orders. Replay cannot place trades or fire alerts. Exit returns to the latest live observation. Notification activity and user preferences are session controls and do not rewind.
- **Persistence.** One saved desktop arrangement, the watchlist and theme live in browser storage. The intro runs once per tab session. Paper trades, alerts, drawings, camera position and sound are ephemeral. Reloading the page resets the account. An intentionally shared computer retains saved presentation preferences.
- **Panels.** The desktop editor uses three resizable columns with two slots each. Drop panels onto one another or click two slots to swap. At widths below 960 pixels the app switches to a stacked layout in trading priority order. Layout editing is desktop-only. Phone tables prioritize actionable columns. Account totals are accessible through Equity.
- **Graphics.** The galaxy uses perspective projection, a procedural dust field and demand-driven WebGL rendering. WebGL2-unavailable browsers get the same selectable nodes and a 2D focus transition. The order book projects a time-price-size mesh onto a canvas with adjustable yaw. Sector heatmap groups use equal section sizes. Ranked layouts emphasize the first three results. The 60 fps target is a design goal. Sustained hardware frame rates have not been certified.

## Review log

The three rounds below each covered 44 screenshots, including the main views, overlays, themes, layout and replay states. The first sweep used Vite development mode. Loading the 3D dependency triggered optimization and a reload, so the interrupted captures were rerun. Later sweeps used the production preview. The contact sheets preserve the review evidence. Recreate full-size captures with `npm run check:ui`.

| Pass | Critique and changes | Contact sheets |
| --- | --- | --- |
| 1 | Candle peaks collided with the legend on short displays. Long names clipped and an unbalanced heatmap gave one stock an entire row. The phone WebGL canvas and labels had different heights. Increased plot clearance, shortened names, rebalanced tile spans and fixed the canvas bounds. Chose a seed that makes price swings easy to read at startup. | [Desktop](docs/reviews/round1-desktop.jpg) · [Mobile](docs/reviews/round1-mobile.jpg) |
| 2 | Flat heatmap cells lacked context, the daily VWAP sat far from the latest candles and depth bars used a fixed denominator. Added price traces, made EMA 9 and SMA 20 the initial pair, kept VWAP selectable, and normalized book bars against visible liquidity. Prioritized fill prices and dollar P&L on phones. | [Desktop](docs/reviews/round2-desktop.jpg) · [Mobile](docs/reviews/round2-mobile.jpg) |
| 3 | Trend drawing lacked preview feedback and quick second clicks could get lost. Short layouts and narrow headers needed more space. Added a pointer layer with a live guide, tightened small controls, kept the selected heatmap detail reachable, separated the 3D bundles, and suppressed flashes during replay. | [Desktop](docs/reviews/round3-desktop.jpg) · [Mobile](docs/reviews/round3-mobile.jpg) |

## Verification

- Nine Vitest tests passed. Coverage includes deterministic regeneration, price aggregation, sector co-movement, multiple depth levels, limit price improvement, cash and share reservations, cancellation, bad inputs, weighted cost allocation, gain/loss reconciliation and a repeated transaction sequence.
- TypeScript strict checks and the production Vite build passed. The initial bundle does not preload the Three.js renderer.
- Chromium flows passed for a market buy, limit placement and cancellation, history, command search, a keyboard sale, time travel through the portfolio, rapid trend drawing, indicator toggles, drag/resize/save/reload, a price alert and the crash button.
- The reduced-motion sweep checked page width and ticket overflow at 320, 375, 768, 960, 1024, 1280 and 1920 pixels. The capture sweeps also covered 390×844, 1280×720, 1366×768 and 1440×920. These are emulated viewports. Physical iOS and Android devices, Safari and Firefox have not been separately verified.
- The animated demo was decoded and visually spot-checked. It is a 960×614 GIF with 132 frames over 13.2 seconds.

## Remaining work and known issues

The app is ready for a private demo. A public portfolio URL still requires a host and publication decision. Before a public showcase, check the target device's GPU and browser, especially WebGL context recovery. Narrow custom panel arrangements can require internal scrolling. A session ends at the close and requires a reload to restart. Broker connectivity and live data are deliberately outside the scope of this project.

The hosted review build can optionally expose links in Settings by building with `VITE_DOWNLOADS=1` and placing `pulsar.zip` and `demo.gif` alongside `dist/index.html`. This packaging option is disabled for normal builds. Never include tokens or private configuration in a client-side bundle.
