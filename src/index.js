import { Telegraf, Markup } from 'telegraf';
import { config, TECH_STOCKS } from './config.js';
import { getQuotes, getChartUrl } from './finnhub.js';
import { formatAlert, formatWatchAlert, getBuyKeyboard } from './formatter.js';
import { canAlert, markAlerted, getStats } from './storage.js';
import { isMarketOpen } from './marketHours.js';
import { buyStock, getAccount, getPositions } from './alpaca.js';

const bot = new Telegraf(config.telegramToken);

const mainMenu = Markup.keyboard([
  ['📊 Stats', '💰 Account'],
  ['📋 Positions', '❓ Help'],
]).resize().persistent();

// ========== MENU ==========

bot.start(async (ctx) => {
  await ctx.reply(
    `👋 <b>Tech Stocks Alerts</b>\n\n` +
    `Curated Tech signals with analysis — not random spam.\n\n` +
    `Use the buttons below 👇`,
    { parse_mode: 'HTML', ...mainMenu }
  );
});

bot.hears('❓ Help', async (ctx) => {
  await ctx.reply(
    `📖 <b>How this works</b>\n\n` +
    `• We only post when there’s a real move or a clear catalyst\n` +
    `• Every post includes reasoning + bias score\n` +
    `• Always NFA (Not Financial Advice)\n\n` +
    `Buttons on alerts let you chart, share, or paper trade.`,
    { parse_mode: 'HTML', ...mainMenu }
  );
});

bot.hears('📊 Stats', async (ctx) => {
  const stats = getStats();
  const top = stats.topSymbols.map((s, i) => `${i + 1}. ${s.symbol} — ${s.count}`).join('\n') || 'No data yet';
  await ctx.reply(
    `📊 <b>Stats</b>\n\nTotal Alerts: <b>${stats.totalAlerts}</b>\nUnique: <b>${stats.uniqueSymbols}</b>\n\nTop:\n${top}`,
    { parse_mode: 'HTML', ...mainMenu }
  );
});

bot.hears('💰 Account', async (ctx) => {
  try {
    const account = await getAccount();
    await ctx.reply(
      `💰 <b>Paper Account</b>\n\nEquity: <b>$${Number(account.equity).toFixed(2)}</b>\nCash: $${Number(account.cash).toFixed(2)}\nBuying Power: $${Number(account.buying_power).toFixed(2)}`,
      { parse_mode: 'HTML', ...mainMenu }
    );
  } catch (err) {
    await ctx.reply(`❌ ${err.message}`, mainMenu);
  }
});

bot.hears('📋 Positions', async (ctx) => {
  try {
    const positions = await getPositions();
    if (!positions?.length) return ctx.reply('📭 No open positions.', mainMenu);
    const lines = positions.map(p => {
      const pnl = Number(p.unrealized_pl).toFixed(2);
      const emoji = Number(p.unrealized_pl) >= 0 ? '🟢' : '🔴';
      return `${emoji} <b>${p.symbol}</b> ${p.qty} sh | PnL $${pnl}`;
    });
    await ctx.reply(`📋 <b>Positions</b>\n\n${lines.join('\n')}`, { parse_mode: 'HTML', ...mainMenu });
  } catch (err) {
    await ctx.reply(`❌ ${err.message}`, mainMenu);
  }
});

bot.command('buy', async (ctx) => {
  const parts = ctx.message.text.split(' ').filter(Boolean);
  if (parts.length < 2) return ctx.reply('Usage: /buy SYMBOL [AMOUNT]', mainMenu);
  const symbol = parts[1].toUpperCase();
  const amount = parts[2] ? Number(parts[2]) : config.defaultBuyAmount;
  try {
    await ctx.reply(`⏳ Buying $${amount} of ${symbol}...`);
    const order = await buyStock(symbol, amount);
    await ctx.reply(`✅ Paper order placed\n${order.symbol} | ${order.status}\nID: <code>${order.id}</code>`, { parse_mode: 'HTML', ...mainMenu });
  } catch (err) {
    await ctx.reply(`❌ ${err.message}`, mainMenu);
  }
});

// Callbacks
bot.action(/buy_(.+)_(\d+)/, async (ctx) => {
  const symbol = ctx.match[1];
  const amount = Number(ctx.match[2]);
  try {
    await ctx.answerCbQuery(`Buying $${amount} ${symbol}...`);
    const order = await buyStock(symbol, amount);
    await ctx.reply(`✅ Paper buy: ${symbol} $${amount}\nStatus: ${order.status}`, { ...mainMenu });
  } catch (err) {
    await ctx.answerCbQuery('Failed');
    await ctx.reply(`❌ ${err.message}`, mainMenu);
  }
});

