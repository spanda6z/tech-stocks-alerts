# Tech Stocks Alerts Bot

Telegram bot that monitors major Technology stocks and posts alerts when they make significant moves.

Built with Node.js + Telegraf + Finnhub.

## Features

- Watches a curated list of high-quality Tech stocks (NVDA, AAPL, MSFT, META, AVGO, AMD, etc.)
- Alerts on percentage moves above a configurable threshold
- Ranked by magnitude of move
- Cooldown to avoid spam
- Clean message format inspired by crypto trending alerts

## Setup

1. Clone the repo
```bash
git clone https://github.com/spanda6z/tech-stocks-alerts.git
cd tech-stocks-alerts
npm install
```

2. Create a `.env` file from the example:
```bash
cp .env.example .env
```

3. Fill in the values:
- Get a free Finnhub API key at [https://finnhub.io](https://finnhub.io)
- Create a Telegram bot with [@BotFather](https://t.me/BotFather)
- Create a channel and add the bot as an administrator
- Put the bot token and channel ID in `.env`

4. Run it:
```bash
npm start
```

## Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `MIN_PERCENT_CHANGE` | Minimum % move required to trigger an alert | `3.5` |
| `POLL_INTERVAL_MS` | How often to check prices (ms) | `60000` |
| `COOLDOWN_MINUTES` | Minutes before the same stock can alert again | `30` |

## Example Alert

```
❗️ 5.82% Increase! ❗️
🥇 Tech Movers #1 is now up 5.82% today

Stock: NVIDIA (NVDA)
Price: $148.23  |  Change: +8.15

📊 TradingView  📊 Yahoo  🎖 Trade
```

## License

MIT
