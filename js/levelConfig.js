import { LEVEL_SECONDS } from "./constants.js";

/**
 * Difficulty and spawn tuning for a 1-based level index.
 * @param {number} level
 */
export function getLevelConfig(level) {
  const L = Math.max(1, Math.min(level, 50));
  const spawnMs = L === 1 ? 1150 : Math.max(280, 950 - (L - 1) * 65);
  const initialBurst = L === 1 ? 3 : Math.min(5 + Math.floor(L / 2), 10);
  const intervalSpawnTicks = Math.floor((LEVEL_SECONDS * 1000) / spawnMs);
  const plannedBubbleCount = 2 * (initialBurst + intervalSpawnTicks);
  return {
    spawnMs,
    maxBubbles: Math.min(20, 11 + Math.floor((L - 1) / 2)),
    moveMs: Math.max(1400, 2800 - (L - 1) * 70),
    peekMs: Math.max(5000, 7500 - (L - 1) * 200),
    lifetimeMs: Math.max(6500, 15000 - (L - 1) * 350),
    initialBurst,
    plannedBubbleCount,
  };
}
