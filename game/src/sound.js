// Tiny WebAudio blips — no sound files, nothing fetched. Every call is
// guarded: a browser with no audio, or one that refuses it, plays silent.

export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function blip(frequency, seconds, type, gainValue) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(gainValue, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + seconds);
    } catch {
      // Audio is decoration; a failure never stops the game.
    }
  }

  return {
    play() { blip(520, 0.08, 'triangle', 0.08); },
    hit() { blip(180, 0.15, 'sawtooth', 0.06); },
    heal() { blip(660, 0.12, 'sine', 0.07); },
    win() { blip(523, 0.12, 'triangle', 0.09); setTimeout(() => blip(784, 0.2, 'triangle', 0.09), 120); },
    lose() { blip(220, 0.25, 'sawtooth', 0.06); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
