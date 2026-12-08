import { Markup } from 'telegraf';
import { config } from './config.js';

export function formatAlert(stock, rank = null) {
  const percent = Math.abs(stock.dp).toFixed(2);
  const direction = stock.dp >= 0 ? 'Increase' : 'Decrease';
  const emoji = stock.dp >= 0 ? '❗️' : '🔻';
  const rankEmoji = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '📊';

  let rankLine = '';
  if (rank) {
    rankLine = `${rankEmoji} <b>Tech Movers #${rank}</b> is now ${stock.dp >= 0 ? 'up' : 'down'} <b>${percent}%</b> today\n\n`;
  }

  const name = stock.name ? `${stock.name} (${stock.symbol})` : stock.symbol;
  const price = stock.c?.toFixed(2);
  const change = `${stock.d >= 0 ? '+' : ''}${stock.d?.toFixed(2)}`;

  const text =
    `${emoji} <b>${percent}% ${direction}!</b> ${emoji}\n` +
    rankLine +
    `Stock: <b>${name}</b>\n` +
    `Price: $${price}  |  Change: ${change}`;

  return text;
}

export function getBuyKeyboard(symbol) {
  const tv = `https://www.tradingview.com/symbols/${symbol}/`;
  const yahoo = `https://finance.yahoo.com/quote/${symbol}`;
  const amount = config.defaultBuyAmount;

  return Markup.inlineKeyboard([
    [
      Markup.button.url('📊 TradingView', tv),
      Markup.button.url('📈 Yahoo', yahoo),
    ],
    [
      Markup.button.callback(`🟢 Buy $${amount} Paper`, `buy_${symbol}_${amount}`),
      Markup.button.callback('📋 Positions', 'positions'),
    ],
  ]);
}
