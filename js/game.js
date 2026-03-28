/**
 * Game orchestration: session state, timers, level flow, input handling, UI binding.
 */
import { COLORS, BUBBLE_EMOJI, LEVEL_SECONDS, LAYOUT_GAP, PEEK_EMOJI, PLAYFIELD_BOTTOM_MARGIN, PLAYFIELD_SIDE_MARGIN, PLAYFIELD_TOP_MARGIN } from "./constants.js";
import { getLevelConfig } from "./levelConfig.js";
import { levelPassed } from "./rules.js";
import { formatClock, shuffleInPlace } from "./utils.js";
import { getSoundOn, playPop, playWrong, resumeAudio, setSoundOn } from "./audio.js";
import { refreshLastScoreLine, saveScore } from "./storage.js";
import { createCollisionApi } from "./collision.js";
import { createSparksSpawner } from "./effects.js";
import { schedulePairLifetime as schedulePairLifetimeBase } from "./pairLifecycle.js";
import { createBubblePairFactory } from "./bubblePair.js";
import { createPeekSpawner } from "./peek.js";

/**
 * @typedef {object} DomRefs
 * @property {HTMLElement | null} playfield
 * @property {HTMLElement | null} particles
 * @property {HTMLElement | null} screenStart
 * @property {HTMLElement | null} screenGame
 * @property {HTMLElement | null} gameHud
 * @property {HTMLElement | null} scoreValue
 * @property {HTMLElement | null} levelLabel
 * @property {HTMLElement | null} timerDisplay
 * @property {HTMLElement | null} levelPlannedLine
 * @property {HTMLElement | null} btnPlay
 * @property {HTMLElement | null} btnQuit
 * @property {HTMLElement | null} btnSound
 * @property {HTMLElement | null} btnHelp
 * @property {HTMLElement | null} modalHelp
 * @property {HTMLElement | null} btnHelpClose
 * @property {HTMLElement | null} hintText
 * @property {HTMLElement | null} lastScoreLine
 * @property {HTMLElement | null} modalResult
 * @property {HTMLElement | null} resultTitle
 * @property {HTMLElement | null} resultSummary
 * @property {HTMLElement | null} resultStats
 * @property {HTMLElement | null} btnResultNext
 * @property {HTMLElement | null} btnResultRetry
 * @property {HTMLElement | null} btnResultMenu
 */

