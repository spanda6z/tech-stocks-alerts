import 'dotenv/config';

export const config = {
  telegramToken: process.env.TELEGRAM_BOT_TOKEN,
  channelId: process.env.TELEGRAM_CHANNEL_ID,
  finnhubKey: process.env.FINNHUB_API_KEY,

  // Alpaca
  alpacaKey: process.env.ALPACA_API_KEY,
  alpacaSecret: process.env.ALPACA_API_SECRET,
  alpacaPaper: process.env.ALPACA_PAPER !== 'false',

  // Alert thresholds
  minPercent: Number(process.env.MIN_PERCENT_CHANGE || 6),
  minDollarChange: Number(process.env.MIN_DOLLAR_CHANGE || 1.5),
  pollInterval: Number(process.env.POLL_INTERVAL_MS || 120000),
  cooldownMinutes: Number(process.env.COOLDOWN_MINUTES || 90),
  maxAlertsPerCycle: Number(process.env.MAX_ALERTS_PER_CYCLE || 3),

  // Trading
  defaultBuyAmount: Number(process.env.DEFAULT_BUY_AMOUNT || 100),
  maxBuyAmount: Number(process.env.MAX_BUY_AMOUNT || 500),

  // Premium (future)
  // Later you can check user IDs against a paid list
  premiumEnabled: process.env.PREMIUM_ENABLED === 'true',
  premiumUserIds: (process.env.PREMIUM_USER_IDS || '').split(',').filter(Boolean),
};

// Curated high-quality Tech list
export const TECH_STOCKS = [
  'NVDA', 'AAPL', 'MSFT', 'GOOGL', 'GOOG', 'META', 'AMZN', 'TSLA',
  'AVGO', 'AMD', 'INTC', 'CRM', 'ORCL', 'ADBE', 'CSCO', 'QCOM',
  'TXN', 'AMAT', 'LRCX', 'KLAC', 'SNPS', 'CDNS', 'NOW', 'PANW',
  'CRWD', 'SNOW', 'PLTR', 'UBER', 'SHOP', 'SQ', 'COIN'
];
