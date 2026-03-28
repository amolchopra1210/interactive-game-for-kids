import { randomItem } from "./utils.js";

/**
 * Spawns a matched pair of bubbles (same emoji + gradient + pair id).
 * @param {object} deps
 */
export function createBubblePairFactory(deps) {
  const {
    playfield,
    getRunning,
    getRoundEnded,
    getLevelConfig,
    totalSpawnedRef,
    pairIdCounterRef,
    selectedBubbleRef,
    clearSelection,
    collision,
    onBubblePointerUp,
    schedulePairLifetimeForPair,
    pairOverlapsAnythingLayout,
    COLORS,
    BUBBLE_EMOJI,
  } = deps;

  return function createBubblePair() {
    if (!getRunning() || getRoundEnded() || !playfield) return;

    const size = 72 + Math.random() * 88;
    const w = playfield.clientWidth;
    const h = playfield.clientHeight;
    const pos = collision.findPairPlacement(size, w, h);
    if (!pos) return;

    totalSpawnedRef.value += 2;

    const emoji = randomItem(BUBBLE_EMOJI);
    const c1 = randomItem(COLORS);
    const c2 = randomItem(COLORS);
    const gradient = `linear-gradient(145deg, ${c1}, ${c2})`;
    const pairId = String(++pairIdCounterRef.value);
    const levelConfig = getLevelConfig();
    const lifetime = levelConfig.lifetimeMs + Math.random() * 4000;

    function makeBubble(left, top) {
      const bubble = document.createElement("button");
      bubble.type = "button";
      bubble.className = "bubble";
      bubble.setAttribute("aria-label", "Bubble");
      bubble.textContent = emoji;
      bubble.dataset.pairId = pairId;
      bubble.style.width = size + "px";
      bubble.style.height = size + "px";
      bubble.style.left = left + "px";
      bubble.style.top = top + "px";
      bubble.style.background = gradient;
      bubble.style.border = "4px solid rgba(255,255,255,0.5)";
      bubble.addEventListener("pointerup", onBubblePointerUp);
      playfield.appendChild(bubble);
      return bubble;
    }

    const b1 = makeBubble(pos.x1, pos.y1);
    const b2 = makeBubble(pos.x2, pos.y2);
    schedulePairLifetimeForPair(pairId, lifetime);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!playfield || !b1.parentNode || !b2.parentNode) return;
        if (pairOverlapsAnythingLayout(b1, b2)) {
          totalSpawnedRef.value -= 2;
          if (selectedBubbleRef.current === b1 || selectedBubbleRef.current === b2) clearSelection();
          b1.remove();
          b2.remove();
        }
      });
    });
  };
}
