// Tiny WebAudio sound kit. The context is created on the first sound only.

export function createAudio() {
  let audioContext = null;

  function ensureContext() {
    try {
      if (!audioContext) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;
        audioContext = new AudioContextClass();
      }
      if (audioContext.state === 'suspended') audioContext.resume();
      return audioContext;
    } catch (error) {
      return null;
    }
  }

  function playTone(startFrequency, endFrequency, duration, type, volume) {
    const context = ensureContext();
    if (!context) return;

    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const now = context.currentTime;

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startFrequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + duration);
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscillator.connect(envelope);
    envelope.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  function kick() {
    playTone(170, 70, 0.09, 'sine', 0.16);
  }

  function shot() {
    playTone(340, 110, 0.16, 'triangle', 0.2);
  }

  function whistle() {
    playTone(1760, 1960, 0.24, 'sine', 0.1);
    playTone(2210, 2080, 0.2, 'sine', 0.05);
  }

  function roar() {
    const context = ensureContext();
    if (!context) return;

    const length = Math.floor(context.sampleRate * 1.15);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      samples[i] = (Math.random() * 2 - 1) * (0.5 + 0.5 * Math.sin(i / length * Math.PI));
    }

    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    const now = context.currentTime;

    source.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.value = 950;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.22, now + 0.12);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);

    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(context.destination);
    source.start(now);
    source.stop(now + 1.15);
  }

  return { kick, shot, whistle, roar, ensureContext };
}
