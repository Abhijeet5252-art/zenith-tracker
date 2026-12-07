// Web Audio API Procedural Ambient Sound Mixer, Chime & Mechanical Keyboard Click Engine
import { AmbientSoundType } from '../types';

let audioCtx: AudioContext | null = null;

// Single persistent AudioContext with lazy initialization and battery-efficient lifecycle management
function getAudioContext(): AudioContext {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

// Suspend audio context when idle or muted to release DSP hardware and save mobile battery
export function suspendAudioEngine(): void {
  if (audioCtx && audioCtx.state === 'running') {
    audioCtx.suspend().catch(() => {});
  }
}

// Native Mobile Haptic Feedback Helper
export function triggerHaptic(type: 'light' | 'medium' | 'success' | 'achievement' = 'light'): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      if (type === 'light') {
        navigator.vibrate(12);
      } else if (type === 'medium') {
        navigator.vibrate(25);
      } else if (type === 'success') {
        navigator.vibrate([15, 30, 20]);
      } else if (type === 'achievement') {
        navigator.vibrate([30, 50, 60]);
      }
    } catch {
      // Ignore vibration errors on unsupported device configurations
    }
  }
}

// 1. Completion & Milestone Chimes
export function playCompletionChime(): void {
  triggerHaptic('achievement');
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    // Radiant harmonic pentatonic chord (E5, G#5, B5, E6)
    const freqs = [659.25, 830.61, 987.77, 1318.51];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);
      
      gain.gain.setValueAtTime(0, now + idx * 0.1);
      gain.gain.linearRampToValueAtTime(0.18, now + idx * 0.1 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.1 + 2.0);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 2.2);
    });
  } catch (err) {
    console.warn('Audio chime error:', err);
  }
}

// 2. Mechanical Keyboard & Tactile Haptic Audio Feedback
export function playHapticClick(type: 'thock' | 'crisp' | 'subtle' = 'thock'): void {
  triggerHaptic(type === 'thock' ? 'medium' : 'light');
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    if (type === 'thock') {
      // Deep mechanical switch "thock" sound (Holy Panda / Lubed Linear profile)
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140 + Math.random() * 20, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.035);

      oscGain.gain.setValueAtTime(0.22, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.045);

      // Transient noise
      const noiseBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.015), ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.003));
      }
      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1200;

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.12, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);

      noiseSource.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noiseSource.start(now);
    } else if (type === 'crisp') {
      // Crisp click
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1800 + Math.random() * 200, now);
      osc.frequency.exponentialRampToValueAtTime(400, now + 0.02);

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.03);
    } else {
      // Subtle UI micro-tap
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.02);
    }
  } catch {
    // Graceful fallback for audio policy
  }
}

// Synthesized tactile Paper Tear / Page Rip Audio Effect
export function playPaperTearSound(): void {
  triggerHaptic('achievement');
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    // Multi-burst friction and tearing noise
    const duration = 0.35;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      const t = i / ctx.sampleRate;
      // Irregular friction envelope simulating fibrous paper ripping
      const envelope = Math.sin(t * Math.PI / duration) * (0.6 + 0.4 * Math.sin(t * 120));
      const crackle = Math.random() > 0.88 ? (Math.random() * 2 - 1) * 1.5 : (Math.random() * 2 - 1) * 0.4;
      output[i] = crackle * envelope;
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(800, now + duration);
    filter.Q.value = 2.5;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    whiteNoise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    whiteNoise.start(now);
    whiteNoise.stop(now + duration + 0.05);
  } catch (err) {
    console.warn('Paper tear audio err:', err);
  }
}

// 3. Multi-Channel Procedural Ambient Sound Mixer Engine
export interface AmbientMixerState {
  rainVolume: number;
  whiteNoiseVolume: number;
  oceanVolume: number;
  binauralVolume: number;
  masterVolume: number;
  isPlaying: boolean;
  isMuted?: boolean;
}

export interface AmbientMixState {
  rain: number;
  whitenoise: number; // Coffee Shop White Noise
  ocean: number;
  binaural: number;
  masterVolume: number;
  activePreset: string;
  isMuted?: boolean;
}

interface ActiveMixerChannels {
  masterGain: GainNode;
  rainGain: GainNode;
  whiteNoiseGain: GainNode;
  oceanGain: GainNode;
  binauralGain: GainNode;
  stopAll: () => void;
}

let activeMixer: ActiveMixerChannels | null = null;
let mixerCurrentMasterVol = 0.65;

