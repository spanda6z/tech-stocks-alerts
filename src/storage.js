import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const ALERTS_FILE = path.join(DATA_DIR, 'alerts.json');
const LAST_ALERTED_FILE = path.join(DATA_DIR, 'lastAlerted.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// In-memory cache
let lastAlerted = new Map();
let alertHistory = [];

// Load persisted data on startup
function loadData() {
  try {
    if (fs.existsSync(LAST_ALERTED_FILE)) {
      const raw = JSON.parse(fs.readFileSync(LAST_ALERTED_FILE, 'utf8'));
      lastAlerted = new Map(Object.entries(raw));
    }
    if (fs.existsSync(ALERTS_FILE)) {
      alertHistory = JSON.parse(fs.readFileSync(ALERTS_FILE, 'utf8'));
    }
  } catch (err) {
    console.error('Failed to load storage:', err.message);
  }
}

function saveLastAlerted() {
  try {
    const obj = Object.fromEntries(lastAlerted);
    fs.writeFileSync(LAST_ALERTED_FILE, JSON.stringify(obj, null, 2));
  } catch (err) {
    console.error('Failed to save lastAlerted:', err.message);
  }
}

function saveAlertHistory() {
  try {
    // Keep only last 500 alerts to avoid huge files
    const toSave = alertHistory.slice(-500);
    fs.writeFileSync(ALERTS_FILE, JSON.stringify(toSave, null, 2));
  } catch (err) {
    console.error('Failed to save alert history:', err.message);
  }
}

loadData();

export function canAlert(symbol, cooldownMinutes) {
  const last = lastAlerted.get(symbol);
  if (!last) return true;
  const elapsed = (Date.now() - last) / 1000 / 60;
  return elapsed >= cooldownMinutes;
}

export function markAlerted(symbol, stockData = {}) {
  lastAlerted.set(symbol, Date.now());
  saveLastAlerted();

  // Track the alert
  const record = {
    symbol,
    name: stockData.name || symbol,
    percent: stockData.dp,
    price: stockData.c,
    change: stockData.d,
    timestamp: new Date().toISOString(),
  };

  alertHistory.push(record);
  saveAlertHistory();
}

export function getStats() {
  const total = alertHistory.length;
  const bySymbol = {};

  for (const alert of alertHistory) {
    bySymbol[alert.symbol] = (bySymbol[alert.symbol] || 0) + 1;
  }

  const topSymbols = Object.entries(bySymbol)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([symbol, count]) => ({ symbol, count }));

  return {
    totalAlerts: total,
    uniqueSymbols: Object.keys(bySymbol).length,
    topSymbols,
    lastAlert: alertHistory[alertHistory.length - 1] || null,
  };
}

export function getRecentAlerts(limit = 10) {
  return alertHistory.slice(-limit).reverse();
}
