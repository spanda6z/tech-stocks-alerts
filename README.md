# Tech Stocks Alerts Bot

Telegram bot that monitors major Technology stocks and posts **high-quality** alerts when they make significant moves.

Built with Node.js + Telegraf + Finnhub.

## Phase 2 Features

- ✅ Only alerts during US market hours (9:30 AM – 4:00 PM ET)
- ✅ Minimum **6%** move + **$1.5** absolute change required
- ✅ Maximum **3 alerts** per check cycle
- ✅ 90-minute cooldown per stock
- ✅ Ranked Top Movers (🥇 🥈 🥉)
- ✅ Clickable TradingView & Yahoo links
- ✅ HTML formatting

## Setup

1. Clone the repo
```bash
git clone https://github.com/spanda6z/tech-stocks-alerts.git
cd tech-stocks-alerts
npm install
```

2. Create `.env`:
```bash
cp .env.example .env
```

3. Fill in:
- `TELEGRAM_BOT_TOKEN` → from @BotFather
- `TELEGRAM_CHANNEL_ID` → your channel
- `FINNHUB_API_KEY` → from [finnhub.io](https://finnhub.io)

4. Run:
```bash
npm start
```

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `MIN_PERCENT_CHANGE` | `6` | Minimum % move required |
| `MIN_DOLLAR_CHANGE` | `1.5` | Minimum $ move required |
| `POLL_INTERVAL_MS` | `120000` | Check every 2 minutes |
| `COOLDOWN_MINUTES` | `90` | Cooldown per stock |
| `MAX_ALERTS_PER_CYCLE` | `3` | Max alerts sent each cycle |

## Example Alert

```
❗️ 7.42% Increase! ❗️
🥇 Tech Movers #1 is now up 7.42% today

Stock: NVIDIA (NVDA)
Price: $148.23  |  Change: +10.25

📊 TradingView   📊 Yahoo
```

## License

MIT
