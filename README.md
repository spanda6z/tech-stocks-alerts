# Tech Stocks Alerts V3

Multi-asset Telegram market scanner for US equities and Binance spot crypto markets. V3 adds technical screening, directional signals, PostgreSQL-backed cooldowns and Railway deployment configuration.

## Features
- US stock quotes and OHLCV candles through Finnhub.
- 24/7 crypto spot quotes and completed candles through Binance public market-data endpoints.
- RSI(14), MACD(12/26/9), EMA(9/21/50), VWAP, relative-volume and 20-candle breakout checks.
- Separate bullish and bearish scores from 0–100.
- Telegram commands: /status, /top, /stocks, /crypto.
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
2. Configure the preview service to deploy branch feat/v3-multi-asset-intelligence.
3. Add a Railway PostgreSQL service.
4. Add variables from .env.example. Set DATABASE_URL to the Railway PostgreSQL reference variable.
5. Deploy using Dockerfile and railway.toml.
6. Verify logs, Telegram delivery, database tables and /health before promoting the branch.
7. Keep the production service on main until review and merge.

## Signal scoring
Each side is scored independently: RSI 15, MACD 20, EMA alignment 20, VWAP 15, relative volume 15, breakout 15. Default alert threshold is 65. Scores are heuristic screening scores, not calibrated success probabilities.

## Limitations and operations
- US holiday logic covers common full-day exchange holidays; early closes and exceptional closures need an authoritative exchange calendar.
- Finnhub plan limits determine quote/candle availability. Quotes older than 15 minutes are rejected.
- Binance public spot endpoints can be regionally unavailable; confirm legal and geographic availability before deployment.
- Run a single worker replica initially. Multiple replicas require database-backed distributed locking and alert reservation.
- Telegram delivery and database persistence are not exactly-once across external systems. Inspect logs after send failures.
- AI explanations are intentionally deferred to a later release.
- No orders are executed. Backtest and paper-trade signals before relying on them.

