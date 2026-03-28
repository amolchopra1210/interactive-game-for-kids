/**
 * Pass/fail for a round: at least half of spawned bubbles cleared via pairs.
 */
export function levelPassed(totalSpawned, matchCount) {
  if (totalSpawned <= 0) return false;
  const clearedEmojis = matchCount * 2;
  const needed = Math.ceil(0.5 * totalSpawned);
  return clearedEmojis >= needed;
}
