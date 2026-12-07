import test from 'node:test';import assert from 'node:assert/strict';import {isMarketOpen,isUsMarketHoliday} from '../src/marketHours.js';
test('recognizes New Year and Christmas',()=>{assert.equal(isUsMarketHoliday(2026,1,1),true);assert.equal(isUsMarketHoliday(2026,12,25),true);});
test('uses Eastern session boundaries and weekends',()=>{assert.equal(isMarketOpen(new Date('2026-12-07T15:00:00Z')),true);assert.equal(isMarketOpen(new Date('2026-12-07T22:00:00Z')),false);assert.equal(isMarketOpen(new Date('2026-12-06T15:00:00Z')),false);});
