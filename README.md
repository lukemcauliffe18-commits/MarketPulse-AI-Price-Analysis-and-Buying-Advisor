# MarketPulse AI — Real U.S. Consumer Price Intelligence

MarketPulse AI is a complete interactive **full-stack student project** for analyzing **published U.S. price data**. It has a catalog of **52 tracked series** across **14 shopping categories**, side-by-side comparisons, charts, historical prices, simple statistical projections, and actionable **BUY SOONER / WAIT IF FLEXIBLE / BUY AS NEEDED / HOLD / MONITOR** signals.

## How it works

- **Perception**: The user picks a category, series and 30/90/180-day horizon.
- **Action**: The Node server fetches the most recent available monthly observations from FRED's public CSV download, sourced predominantly from the U.S. Bureau of Labor Statistics (BLS). No API key is needed. A 10-minute server cache avoids repeated downloads.
- **Reasoning**: The engine computes monthly/year-over-year changes, a damped 12-month linear trend, volatility, and indicative uncertainty bounds.
- **Recommendation**: A buy/wait/hold signal is calculated from the projection, incorporating uncertainty and perishable-product caveats.

**Important:** Dollar-denominated prices represent **national city averages**, not specific stores, brands or live checkout quotes. CPI and PPI series represent **index points**, not dollars. Official observations are released monthly and can lag. There are no fabricated customer reviews or retailer offers. These estimates are educational statistical forecasts, not guaranteed price predictions.

## Run locally

1. Install Node.js 20 or later.
2. Open a terminal inside this project folder.
3. Run `npm start`.
4. Open `http://localhost:3000` in your browser.
5. To check the basic tests, run `npm test`.

Internet access is required when retrieving the official series. When FRED is unavailable or an individual series has been discontinued, that series shows an **unavailable** state instead of an invented value.

## Publish a working public site (Render)

This is a **Node server project**, not a one-file HTML site. **Do not use Netlify Drop** to host this ZIP directly; the browser needs the server to request source data.