/** @param {DomRefs} dom */
export function initGame(dom) {
  const playfield = dom.playfield;
  const particles = dom.particles;
  if (!playfield || !particles) return;

  const collision = createCollisionApi(playfield);
  const spawnSparks = createSparksSpawner(particles, COLORS);

  let spawnTimer = null;
  let peekTimer = null;
  let moveTimer = null;
  let levelTimerId = null;

  let running = false;
  let roundEnded = false;
  let currentLevel = 1;
  let levelConfig = getLevelConfig(1);
  let secondsLeft = LEVEL_SECONDS;
  let score = 0;
  const totalSpawnedRef = { value: 0 };
  const pairIdCounterRef = { value: 0 };
  const selectedBubbleRef = { current: /** @type {HTMLElement | null} */ (null) };
  let activePeekEl = null;
  let createBubblePair = () => {};

  function getRunning() {
    return running;
  }

  function getRoundEnded() {
    return roundEnded;
  }

  function getLevelConfigNow() {
    return levelConfig;
  }

  function clearSelection() {
    if (selectedBubbleRef.current && selectedBubbleRef.current.parentNode) {
      selectedBubbleRef.current.classList.remove("bubble--selected");
    }
    selectedBubbleRef.current = null;
  }

  function bubbleEmoji(bubble) {
    return (bubble.textContent || "").trim();
  }

  function popBubble(bubble) {
    if (!bubble || !bubble.parentNode) return;
    const rect = bubble.getBoundingClientRect();
    const pf = playfield.getBoundingClientRect();
    const cx = rect.left - pf.left + rect.width / 2;
    const cy = rect.top - pf.top + rect.height / 2;
    spawnSparks(cx, cy);
    bubble.classList.remove("bubble--selected");
    bubble.classList.add("bubble--popping");
    bubble.disabled = true;
    const done = () => bubble.remove();
    bubble.addEventListener("animationend", done, { once: true });
  }

  function shakeBubble(bubble) {
    if (!bubble || !bubble.parentNode) return;
    bubble.classList.add("bubble--shake");
    window.setTimeout(() => bubble.classList.remove("bubble--shake"), 450);
  }

  function updateScoreDisplay() {
    if (dom.scoreValue) dom.scoreValue.textContent = String(score);
  }

  function updateLevelHud() {
    if (dom.levelLabel) dom.levelLabel.textContent = `Level ${currentLevel}`;
  }

  function updatePlannedPopsHud() {
    if (!dom.levelPlannedLine || !levelConfig) return;
    dom.levelPlannedLine.textContent = `About ${levelConfig.plannedBubbleCount} bubbles this level`;
  }

  function updateTimerDisplay() {
    if (!dom.timerDisplay) return;
    dom.timerDisplay.textContent = formatClock(secondsLeft);
    dom.timerDisplay.classList.remove("timer--warn", "timer--urgent");
    if (secondsLeft <= 5 && secondsLeft > 0) {
      dom.timerDisplay.classList.add("timer--urgent");
    } else if (secondsLeft <= 10) {
      dom.timerDisplay.classList.add("timer--warn");
    }
  }

  function onBubblePointerUp(e) {
    if (!running || roundEnded) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    const bubble = /** @type {HTMLElement} */ (e.currentTarget);
    if (bubble.classList.contains("bubble--popping") || bubble.classList.contains("bubble--frozen")) return;

    e.preventDefault();
    e.stopPropagation();
    resumeAudio();

    if (selectedBubbleRef.current === null) {
      selectedBubbleRef.current = bubble;
      bubble.classList.add("bubble--selected");
      return;
    }

    if (selectedBubbleRef.current === bubble) {
      bubble.classList.remove("bubble--selected");
      selectedBubbleRef.current = null;
      return;
    }

    const first = selectedBubbleRef.current;
    const emojiA = bubbleEmoji(first);
    const emojiB = bubbleEmoji(bubble);

    first.classList.remove("bubble--selected");
    selectedBubbleRef.current = null;

    const pairA = first.dataset.pairId || "";
    const pairB = bubble.dataset.pairId || "";
    const samePair = pairA !== "" && pairA === pairB;

    if (emojiA !== "" && emojiA === emojiB && samePair) {
      score += 1;
      updateScoreDisplay();
      playPop();
      popBubble(first);
      window.setTimeout(() => popBubble(bubble), 40);
    } else {
      playWrong();
      shakeBubble(first);
      shakeBubble(bubble);
    }
  }

  function schedulePairLifetimeForPair(pairId, lifetime) {
    schedulePairLifetimeBase(playfield, pairId, lifetime, getRoundEnded, selectedBubbleRef, clearSelection);
  }

  createBubblePair = createBubblePairFactory({
    playfield,
    getRunning,
    getRoundEnded,
    getLevelConfig: getLevelConfigNow,
    totalSpawnedRef,
    pairIdCounterRef,
    selectedBubbleRef,
    clearSelection,
    collision,
    onBubblePointerUp,
    schedulePairLifetimeForPair,
    pairOverlapsAnythingLayout: collision.pairOverlapsAnythingLayout,
    COLORS,
    BUBBLE_EMOJI,
  });

  const spawnPeek = createPeekSpawner({
    playfield,
    getRunning,
    getRoundEnded,
    collision,
    spawnSparks,
    PEEK_EMOJI,
    getActivePeek: () => activePeekEl,
    setActivePeek: (el) => {
      activePeekEl = el;
    },
  });

  function stopGameTimers() {
    if (spawnTimer !== null) {
      window.clearInterval(spawnTimer);
      spawnTimer = null;
    }
    if (peekTimer !== null) {
      window.clearInterval(peekTimer);
      peekTimer = null;
    }
    if (moveTimer !== null) {
      window.clearInterval(moveTimer);
      moveTimer = null;
    }
  }

  function clearLevelTimer() {
    if (levelTimerId !== null) {
      window.clearInterval(levelTimerId);
      levelTimerId = null;
    }
  }

  function freezePlayfield() {
    playfield.querySelectorAll(".bubble").forEach((b) => {
      if (!b.classList.contains("bubble--popping")) b.classList.add("bubble--frozen");
    });
  }

  function hideResultModal() {
    if (dom.modalResult) {
      dom.modalResult.classList.add("hidden");
      dom.modalResult.setAttribute("aria-hidden", "true");
    }
  }

  function showLevelResult() {
    const passed = levelPassed(totalSpawnedRef.value, score);
    const neededEmojis = totalSpawnedRef.value > 0 ? Math.ceil(0.5 * totalSpawnedRef.value) : 0;
    const clearedEmojis = score * 2;

    if (dom.resultTitle) dom.resultTitle.textContent = "Time’s up!";

    if (dom.resultSummary) {
      dom.resultSummary.classList.remove("result-summary--pass", "result-summary--fail");
      if (passed) {
        dom.resultSummary.textContent = "You passed this level!";
        dom.resultSummary.classList.add("result-summary--pass");
      } else {
        dom.resultSummary.textContent = "You didn’t reach 50% — try again!";
        dom.resultSummary.classList.add("result-summary--fail");
      }
    }

    if (dom.resultStats) {
      dom.resultStats.innerHTML = "";
      const items = [
        `Level ${currentLevel}`,
        `Bubbles that appeared: ${totalSpawnedRef.value}`,
        `Pairs matched: ${score} (${clearedEmojis} emojis cleared)`,
        `Needed at least: ${neededEmojis} emojis cleared (50% of ${totalSpawnedRef.value} bubbles)`,
      ];
      if (totalSpawnedRef.value > 0) {
        const pct = Math.min(100, Math.round((clearedEmojis / totalSpawnedRef.value) * 100));
        items.push(`Your result: ${pct}% of bubbles cleared`);
      }
      items.forEach((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        dom.resultStats.appendChild(li);
      });
    }

    if (dom.btnResultNext) {
      dom.btnResultNext.classList.toggle("hidden", !passed);
    }

    if (dom.modalResult) {
      dom.modalResult.classList.remove("hidden");
      dom.modalResult.setAttribute("aria-hidden", "false");
    }

    saveScore(score, currentLevel);
    refreshLastScoreLine(dom.lastScoreLine);
  }

  function finishLevel() {
    if (roundEnded) return;
    roundEnded = true;
    running = false;
    stopGameTimers();
    clearLevelTimer();
    clearSelection();
    freezePlayfield();
    showLevelResult();
  }

  function startLevelTimer() {
    secondsLeft = LEVEL_SECONDS;
    updateTimerDisplay();
    clearLevelTimer();
    levelTimerId = window.setInterval(() => {
      secondsLeft -= 1;
      updateTimerDisplay();
      if (secondsLeft <= 0) {
        clearLevelTimer();
        finishLevel();
      }
    }, 1000);
  }

  function stopGame() {
    running = false;
    roundEnded = true;

    currentLevel = 1;
    levelConfig = getLevelConfig(1);
    score = 0;
    totalSpawnedRef.value = 0;
    pairIdCounterRef.value = 0;
    secondsLeft = LEVEL_SECONDS;

    stopGameTimers();
    clearLevelTimer();
    clearSelection();
    activePeekEl = null;
    hideResultModal();

    if (dom.scoreValue) dom.scoreValue.textContent = "0";
    if (dom.levelLabel) dom.levelLabel.textContent = "Level 1";
    if (dom.timerDisplay) dom.timerDisplay.textContent = formatClock(LEVEL_SECONDS);
    if (dom.levelPlannedLine) dom.levelPlannedLine.textContent = "—";
    if (dom.hintText) {
      dom.hintText.textContent = "Match same emojis before time runs out!";
    }

    playfield.innerHTML = "";
    particles.innerHTML = "";
    if (dom.screenGame) {
      dom.screenGame.classList.add("hidden");
      dom.screenGame.setAttribute("aria-hidden", "true");
    }
    if (dom.gameHud) {
      dom.gameHud.classList.add("hidden");
      dom.gameHud.setAttribute("aria-hidden", "true");
    }
    if (dom.screenStart) {
      dom.screenStart.classList.remove("hidden");
    }
  }

  function startLevel(level) {
    resumeAudio();
    hideResultModal();

    currentLevel = level;
    levelConfig = getLevelConfig(currentLevel);
    score = 0;
    totalSpawnedRef.value = 0;
    pairIdCounterRef.value = 0;
    roundEnded = false;
    running = true;

    updateScoreDisplay();
    updateLevelHud();
    updatePlannedPopsHud();
    clearSelection();

    if (dom.screenStart) dom.screenStart.classList.add("hidden");
    if (dom.screenGame) {
      dom.screenGame.classList.remove("hidden");
      dom.screenGame.setAttribute("aria-hidden", "false");
    }
    if (dom.gameHud) {
      dom.gameHud.classList.remove("hidden");
      dom.gameHud.setAttribute("aria-hidden", "false");
    }

    if (dom.hintText) {
      dom.hintText.textContent = `About ${levelConfig.plannedBubbleCount} bubbles this round — match same emojis before time runs out!`;
    }
    playfield.innerHTML = "";
    particles.innerHTML = "";

    for (let i = 0; i < levelConfig.initialBurst; i++) {
      window.setTimeout(() => createBubblePair(), i * 160);
    }

    spawnTimer = window.setInterval(() => {
      if (roundEnded) return;
      const n = playfield.querySelectorAll(".bubble:not(.bubble--popping)").length;
      if (n + 2 <= levelConfig.maxBubbles) {
        createBubblePair();
      }
    }, levelConfig.spawnMs);

    peekTimer = window.setInterval(spawnPeek, levelConfig.peekMs);

    moveTimer = window.setInterval(() => {
      if (roundEnded || !playfield) return;
      const bubbles = Array.from(
        playfield.querySelectorAll(".bubble:not(.bubble--popping):not(.bubble--frozen)")
      );
      shuffleInPlace(bubbles);
      const pw = playfield.clientWidth;
      const ph = playfield.clientHeight;
      bubbles.forEach((b) => {
        const dx = (Math.random() - 0.5) * 22;
        const dy = (Math.random() - 0.5) * 22;
        const left = parseFloat(b.style.left) || 0;
        const top = parseFloat(b.style.top) || 0;
        const bw = b.offsetWidth;
        const bh = b.offsetHeight;
        const minX = PLAYFIELD_SIDE_MARGIN;
        const minY = PLAYFIELD_TOP_MARGIN;
        const maxX = pw - bw - PLAYFIELD_SIDE_MARGIN;
        const maxY = ph - bh - PLAYFIELD_BOTTOM_MARGIN;
        const nl = Math.max(minX, Math.min(maxX, left + dx));
        const nt = Math.max(minY, Math.min(maxY, top + dy));
        const obstacles = collision.collectObstacleRects(b);
        if (!collision.positionOverlapsObstacles(nl, nt, bw, bh, LAYOUT_GAP, obstacles)) {
          b.style.left = nl + "px";
          b.style.top = nt + "px";
        }
      });
    }, levelConfig.moveMs);

    startLevelTimer();
  }

  function toggleSound() {
    setSoundOn(!getSoundOn());
    if (dom.btnSound) {
      dom.btnSound.textContent = getSoundOn() ? "🔊" : "🔇";
      dom.btnSound.classList.toggle("muted", !getSoundOn());
    }
    resumeAudio();
  }

  if (dom.btnPlay) {
    dom.btnPlay.addEventListener("click", () => startLevel(1));
  }
  if (dom.btnQuit) {
    dom.btnQuit.addEventListener("click", () => {
      if (dom.screenGame && dom.screenGame.classList.contains("hidden")) return;
      saveScore(score, currentLevel);
      stopGame();
      refreshLastScoreLine(dom.lastScoreLine);
    });
  }
  if (dom.btnResultNext) {
    dom.btnResultNext.addEventListener("click", () => startLevel(currentLevel + 1));
  }
  if (dom.btnResultRetry) {
    dom.btnResultRetry.addEventListener("click", () => startLevel(currentLevel));
  }
  if (dom.btnResultMenu) {
    dom.btnResultMenu.addEventListener("click", () => {
      stopGame();
      refreshLastScoreLine(dom.lastScoreLine);
    });
  }
  if (dom.btnSound) {
    dom.btnSound.addEventListener("click", toggleSound);
  }
  if (dom.btnHelp) {
    dom.btnHelp.addEventListener("click", () => {
      if (dom.modalHelp) dom.modalHelp.classList.remove("hidden");
    });
  }
  if (dom.btnHelpClose) {
    dom.btnHelpClose.addEventListener("click", () => {
      if (dom.modalHelp) dom.modalHelp.classList.add("hidden");
    });
  }
  if (dom.modalHelp) {
    dom.modalHelp.addEventListener("click", (e) => {
      if (e.target === dom.modalHelp) dom.modalHelp.classList.add("hidden");
    });
  }

  refreshLastScoreLine(dom.lastScoreLine);
}
