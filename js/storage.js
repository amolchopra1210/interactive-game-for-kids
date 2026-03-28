import { STORAGE_HIGH, STORAGE_LAST, STORAGE_LAST_LEVEL } from "./constants.js";

export function saveScore(finalScore, levelReached) {
  try {
    localStorage.setItem(STORAGE_LAST, String(finalScore));
    localStorage.setItem(STORAGE_LAST_LEVEL, String(levelReached));
    const prevHigh = parseInt(localStorage.getItem(STORAGE_HIGH), 10);
    const high = Number.isFinite(prevHigh) ? Math.max(prevHigh, finalScore) : finalScore;
    localStorage.setItem(STORAGE_HIGH, String(high));
  } catch {
    /* ignore */
  }
}

/**
 * @param {HTMLElement | null} lastScoreLine
 */
export function refreshLastScoreLine(lastScoreLine) {
  if (!lastScoreLine) return;
  try {
    const last = localStorage.getItem(STORAGE_LAST);
    const high = localStorage.getItem(STORAGE_HIGH);
    const lv = localStorage.getItem(STORAGE_LAST_LEVEL);
    if (last === null && high === null && lv === null) {
      lastScoreLine.classList.add("hidden");
      lastScoreLine.textContent = "";
      return;
    }
    const parts = [];
    if (last !== null) parts.push(`Last matches: ${last}`);
    if (lv !== null) parts.push(`Level: ${lv}`);
    if (high !== null) parts.push(`Best matches: ${high}`);
    lastScoreLine.textContent = parts.join(" · ");
    lastScoreLine.classList.remove("hidden");
  } catch {
    lastScoreLine.classList.add("hidden");
  }
}
