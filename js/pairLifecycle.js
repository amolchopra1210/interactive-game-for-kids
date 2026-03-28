export function escapePairIdForSelector(pairId) {
  const s = String(pairId);
  return typeof CSS !== "undefined" && CSS.escape ? CSS.escape(s) : s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

/**
 * @param {HTMLElement | null} playfield
 * @param {() => boolean} getRoundEnded
 * @param {{ current: HTMLElement | null }} selectedBubbleRef
 * @param {() => void} clearSelection
 */
export function schedulePairLifetime(playfield, pairId, lifetime, getRoundEnded, selectedBubbleRef, clearSelection) {
  window.setTimeout(() => {
    if (!playfield || getRoundEnded()) return;
    const sel = `.bubble[data-pair-id="${escapePairIdForSelector(pairId)}"]`;
    const pair = playfield.querySelectorAll(sel);
    pair.forEach((bubble) => {
      if (!bubble.parentNode || bubble.parentNode !== playfield) return;
      if (bubble.classList.contains("bubble--popping")) return;
      if (selectedBubbleRef.current === bubble) clearSelection();
      bubble.style.transition = "opacity 0.4s ease, transform 0.4s ease";
      bubble.style.opacity = "0";
      bubble.style.transform = "scale(0.6)";
      window.setTimeout(() => {
        if (bubble.parentNode === playfield) bubble.remove();
      }, 400);
    });
  }, lifetime);
}
