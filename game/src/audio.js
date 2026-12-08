// Original sounds made from oscillators, never loaded from a file: a short kick,
// a rising shot sweep, a whistle for the whistle moments and a crowd roar on a goal.
export function createAudio() {
  let context = null;
  function ensure() {
    if (context === null) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) context = new AudioCtx();
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }
  function tone(frequency, endFrequency, duration, type, volume) {
    const ctx = ensure();
    if (ctx === null) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  }
  function kick() {
    tone(180, 60, 0.13, 'triangle', 0.12);
  }
  function shot() {
    tone(240, 720, 0.28, 'sawtooth', 0.09);
  }
  function whistle() {
    tone(1180, 1320, 0.35, 'sine', 0.08);
  }
  function roar() {
    const ctx = ensure();
    if (ctx === null) return;
    const length = Math.floor(ctx.sampleRate * 1.4);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      const fade = 1 - i / length;
      data[i] = (Math.random() * 2 - 1) * fade * fade * 0.35;
    }
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    gain.gain.value = 0.5;
    source.connect(gain).connect(ctx.destination);
    source.start();
  }
  return { kick, shot, whistle, roar, ensure };
}
