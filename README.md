# Tech Stocks Alerts Bot

Telegram bot that monitors major Technology stocks, posts rich alerts with charts + **AI-style bias prediction**, and supports paper trading.

## Current Features (Free)

- Real-time Tech stock alerts (market hours only)
- Full data: price, range, volume, market cap, P/E
- Stock chart image
- **Prediction engine** → Bias (Bullish/Bearish) + Score + Insight
- Inline buttons: TradingView, Yahoo, Buy Paper, Positions, Share on X
- Persistent button menu
- Alpaca Paper Trading
- Stats tracking

## Prediction (the flex)

Every alert now includes:

```
🚀 Bias: Strong Bullish (High)
Score: +67 / 100
Insight: Unusual volume detected
```

This is a simple momentum + volume + range model. It looks smart and creates desire for more advanced signals.

## Premium Roadmap (ready to monetize)

You can later gate these behind payment:

- Higher frequency / lower thresholds
- More stocks & sectors
- Stronger prediction models
- Private signal channel
- Auto paper-trading rules
- Trade performance tracking
- Custom alerts per user

Config already supports:
```env
PREMIUM_ENABLED=true
PREMIUM_USER_IDS=123456789,987654321
```

## Setup

```bash
git clone https://github.com/spanda6z/tech-stocks-alerts.git
cd tech-stocks-alerts
npm install
cp .env.example .env
# fill keys
npm start
```

## Disclaimer

Predictions are experimental and for entertainment only. Not financial advice.

## License

MIT
