import { Telegraf } from 'telegraf';
import { config, TECH_STOCKS } from './config.js';
import { getQuotes } from './finnhub.js';
import { formatAlert } from './formatter.js';
import { canAlert, markAlerted } from './storage.js';

const bot = new Telegraf(config.telegramToken);

async function checkAndAlert() {
  console.log(`[${new Date().toISOString()}] Checking tech stocks...`);

  const quotes = await getQuotes(TECH_STOCKS);

  // Sort by absolute % change (biggest movers first)
  const movers = quotes
    .filter(q => q.dp !== undefined && Math.abs(q.dp) >= config.minPercent)
    .sort((a, b) => Math.abs(b.dp) - Math.abs(a.dp));

  for (let i = 0; i < movers.length; i++) {
    const stock = movers[i];
    if (!canAlert(stock.symbol, config.cooldownMinutes)) continue;

    const message = formatAlert(stock, i + 1);

    try {
      await bot.telegram.sendMessage(config.channelId, message, {
        disable_web_page_preview: true,
      });
      markAlerted(stock.symbol);
      console.log(`Alerted: ${stock.symbol} ${stock.dp.toFixed(2)}%`);
    } catch (err) {
      console.error('Failed to send message:', err.message);
    }
  }
}

async function start() {
  if (!config.telegramToken || !config.finnhubKey) {
    console.error('Missing TELEGRAM_BOT_TOKEN or FINNHUB_API_KEY in .env');
    process.exit(1);
  }

  console.log('Tech Stocks Alert Bot started');
  console.log(`Watching ${TECH_STOCKS.length} tech stocks`);
  console.log(`Min move: ${config.minPercent}% | Poll every ${config.pollInterval / 1000}s`);

  // Run immediately, then on interval
  await checkAndAlert();
  setInterval(checkAndAlert, config.pollInterval);
}

start().catch(console.error);
