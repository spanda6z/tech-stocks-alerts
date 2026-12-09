import { Markup } from 'telegraf';
import { config } from './config.js';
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

/**
 * Main alert formatter – analysis first, less robotic
 */
export function formatAlert(stock, rank = null) {
  const percent = Math.abs(stock.dp || 0).toFixed(2);
  const isUp = (stock.dp || 0) >= 0;
  const emoji = isUp ? '📈' : '📉';
  const sign = isUp ? '+' : '';
  const rankEmoji = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '';

  const prediction = generatePrediction(stock);
  const name = stock.name || stock.symbol;

  // Build a short human reason
  let reason = '';
  if (stock.news && stock.news.length > 0) {
    const headline = stock.news[0].headline || stock.news[0].summary || '';
    if (headline.length > 10) {
      reason = `Recent development: ${headline.substring(0, 140)}${headline.length > 140 ? '…' : ''}`;
    }
  }

  if (!reason) {
    if (prediction.insight) reason = prediction.insight;
    else reason = isUp ? 'Strong price action with elevated interest' : 'Heavy selling pressure showing up';
  }

  const price = formatNumber(stock.c);
  const changePct = `${sign}${percent}%`;
  const mktCap = formatLargeNumber(stock.marketCap);
  const volume = formatVolume(stock.v);
  const avgVol = formatVolume(stock.avgVolume);

  const rankLine = rank ? `${rankEmoji} <b>Tech Movers #${rank}</b>\n` : '';

  let text = `${emoji} <b>${stock.symbol}</b> — ${name}\n`;
  text += rankLine;
  text += `\n<b>$${price}</b>  (${changePct})\n`;
  text += `Volume: ${volume}  |  Avg: ${avgVol}\n`;
  text += `Mkt Cap: ~${mktCap}\n\n`;

  text += `<b>Why we’re watching:</b>\n${reason}\n\n`;

  text += `${prediction.biasEmoji} <b>Bias:</b> ${prediction.bias} (${prediction.confidence})\n`;
  text += `Score: <b>${prediction.score > 0 ? '+' : ''}${prediction.score}</b>/100\n\n`;

  text += `<i>NFA — Not financial advice. Do your own research. This is not a buy or sell recommendation.</i>`;

  return text;
}

/**
 * Early / Catalyst style post (when news exists but move is not yet huge)
 */
export function formatWatchAlert(stock) {
  const name = stock.name || stock.symbol;
  const price = formatNumber(stock.c);
  const changePct = stock.dp ? `${stock.dp >= 0 ? '+' : ''}${stock.dp.toFixed(2)}%` : '—';

  let catalyst = 'Something worth monitoring.';
  if (stock.news && stock.news.length > 0) {
    const headline = stock.news[0].headline || stock.news[0].summary || '';
    catalyst = headline.substring(0, 160) + (headline.length > 160 ? '…' : '');
  }

  const prediction = generatePrediction(stock);

  let text = `👀 <b>WATCH</b> — <b>${stock.symbol}</b> (${name})\n\n`;
  text += `Current: <b>$${price}</b> (${changePct})\n\n`;
  text += `<b>Catalyst / Why it matters:</b>\n${catalyst}\n\n`;
  text += `${prediction.biasEmoji} Early bias: <b>${prediction.bias}</b>\n\n`;
  text += `<i>NFA — Not financial advice. Just flagging a potential setup. Always do your own research.</i>`;

  return text;
}

export function getBuyKeyboard(symbol, stock = null) {
  const tv = `https://www.tradingview.com/symbols/${symbol}/`;
  const yahoo = `https://finance.yahoo.com/quote/${symbol}`;
  const amount = config.defaultBuyAmount;

  // Build share text with Telegram channel
  let shareText = '';
  const channel = config.channelUsername ? `\n\nTrack more → ${config.channelUsername}` : '';

  if (stock?.dp) {
    const pct = Math.abs(stock.dp).toFixed(2);
    const dir = stock.dp >= 0 ? '🚀' : '🔻';
    const pred = generatePrediction(stock);
    shareText = `${dir} $${symbol} ${stock.dp >= 0 ? 'up' : 'down'} ${pct}%\nBias: ${pred.bias}\n\nTech stock signals + analysis${channel}\n\n#${symbol} #TechStocks`;
  } else {
    shareText = `👀 Watching $${symbol}${channel}\n\n#${symbol} #TechStocks`;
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
