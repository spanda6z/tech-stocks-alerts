import {createServer} from 'node:http';
import {Telegraf,Markup} from 'telegraf';
import {config,validateConfig} from './config.js';
import {isMarketOpen} from './marketHours.js';
import {scanStocks,scanCrypto} from './scanner.js';
import {canSend,markSent} from './storage.js';
import {formatAlert} from './formatter.js';
import {migrate,getRecentSignals,closePool} from './db.js';
import {loadMarketSnapshot,sortMarketMovers,formatMarketRow} from './marketDashboard.js';
import {getQuote} from './finnhub.js';
import {getCryptoQuote} from './binance.js';
import {loadIntelligenceSnapshot,rankTrending,rankVolumeLeaders,rankSignals,explainSignal,formatIntelligenceRow} from './marketIntelligence.js';

validateConfig();
const bot=new Telegraf(config.telegramToken);
let stockBusy=false,cryptoBusy=false,stopping=false,ready=false;
const health=createServer((req,res)=>{if(req.url==='/health'){res.writeHead(ready?200:503,{'content-type':'application/json'});res.end(JSON.stringify({ok:ready,service:'tech-stocks-alerts-v4'}));}else{res.writeHead(404);res.end('not found');}});
health.listen(Number(process.env.PORT||3000),'0.0.0.0');
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function launchTelegramWithRetry(){while(!stopping){try{await bot.launch();console.log('Telegram polling started');return;}catch(e){if(e?.response?.error_code===409||/409|terminated by other getUpdates request/i.test(e?.message||'')){console.warn('Telegram polling is active in the previous deployment; retrying in 5 seconds');await sleep(5000);continue;}throw e;}}}
async function deliver(signals){signals.sort((a,b)=>b.technical.score-a.technical.score);for(const s of signals){if(!await canSend(s))continue;try{await bot.telegram.sendMessage(config.channelId,formatAlert(s),{parse_mode:'HTML',disable_web_page_preview:true});await markSent(s);console.log('Alert sent '+s.symbol+' '+s.direction+' '+s.technical.score);}catch(e){console.error('Delivery failed '+s.symbol+': '+e.message);}}}
async function stocks(){if(stockBusy||stopping||!isMarketOpen())return;stockBusy=true;try{const s=await scanStocks();await deliver(s);console.log('Stock scan complete: '+s.length);}catch(e){console.error('Stock scan failed',e);}finally{stockBusy=false;}}
async function crypto(){if(cryptoBusy||stopping)return;cryptoBusy=true;try{const s=await scanCrypto();await deliver(s);console.log('Crypto scan complete: '+s.length);}catch(e){console.error('Crypto scan failed',e);}finally{cryptoBusy=false;}}
const categoryKeyboard=()=>Markup.inlineKeyboard([[Markup.button.callback('🪙 Crypto','markets:crypto'),Markup.button.callback('📈 Stocks','markets:stocks')]]);
const boardKeyboard=(kind,rows)=>Markup.inlineKeyboard([
  ...rows.map((r,i)=>Markup.button.callback(r.symbol,'market:'+kind+':'+r.symbol)).reduce((a,b,i)=>{if(i%2===0)a.push([b]);else a[a.length-1].push(b);return a;},[]),
  [Markup.button.callback('↩ Categories','markets:back'),Markup.button.callback('🔄 Refresh','markets:'+kind)]
]);
async function showBoard(ctx,kind,edit=false){
  const rows=sortMarketMovers(await loadMarketSnapshot(kind)).slice(0,10);
  const heading=kind==='crypto'?'🪙 <b>Crypto markets</b>':'📈 <b>US stock markets</b>';
  const body=rows.length?rows.map(formatMarketRow).join('\n'):'No live quotes available. Check provider/API availability.';
  const message=heading+'\n<i>Top daily movers · sorted by absolute 24h change</i>\n\n'+body+'\n\n<i>Read-only market data. No trades are placed.</i>';
  const keyboard=boardKeyboard(kind,rows);
  if(edit)return ctx.editMessageText(message,{parse_mode:'HTML',reply_markup:keyboard.reply_markup});
  return ctx.reply(message,{parse_mode:'HTML',reply_markup:keyboard.reply_markup});
}
async function showIntelligence(ctx,kind){
  const snapshot=await loadIntelligenceSnapshot();
  let rows,title;
  if(kind==='trending'){rows=rankTrending(snapshot);title='🔥 <b>Trending markets</b> · largest absolute daily moves';}
  else if(kind==='volume'){rows=rankVolumeLeaders(snapshot);title='📊 <b>Volume leaders</b> · relative volume vs 20-candle average';}
  else{rows=rankSignals(snapshot,kind);title=(kind==='bullish'?'🟢':'🔴')+' <b>'+kind.toUpperCase()+' signals</b> · highest technical scores';}
  const body=rows.length?rows.map(formatIntelligenceRow).join('\n'):'No matching assets available right now.';
  return ctx.reply(title+'\n\n'+body+'\n\n<i>Stocks + crypto · technical screening only, not a trade recommendation.</i>',{parse_mode:'HTML'});
}
bot.command('status',ctx=>ctx.reply('V4 online\nStocks: '+config.enableStocks+'\nCrypto: '+config.enableCrypto+'\nMin score: '+config.minSignalScore+'\nCooldown: '+config.cooldownMinutes+'m'));
bot.command('top',async ctx=>{try{const rows=await getRecentSignals(10);return ctx.reply(rows.length?rows.map((r,i)=>(i+1)+'. '+r.symbol+' · '+r.direction+' · '+r.score+'/100 · '+r.asset_class).join('\n'):'No recorded signals yet.');}catch{return ctx.reply('Signal history unavailable.');}});
bot.command('stocks',ctx=>ctx.reply('Watching stocks: '+config.stockSymbols.join(', ')));
bot.command('crypto',ctx=>ctx.reply('Watching crypto: '+config.cryptoSymbols.join(', ')));
bot.command('markets',ctx=>ctx.reply('📊 <b>TechForge Markets</b>\nChoose a market category for live prices and daily movers.\n\n<i>Market data only — no trading execution.</i>',{parse_mode:'HTML',reply_markup:categoryKeyboard().reply_markup}));
bot.command('trending',ctx=>showIntelligence(ctx,'trending').catch(e=>{console.error('Trending failed:',e);return ctx.reply('Trending data is temporarily unavailable.');}));
bot.command('volume',ctx=>showIntelligence(ctx,'volume').catch(e=>{console.error('Volume ranking failed:',e);return ctx.reply('Volume data is temporarily unavailable.');}));
bot.command('bullish',ctx=>showIntelligence(ctx,'bullish').catch(e=>{console.error('Bullish ranking failed:',e);return ctx.reply('Bullish signals are temporarily unavailable.');}));
bot.command('bearish',ctx=>showIntelligence(ctx,'bearish').catch(e=>{console.error('Bearish ranking failed:',e);return ctx.reply('Bearish signals are temporarily unavailable.');}));
bot.command('explain',async ctx=>{const symbol=(ctx.message.text.split(/\\s+/)[1]||'').toUpperCase();if(!symbol)return ctx.reply('Usage: /explain SYMBOL');try{const row=(await loadIntelligenceSnapshot()).find(x=>x.symbol===symbol);if(!row)return ctx.reply('No fresh market analysis found for '+symbol+'.');const t=row.technical;return ctx.reply('<b>'+row.symbol+'</b> · '+row.direction.toUpperCase()+' · '+t.score+'/100\n'+explainSignal(row)+'\n\nRSI '+(t.rsi===null?'n/a':t.rsi.toFixed(1))+' · Relative volume '+t.relativeVolume.toFixed(2)+'x\nEMA 9/21/50: '+t.ema9.toFixed(4)+' / '+t.ema21.toFixed(4)+' / '+t.ema50.toFixed(4)+'\n\n<i>Technical explanation only; not a trade recommendation.</i>',{parse_mode:'HTML'});}catch(e){console.error('Signal explanation failed:',e);return ctx.reply('Could not generate a fresh explanation.');}});
bot.action('markets:back',async ctx=>{await ctx.answerCbQuery();return ctx.editMessageText('📊 <b>TechForge Markets</b>\nChoose a market category for live prices and daily movers.',{parse_mode:'HTML',reply_markup:categoryKeyboard().reply_markup});});
bot.action(/^markets:(crypto|stocks)$/,async ctx=>{await ctx.answerCbQuery('Loading live prices…');try{return await showBoard(ctx,ctx.match[1],true);}catch(e){console.error('Market board failed:',e);return ctx.reply('Market data is temporarily unavailable.');}});
bot.action(/^market:(crypto|stocks):([A-Z0-9.-]+)$/,async ctx=>{await ctx.answerCbQuery();const [,kind,symbol]=ctx.match;try{const q=kind==='crypto'?await getCryptoQuote(symbol):await getQuote(symbol);const change=Number(q.changePercent);const msg='<b>'+q.symbol+'</b>\nPrice: <b>$'+Number(q.price).toLocaleString('en-US',{maximumFractionDigits:6})+'</b>\n24h move: <b>'+(change>=0?'+':'')+change.toFixed(2)+'%</b>\n\n<i>Read-only quote · not a trade recommendation.</i>';return ctx.reply(msg,{parse_mode:'HTML',reply_markup:Markup.inlineKeyboard([[Markup.button.callback('↩ Back to markets','markets:'+kind)]])});}catch(e){console.error('Market detail failed '+symbol+':',e);return ctx.reply('Could not load a fresh quote for '+symbol+'.');}});
async function start(){await migrate();ready=true;console.log('V4 database ready; starting market scanners and Telegram polling');launchTelegramWithRetry().catch(e=>{console.error('Telegram startup failed:',e);ready=false;process.exit(1);});await Promise.all([stocks(),crypto()]);const a=setInterval(stocks,config.stockScanInterval),b=setInterval(crypto,config.cryptoScanInterval);const stop=async sig=>{if(stopping)return;stopping=true;ready=false;clearInterval(a);clearInterval(b);health.close();try{bot.stop(sig);}catch{}await closePool();process.exit(0);};process.once('SIGINT',()=>stop('SIGINT'));process.once('SIGTERM',()=>stop('SIGTERM'));}
start().catch(e=>{console.error('Startup failed:',e);process.exit(1);});
