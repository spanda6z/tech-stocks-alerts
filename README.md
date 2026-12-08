# Tech Stocks Alerts Bot

Telegram bot that monitors major Technology stocks, posts high-quality alerts, and can place **paper trades** via Alpaca.

## Phase 4 Features

- ✅ Real-time Tech stock alerts (market hours only)
- ✅ Inline **Buy $XX Paper** button on every alert
- ✅ Alpaca Paper Trading integration
- ✅ Commands: `/buy`, `/positions`, `/account`, `/stats`
- ✅ Safety limits (max $ per trade)
- ✅ Persistent alert tracking

## Setup

1. Clone & install
```bash
git clone https://github.com/spanda6z/tech-stocks-alerts.git
cd tech-stocks-alerts
npm install
```

2. Create `.env` from example and fill in:

```env
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHANNEL_ID=
FINNHUB_API_KEY=

ALPACA_API_KEY=          # from https://app.alpaca.markets/paper/dashboard/overview
ALPACA_API_SECRET=
ALPACA_PAPER=true

DEFAULT_BUY_AMOUNT=100
MAX_BUY_AMOUNT=500
```

3. Run
```bash
npm start
```

## Commands

| Command | Description |
|---------|-------------|
| `/start` | Welcome + help |
| `/stats` | Alert statistics |
| `/account` | Alpaca paper account balance |
| `/positions` | Open positions + PnL |
| `/buy SYMBOL [AMOUNT]` | Place paper market buy |

## How Trading Works

1. Bot posts an alert with a **🟢 Buy $100 Paper** button
2. Click the button (or use `/buy NVDA 150`)
3. Bot places a **market buy** on your Alpaca **Paper** account using notional (dollar) amount
4. You get confirmation with Order ID

> This is **paper trading only** by default. Real money requires changing `ALPACA_PAPER=false` and using live keys (not recommended until fully tested).

## Safety

- `MAX_BUY_AMOUNT` hard limit
- Paper mode by default
- Market hours filter for alerts

## License

MIT
