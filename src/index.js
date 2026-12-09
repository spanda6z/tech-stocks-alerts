import { Telegraf, Markup } from 'telegraf';
import { config, TECH_STOCKS } from './config.js';
import { getQuotes, getChartUrl } from './finnhub.js';
import { formatAlert, getBuyKeyboard } from './formatter.js';
import { canAlert, markAlerted, getStats } from './storage.js';
import { isMarketOpen } from './marketHours.js';
import {
  buyStock,
  getAccount,
  getPositions,
} from './alpaca.js';

const bot = new Telegraf(config.telegramToken);

// ========== PERSISTENT REPLY KEYBOARD ==========
const mainMenu = Markup.keyboard([
  ['📊 Stats', '💰 Account'],
  ['📋 Positions', '❓ Help'],
]).resize().persistent();

// ========== START & MENU ==========

bot.start(async (ctx) => {
  await ctx.reply(
    `👋 <b>Tech Stocks Alerts Bot</b>\n\n` +
    `I send real-time alerts on big Tech stock moves and let you place <b>paper trades</b>.\n\n` +
    `Use the buttons below 👇`,
    {
      parse_mode: 'HTML',
      ...mainMenu,
    }
  );
});

bot.hears('❓ Help', async (ctx) => {
  await ctx.reply(
    `📖 <b>How to use</b>\n\n` +
    `• Alerts are posted in the channel with chart + buttons\n` +
    `• Tap <b>🟢 Buy $XX Paper</b> to place a paper trade\n` +
    `• Tap <b>𝕏 Share on X</b> to post the alert\n` +
    `• Use the menu buttons for Stats, Account & Positions\n\n` +
    `You can also type:\n` +
    `<code>/buy NVDA 100</code>`,
    { parse_mode: 'HTML', ...mainMenu }
  );
});

bot.hears('📊 Stats', async (ctx) => {
  const stats = getStats();
  const top = stats.topSymbols
    .map((s, i) => `${i + 1}. ${s.symbol} — ${s.count} alerts`)
    .join('\n') || 'No data yet';

  await ctx.reply(
    `📊 <b>Bot Stats</b>\n\n` +
    `Total Alerts: <b>${stats.totalAlerts}</b>\n` +
    `Unique Stocks: <b>${stats.uniqueSymbols}</b>\n\n` +
    `<b>Top Alerted:</b>\n${top}`,
    { parse_mode: 'HTML', ...mainMenu }
  );
});

bot.hears('💰 Account', async (ctx) => {
  try {
    const account = await getAccount();
    const equity = Number(account.equity).toFixed(2);
    const cash = Number(account.cash).toFixed(2);
    const buyingPower = Number(account.buying_power).toFixed(2);

    await ctx.reply(
      `💰 <b>Alpaca Paper Account</b>\n\n` +
      `Equity: <b>$${equity}</b>\n` +
      `Cash: $${cash}\n` +
      `Buying Power: $${buyingPower}\n` +
      `Status: ${account.status}`,
      { parse_mode: 'HTML', ...mainMenu }
    );
  } catch (err) {
    await ctx.reply(`❌ Failed to get account: ${err.message}`, mainMenu);
  }
});

bot.hears('📋 Positions', async (ctx) => {
  try {
    const positions = await getPositions();
    if (!positions || positions.length === 0) {
      return ctx.reply('📭 No open positions.', mainMenu);
    }

    const lines = positions.map((p) => {
      const pnl = Number(p.unrealized_pl).toFixed(2);
      const pnlPercent = (Number(p.unrealized_plpc) * 100).toFixed(2);
      const emoji = Number(p.unrealized_pl) >= 0 ? '🟢' : '🔴';
      return `${emoji} <b>${p.symbol}</b>  ${p.qty} shares\n   Avg: $${Number(p.avg_entry_price).toFixed(2)} | PnL: $${pnl} (${pnlPercent}%)`;
    });

    await ctx.reply(`📋 <b>Open Positions</b>\n\n${lines.join('\n\n')}`, {
      parse_mode: 'HTML',
      ...mainMenu,
    });
  } catch (err) {
    await ctx.reply(`❌ Failed to get positions: ${err.message}`, mainMenu);
  }
});

bot.command('buy', async (ctx) => {
  const parts = ctx.message.text.split(' ').filter(Boolean);
  if (parts.length < 2) {
    return ctx.reply('Usage: /buy SYMBOL [AMOUNT]\nExample: /buy NVDA 100', mainMenu);
  }

  const symbol = parts[1].toUpperCase();
  const amount = parts[2] ? Number(parts[2]) : config.defaultBuyAmount;

  if (isNaN(amount) || amount <= 0) {
    return ctx.reply('Invalid amount', mainMenu);
  }

  try {
    await ctx.reply(`⏳ Placing paper buy for $${amount} of ${symbol}...`);
    const order = await buyStock(symbol, amount);

    await ctx.reply(
      `✅ <b>Paper Order Placed</b>\n\n` +
      `Symbol: <b>${order.symbol}</b>\n` +
      `Side: ${order.side}\n` +
      `Type: ${order.type}\n` +
      `Status: ${order.status}\n` +
      `Order ID: <code>${order.id}</code>`,
      { parse_mode: 'HTML', ...mainMenu }
    );
  } catch (err) {
    await ctx.reply(`❌ Order failed: ${err.message}`, mainMenu);
  }
});

