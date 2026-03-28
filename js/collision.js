import {
  LAYOUT_GAP,
  PAIR_PLACE_INNER_ATTEMPTS,
  PLACEMENT_MAX_ATTEMPTS,
  PLAYFIELD_BOTTOM_MARGIN,
  PLAYFIELD_SIDE_MARGIN,
  PLAYFIELD_TOP_MARGIN,
} from "./constants.js";

export function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh, gap) {
  const G = gap;
  const sepX = ax + aw + G <= bx || bx + bw + G <= ax;
  const sepY = ay + ah + G <= by || by + bh + G <= ay;
  return !sepX && !sepY;
}

/**
 * Collision helpers bound to a playfield element (layout rects, no transform).
 * @param {HTMLElement} playfield
 */
export function createCollisionApi(playfield) {
  function bubbleLayoutRect(el) {
    if (!playfield || !el || !el.parentNode) return null;
    return {
      left: el.offsetLeft,
      top: el.offsetTop,
      width: el.offsetWidth,
      height: el.offsetHeight,
    };
  }

  function getPlayfieldRect() {
    return playfield ? playfield.getBoundingClientRect() : { left: 0, top: 0 };
  }

  function bubbleRectRelative(el) {
    if (!playfield || !el || !el.parentNode) return null;
    const pf = getPlayfieldRect();
    const r = el.getBoundingClientRect();
    return {
      left: r.left - pf.left,
      top: r.top - pf.top,
      width: r.width,
      height: r.height,
    };
  }

  function getPeekRectRelative() {
    if (!playfield) return null;
    const peek = playfield.querySelector(".peek");
    if (!peek || !peek.parentNode) return null;
    return bubbleLayoutRect(peek);
  }

  function collectObstacleRects(excludeBubble) {
    const rects = [];
    if (!playfield) return rects;
    playfield.querySelectorAll(".bubble:not(.bubble--popping)").forEach((el) => {
      if (el === excludeBubble) return;
      const br = bubbleLayoutRect(el);
      if (br) rects.push(br);
    });
    const peek = getPeekRectRelative();
    if (peek) rects.push(peek);
    return rects;
  }

  function positionOverlapsObstacles(nx, ny, nw, nh, gap, obstacles) {
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (rectsOverlap(nx, ny, nw, nh, o.left, o.top, o.width, o.height, gap)) {
        return true;
      }
    }
    return false;
  }

  function findPairPlacement(size, w, h) {
    const minX = PLAYFIELD_SIDE_MARGIN;
    const minY = PLAYFIELD_TOP_MARGIN;
    const maxX = w - size - PLAYFIELD_SIDE_MARGIN;
    const maxY = h - size - PLAYFIELD_BOTTOM_MARGIN;
    if (maxX < minX || maxY < minY) return null;

    for (let attempt = 0; attempt < PLACEMENT_MAX_ATTEMPTS; attempt++) {
      const obstacles = collectObstacleRects(null);
      const x1 = minX + Math.random() * (maxX - minX);
      const y1 = minY + Math.random() * (maxY - minY);
      if (positionOverlapsObstacles(x1, y1, size, size, LAYOUT_GAP, obstacles)) continue;

      const obstaclesWithFirst = obstacles.concat([{ left: x1, top: y1, width: size, height: size }]);
      for (let k = 0; k < PAIR_PLACE_INNER_ATTEMPTS; k++) {
        const x2 = minX + Math.random() * (maxX - minX);
        const y2 = minY + Math.random() * (maxY - minY);
        if (rectsOverlap(x1, y1, size, size, x2, y2, size, size, LAYOUT_GAP)) continue;
        if (positionOverlapsObstacles(x2, y2, size, size, LAYOUT_GAP, obstaclesWithFirst)) continue;
        return { x1, y1, x2, y2 };
      }
    }
    return null;
  }

  function pairOverlapsAnythingLayout(b1, b2) {
    if (!playfield) return false;
    const l1 = parseFloat(b1.style.left) || 0;
    const t1 = parseFloat(b1.style.top) || 0;
    const w1 = b1.offsetWidth;
    const h1 = b1.offsetHeight;
    const l2 = parseFloat(b2.style.left) || 0;
    const t2 = parseFloat(b2.style.top) || 0;
    const w2 = b2.offsetWidth;
    const h2 = b2.offsetHeight;
    if (rectsOverlap(l1, t1, w1, h1, l2, t2, w2, h2, LAYOUT_GAP)) return true;

    const others = playfield.querySelectorAll(".bubble:not(.bubble--popping)");
    for (let i = 0; i < others.length; i++) {
      const o = others[i];
      if (o === b1 || o === b2) continue;
      const lo = parseFloat(o.style.left) || 0;
      const to = parseFloat(o.style.top) || 0;
      const wo = o.offsetWidth;
      const ho = o.offsetHeight;
      if (rectsOverlap(l1, t1, w1, h1, lo, to, wo, ho, LAYOUT_GAP)) return true;
      if (rectsOverlap(l2, t2, w2, h2, lo, to, wo, ho, LAYOUT_GAP)) return true;
    }

    const peek = getPeekRectRelative();
    if (peek) {
      if (rectsOverlap(l1, t1, w1, h1, peek.left, peek.top, peek.width, peek.height, LAYOUT_GAP)) return true;
      if (rectsOverlap(l2, t2, w2, h2, peek.left, peek.top, peek.width, peek.height, LAYOUT_GAP)) return true;
    }
    return false;
  }

  return {
    bubbleLayoutRect,
    bubbleRectRelative,
    getPeekRectRelative,
    collectObstacleRects,
    positionOverlapsObstacles,
    findPairPlacement,
    pairOverlapsAnythingLayout,
  };
}
