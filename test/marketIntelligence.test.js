import test from 'node:test';
import assert from 'node:assert/strict';
import {rankTrending,rankVolumeLeaders,rankSignals,explainSignal,formatIntelligenceRow} from '../src/marketIntelligence.js';

const row=(symbol,changePercent,score,relativeVolume,direction='bullish',assetClass='crypto',checks={})=>({
  symbol,changePercent,assetClass,direction,
  technical:{score,relativeVolume,checks}
});

test('trending ranks strongest absolute daily movers across asset classes',()=>{
  const rows=[row('AAPL',1.2,70,1,'bullish','stock'),row('BTCUSDT',-4.5,80,2,'bearish'),row('ETHUSDT',2.1,75,1.5)];
  assert.deepEqual(rankTrending(rows).map(x=>x.symbol),['BTCUSDT','ETHUSDT','AAPL']);
});
test('volume leaders rank by relative volume',()=>{
  const rows=[row('AAPL',1,70,2,'bullish','stock'),row('BTCUSDT',1,80,4),row('ETHUSDT',1,75,1.5)];
  assert.deepEqual(rankVolumeLeaders(rows).map(x=>x.symbol),['BTCUSDT','AAPL','ETHUSDT']);
});
test('signal ranking filters direction and applies limit',()=>{
  const rows=[row('A',1,90,1,'bullish'),row('B',1,80,1,'bearish'),row('C',1,75,1,'bullish')];
  assert.deepEqual(rankSignals(rows,'bullish',1).map(x=>x.symbol),['A']);
});
test('signal explanation lists active technical confirmations',()=>{
  const x=row('BTCUSDT',2,80,2,'bullish','crypto',{macd:true,ema:true,volume:false});
  assert.match(explainSignal(x),/MACD momentum confirms direction/);
  assert.match(explainSignal(x),/EMA 9\/21\/50 trend alignment/);
});
test('formatted intelligence row includes move, score and relative volume',()=>{
  assert.match(formatIntelligenceRow(row('NVDA',2.5,85,1.8,'bullish','stock')),/NVDA.*\+2\.50%.*85\/100.*1\.80x/);
});
