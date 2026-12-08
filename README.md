# Tech Stocks Alerts V3

Multi-asset Telegram market scanner for US equities and Binance spot crypto markets. V3 adds technical screening, directional signals, a read-only live market dashboard, PostgreSQL-backed cooldowns and Railway deployment configuration.

## Features
- US stock quotes and OHLCV candles through Finnhub.
- 24/7 crypto spot quotes and completed candles through Binance public market-data endpoints.
- Telegram `/markets` dashboard with Crypto and Stocks categories, top daily movers, refresh controls and per-symbol live quote details.
- RSI(14), MACD(12/26/9), EMA(9/21/50), session VWAP, relative-volume and 20-candle breakout checks.
- Separate bullish and bearish scores from 0–100.
- Telegram commands: /status, /top, /stocks, /crypto, /markets.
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
2. Configure a preview service to deploy branch feat/v3-multi-asset-intelligence.
3. Add a Railway PostgreSQL service.
4. Add variables from .env.example. Set DATABASE_URL to the Railway PostgreSQL reference variable.
5. Use a separate staging Telegram bot token and staging channel for preview. The production bot uses Telegram long polling, so two deployments must not poll with the same token.
6. Deploy using Dockerfile and railway.toml; verify logs, database tables and /health.
7. Keep the production service on main until review, staging validation and merge.

## Signal scoring
Each side is scored independently: RSI 15, MACD 20, EMA alignment 20, session VWAP 15, relative volume 15, breakout 15. Default alert threshold is 65. Scores are heuristic screening scores, not calibrated success probabilities.

## Limitations and operations
- The market dashboard displays read-only quotes from Binance spot and Finnhub; it does not show perpetual futures contracts or place trades.
- Daily movers are sorted by absolute percentage move and are not trade recommendations.
- US holiday logic covers common full-day exchange holidays; early closes and exceptional closures need an authoritative exchange calendar.
- Finnhub plan limits determine quote/candle availability. Quotes older than 15 minutes are rejected.
- Binance public spot endpoints can be regionally unavailable; confirm legal and geographic availability before deployment.
- Run a single worker replica initially. Multiple replicas require database-backed distributed locking and alert reservation.
- Telegram delivery and database persistence are not exactly-once across external systems. Inspect logs after send failures.
- AI explanations are intentionally deferred to a later release.
- No orders are executed. Backtest and paper-trade signals before relying on them.
