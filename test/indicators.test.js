import test from 'node:test';import assert from 'node:assert/strict';import {ema,rsi,vwap,analyzeCandles} from '../src/indicators.js';
test('EMA requires enough observations',()=>assert.deepEqual(ema([1,2],3),[]));
test('EMA seeds from period mean',()=>assert.equal(ema([1,2,3,4],3)[0],2));
test('RSI is 100 for monotonic gains',()=>assert.equal(rsi(Array.from({length:20},(_,i)=>i+1)),100));
test('VWAP uses typical price and volume',()=>assert.equal(vwap([{high:12,low:8,close:10,volume:2}]),10));
test('analysis requires 60 candles',()=>assert.throws(()=>analyzeCandles([]),/60 completed candles/));
test('analysis score is bounded',()=>{const cs=Array.from({length:80},(_,i)=>{const close=100+i*.8;return{open:close-.2,high:close+.5,low:close-.5,close,volume:1000+i*10};});const x=analyzeCandles(cs);assert.ok(x.score>=0&&x.score<=100);assert.ok(['bullish','bearish','neutral'].includes(x.direction));});
