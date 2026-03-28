/**
 * Entry: wire DOM to the game controller. Must be loaded as `type="module"` (requires a local server for file://).
 */
import { initGame } from "./game.js";

initGame({
  playfield: document.getElementById("playfield"),
  particles: document.getElementById("particles"),
  screenStart: document.getElementById("screen-start"),
  screenGame: document.getElementById("screen-game"),
  gameHud: document.getElementById("game-hud"),
  scoreValue: document.getElementById("score-value"),
  levelLabel: document.getElementById("level-label"),
  timerDisplay: document.getElementById("timer-display"),
  levelPlannedLine: document.getElementById("level-planned-line"),
  btnPlay: document.getElementById("btn-play"),
  btnQuit: document.getElementById("btn-quit"),
  btnSound: document.getElementById("btn-sound"),
  btnHelp: document.getElementById("btn-help"),
  modalHelp: document.getElementById("modal-help"),
  btnHelpClose: document.getElementById("btn-help-close"),
  hintText: document.getElementById("hint-text"),
  lastScoreLine: document.getElementById("last-score-line"),
  modalResult: document.getElementById("modal-result"),
  resultTitle: document.getElementById("result-title"),
  resultSummary: document.getElementById("result-summary"),
  resultStats: document.getElementById("result-stats"),
  btnResultNext: document.getElementById("btn-result-next"),
  btnResultRetry: document.getElementById("btn-result-retry"),
  btnResultMenu: document.getElementById("btn-result-menu"),
});
