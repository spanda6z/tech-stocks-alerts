export function formatAlert(stock, rank = null) {
  const percent = stock.dp?.toFixed(2);
  const direction = stock.dp >= 0 ? 'Increase' : 'Decrease';
  const emoji = stock.dp >= 0 ? '❗️' : '🔻';
  const rankEmoji = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '📊';

  let rankLine = '';
  if (rank) {
    rankLine = `${rankEmoji} Tech Movers #${rank} is now ${stock.dp >= 0 ? 'up' : 'down'} ${Math.abs(percent)}% today\n\n`;
  }

  return (
    `${emoji} ${Math.abs(percent)}% ${direction}! ${emoji}\n` +
    rankLine +
    `Stock: ${stock.name || stock.symbol} (${stock.symbol})\n` +
    `Price: $${stock.c?.toFixed(2)}  |  Change: ${stock.d >= 0 ? '+' : ''}${stock.d?.toFixed(2)}\n\n` +
    `📊 TradingView  📊 Yahoo  🎖 Trade`
  );
}

export function getLinks(symbol) {
  return {
    tradingView: `https://www.tradingview.com/symbols/${symbol}/`,
    yahoo: `https://finance.yahoo.com/quote/${symbol}`,
  };
}
