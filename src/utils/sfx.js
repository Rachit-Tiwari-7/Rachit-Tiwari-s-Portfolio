// Elaborate Web Audio API tactile sound synthesizer for Night Anime portfolio.
// ON by default; gracefully unlocks on the first user gesture.

const STORAGE_KEY = 'rachit_sfx_muted';

let muted = false;
try {
  muted = window.localStorage?.getItem(STORAGE_KEY) === '1';
} catch {
  muted = false;
}

const listeners = new Set();
let audioCtx = null;
let masterGain = null;
let noiseBuffer = null;
const lastPlayedAt = {};

function getContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
    const compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, audioCtx.currentTime);
    compressor.knee.setValueAtTime(18, audioCtx.currentTime);
    compressor.ratio.setValueAtTime(6, audioCtx.currentTime);
    compressor.attack.setValueAtTime(0.004, audioCtx.currentTime);
    compressor.release.setValueAtTime(0.18, audioCtx.currentTime);

    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.42, audioCtx.currentTime);
    masterGain.connect(compressor);
    compressor.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const length = Math.floor(ctx.sampleRate * 1.2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

// Unlock Web Audio cleanly on first interaction
if (typeof window !== 'undefined') {
  const unlock = () => {
    if (!muted) getContext();
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock, { once: true, passive: true });
  window.addEventListener('keydown', unlock, { once: true, passive: true });
}

export function isSfxMuted() {
  return muted;
}

export function setSfxMuted(next) {
  muted = Boolean(next);
  try {
    window.localStorage?.setItem(STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // ignore storage errors
  }
  listeners.forEach((fn) => fn(muted));
  if (!muted) playSfx('chime', true);
}

export function subscribeSfx(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function playTone(ctx, { type = 'sine', freqStart, freqEnd, duration, gain = 0.2, delay = 0 }) {
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd && freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
  }
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(gain, now + Math.min(0.015, duration * 0.25));
  g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(g);
  g.connect(masterGain);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playFilteredNoise(ctx, { filterType = 'bandpass', freqStart, freqEnd, q = 1.4, duration, gain = 0.22, delay = 0 }) {
  const now = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.Q.setValueAtTime(q, now);
  filter.frequency.setValueAtTime(freqStart, now);
  if (freqEnd && freqEnd !== freqStart) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
  }

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(gain, now + Math.min(0.02, duration * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(g);
  g.connect(masterGain);
  src.start(now);
  src.stop(now + duration + 0.02);
}

export function playSfx(type = 'click', force = false) {
  if (muted && !force) return;

  const nowMs = performance.now();
  const minCooldown = type === 'hover' ? 85 : type === 'type' ? 45 : 22;
  if (lastPlayedAt[type] && nowMs - lastPlayedAt[type] < minCooldown) return;
  lastPlayedAt[type] = nowMs;

  const ctx = getContext();
  if (!ctx || !masterGain) return;

  switch (type) {
    case 'click': {
      // Crisp mechanical keycap pop
      playTone(ctx, { type: 'triangle', freqStart: 540, freqEnd: 190, duration: 0.065, gain: 0.24 });
      playTone(ctx, { type: 'sine', freqStart: 1120, freqEnd: 680, duration: 0.035, gain: 0.1 });
      break;
    }

    case 'hover': {
      // Subtle airy micro-tick
      playTone(ctx, { type: 'sine', freqStart: 780, freqEnd: 940, duration: 0.038, gain: 0.06 });
      break;
    }

    case 'card':
    case 'expand': {
      // Smooth 3D slab / preview expand whoosh + harmonic lift
      playFilteredNoise(ctx, { filterType: 'bandpass', freqStart: 380, freqEnd: 1850, q: 1.1, duration: 0.24, gain: 0.16 });
      playTone(ctx, { type: 'triangle', freqStart: 320, freqEnd: 640, duration: 0.18, gain: 0.16 });
      playTone(ctx, { type: 'sine', freqStart: 480, freqEnd: 960, duration: 0.22, gain: 0.11, delay: 0.04 });
      break;
    }

    case 'collapse': {
      // Smooth shrink back into place
      playFilteredNoise(ctx, { filterType: 'bandpass', freqStart: 1500, freqEnd: 340, q: 1.2, duration: 0.2, gain: 0.13 });
      playTone(ctx, { type: 'triangle', freqStart: 520, freqEnd: 240, duration: 0.16, gain: 0.14 });
      break;
    }

    case 'boom': {
      // Multi-layered comic BOOM! explosion
      playTone(ctx, { type: 'sine', freqStart: 150, freqEnd: 36, duration: 0.52, gain: 0.55 });
      playTone(ctx, { type: 'sawtooth', freqStart: 110, freqEnd: 42, duration: 0.36, gain: 0.22 });
      playFilteredNoise(ctx, { filterType: 'lowpass', freqStart: 2400, freqEnd: 140, q: 0.9, duration: 0.55, gain: 0.45 });
      playTone(ctx, { type: 'square', freqStart: 420, freqEnd: 120, duration: 0.14, gain: 0.14, delay: 0.03 });
      break;
    }

    case 'flip': {
      // Layered comic page rustle + soft paper snap
      playFilteredNoise(ctx, { filterType: 'bandpass', freqStart: 700, freqEnd: 3200, q: 1.5, duration: 0.17, gain: 0.24 });
      playFilteredNoise(ctx, { filterType: 'highpass', freqStart: 1800, freqEnd: 4200, q: 0.8, duration: 0.11, gain: 0.14, delay: 0.05 });
      playTone(ctx, { type: 'triangle', freqStart: 220, freqEnd: 110, duration: 0.08, gain: 0.12, delay: 0.04 });
      break;
    }

    case 'power': {
      // Anime city mood / power-up chord sweep
      playTone(ctx, { type: 'sawtooth', freqStart: 220, freqEnd: 440, duration: 0.28, gain: 0.11 });
      playTone(ctx, { type: 'triangle', freqStart: 330, freqEnd: 660, duration: 0.28, gain: 0.14, delay: 0.04 });
      playTone(ctx, { type: 'sine', freqStart: 440, freqEnd: 880, duration: 0.32, gain: 0.14, delay: 0.08 });
      break;
    }

    case 'boost': {
      // Bot thruster & express train whoosh
      playFilteredNoise(ctx, { filterType: 'bandpass', freqStart: 280, freqEnd: 2600, q: 1.8, duration: 0.34, gain: 0.24 });
      playTone(ctx, { type: 'sawtooth', freqStart: 160, freqEnd: 520, duration: 0.26, gain: 0.12 });
      playTone(ctx, { type: 'sine', freqStart: 320, freqEnd: 880, duration: 0.22, gain: 0.12, delay: 0.05 });
      break;
    }

    case 'chime': {
      // Bright 3-note anime sparkle arpeggio
      [587.33, 739.99, 880, 1174.66].forEach((freq, idx) => {
        playTone(ctx, {
          type: 'triangle',
          freqStart: freq,
          freqEnd: freq * 1.01,
          duration: 0.22,
          gain: 0.14,
          delay: idx * 0.055,
        });
      });
      break;
    }

    case 'trophy': {
      // Metallic golden trophy resonance
      playTone(ctx, { type: 'sine', freqStart: 880, freqEnd: 880, duration: 0.36, gain: 0.16 });
      playTone(ctx, { type: 'triangle', freqStart: 1318.5, freqEnd: 1324, duration: 0.32, gain: 0.12, delay: 0.03 });
      playTone(ctx, { type: 'sine', freqStart: 1760, freqEnd: 1760, duration: 0.28, gain: 0.08, delay: 0.06 });
      break;
    }

    case 'paper': {
      // Parchment scroll unroll / roll
      playFilteredNoise(ctx, { filterType: 'bandpass', freqStart: 500, freqEnd: 2200, q: 1.2, duration: 0.38, gain: 0.2 });
      playTone(ctx, { type: 'triangle', freqStart: 260, freqEnd: 390, duration: 0.24, gain: 0.08, delay: 0.05 });
      break;
    }

    case 'pigeon': {
      // Wing flaps + cheerful delivery chime
      for (let i = 0; i < 3; i++) {
        playFilteredNoise(ctx, {
          filterType: 'bandpass',
          freqStart: 420,
          freqEnd: 1100,
          q: 1.6,
          duration: 0.1,
          gain: 0.2,
          delay: i * 0.13,
        });
      }
      playTone(ctx, { type: 'sine', freqStart: 659.25, freqEnd: 880, duration: 0.16, gain: 0.14, delay: 0.25 });
      playTone(ctx, { type: 'sine', freqStart: 880, freqEnd: 1174.66, duration: 0.24, gain: 0.14, delay: 0.36 });
      break;
    }

    case 'type': {
      // Soft pen / nib scratch
      playFilteredNoise(ctx, { filterType: 'highpass', freqStart: 2400, freqEnd: 3600, q: 1.2, duration: 0.032, gain: 0.055 });
      break;
    }

    default:
      playTone(ctx, { type: 'triangle', freqStart: 520, freqEnd: 240, duration: 0.06, gain: 0.18 });
  }
}
