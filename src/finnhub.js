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

// Batch quotes with small delay to respect rate limits
export async function getQuotes(symbols) {
  const results = [];
  for (const symbol of symbols) {
    try {
      const quote = await getQuote(symbol);
      results.push({ symbol, ...quote });
      // Gentle rate limit (Finnhub free tier is 60 calls/min)
      await new Promise(r => setTimeout(r, 200));
    } catch (err) {
      console.error(err.message);
    }
  }
  return results;
}
