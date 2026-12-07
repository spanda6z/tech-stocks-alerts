const lastAlerted = new Map(); // symbol -> timestamp

export function canAlert(symbol, cooldownMinutes) {
  const last = lastAlerted.get(symbol);
  if (!last) return true;
  const elapsed = (Date.now() - last) / 1000 / 60;
  return elapsed >= cooldownMinutes;
}

export function markAlerted(symbol) {
  lastAlerted.set(symbol, Date.now());
}
