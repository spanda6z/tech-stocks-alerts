import 'dotenv/config';

export const config = {
  telegramToken: process.env.TELEGRAM_BOT_TOKEN,
  channelId: process.env.TELEGRAM_CHANNEL_ID,
  finnhubKey: process.env.FINNHUB_API_KEY,
  minPercent: Number(process.env.MIN_PERCENT_CHANGE || 3.5),
  pollInterval: Number(process.env.POLL_INTERVAL_MS || 60000),
  cooldownMinutes: Number(process.env.COOLDOWN_MINUTES || 30),
};

// Curated high-quality Tech list (expand as needed)
export const TECH_STOCKS = [
  'NVDA', 'AAPL', 'MSFT', 'GOOGL', 'GOOG', 'META', 'AMZN', 'TSLA',
  'AVGO', 'AMD', 'INTC', 'CRM', 'ORCL', 'ADBE', 'CSCO', 'QCOM',
  'TXN', 'AMAT', 'LRCX', 'KLAC', 'SNPS', 'CDNS', 'NOW', 'PANW',
  'CRWD', 'SNOW', 'PLTR', 'UBER', 'SHOP', 'SQ', 'COIN'
];
