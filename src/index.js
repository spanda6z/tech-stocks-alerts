import { Telegraf } from 'telegraf';
import { config, TECH_STOCKS } from './config.js';
import { getQuotes } from './finnhub.js';
import { formatAlert } from './formatter.js';
import { canAlert, markAlerted } from './storage.js';
import { isMarketOpen } from './marketHours.js';

const bot = new Telegraf(config.telegramToken);

async function checkAndAlert() {
  const timestamp = new Date().toISOString();

  // Only run during US market hours
  if (!isMarketOpen()) {
    console.log(`[${timestamp}] Market closed — skipping`);
    return;
  }

  console.log(`[${timestamp}] Checking tech stocks...`);

  const quotes = await getQuotes(TECH_STOCKS);

  // Filter: must meet both % and $ thresholds
  const movers = quotes
    .filter(q => {
      if (q.dp === undefined || q.d === undefined) return false;
      const meetsPercent = Math.abs(q.dp) >= config.minPercent;
      const meetsDollar = Math.abs(q.d) >= config.minDollarChange;
      return meetsPercent && meetsDollar;
    })
    .sort((a, b) => Math.abs(b.dp) - Math.abs(a.dp));

  let alertsSent = 0;

  for (let i = 0; i < movers.length; i++) {
    if (alertsSent >= config.maxAlertsPerCycle) break;

    const stock = movers[i];
    if (!canAlert(stock.symbol, config.cooldownMinutes)) continue;

    const message = formatAlert(stock, i + 1);

    try {
      await bot.telegram.sendMessage(config.channelId, message, {
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      });

      markAlerted(stock.symbol);
      alertsSent++;
      console.log(`✅ Alerted: ${stock.symbol} ${stock.dp.toFixed(2)}%`);
    } catch (err) {
      console.error(`Failed to send ${stock.symbol}:`, err.message);
    }
  }

  if (alertsSent === 0) {
    console.log('No qualifying alerts this cycle');
  }
}

async function start() {
  if (!config.telegramToken || !config.finnhubKey) {
    console.error('Missing TELEGRAM_BOT_TOKEN or FINNHUB_API_KEY in .env');
    process.exit(1);
  }

  console.log('🚀 Tech Stocks Alert Bot started (Phase 2)');
  console.log(`Watching ${TECH_STOCKS.length} tech stocks`);
  console.log(`Min move: ${config.minPercent}% + $${config.minDollarChange}`);
  console.log(`Max alerts/cycle: ${config.maxAlertsPerCycle}`);
  console.log(`Cooldown every ${config.pollInterval / 1000}s | Cooldown: ${config.cooldownMinutes}min`);
  console.log('Only alerts during US market hours (9:30–16:00 ET)\n');

  // Run immediately, then on interval
  await checkAndAlert();
  setInterval(checkAndAlert, config.pollInterval);
}

start().catch(console.error);
