import {config} from './config.js';
import {getQuote} from './finnhub.js';
import {getCryptoQuote} from './binance.js';

export async function loadMarketSnapshot(kind) {
  if (kind === 'crypto') {
    if (!config.enableCrypto) return [];
    const rows = await Promise.allSettled(config.cryptoSymbols.map(getCryptoQuote));
    return rows.filter(x => x.status === 'fulfilled').map(x => x.value);
  }
  if (kind === 'stocks') {
    if (!config.enableStocks) return [];
    const rows = [];
    for (const symbol of config.stockSymbols) {
      try { rows.push({...await getQuote(symbol), assetClass:'stock'}); }
      catch (error) { console.error('Market quote '+symbol+': '+error.message); }
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    return rows;
  }
  throw new Error('Unknown market category');
}

export function sortMarketMovers(rows) {
  return [...rows].filter(x => Number.isFinite(x.price) && Number.isFinite(x.changePercent))
    .sort((a,b) => Math.abs(b.changePercent)-Math.abs(a.changePercent));
}

export function formatMarketPrice(value) {
  if (value >= 1000) return value.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  if (value >= 1) return value.toFixed(3);
  return value.toFixed(6);
}

export function formatMarketRow(row) {
  const change = row.changePercent;
  return (change >= 0 ? '🟢' : '🔴')+' <b>'+row.symbol+'</b>  $'+formatMarketPrice(row.price)+'  <b>'+(change >= 0 ? '+' : '')+change.toFixed(2)+'%</b>';
}
