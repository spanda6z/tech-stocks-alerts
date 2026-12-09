import fetch from 'node-fetch';
import { config } from './config.js';

const BASE = 'https://finnhub.io/api/v1';

export async function getQuote(symbol) {
  const url = `${BASE}/quote?symbol=${symbol}&token=${config.finnhubKey}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Quote failed for ${symbol}: ${res.status}`);
  return res.json();
}

export async function getProfile(symbol) {
  const url = `${BASE}/stock/profile2?symbol=${symbol}&token=${config.finnhubKey}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  return res.json();
}

export async function getBasicFinancials(symbol) {
  const url = `${BASE}/stock/metric?symbol=${symbol}&metric=all&token=${config.finnhubKey}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  return res.json();
}

/**
 * Get enriched stock data (quote + profile + metrics)
 */
export async function getEnrichedStock(symbol) {
  const [quote, profile, metrics] = await Promise.all([
    getQuote(symbol),
    getProfile(symbol),
    getBasicFinancials(symbol),
  ]);

  const metric = metrics?.metric || {};

  return {
    symbol,
    name: profile?.name || symbol,
    ...quote,
    marketCap: profile?.marketCapitalization,
    pe: metric.peNormalizedAnnual || metric.peBasicExclExtraTTM || metric.peTTM,
    week52High: metric['52WeekHigh'],
    week52Low: metric['52WeekLow'],
    avgVolume: metric['10DayAverageTradingVolume'] || metric['3MonthAverageTradingVolume'],
    high: quote.h,
    low: quote.l,
    open: quote.o,
    prevClose: quote.pc,
  };
}

// Batch with rate limiting
export async function getQuotes(symbols) {
  const results = [];
  for (const symbol of symbols) {
    try {
      const data = await getEnrichedStock(symbol);
      results.push(data);
      await new Promise(r => setTimeout(r, 350)); // stay safe under 60/min
    } catch (err) {
      console.error(err.message);
    }
  }
  return results;
}

export function getChartUrl(symbol) {
  // Finviz free chart image
  return `https://charts2.finviz.com/chart.ashx?t=${symbol}&ty=c&ta=1&p=d&s=l`;
}
