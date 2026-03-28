import { LAYOUT_GAP } from "./constants.js";
import { rectsOverlap } from "./collision.js";
import { randomItem } from "./utils.js";
import { playPeekSound, resumeAudio } from "./audio.js";

/**
 * Peek-a-boo character that avoids overlapping bubbles.
 */
export function createPeekSpawner(deps) {
  const {
    playfield,
    getRunning,
    getRoundEnded,
    collision,
    spawnSparks,
    PEEK_EMOJI,
    getActivePeek,
    setActivePeek,
  } = deps;

  return function spawnPeek() {
    if (!getRunning() || getRoundEnded() || !playfield || getActivePeek()) return;

    const el = document.createElement("button");
    el.type = "button";
    el.className = "peek";
    el.textContent = randomItem(PEEK_EMOJI);
    el.setAttribute("aria-label", "Tap friend");

    const w = playfield.clientWidth;
    const margin = 16;
    const bottomPad = 80;

    let placed = false;
    for (let attempt = 0; attempt < 32; attempt++) {
      el.style.left = "";
      el.style.right = "";
      el.style.top = "";
      el.style.bottom = "";
      const side = Math.floor(Math.random() * 4);
      if (side === 0) {
        el.style.left = margin + Math.random() * (w * 0.25) + "px";
        el.style.top = margin + "px";
      } else if (side === 1) {
        el.style.right = margin + Math.random() * (w * 0.25) + "px";
        el.style.top = margin + "px";
      } else if (side === 2) {
        el.style.left = margin + Math.random() * (w * 0.4) + "px";
        el.style.bottom = margin + bottomPad + "px";
      } else {
        el.style.right = margin + Math.random() * (w * 0.4) + "px";
        el.style.bottom = margin + bottomPad + "px";
      }

      playfield.appendChild(el);
      const pr = collision.bubbleLayoutRect(el);
      if (!pr) {
        el.remove();
        continue;
      }
      let overlapsBubble = false;
      const bubbles = playfield.querySelectorAll(".bubble:not(.bubble--popping)");
      for (let i = 0; i < bubbles.length; i++) {
        const br = collision.bubbleLayoutRect(bubbles[i]);
        if (br && rectsOverlap(pr.left, pr.top, pr.width, pr.height, br.left, br.top, br.width, br.height, LAYOUT_GAP)) {
          overlapsBubble = true;
          break;
        }
      }
      if (!overlapsBubble) {
        placed = true;
        break;
      }
      el.remove();
    }

    if (!placed) {
      el.remove();
      return;
    }

    setActivePeek(el);

    function clearPeek() {
      if (getActivePeek() === el) setActivePeek(null);
      el.remove();
    }

    let tapped = false;
    function onTap(ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (tapped || getRoundEnded()) return;
      tapped = true;
      resumeAudio();
      playPeekSound();
      const rect = el.getBoundingClientRect();
      const pf = playfield.getBoundingClientRect();
      spawnSparks(rect.left - pf.left + rect.width / 2, rect.top - pf.top + rect.height / 2);
      el.classList.add("peek--leave");
      el.addEventListener("animationend", clearPeek, { once: true });
      window.setTimeout(clearPeek, 600);
    }

    el.addEventListener("click", onTap);
    el.addEventListener("touchend", onTap, { passive: false });

    window.setTimeout(() => {
      if (el.parentNode && !el.classList.contains("peek--leave")) {
        el.classList.add("peek--leave");
        el.addEventListener("animationend", clearPeek, { once: true });
        window.setTimeout(clearPeek, 600);
      }
    }, 4500);
  };
}
