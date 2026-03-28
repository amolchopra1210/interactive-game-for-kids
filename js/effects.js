import { randomItem } from "./utils.js";

/**
 * @param {HTMLElement} parent
 */
export function createSparksSpawner(parent, colors) {
  return function spawnSparks(x, y) {
    const n = 10;
    for (let i = 0; i < n; i++) {
      const el = document.createElement("div");
      el.className = "spark";
      el.style.left = x + "px";
      el.style.top = y + "px";
      el.style.background = randomItem(colors);
      const angle = (Math.PI * 2 * i) / n + Math.random() * 0.4;
      const dist = 40 + Math.random() * 50;
      el.style.setProperty("--tx", Math.cos(angle) * dist + "px");
      el.style.setProperty("--ty", Math.sin(angle) * dist + "px");
      parent.appendChild(el);
      el.addEventListener("animationend", () => el.remove());
    }
  };
}
