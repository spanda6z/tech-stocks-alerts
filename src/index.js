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

validateConfig();
const bot=new Telegraf(config.telegramToken);
let stockBusy=false,cryptoBusy=false,stopping=false,ready=false;
const health=createServer((req,res)=>{if(req.url==='/health'){res.writeHead(ready?200:503,{'content-type':'application/json'});res.end(JSON.stringify({ok:ready,service:'tech-stocks-alerts-v3'}));}else{res.writeHead(404);res.end('not found');}});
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
const mainMenu=()=>Markup.keyboard([['📊 Markets','🚨 Signals'],['📈 Stocks','🪙 Crypto'],['ℹ️ Status','🧪 Test alert']]).resize();
const sendTestAlert=async ctx=>{if(ctx.chat.type!=='private')return ctx.reply('Please use this button in a private chat with the bot.');try{const member=await bot.telegram.getChatMember(config.channelId,ctx.from.id);if(!['creator','administrator'].includes(member.status))return ctx.reply('Only an administrator of the alert channel can run this test.');await bot.telegram.sendMessage(config.channelId,'🧪 <b>TEST ALERT</b>\\n\\nChannel delivery is working. This is a test message, not a trading signal.',{parse_mode:'HTML',disable_web_page_preview:true});return ctx.reply('Test alert sent to the configured channel.',mainMenu());}catch(e){console.error('Test alert failed:',e);return ctx.reply('Could not send the test alert. Check that the bot is an administrator of the channel and can post messages.',mainMenu());}};
bot.start(ctx=>ctx.reply('Welcome to TechForge Markets — V3 is online.\\n\\nUse the buttons below to explore markets, view signals, and check bot status.\\n\\nMarket data and alerts only; no trades are executed.',mainMenu()));
bot.command('menu',ctx=>ctx.reply('Choose an option:',mainMenu()));
bot.hears('📊 Markets',ctx=>ctx.reply('📊 <b>TechForge Markets</b>\\nChoose a market category for live prices and daily movers.\\n\\n<i>Market data only — no trading execution.</i>',{parse_mode:'HTML',reply_markup:categoryKeyboard().reply_markup}));
bot.hears('🚨 Signals',async ctx=>{try{const rows=await getRecentSignals(10);return ctx.reply(rows.length?rows.map((r,i)=>(i+1)+'. '+r.symbol+' · '+r.direction+' · '+r.score+'/100 · '+r.asset_class).join('\\n'):'No recorded signals yet.',mainMenu());}catch{return ctx.reply('Signal history unavailable.',mainMenu());}});
bot.hears('📈 Stocks',ctx=>ctx.reply('Watching stocks: '+config.stockSymbols.join(', '),mainMenu()));
bot.hears('🪙 Crypto',ctx=>ctx.reply('Watching crypto: '+config.cryptoSymbols.join(', '),mainMenu()));
bot.hears('ℹ️ Status',ctx=>ctx.reply('V3 online\\nStocks: '+config.enableStocks+'\\nCrypto: '+config.enableCrypto+'\\nMin score: '+config.minSignalScore+'\\nCooldown: '+config.cooldownMinutes+'m',mainMenu()));
bot.hears('🧪 Test alert',sendTestAlert);
bot.command('testalert',async ctx=>{if(ctx.chat.type!=='private')return ctx.reply('Please run /testalert in a private chat with this bot.');try{const member=await bot.telegram.getChatMember(config.channelId,ctx.from.id);if(!['creator','administrator'].includes(member.status))return ctx.reply('Only an administrator of the alert channel can run this test.');await bot.telegram.sendMessage(config.channelId,'🧪 <b>TEST ALERT</b>\n\nChannel delivery is working. This is a test message, not a trading signal.',{parse_mode:'HTML',disable_web_page_preview:true});return ctx.reply('Test alert sent to the configured channel.');}catch(e){console.error('Test alert failed:',e);return ctx.reply('Could not send the test alert. Check that the bot is an administrator of the channel and can post messages.');}});\nbot.command('status',ctx=>ctx.reply('V3 online\nStocks: '+config.enableStocks+'\nCrypto: '+config.enableCrypto+'\nMin score: '+config.minSignalScore+'\nCooldown: '+config.cooldownMinutes+'m'));
bot.command('top',async ctx=>{try{const rows=await getRecentSignals(10);return ctx.reply(rows.length?rows.map((r,i)=>(i+1)+'. '+r.symbol+' · '+r.direction+' · '+r.score+'/100 · '+r.asset_class).join('\n'):'No recorded signals yet.');}catch{return ctx.reply('Signal history unavailable.');}});
bot.command('stocks',ctx=>ctx.reply('Watching stocks: '+config.stockSymbols.join(', ')));
bot.command('crypto',ctx=>ctx.reply('Watching crypto: '+config.cryptoSymbols.join(', ')));
bot.command('markets',ctx=>ctx.reply('📊 <b>TechForge Markets</b>\nChoose a market category for live prices and daily movers.\n\n<i>Market data only — no trading execution.</i>',{parse_mode:'HTML',reply_markup:categoryKeyboard().reply_markup}));
bot.action('markets:back',async ctx=>{await ctx.answerCbQuery();return ctx.editMessageText('📊 <b>TechForge Markets</b>\nChoose a market category for live prices and daily movers.',{parse_mode:'HTML',reply_markup:categoryKeyboard().reply_markup});});
bot.action(/^markets:(crypto|stocks)$/,async ctx=>{await ctx.answerCbQuery('Loading live prices…');try{return await showBoard(ctx,ctx.match[1],true);}catch(e){console.error('Market board failed:',e);return ctx.reply('Market data is temporarily unavailable.');}});
bot.action(/^market:(crypto|stocks):([A-Z0-9.-]+)$/,async ctx=>{await ctx.answerCbQuery();const [,kind,symbol]=ctx.match;try{const q=kind==='crypto'?await getCryptoQuote(symbol):await getQuote(symbol);const change=Number(q.changePercent);const msg='<b>'+q.symbol+'</b>\nPrice: <b>$'+Number(q.price).toLocaleString('en-US',{maximumFractionDigits:6})+'</b>\n24h move: <b>'+(change>=0?'+':'')+change.toFixed(2)+'%</b>\n\n<i>Read-only quote · not a trade recommendation.</i>';return ctx.reply(msg,{parse_mode:'HTML',reply_markup:Markup.inlineKeyboard([[Markup.button.callback('↩ Back to markets','markets:'+kind)]])});}catch(e){console.error('Market detail failed '+symbol+':',e);return ctx.reply('Could not load a fresh quote for '+symbol+'.');}});
async function start(){await migrate();ready=true;console.log('V3 database ready; starting market scanners and Telegram polling');launchTelegramWithRetry().catch(e=>{console.error('Telegram startup failed:',e);ready=false;process.exit(1);});await Promise.all([stocks(),crypto()]);const a=setInterval(stocks,config.stockScanInterval),b=setInterval(crypto,config.cryptoScanInterval);const stop=async sig=>{if(stopping)return;stopping=true;ready=false;clearInterval(a);clearInterval(b);health.close();try{bot.stop(sig);}catch{}await closePool();process.exit(0);};process.once('SIGINT',()=>stop('SIGINT'));process.once('SIGTERM',()=>stop('SIGTERM'));}
start().catch(e=>{console.error('Startup failed:',e);process.exit(1);});
