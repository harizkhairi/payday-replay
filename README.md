# Payday Replay

[Open the live application](https://payday-replay.victoriousrose7.chatgpt.site/) · Long Tail 2026

For a team that holds SOL but pays bills in dollars, a rising or falling chart does not answer the operational question. Could the reserve cover a specific bill by the deadline?

## Replay a bill

The default 75 SOL reserve, $4,800 bill and seven-day horizon produce 28 overlapping scenarios. Immediate sale covered 25, equal daily slices 22 and due-date sale 18 on the bundled history. Choose **Inspect worst gap** and audit each sale. Increase the reserve to 5,000 SOL to see size checks hold questionable fills. Edit costs, change the horizon or export all rows to CSV.

## Stress a future sale

Set the price drop to 25%. The first sale keeps its actual price. Every fill from hour 24 through the deadline uses 75% of the observed CoinGecko and Orca prices. USD turnover and the assumed costs stay fixed. The size check uses the stressed gross proceeds. Choose Historical to remove the scenario. Exports retain both the observed and hypothetical prices. The worst gap calculation excludes held windows. This is a sensitivity test, with no forecast or trade execution.

## How CoinGecko API is used

For each fill, SOL size times CoinGecko’s USD price gives the cross-market benchmark. It is also the reference for the 100 bp consistency check. The tool attributes the difference between that benchmark and net proceeds to venue gap and assumed transaction costs.

## How Solana is used

We mark every simulated sale at the actual Orca SOL/USDC pool close in USD. Gross = size × close. Net = gross × (1 − fee bp / 10,000) × (1 − slippage bp / 10,000) − fixed USD per sale. The policy holds the whole window if a fill exceeds 1% of that hour’s USD volume, differs by over 100 bp from the benchmark, or returns nonpositive net cash. Held windows count as uncovered.

All schedules sell the same total quantity. Daily clips begin at the start and end one day before the deadline. Immediate and deadline policies each sell once. The sample advances by 24 hours per window. Windows overlap. Counts are historical, not probabilities. A last trade is not a guaranteed execution price. The volume screen is an explicit assumption, not a market depth model. No yield, taxes, live execution or USDC redemption adjustment is modelled. Educational simulation only.

## Run locally

Unzip or clone and open `index.html`. Alternatively serve the folder with `python -m http.server 8000 --bind 127.0.0.1` and visit [localhost](http://127.0.0.1:8000). No package installation or keys. Run `node test.cjs` with Node 20+ for the data and calculation checks.

## Data and limitations

[Powered by CoinGecko API](https://www.coingecko.com/en/api) · [SOL chart](https://docs.coingecko.com/reference/coins-id-market-chart) · [Pool candles](https://docs.coingecko.com/reference/pool-ohlcv-contract-address) · [GeckoTerminal](https://www.geckoterminal.com/dex-api)

`data.js` contains the saved sample, endpoint definitions and join logic. The Method panel links the exact feeds. Each snapshot row stores UTC end seconds, USD price, signed hourly return in bp and an array per pool of close, USD volume and range in bp. The join pairs each hourly market observation with the pool interval that just ended. It rejects incomplete runs and excludes the partial hour. Refresh replaces the sample in memory only when all 840 observations match. A delayed or rate-limited feed leaves the saved view available. No wallet or trading permissions.


## Screenshots

<img alt="start" src="start.png" width="920">

<img alt="drill" src="drill.png" width="920">

Built for this hackathon with Codex assistance.
