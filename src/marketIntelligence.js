import {config} from './config.js';
import {getQuotes,getCandles} from './finnhub.js';
import {getCryptoQuote,getCryptoCandles} from './binance.js';
import {analyzeCandles} from './indicators.js';

async function mapLimit(items,limit,fn){
  const out=new Array(items.length);let next=0;
  await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{
    while(next<items.length){const i=next++;try{out[i]=await fn(items[i]);}catch(error){console.error('Intelligence '+items[i].symbol+': '+error.message);out[i]=null;}}
  }));
  return out.filter(Boolean);
}

export async function loadIntelligenceSnapshot(){
  const [stocks,crypto]=await Promise.all([
    config.enableStocks?getQuotes(config.stockSymbols):Promise.resolve([]),
    config.enableCrypto?(async()=>{const rows=await Promise.allSettled(config.cryptoSymbols.map(getCryptoQuote));return rows.filter(x=>x.status==='fulfilled').map(x=>x.value);})():Promise.resolve([])
  ]);
  const assets=[...stocks,...crypto];
  return mapLimit(assets,4,async asset=>{
    const candles=asset.assetClass==='stock'?await getCandles(asset.symbol):await getCryptoCandles(asset.symbol);
    const technical=analyzeCandles(candles,asset.assetClass==='stock'?'America/New_York':'UTC');
    return {...asset,technical,direction:technical.direction,timeframe:asset.assetClass==='stock'?config.stockResolution+'m':config.cryptoInterval};
  });
}

export function rankTrending(rows,limit=10){
  return [...rows].sort((a,b)=>Math.abs(b.changePercent)-Math.abs(a.changePercent)).slice(0,limit);
}
export function rankVolumeLeaders(rows,limit=10){
  return [...rows].sort((a,b)=>b.technical.relativeVolume-a.technical.relativeVolume).slice(0,limit);
}
export function rankSignals(rows,direction,limit=10){
  return rows.filter(x=>x.direction===direction&&x.technical.score>=config.minSignalScore)
    .sort((a,b)=>b.technical.score-a.technical.score).slice(0,limit);
}
export function explainSignal(row){
  const t=row.technical;
  const checks=Object.entries(t.checks||{}).filter(([,active])=>active).map(([name])=>({
    rsi:'RSI momentum is aligned',macd:'MACD momentum confirms direction',ema:'EMA 9/21/50 trend alignment',
    vwap:'Price is on the confirming side of VWAP',volume:'Relative volume is elevated',breakout:'Price has broken the recent 20-candle range'
  }[name]));
  return checks.length?checks.join('; '):'No directional confirmations';
}
export function formatIntelligenceRow(row){
  const t=row.technical,move=Number(row.changePercent),sign=move>=0?'+':'';
  return (row.assetClass==='crypto'?'🪙':'📈')+' <b>'+row.symbol+'</b> · '+sign+move.toFixed(2)+'% · score '+t.score+'/100 · RVOL '+t.relativeVolume.toFixed(2)+'x';
}
