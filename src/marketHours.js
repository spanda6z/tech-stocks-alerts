/**
 * Check if US stock market is currently open
 * Regular hours: Mon-Fri 9:30 AM - 4:00 PM Eastern Time
 */
export function isMarketOpen() {
  const now = new Date();

  // Convert to Eastern Time
  const etString = now.toLocaleString('en-US', { timeZone: 'America/New_York' });
  const et = new Date(etString);

  const day = et.getDay(); // 0 = Sunday, 6 = Saturday
  if (day === 0 || day === 6) return false; // Weekend

  const hours = et.getHours();
  const minutes = et.getMinutes();
  const totalMinutes = hours * 60 + minutes;

  const marketOpen = 9 * 60 + 30;  // 9:30 AM
  const marketClose = 16 * 60;     // 4:00 PM

  return totalMinutes >= marketOpen && totalMinutes < marketClose;
}
