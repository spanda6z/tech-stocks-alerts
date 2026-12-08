import test from 'node:test';
import assert from 'node:assert/strict';
import {sortMarketMovers,formatMarketPrice,formatMarketRow} from '../src/marketDashboard.js';

test('market movers sort by absolute daily percentage change',()=>{
  const rows=[{symbol:'BTCUSDT',price:50000,changePercent:1.2},{symbol:'ETHUSDT',price:2500,changePercent:-4.5},{symbol:'SOLUSDT',price:100,changePercent:2.1}];
  assert.deepEqual(sortMarketMovers(rows).map(x=>x.symbol),['ETHUSDT','SOLUSDT','BTCUSDT']);
});
test('market price formatting adapts to price scale',()=>{
  assert.equal(formatMarketPrice(1234.567),'1,234.57');
  assert.equal(formatMarketPrice(12.34567),'12.346');
  assert.equal(formatMarketPrice(0.12345678),'0.123457');
});
test('market row includes signed daily percentage move',()=>{
  assert.match(formatMarketRow({symbol:'BTCUSDT',price:50000,changePercent:2.5}),/\+2\.50%/);
  assert.match(formatMarketRow({symbol:'ETHUSDT',price:2500,changePercent:-1.25}),/-1\.25%/);
});