1. Create a new GitHub repository and upload this project's files (the contents of the `marketpulse-ai-live` folder, not the enclosing ZIP).
2. In [Render](https://dashboard.render.com/), create **New → Web Service**, then connect your GitHub repository.
3. Runtime: **Node**, build command: `npm install`, start command: `npm start`. The included `render.yaml` provides those settings if using a Blueprint.
4. After deployment, open the `https://...onrender.com` URL and click **Refresh data**. Render free-tier availability and policies may change.
5. Check that the card list shows official observations with observation dates. The site cannot accurately display current prices if FRED access fails.

Endpoints: `/api/health`, `/api/categories`, `/api/catalog?days=90`, `/api/item/apu0000708111?days=90`.

## Verification

- Official FRED/BLS series links appear on each item analysis and comparison card.
- Source data is fetched when the website first loads or when Refresh is clicked; caches are marked server-side and expire after 10 minutes.
- A series that fails is *not* replaced with fake values.
- `npm test` exercises the statistics and parsing logic. End-to-end live provider connectivity must be checked on the public deployment.

## Files

`server.js` — Node HTTP routes and FRED fetcher; `catalog.js` — tracked series metadata; `analysis.js` — statistical engine; `public/` — finished frontend; `tests/` — automated tests.


## Buying advisor update

The dashboard includes a category-focused **What should you buy right now?** section with a budget comparison among **equal published units** (e.g. meat items priced per lb), the strongest qualifying BUY SOONER signal, and the strongest qualifying WAIT signal. If no forecast qualifies, the app explicitly says no strong signal rather than fabricating one. Its relative pick is not a store-specific deal or quality assessment. Forecast thresholds are heuristics and should not be represented as certain predictions.

## Dated forecast and buying advisor update

Each available indicator displays the **forecast target month ending date**, estimated level, **UP / DOWN / STABLE** direction, estimated percentage movement, and an item-specific explanation. The date is the end of the statistical target month; BLS monthly average prices do **not** claim to predict the checkout price on that particular day. The target month is calculated relative to the **latest published observation**, not today's date, so old observations are transparently identified.

The category advisor separates **best comparable price today**, **consider buying sooner** (projected increase), and **consider waiting** (projected decrease). Tentative timing suggestions are explicitly identified when they fail uncertainty thresholds; strong buying signals remain based on stricter evidence. There is no guarantee every category has both an upward and a downward candidate.

## Professor-feedback enhancement (December 2026)

- Expanded to **52 source-linked monthly indicators across 14 shopping categories**. Some of the new series are seasonally adjusted versus unadjusted variants of the same category, **not 52 distinct retail SKUs**. New categories include computers, travel/lodging, personal care, recreation and restaurant prices.
- **Every available series** gets a visible buy-sooner, wait-if-flexible or buy-as-needed **directional interpretation**, a target month-end date, expected direction and a plain-language reason. A tentative suggestion is not a strong statistical signal.
- The **category advisor** provides best budget choice (only among matching dollar units), a potential rising-price candidate and a potential falling-price candidate, plus an **all-items buying-advice table** with dates and explanations.
- Side-by-side comparisons provide an **explicit budget choice for matching dollar units**, a similarities section, a differences section, projected percentage moves, dates and sources. For indexes or mismatched units, the site explicitly refuses to call an index level a cheaper store price and instead discusses relative trends.
- No precise-day forecasts, individual retailer offers, review counts or model confidence guarantees are fabricated.

To update an existing live Render service, commit these files to the connected GitHub repository and verify the new commit deploys successfully.


## Added shopper decision tools (December 2026)

- **Top 5 opportunities**: ranks available dollar-price observations using a transparent relative-price/trend score, not retailer promotions.
- **How much could waiting save?**: quantity-based calculator comparing the latest published U.S. average against the statistical forecast for the selected month-end. Does not include tax or local prices.
- **Purchase timeline**: groups available items by the direction of model projections and links directly to per-item analysis.
- **More filters**: below recent average, stable forecast, best relative value, and most stable trends.
- **Comparison verdict**: retains the same-unit lower-average winner and projected-trend comparisons, plus similarities and differences.
- **No confidence score badges**: instead the site explains model uncertainty and the reason for each tentative or stronger timing indication.

All new views are calculated from the already retrieved official observations. They display no placeholder prices when a data source is unavailable.

## Clearer side-by-side comparison update

The comparison section now leads with three separate decisions: **Choose today**, **Buy sooner**, and **Wait until later**. A direct A/B metric table lists the latest published value, units, forecast amount, forecast target date, projected movement, observation month, and timing recommendation. It then summarizes similarities, differences, and the overall buying interpretation. When price units differ or a series is an index, the application deliberately avoids naming a cheaper checkout option. These are statistical indications and national averages, not store-specific offers.

## New: Shopping Studio and consumer decision tools (December 2026)

- **Shopping Studio** (`#shopping-studio`) is separate from the main dashboard. It combines a personal quantity-based shopping list, budget entry, estimated national-average cost, projected totals and item-by-item buying priorities. List entries and the budget are stored in the current browser's `localStorage` only.
- **Ask MarketPulse** (`#ask-marketpulse`) is a **rule-based** natural-language question interface using the already-retrieved official data. It is **not** a generative AI model and does not connect to a paid conversational API. It can respond to questions about product prices, same-unit cheapest options, upward/downward forecasts and the saved list.
- **Buying calendar** (`#buying-calendar`) groups latest forecast targets by month, with buy-sooner/wait/buy-as-needed filters. Its dates are projected **month ends**, not guaranteed day-level store prices.
- **Watchlist** lets visitors save and reopen favorite items. It stays on the current browser and does not send automatic alerts.
- **Value Breakdown** makes comparisons distinguish the cheapest comparable national price, the more favorable projected movement, and personal product suitability. Some indicators are indexes and cannot be used as checkout prices.
- Product cards include shortcuts to add price series to the shopping list or save any series to the watchlist.

These browser-only features are compatible with the existing Node/Render deployment. The server now also serves `/extras.js`. **Deploy the full extracted folder (including `public/extras.js` and the updated `server.js`) to the existing GitHub repository.** On Render, redeploy the latest commit and verify the new studio in a private browser window. No new API key or database is required.