bot.action('positions', async (ctx) => {
  await ctx.answerCbQuery();
  try {
    const positions = await getPositions();
    if (!positions?.length) return ctx.reply('📭 No positions.', mainMenu);
    const lines = positions.map(p => `• <b>${p.symbol}</b> ${p.qty} | PnL $${Number(p.unrealized_pl).toFixed(2)}`);
    await ctx.reply(`📋 Positions\n\n${lines.join('\n')}`, { parse_mode: 'HTML', ...mainMenu });
  } catch (err) {
    await ctx.reply(`❌ ${err.message}`, mainMenu);
  }
});

// ========== SMART ALERT LOOP ==========

async function checkAndAlert() {
  const timestamp = new Date().toISOString();

  if (!isMarketOpen()) {
    console.log(`[${timestamp}] Market closed — skipping`);
    return;
  }

  console.log(`[${timestamp}] Analyzing tech stocks...`);

  const stocks = await getQuotes(TECH_STOCKS);

  // 1. Strong movers (actual signals)
  const strongMovers = stocks
    .filter(s => s.dp !== undefined && Math.abs(s.dp) >= config.minPercent && Math.abs(s.d || 0) >= config.minDollarChange)
    .sort((a, b) => Math.abs(b.dp) - Math.abs(a.dp));

  // 2. Early watch candidates (has recent news + some interest, even if move is smaller)
  const watchCandidates = stocks
    .filter(s => {
      const hasNews = s.news && s.news.length > 0;
      const mildMove = Math.abs(s.dp || 0) >= 2.5;
      const volInterest = (s.v || 0) > (s.avgVolume || 0) * 1.2;
      return hasNews && (mildMove || volInterest) && Math.abs(s.dp || 0) < config.minPercent;
    })
    .slice(0, 2);

  let alertsSent = 0;

  // Post strong movers first
  for (let i = 0; i < strongMovers.length; i++) {
    if (alertsSent >= config.maxAlertsPerCycle) break;
    const stock = strongMovers[i];
    if (!canAlert(stock.symbol, config.cooldownMinutes)) continue;

    const caption = formatAlert(stock, i + 1);
    const keyboard = getBuyKeyboard(stock.symbol, stock);
    const chartUrl = getChartUrl(stock.symbol);

    try {
      await bot.telegram.sendPhoto(config.channelId, chartUrl, {
        caption,
        parse_mode: 'HTML',
        ...keyboard,
      });
      markAlerted(stock.symbol, stock);
      alertsSent++;
      console.log(`✅ Signal: ${stock.symbol} ${stock.dp.toFixed(2)}%`);
    } catch (err) {
      console.error(`Failed ${stock.symbol}:`, err.message);
    }
  }

  // Then early watch posts (if we still have room)
  for (const stock of watchCandidates) {
    if (alertsSent >= config.maxAlertsPerCycle) break;
    if (!canAlert(stock.symbol, config.cooldownMinutes * 1.5)) continue; // longer cooldown for watches

    const caption = formatWatchAlert(stock);
    const keyboard = getBuyKeyboard(stock.symbol, stock);

    try {
      await bot.telegram.sendMessage(config.channelId, caption, {
        parse_mode: 'HTML',
        disable_web_page_preview: true,
        ...keyboard,
      });
      markAlerted(stock.symbol, stock);
      alertsSent++;
      console.log(`👀 Watch: ${stock.symbol}`);
    } catch (err) {
      console.error(`Watch failed ${stock.symbol}:`, err.message);
    }
  }

  if (alertsSent === 0) console.log('No high-quality setups this cycle');
}

async function start() {
  if (!config.telegramToken || !config.finnhubKey) {
    console.error('Missing TELEGRAM_BOT_TOKEN or FINNHUB_API_KEY');
    process.exit(1);
  }

  bot.launch();
  console.log('🤖 Analysis-first bot running');
  console.log(`Channel share tag: ${config.channelUsername || '(not set)'}`);
  console.log(`Max alerts per cycle: ${config.maxAlertsPerCycle}`);
  console.log('Style: Catalyst + reasoned signals + strong NFA\n');

  await checkAndAlert();
  setInterval(checkAndAlert, config.pollInterval);

  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
}

start().catch(console.error);
