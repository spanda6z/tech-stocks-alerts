import { Markup } from 'telegraf';
import { config } from './config.js';
import { getChartUrl } from './finnhub.js';
import { generatePrediction } from './prediction.js';

function formatNumber(num, decimals = 2) {
  if (num === undefined || num === null || isNaN(num)) return '—';
  return Number(num).toFixed(decimals);
}

function formatLargeNumber(num) {
  if (!num) return '—';
  if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
  if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
  if (num >= 1e6) return `$${(num / 1e6).toFixed(1)}M`;
  return `$${Number(num).toFixed(0)}`;
}

function formatVolume(vol) {
  if (!vol) return '—';
  if (vol >= 1e6) return `${(vol / 1e6).toFixed(1)}M`;
  if (vol >= 1e3) return `${(vol / 1e3).toFixed(1)}K`;
  return String(Math.round(vol));
}

function isMarketOpenNow() {
  const now = new Date();
  const etString = now.toLocaleString('en-US', { timeZone: 'America/New_York' });
  const et = new Date(etString);
  const day = et.getDay();
  if (day === 0 || day === 6) return false;
  const totalMinutes = et.getHours() * 60 + et.getMinutes();
  return totalMinutes >= 9 * 60 + 30 && totalMinutes < 16 * 60;
}

export function formatAlert(stock, rank = null) {
  const percent = Math.abs(stock.dp || 0).toFixed(2);
  const isUp = (stock.dp || 0) >= 0;
  const emoji = isUp ? '📈' : '📉';
  const sign = isUp ? '+' : '';
  const rankEmoji = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '';

  const prediction = generatePrediction(stock);

  const rankLine = rank
    ? `${rankEmoji} <b>Tech Movers #${rank}</b>\n\n`
    : '';

  const name = stock.name || stock.symbol;
  const price = formatNumber(stock.c);
  const change = formatNumber(stock.d);
  const changePct = `${sign}${percent}%`;

  const prevClose = formatNumber(stock.prevClose || stock.pc);
  const open = formatNumber(stock.open || stock.o);
  const dayLow = formatNumber(stock.low || stock.l);
  const dayHigh = formatNumber(stock.high || stock.h);
  const week52Low = formatNumber(stock.week52Low);
  const week52High = formatNumber(stock.week52High);

  const volume = formatVolume(stock.v);
  const avgVol = formatVolume(stock.avgVolume);
  const mktCap = formatLargeNumber(stock.marketCap);
  const pe = formatNumber(stock.pe, 2);
  const status = isMarketOpenNow() ? '🟢 Market open' : '🔴 Market closed';

  // Prediction block (the flex)
  const predBlock =
    `\n━━━━━━━━━━━━━━━━\n` +
    `${prediction.biasEmoji} <b>Bias: ${prediction.bias}</b> (${prediction.confidence})\n` +
    `Score: <b>${prediction.score > 0 ? '+' : ''}${prediction.score}</b> / 100\n` +
    `Insight: ${prediction.insight}\n` +
    `━━━━━━━━━━━━━━━━`;

  return (
    `${emoji} <b>${stock.symbol}</b> — ${name}\n` +
    rankLine +
    `Price:       <b>$${price}</b>   (${sign}$${change} | ${changePct})\n` +
    `Prev close:  $${prevClose}   Open: $${open}\n` +
    `Day range:   $${dayLow} – $${dayHigh}\n` +
    `52-wk range: $${week52Low} – $${week52High}\n` +
    `Volume:      ${volume} (avg ${avgVol})\n` +
    `Mkt cap:     ~${mktCap}   P/E: ${pe}\n` +
    `Status:      ${status}` +
    predBlock +
    `\n\n<i>Not financial advice. Prediction is experimental.</i>`
  );
}

export function getBuyKeyboard(symbol, stock = null) {
  const tv = `https://www.tradingview.com/symbols/${symbol}/`;
  const yahoo = `https://finance.yahoo.com/quote/${symbol}`;
  const amount = config.defaultBuyAmount;

  let shareText = '';
  if (stock?.dp) {
    const pct = Math.abs(stock.dp).toFixed(2);
    const dir = stock.dp >= 0 ? '🚀 UP' : '🔻 DOWN';
    const pred = generatePrediction(stock);
    shareText = `${dir} ${pct}% — $${symbol}\nBias: ${pred.bias} (${pred.score})\n\nReal-time Tech alerts + predictions 🔥\n\n#${symbol} #TechStocks #Trading`;
  } else {
    shareText = `🚨 $${symbol} is moving!\n\n#${symbol} #TechStocks`;
  }

  const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;

  return Markup.inlineKeyboard([
    [
      Markup.button.url('📊 TradingView', tv),
      Markup.button.url('📈 Yahoo', yahoo),
    ],
    [
      Markup.button.callback(`🟢 Buy $${amount} Paper`, `buy_${symbol}_${amount}`),
      Markup.button.callback('📋 Positions', 'positions'),
    ],
    [
      Markup.button.url('𝕏 Share on X', shareUrl),
    ],
  ]);
}

export { getChartUrl };
