// Kartu Senja — bunyi WebAudio (bisa dimatikan dengan M). Tanpa file suara.
export function createSenjaAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function beep(freq, dur, type = 'sine', gain = 0.08, when = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    playCard() { beep(520, 0.09, 'triangle', 0.09); beep(780, 0.08, 'triangle', 0.06, 0.05); },
    combo() { beep(660, 0.08, 'square', 0.05); beep(880, 0.1, 'square', 0.05, 0.07); beep(1174, 0.12, 'square', 0.05, 0.14); },
    hurt() { beep(180, 0.16, 'sawtooth', 0.06); },
    heal() { beep(620, 0.12, 'sine', 0.07); beep(930, 0.14, 'sine', 0.05, 0.08); },
    turn() { beep(440, 0.07, 'triangle', 0.06); },
    win() { [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.16, 'triangle', 0.08, i * 0.11)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => beep(f, 0.18, 'sine', 0.07, i * 0.13)); },
    error() { beep(140, 0.1, 'square', 0.05); },
  };
}
