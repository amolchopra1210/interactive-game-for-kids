let soundOn = true;
let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  return audioCtx;
}

function beep(freq, duration, type = "sine", gain = 0.12) {
  if (!soundOn) return;
  const ctx = getAudioContext();
  if (!ctx || ctx.state === "suspended") return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.value = gain;
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration);
}

export function getSoundOn() {
  return soundOn;
}

export function setSoundOn(value) {
  soundOn = value;
}

export function resumeAudio() {
  const ctx = getAudioContext();
  if (ctx && ctx.state === "suspended") ctx.resume();
}

export function playPop() {
  beep(520 + Math.random() * 120, 0.08, "sine", 0.1);
  beep(880 + Math.random() * 80, 0.06, "triangle", 0.06);
}

export function playWrong() {
  beep(180, 0.12, "sawtooth", 0.06);
  beep(140, 0.14, "sawtooth", 0.04);
}

export function playPeekSound() {
  beep(660, 0.1, "sine", 0.08);
  beep(880, 0.08, "sine", 0.06);
}
