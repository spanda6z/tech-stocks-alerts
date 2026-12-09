/**
 * Simple prediction / bias engine
 * Uses price change, volume, and range position to generate a short-term bias.
 * Not financial advice — for entertainment & educational purposes.
 */

export function generatePrediction(stock) {
  const changePct = stock.dp || 0;
  const volume = stock.v || 0;
  const avgVolume = stock.avgVolume || volume || 1;
  const volumeRatio = volume / (avgVolume || 1);

  // Where is price in today's range?
  const high = stock.high || stock.h || stock.c;
  const low = stock.low || stock.l || stock.c;
  const range = high - low || 1;
  const positionInRange = (stock.c - low) / range; // 0 = at low, 1 = at high

  // 52-week position (rough)
  let week52Position = 0.5;
  if (stock.week52High && stock.week52Low) {
    const wRange = stock.week52High - stock.week52Low || 1;
    week52Position = (stock.c - stock.week52Low) / wRange;
  }

  // Score components (-100 to +100)
  let momentumScore = Math.max(-60, Math.min(60, changePct * 8)); // strong weight on %
  let volumeScore = 0;
  if (volumeRatio > 2.5) volumeScore = 25;
  else if (volumeRatio > 1.5) volumeScore = 12;
  else if (volumeRatio < 0.6) volumeScore = -10;

  let rangeScore = (positionInRange - 0.5) * 30; // near high = bullish
  let longTermScore = (week52Position - 0.5) * 15;

  let totalScore = momentumScore + volumeScore + rangeScore + longTermScore;
  totalScore = Math.max(-100, Math.min(100, totalScore));

  // Bias label
  let bias = 'Neutral';
  let biasEmoji = '⚖️';
  let confidence = 'Low';

  if (totalScore >= 45) {
    bias = 'Strong Bullish';
    biasEmoji = '🚀';
    confidence = 'High';
  } else if (totalScore >= 20) {
    bias = 'Bullish';
    biasEmoji = '📈';
    confidence = 'Medium';
  } else if (totalScore <= -45) {
    bias = 'Strong Bearish';
    biasEmoji = '🩸';
    confidence = 'High';
  } else if (totalScore <= -20) {
    bias = 'Bearish';
    biasEmoji = '📉';
    confidence = 'Medium';
  }

  // Short insight
  let insight = '';
  if (volumeRatio > 2) {
    insight = 'Unusual volume detected';
  } else if (positionInRange > 0.85 && changePct > 0) {
    insight = 'Pushing into daily highs';
  } else if (positionInRange < 0.15 && changePct < 0) {
    insight = 'Testing daily lows';
  } else if (Math.abs(changePct) > 8) {
    insight = 'High volatility move';
  } else {
    insight = 'Monitoring price action';
  }

  return {
    score: Math.round(totalScore),
    bias,
    biasEmoji,
    confidence,
    insight,
    volumeRatio: volumeRatio.toFixed(2),
  };
}