// ========== INLINE CALLBACKS ==========

bot.action(/buy_(.+)_(\d+)/, async (ctx) => {
  const symbol = ctx.match[1];
  const amount = Number(ctx.match[2]);

  try {
    await ctx.answerCbQuery(`Buying $${amount} of ${symbol}...`);
    const order = await buyStock(symbol, amount);

    await ctx.reply(
      `✅ <b>Paper Buy Executed</b>\n\n` +
      `${symbol} — $${amount}\n` +
      `Status: ${order.status}\n` +
      `Order ID: <code>${order.id}</code>`,
      { parse_mode: 'HTML', ...mainMenu }
    );
  } catch (err) {
    await ctx.answerCbQuery('Order failed');
    await ctx.reply(`❌ Buy failed for ${symbol}: ${err.message}`, mainMenu);
  }
});

bot.action('positions', async (ctx) => {
  try {
    await ctx.answerCbQuery();
    const positions = await getPositions();
    if (!positions || positions.length === 0) {
      return ctx.reply('📭 No open positions.', mainMenu);
    }

    const lines = positions.map((p) => {
      const pnl = Number(p.unrealized_pl).toFixed(2);
      const emoji = Number(p.unrealized_pl) >= 0 ? '🟢' : '🔴';
      return `${emoji} <b>${p.symbol}</b>: ${p.qty} shares | PnL $${pnl}`;
    });

    await ctx.reply(`📋 <b>Positions</b>\n\n${lines.join('\n')}`, {
      parse_mode: 'HTML',
      ...mainMenu,
    });
  } catch (err) {
    await ctx.reply(`❌ ${err.message}`, mainMenu);
  }
});

// ========== ALERT LOOP ==========

async function checkAndAlert() {
  const timestamp = new Date().toISOString();

  if (!isMarketOpen()) {
    console.log(`[${timestamp}] Market closed — skipping`);
    return;
  }

  console.log(`[${timestamp}] Checking tech stocks...`);

  const quotes = await getQuotes(TECH_STOCKS);

  const movers = quotes
    .filter(q => {
      if (q.dp === undefined || q.d === undefined) return false;
      return Math.abs(q.dp) >= config.minPercent && Math.abs(q.d) >= config.minDollarChange;
    })
    .sort((a, b) => Math.abs(b.dp) - Math.abs(a.dp));

  let alertsSent = 0;

  for (let i = 0; i < movers.length; i++) {
    if (alertsSent >= config.maxAlertsPerCycle) break;

    const stock = movers[i];
    if (!canAlert(stock.symbol, config.cooldownMinutes)) continue;

    const caption = formatAlert(stock, i + 1);
    const keyboard = getBuyKeyboard(stock.symbol, stock);
    const chartUrl = getChartUrl(stock.symbol);

    try {
      // Send photo (chart) + rich caption + buttons
      await bot.telegram.sendPhoto(config.channelId, chartUrl, {
        caption,
        parse_mode: 'HTML',
        ...keyboard,
      });

      markAlerted(stock.symbol, stock);
      alertsSent++;
      console.log(`✅ Alerted: ${stock.symbol} ${stock.dp.toFixed(2)}%`);
    } catch (err) {
      // Fallback to text-only if image fails
      console.error(`Photo failed for ${stock.symbol}, sending text:`, err.message);
      try {
        await bot.telegram.sendMessage(config.channelId, caption, {
          parse_mode: 'HTML',
          disable_web_page_preview: true,
          ...keyboard,
        });
        markAlerted(stock.symbol, stock);
        alertsSent++;
      } catch (err2) {
        console.error(`Failed completely for ${stock.symbol}:`, err2.message);
      }
    }
  }

  if (alertsSent === 0) {
    console.log('No qualifying alerts this cycle');
  }
}

async function start() {
  if (!config.telegramToken || !config.finnhubKey) {
    console.error('Missing TELEGRAM_BOT_TOKEN or FINNHUB_API_KEY');
    process.exit(1);
  }

  bot.launch();
  console.log('🤖 Button-driven bot is running');

  console.log('🚀 Tech Stocks Alert Bot — Rich Alerts + Charts');
  console.log(`Watching ${TECH_STOCKS.length} tech stocks`);
  console.log(`Min move: ${config.minPercent}% + $${config.minDollarChange}`);
  console.log('Now sending chart images + full stock data\n');

  await checkAndAlert();
  setInterval(checkAndAlert, config.pollInterval);

  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
}

start().catch(console.error);
