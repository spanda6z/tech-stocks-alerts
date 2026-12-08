# Tech Stocks Alerts V4

Multi-asset Telegram market intelligence for US equities and Binance spot crypto markets. V4 adds cross-asset market rankings, volume leadership, bullish/bearish signal rankings and technical explanations on top of V3 scanning and the read-only market dashboard.

## Features
- US stock quotes and OHLCV candles through Finnhub.
- 24/7 crypto spot quotes and completed candles through Binance public market-data endpoints.
- Telegram `/markets` dashboard with Crypto and Stocks categories, top daily movers, refresh controls and per-symbol live quote details.
- Cross-asset `/trending` rankings by absolute daily percentage move.
- Cross-asset `/volume` rankings by relative volume against the 20-candle average.
- `/bullish` and `/bearish` rankings by technical score across stocks and crypto.
- `/explain SYMBOL` summarizes active RSI, MACD, EMA, VWAP, relative-volume and breakout confirmations.
- RSI(14), MACD(12/26/9), EMA(9/21/50), session VWAP, relative-volume and 20-candle breakout checks.
- Separate bullish and bearish scores from 0–100.
- Telegram commands: `/status`, `/top`, `/stocks`, `/crypto`, `/markets`, `/trending`, `/volume`, `/bullish`, `/bearish`, `/explain SYMBOL`.
- PostgreSQL persistence for alert cooldowns and alert history.
- Request timeouts, per-symbol error isolation, graceful shutdown and Node test suite.

## Requirements
Node.js 22+, Telegram bot token and channel ID, Finnhub API key for equities, PostgreSQL database for production.

## Local setup
```bash
npm install
cp .env.example .env
# Add credentials and DATABASE_URL
npm test
npm start
```

## Railway deployment
1. Create a Railway project and connect this GitHub repository.
2. Configure a preview service to deploy branch `feat/v4-market-signals`.
3. Add a Railway PostgreSQL service.
4. Add variables from .env.example. Set DATABASE_URL to the Railway PostgreSQL reference variable.
5. Use a separate staging Telegram bot token and staging channel for preview. The production bot uses Telegram long polling, so two deployments must not poll with the same token.
6. Deploy using Dockerfile and railway.toml; verify logs, database tables and /health.
7. Keep the production service on main until review, staging validation and merge.

## Signal scoring
Each side is scored independently: RSI 15, MACD 20, EMA alignment 20, session VWAP 15, relative volume 15, breakout 15. Default alert threshold is 65. Scores are heuristic screening scores, not calibrated success probabilities.

## Limitations and operations
- The market dashboard displays read-only quotes from Binance spot and Finnhub; it does not show perpetual futures contracts or place trades.
- Market rankings are based on the configured watchlists; assets outside those lists are not scanned.
- Stock relative-volume rankings use the configured candle interval and available Finnhub candle history. Crypto rankings use completed Binance candles only.
- Daily movers are sorted by absolute percentage move and are not trade recommendations.
- US holiday logic covers common full-day exchange holidays; early closes and exceptional closures need an authoritative exchange calendar.
- Finnhub plan limits determine quote/candle availability. Quotes older than 15 minutes are rejected.
- Binance public spot endpoints can be regionally unavailable; confirm legal and geographic availability before deployment.
- Run a single worker replica initially. Multiple replicas require database-backed distributed locking and alert reservation.
- Telegram delivery and database persistence are not exactly-once across external systems. Inspect logs after send failures.
- Signal explanations are deterministic summaries of indicator confirmations, not AI-generated advice.
- No orders are executed. Backtest and paper-trade signals before relying on them.
