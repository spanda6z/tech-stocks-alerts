import Alpaca from '@alpacahq/alpaca-trade-api';
import { config } from './config.js';

let alpaca = null;

export function getAlpaca() {
  if (!alpaca) {
    if (!config.alpacaKey || !config.alpacaSecret) {
      throw new Error('Alpaca API keys not configured');
    }
    alpaca = new Alpaca({
      keyId: config.alpacaKey,
      secretKey: config.alpacaSecret,
      paper: config.alpacaPaper,
      usePolygon: false,
    });
  }
  return alpaca;
}

/**
 * Place a market buy order using notional (dollar amount)
 */
export async function buyStock(symbol, amountUsd) {
  const client = getAlpaca();

  // Safety check
  if (amountUsd > config.maxBuyAmount) {
    throw new Error(`Amount exceeds max allowed ($${config.maxBuyAmount})`);
  }
  if (amountUsd < 1) {
    throw new Error('Minimum buy amount is $1');
  }

  const order = await client.createOrder({
    symbol: symbol.toUpperCase(),
    notional: amountUsd.toFixed(2), // dollar amount
    side: 'buy',
    type: 'market',
    time_in_force: 'day',
  });

  return order;
}

/**
 * Place a market sell order (by quantity or notional)
 */
export async function sellStock(symbol, qty) {
  const client = getAlpaca();

  const order = await client.createOrder({
    symbol: symbol.toUpperCase(),
    qty: qty,
    side: 'sell',
    type: 'market',
    time_in_force: 'day',
  });

  return order;
}

export async function getAccount() {
  const client = getAlpaca();
  return client.getAccount();
}

export async function getPositions() {
  const client = getAlpaca();
  return client.getPositions();
}

export async function getPosition(symbol) {
  const client = getAlpaca();
  try {
    return await client.getPosition(symbol.toUpperCase());
  } catch {
    return null;
  }
}

export async function getOrders(status = 'open') {
  const client = getAlpaca();
  return client.getOrders({ status });
}