export function startAmbientMixer(state: AmbientMixerState): void {
  try {
    stopAmbientMixer();
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    mixerCurrentMasterVol = state.masterVolume;

    const targetMaster = state.isMuted ? 0 : Math.max(0, Math.min(1, state.masterVolume * 0.45));
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(targetMaster, now + 0.3);
    masterGain.connect(ctx.destination);

    const cleanupFns: (() => void)[] = [];

    // --- Track 1: 🌧️ Ambient Rain (Pink / Brownian Noise + Lowpass Cascades) ---
    const rainGain = ctx.createGain();
    rainGain.gain.setValueAtTime(state.rainVolume, now);
    rainGain.connect(masterGain);

    const rainBuffer = ctx.createBuffer(2, 4 * ctx.sampleRate, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const rainData = rainBuffer.getChannelData(c);
      let lastOut = 0.0;
      for (let i = 0; i < rainData.length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + (0.02 * white)) / 1.02;
        rainData[i] = (lastOut * 3.5) + (Math.random() * 0.04);
      }
    }
    const rainBufferSource = ctx.createBufferSource();
    rainBufferSource.buffer = rainBuffer;
    rainBufferSource.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.value = 1400;

    rainBufferSource.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainBufferSource.start();

    cleanupFns.push(() => {
      try {
        rainBufferSource.stop();
        rainBufferSource.disconnect();
        rainFilter.disconnect();
      } catch {}
    });

    // --- Track 2: 🌊 Ocean Waves (Rhythmic Swell via Cutoff LFO) ---
    const oceanGain = ctx.createGain();
    oceanGain.gain.setValueAtTime(state.oceanVolume * 0.9, now);
    oceanGain.connect(masterGain);

    const oceanBuffer = ctx.createBuffer(2, 6 * ctx.sampleRate, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const oceanData = oceanBuffer.getChannelData(c);
      let val = 0;
      for (let i = 0; i < oceanData.length; i++) {
        const noise = Math.random() * 2 - 1;
        val = 0.96 * val + 0.04 * noise;
        oceanData[i] = val * 2.8;
      }
    }
    const oceanBufferSource = ctx.createBufferSource();
    oceanBufferSource.buffer = oceanBuffer;
    oceanBufferSource.loop = true;

    const oceanFilter = ctx.createBiquadFilter();
    oceanFilter.type = 'lowpass';
    oceanFilter.frequency.value = 650;
    oceanFilter.Q.value = 1.8;

    // Ocean swell LFO (Modulates cutoff frequency for rhythmic surging wave)
    const oceanLFO = ctx.createOscillator();
    oceanLFO.type = 'sine';
    oceanLFO.frequency.value = 0.12; // ~8.3s cycle per swell

    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 350; // Sweeps cutoff between 300Hz and 1000Hz
    oceanLFO.connect(lfoGain);
    lfoGain.connect(oceanFilter.frequency);

    oceanBufferSource.connect(oceanFilter);
    oceanFilter.connect(oceanGain);

    oceanLFO.start();
    oceanBufferSource.start();

    cleanupFns.push(() => {
      try {
        oceanBufferSource.stop();
        oceanLFO.stop();
        oceanBufferSource.disconnect();
        oceanFilter.disconnect();
        oceanLFO.disconnect();
      } catch {}
    });

    // --- Track 3: ☕ Coffee Shop White Noise (Warm Filtered Noise with Low-Mid Cafe Resonance) ---
    const whiteNoiseGain = ctx.createGain();
    whiteNoiseGain.gain.setValueAtTime(state.whiteNoiseVolume * 0.85, now);
    whiteNoiseGain.connect(masterGain);

    const coffeeBuffer = ctx.createBuffer(2, 3 * ctx.sampleRate, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const cData = coffeeBuffer.getChannelData(c);
      let brown = 0.0;
      for (let i = 0; i < cData.length; i++) {
        const r = Math.random() * 2 - 1;
        brown = (brown + 0.03 * r) / 1.03;
        // Blend warm pink/brown background murmur with soft room resonance
        cData[i] = brown * 2.4 + (Math.random() * 0.02 - 0.01);
      }
    }
    const coffeeSource = ctx.createBufferSource();
    coffeeSource.buffer = coffeeBuffer;
    coffeeSource.loop = true;

    // Multi-stage filtering for realistic cafe warmth
    const coffeeFilter = ctx.createBiquadFilter();
    coffeeFilter.type = 'bandpass';
    coffeeFilter.frequency.value = 950;
    coffeeFilter.Q.value = 0.9;

    const coffeeShelving = ctx.createBiquadFilter();
    coffeeShelving.type = 'lowshelf';
    coffeeShelving.frequency.value = 400;
    coffeeShelving.gain.value = 3;

    coffeeSource.connect(coffeeShelving);
    coffeeShelving.connect(coffeeFilter);
    coffeeFilter.connect(whiteNoiseGain);
    coffeeSource.start();

    cleanupFns.push(() => {
      try {
        coffeeSource.stop();
        coffeeSource.disconnect();
        coffeeShelving.disconnect();
        coffeeFilter.disconnect();
      } catch {}
    });

    // --- Track 4: 📻 40Hz Alpha/Gamma Binaural Beats (Dual True Stereo Oscillators) ---
    const binauralGain = ctx.createGain();
    binauralGain.gain.setValueAtTime(state.binauralVolume * 0.85, now);
    binauralGain.connect(masterGain);

    const oscLeft = ctx.createOscillator();
    const oscRight = ctx.createOscillator();
    const merger = ctx.createChannelMerger(2);

    oscLeft.type = 'sine';
    oscLeft.frequency.value = 216; // 216 Hz base carrier
    oscRight.type = 'sine';
    oscRight.frequency.value = 256; // 216 + 40Hz = 256 Hz binaural beat

    const gainL = ctx.createGain();
    const gainR = ctx.createGain();
    gainL.gain.value = 0.5;
    gainR.gain.value = 0.5;

    oscLeft.connect(gainL);
    oscRight.connect(gainR);
    gainL.connect(merger, 0, 0);
    gainR.connect(merger, 0, 1);
    merger.connect(binauralGain);

    oscLeft.start();
    oscRight.start();

    cleanupFns.push(() => {
      try {
        oscLeft.stop();
        oscRight.stop();
        oscLeft.disconnect();
        oscRight.disconnect();
        merger.disconnect();
      } catch {}
    });

    activeMixer = {
      masterGain,
      rainGain,
      whiteNoiseGain,
      oceanGain,
      binauralGain,
      stopAll: () => {
        cleanupFns.forEach((fn) => fn());
      },
    };
  } catch (err) {
    console.warn('Ambient mixer init error:', err);
  }
}

