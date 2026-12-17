# Pulsar handoff

## Delivery

Terminal, Galaxy, Heatmap, Radar, Portfolio and Atlas run entirely in the browser. All twelve requested feature groups are implemented. The source includes a locked npm setup, tests, reproducible Chromium captures, a [recorded GIF](docs/demo.gif), [screenshots](README.md#screens) and deployment configs for Netlify and Vercel. The source lives on the public [Hatim-A/pulsar-terminal](https://github.com/Hatim-A/pulsar-terminal) repository on main. The hosted review build is owner-only. No private site credentials or account configuration belong in the public source.

## Version 5 interaction changes

- **Benchmarks.** Four synthetic baskets use fixed market-cap weights from the prior close. The universes are intentionally small. The broad basket covers all six sectors. The other three use sector subsets, with no attempt to reproduce real-world constituent lists. The ticker, chart and comparison share a cache keyed by simulation frame. Choose a benchmark in the tape or use C to compare the selected stock with the basket and one peer. The gap is a difference in percentage points. Day returns start at the prior close. Rolling windows start at their first visible quote.
- **Chart.** The ruler compares two candle closes and counts the volume in both endpoints. A candle in progress can still change. Event pins attach to relevant company, sector and market headlines. They show the five-minute price response, or only the observations available so far. Dense timeframes hide overlapping pins. Atlas lists all reports. The compact interval picker leaves room for comparison, indicators, chart type, export, reset and expand.
- **Price actions.** Right-click a level or choose the circled plus and tap. A price can be nudged by a cent, sent to the limit draft or used for a one-shot alert. The book and chart use the same draft path and preserve the quantity. The ticket now displays executable quotes, capacity, expected cost and quantity. Only the submit button or Shift + Enter places the order. In the bell dialog, a percentage preset sets a fixed dollar target using the current quote. The percentage distance updates as the price moves. A duplicate active target on the same symbol is blocked. Replay disables the price picker, alert creation and deletion.
- **Depth.** The expanded surface lets you inspect 16 levels on either side at five-second intervals over 30, 60 or 120 seconds. Selecting a point holds its time window while the exchange runs. Clearing the selection resumes updates. Narrow screens use the level readout and snapshot controls in place of the full bid and ask ladder. A selection in this historical view cannot place or draft an order.
- **Market views.** Sector travel and returning to the whole galaxy are separate from stock selection. Procedural shader terrain, clouds and rim lighting make the planets distinct. Size encodes market cap and tint encodes direction. The market-cap heatmap splits space recursively using actual capitalization fractions, adapting to the panel aspect ratio. Larger tiles gain a trace, logo or value label. The smallest tiles retain a symbol and an accessible description. Radar and Portfolio load on demand alongside Atlas and the WebGL renderer.
- **Validation artifacts.** The [gallery](README.md#screens) includes chart actions, comparison, measurement, the expanded order book, an alert and the market-cap layout. Reproduce the walkthrough with `npm run demo`. Run the full browser suites in the [README](README.md#reproduce-the-browser-checks) for the remaining views.

## Workspace redesign

- **Identity and navigation.** The new four-point orbital mark, Geist and Geist Mono carry across six views. I generated the horizon offline with seeded noise and atmospheric shading to keep the equity artwork inexpensive on phones. Switching themes or entering crash mode changes the color treatment. Desktop navigation moved to the left edge to separate views from trading actions. The phone layout keeps navigation along the top.
- **Focus.** F or the Focus button hides the watchlist and galaxy on desktop. It gives the chart the remaining space and preserves the saved arrangement when toggled back. Layout editing exits Focus. Sorting, Focus and equity masking are temporary. Masking hides only the equity and P&L totals on the card and footer. The percentage, trading ticket, positions, reports and account dialog still expose financial information.
- **Order sizes.** Percentages prepare an order without submitting it. Integer cents and whole shares are used throughout. Cash and shares committed to resting orders are excluded. Market estimates sweep the opposing levels. Limit buys budget at the entered price even when a better fill is possible. Every preset respects the 10,000-share cap. An unavailable size is disabled. The broker rechecks at submission, so a price increase can invalidate a Max buy.
- **Exports and motion.** The chart camera exports the current trading surface as a simulated PNG, including visible indicators and trading annotations. The chart camera is available on narrow screens. The PNG contains the chart canvas and omits temporary DOM controls such as the ruler and event popovers. The watchlist animates rank and selection changes. The preview tracks the selected stock, and opening it flies to that symbol. Opening Galaxy from the rail still shows all sectors. The breadth strip links to Radar. Gallery images use lossless WebP to keep the downloadable project within hosting limits.

## Earlier features

- **Linked exits.** Existing long positions support paired sell orders. One reservation covers a stop-market exit and a take-profit limit. The stop triggers on the simulated last price at or below its level, then sweeps available bids. The target requires executable liquidity at or above its limit. A fill or cancellation removes the entire pair. Closing profit uses weighted basis. The preview compares the requested levels with the current price and excludes slippage. The default distances of 0.5% and 1% are demo settings.
- **Chart.** Trade arrows use the candle containing the fill. Average cost and working levels follow the selected symbol and historical account. The annotations can fall outside a manually zoomed price range. The Indicators menu toggles the entire layer.
- **Atlas.** The globe is an orthographic projection of a spherical point cloud rendered on Canvas. Geographical data is bundled in a lazy chunk. It redraws for flight, resize, news, zoom, theme changes and drag. The arc shows the fictional news route to New York. The wire labels the model shock separately from the observed move. The reaction is the equal-weight return from the pre-event tick through at most five minutes. Every sample is bounded by the current replay time. Geographic markers can overlap at continental scale. The wire and report arrows remain available for precise selection.
- **Journal and phones.** Portfolio exports a local CSV for the current snapshot with one row per completed or outstanding order. Filled and canceled rows show their final event time. Open orders use placement time. Cash and trade values are in simulated USD. On mobile, the terminal exposes panel shortcuts after scrolling. All preferences and transactions stay in the browser.

## Interface upgrades

- **Terminal.** Added an orbital startup sequence, sliding navigation indicator, animated price digits, a day-range marker, candle update beacon and order feedback. The depth curve can populate a limit ticket. Selecting a point never submits a trade.
- **Radar.** A sweep advances 30 degrees per five-second exchange tick. Each sector has a fixed 60-degree wedge. Each node has a stable angle, market-cap sizing and a radius scaled to the largest absolute change in the chosen window. Sector averages are equally weighted. The breadth strip counts stocks in the selected sector or the full universe. Daily returns use the previous close. Short windows use it until enough intraday ticks exist.
- **Portfolio.** Allocation follows marked positions and cash, including cash reserved by open orders. Buying power excludes reservations. The sampled equity curve looks up only the account state available at each observation. Total P&L is measured from the starting balance. The interval change is measured from its first mark. Amounts and percentages update on replay.
- **Navigation.** Keys 4 and 5 open Radar and Portfolio. The galaxy moves its background with the camera and highlights the destination. Heatmap windows recalculate tile colors, ranks and traces. The replay overview shows the paused session for the terminal symbol. Desktop news markers jump directly to events. The small-screen scrubber omits the markers to keep touch controls usable.

## Decisions and boundaries

- **Identity.** Pulsar uses a tilted orbital star, graphite panels, a violet primary accent, mint bids and coral asks. The galaxy thumbnail doubles as navigation. Ticker movement communicates updates. Camera travel communicates focus. The crash changes the color system without a strobe.
- **Market.** Seed 152 drives a fixed fictional September 16, 2025 session. The app opens at 13:34 ET with observations since 09:30 and runs until 15:59:55. Times are displayed as exchange wall time. Reload restarts the same day. The four headline indices are synthetic weighted baskets drawn from the demo universe. No historical data was imported.
- **Price process.** Drift, a common factor, sector factors and per-stock noise drive returns. Timed news adds signed shocks to individual names, whole sectors or the market. Market crash injects an immediate beta-sensitive fall and about 30 subsequent ticks of stressed trading. Repeating it compounds losses. The simulation has no real-world forecasting value.
- **Account.** Starting cash is $100,000. The demo executes three seeded buys before opening the screen, so the watchlist and P&L have context. Sell orders are limited to shares owned. Market and limit requests accept 1–10,000 whole shares. The 16-level ladder uses a two-cent inside spread. Full fills sweep eligible levels and can improve on a limit. An unfilled limit reserves buying power or shares. Each request sees an independent snapshot, so competing orders do not deplete a shared queue.
- **Accounting.** Prices, trade values, cash and total cost basis are integer cents. Selling allocates a rounded fraction of weighted basis. The final exit removes any residual cents. Equity equals cash plus marked holdings. Total P&L equals realized plus unrealized gains. There are no fees, partial fills, shorts, margin, taxes or order-routing integrations.
- **Replay.** Live advancement pauses. The nearest preceding transaction snapshot restores account state, including resting and canceled orders. Replay cannot place trades or fire alerts. Exit returns to the latest live observation. Notification activity and user preferences are session controls and do not rewind.
- **Persistence.** One saved desktop arrangement, the watchlist and theme live in browser storage. The intro runs once per tab session. Paper trades, alerts, drawings, camera position and sound are ephemeral. Reloading the page resets the account. An intentionally shared computer retains saved presentation preferences.
- **Panels.** The desktop editor uses three resizable columns with two slots each. Drop panels onto one another or click two slots to swap. At widths below 960 pixels the app switches to a stacked layout in trading priority order. Layout editing is desktop-only. Phone tables prioritize actionable columns. Account totals are accessible through Equity.
- **Graphics.** The galaxy uses perspective projection, a procedural dust field and demand-driven WebGL rendering. WebGL2-unavailable browsers get the same selectable nodes and a 2D focus transition. The order book projects a time-price-size mesh onto a canvas with adjustable yaw. Sector heatmap groups use equal section sizes. The return ranking emphasizes the first three results. The market-cap view uses a proportional treemap. The 60 fps target is a design goal. Sustained hardware frame rates have not been certified.

## Review log

The three rounds below each covered 44 screenshots, including the main views, overlays, themes, layout and replay states. The first sweep used Vite development mode. Loading the 3D dependency triggered optimization and a reload, so the interrupted captures were rerun. Later sweeps used the production preview. The contact sheets preserve the review evidence. Recreate full-size captures with `npm run check:ui`.

| Pass | Critique and changes | Contact sheets |
| --- | --- | --- |
| 1 | Candle peaks collided with the legend on short displays. Long names clipped and an unbalanced heatmap gave one stock an entire row. The phone WebGL canvas and labels had different heights. Increased plot clearance, shortened names, rebalanced tile spans and fixed the canvas bounds. Chose a seed that makes price swings easy to read at startup. | [Desktop](docs/reviews/round1-desktop.jpg) · [Mobile](docs/reviews/round1-mobile.jpg) |
| 2 | Flat heatmap cells lacked context, the daily VWAP sat far from the latest candles and depth bars used a fixed denominator. Added price traces, made EMA 9 and SMA 20 the initial pair, kept VWAP selectable, and normalized book bars against visible liquidity. Prioritized fill prices and dollar P&L on phones. | [Desktop](docs/reviews/round2-desktop.jpg) · [Mobile](docs/reviews/round2-mobile.jpg) |
| 3 | Trend drawing lacked preview feedback and quick second clicks could get lost. Short layouts and narrow headers needed more space. Added a pointer layer with a live guide, tightened small controls, kept the selected heatmap detail reachable, separated the 3D bundles, and suppressed flashes during replay. | [Desktop](docs/reviews/round3-desktop.jpg) · [Mobile](docs/reviews/round3-mobile.jpg) |

### Follow-up reviews

| Pass | Finding and change |
| --- | --- |
| 4 | A full-height digit roll could temporarily hide cents. Limited the movement to 12% of the digit height. The 320-pixel Radar test also found a quote label intercepting taps on nearby stocks. Moved the label away from the center on desktop and kept just the central readout on phones. |
| 5 | The equity chart lacked a dollar scale. Added a left axis where there is room and retained pointer inspection at phone widths. Rechecked tapping a neighboring stock, switching to the order ticket and replaying an all-cash account. |
| 6 | Reviewed all views and overlays with the new navigation. Restored charts in medium-width watchlists, wrapped long shortcut labels, and made Rising and Falling filter out stocks moving in the opposite direction. See the [desktop and mobile review](docs/reviews/upgrade.jpg). |

### Trading and navigation review

| Pass | Finding and change |
| --- | --- |
| 7 | A dialog icon rule reduced the price preview to a tiny square. Gave the preview an explicit area, added a browser assertion and checked the risk and reward labels against the selected share count. |
| 8 | Single-name reports left unused space in the stock panel. Added the pre-release price, volume, range and current position within that range. Kept model shocks separate from measured returns. |
| 9 | On small screens, returning from the news wire or bottom panels took too much scrolling. Added report stepping, automatic recentering on the selected story and a compact panel navigator. |

### Workspace review

| Pass | Finding and change |
| --- | --- |
| 10 | The account and navigation were difficult to locate among equally bright panels. Added the rail, orbital card, coordinated themes and a market breadth strip. On phones the new card initially sat below the watchlist. Moved it above the chart. |
| 11 | The daily range read as a panel divider. Placed it between the low and high, softened the chart fill and added export and Focus controls. Added budget presets and adjusted order entry for short screens. |
| 12 | A short laptop display clipped the final visible row. Measured the watch area to fit whole rows and added a sort cycle. Linked the selected stock to a moving galaxy target. The palette could focus its close button. It now focuses the search input, covered by a keyboard-only test. |

### Chart and interaction review

| Round | Finding and change |
| --- | --- |
| 13 | The chart gave little relative context and required switching panels to find an event. Added clickable benchmarks, a normalized comparison, close-to-close measurement and news pins. The order ticket now shows both executable prices. |
| 14 | The first small-screen pass squeezed key tools out of view. Replaced six interval buttons with a picker on narrow charts and restored the export control. A 320-pixel test exposed a rejected second tap in the chart margin. The ruler now snaps edge taps to the first or last available bar. |
| 15 | A chart level needed a direct route into a ticket or alert. Added a cent-adjustable picker and an alert preview. The 1024-pixel screenshot exposed a collision with news targets, so right-click works through the pin. A depth inspection expired as the exchange advanced, so pinning now holds the window and the header follows the inspected quote. |

## Verification

- Twenty-seven Vitest tests passed. Coverage includes deterministic regeneration, price aggregation, sector co-movement, multiple depth levels, budget presets, fractional-share rounding, limit price improvement, cash and share reservations, cancellation, bad inputs, weighted cost allocation, gain/loss reconciliation, a repeated transaction sequence, historical equity boundaries, chart sampling, rolling returns, linked exits, gap fills, journal accounting, event window boundaries, synthetic weights, comparison cutoffs, two-way measurements and disjoint area-proportional treemaps at three aspect ratios.
- TypeScript strict checks and the production Vite build passed. The browser requests the Three.js renderer only when Galaxy opens. The production entry script was about 160 kB compressed.
- Chromium flows passed for a market buy, limit placement and cancellation, history, command search, a keyboard sale, time travel through the portfolio, rapid trend drawing, indicator toggles, drag/resize/save/reload, a price alert, the crash button, news jumps, windowed heatmap rankings, sector filters, depth-to-ticket selection, portfolio allocation, linked exits, news replay and CSV downloads.
- The workspace checks also verified both watchlist rankings, flying to a selected stock, Focus mode, a simulated PNG download, market and limit ticket sizing, equity masking, the breadth link and theme switching.
- The version 5 screenshot pass produced 44 desktop and mobile captures. The first run timed out during a ranking transition while two software-rendered browser suites were competing for CPU. A full rerun succeeded. The intro capture uses a controlled clock so it can reliably record the short animation and test the skip key.
- Two additional Chromium suites captured 52 interaction states across 320, 390, 960, 1024 and 1440 pixels. They cover ask and bid consistency, peer selection, normalized readouts, measurement, news replay, depth snapshots across live updates, sector flights, right-click and touch price selection, cent steps, draft-only behavior, percentage presets, duplicate alerts and replay locks.
- The reduced-motion sweep checked page width and ticket overflow at 320, 375, 768, 960, 1024, 1280 and 1920 pixels. The capture sweeps also covered 390×844, 1280×720, 1366×768 and 1440×920. These are emulated viewports. Physical iOS and Android devices, Safari and Firefox have not been separately verified.
- The animated demo was decoded and visually spot-checked. It is a 960×614 GIF with 289 frames over 28.9 seconds.

## Remaining work and known issues

The app is ready for a private demo. A public demo URL would require a separate publishing decision. The GitHub repository includes the walkthrough and gallery for visitors without review-site access. Before a public showcase, check the target device's GPU and browser, especially WebGL context recovery. Narrow custom panel arrangements can require internal scrolling. Very small market-cap tiles omit percentage labels. Select a tile for its details. Chart annotations outside a manually zoomed scale remain offscreen. A session ends at the close and requires a reload to restart. Broker connectivity and live data are deliberately outside the scope of this project.

The hosted review build can optionally expose links in Settings by building with `VITE_DOWNLOADS=1` and placing `pulsar.zip` and `demo.gif` alongside `dist/index.html`. This packaging option is disabled for normal builds. Never include tokens or private configuration in a client-side bundle.
