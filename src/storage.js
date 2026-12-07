import {canAlert,recordAlert} from './db.js';import {config} from './config.js';
export async function canSend(s){return canAlert(s.assetClass,s.symbol,s.direction,config.cooldownMinutes);}
export async function markSent(s){return recordAlert(s);}