export function updateMixerVolumes(state: AmbientMixerState): void {
  if (!activeMixer || !audioCtx) return;
  const now = audioCtx.currentTime;
  mixerCurrentMasterVol = state.masterVolume;

  const targetMaster = state.isMuted ? 0 : Math.max(0, Math.min(1, state.masterVolume * 0.45));
  activeMixer.masterGain.gain.setTargetAtTime(targetMaster, now, 0.1);
  activeMixer.rainGain.gain.setTargetAtTime(state.rainVolume, now, 0.08);
  activeMixer.whiteNoiseGain.gain.setTargetAtTime(state.whiteNoiseVolume * 0.85, now, 0.08);
  activeMixer.oceanGain.gain.setTargetAtTime(state.oceanVolume * 0.9, now, 0.08);
  activeMixer.binauralGain.gain.setTargetAtTime(state.binauralVolume * 0.85, now, 0.08);
}

export function smoothFadeMute(muted: boolean, masterVolume: number = mixerCurrentMasterVol): void {
  if (!activeMixer || !audioCtx) return;
  const now = audioCtx.currentTime;
  const target = muted ? 0.0001 : Math.max(0, Math.min(1, masterVolume * 0.45));
  activeMixer.masterGain.gain.cancelScheduledValues(now);
  activeMixer.masterGain.gain.setValueAtTime(activeMixer.masterGain.gain.value, now);
  activeMixer.masterGain.gain.linearRampToValueAtTime(target, now + 0.35);
}

export function stopAmbientMixer(): void {
  if (activeMixer) {
    if (audioCtx) {
      try {
        const now = audioCtx.currentTime;
        activeMixer.masterGain.gain.setValueAtTime(activeMixer.masterGain.gain.value, now);
        activeMixer.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.2);
        setTimeout(() => {
          activeMixer?.stopAll();
          activeMixer = null;
          suspendAudioEngine();
        }, 220);
        return;
      } catch {}
    }
    activeMixer.stopAll();
    activeMixer = null;
    suspendAudioEngine();
  } else {
    suspendAudioEngine();
  }
}

// Convenient facade object for UI components
export const soundMixer = {
  start: (state: AmbientMixState) => {
    startAmbientMixer({
      rainVolume: state.rain,
      whiteNoiseVolume: state.whitenoise,
      oceanVolume: state.ocean,
      binauralVolume: state.binaural,
      masterVolume: state.masterVolume,
      isPlaying: true,
      isMuted: state.isMuted,
    });
  },
  updateChannels: (state: AmbientMixState) => {
    updateMixerVolumes({
      rainVolume: state.rain,
      whiteNoiseVolume: state.whitenoise,
      oceanVolume: state.ocean,
      binauralVolume: state.binaural,
      masterVolume: state.masterVolume,
      isPlaying: true,
      isMuted: state.isMuted,
    });
  },
  smoothMute: (muted: boolean, masterVolume?: number) => {
    smoothFadeMute(muted, masterVolume);
  },
  stop: () => {
    stopAmbientMixer();
  },
};

// Backward compatibility helper
export function startAmbientSound(type: AmbientSoundType, volume = 0.5): void {
  if (type === 'none') {
    stopAmbientMixer();
    return;
  }
  const state: AmbientMixerState = {
    rainVolume: type === 'rain' ? 1.0 : 0,
    oceanVolume: type === 'waves' ? 0.8 : 0,
    whiteNoiseVolume: type === 'whitenoise' ? 1.0 : 0,
    binauralVolume: type === 'binaural' ? 1.0 : 0,
    masterVolume: volume,
    isPlaying: true,
  };
  startAmbientMixer(state);
}

export function setAmbientVolume(volume: number): void {
  if (activeMixer && audioCtx) {
    activeMixer.masterGain.gain.setValueAtTime(Math.max(0, Math.min(1, volume * 0.45)), audioCtx.currentTime);
  }
}

export function stopAmbientSound(): void {
  stopAmbientMixer();
}
