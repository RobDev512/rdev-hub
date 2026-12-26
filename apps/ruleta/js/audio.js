/**
 * =========================================================================
 * RULETA UNIVERSAL v3.2 · MOTOR DE AUDIO WEB AUDIO API (window.RULETA_AUDIO)
 * - 7 estilos sintetizados en tiempo real (Feria, Arcade, Elegante, Casino, Madera, Sci-Fi, Pop)
 * - Progresión tonal para 1 a 6 ruletas simultáneas
 * - Desbloqueo automático para iOS, Android y navegadores de escritorio
 * =========================================================================
 */
(function () {
  'use strict';

  const VALID_SOUND_THEMES = ['feria', 'arcade', 'elegante', 'casino', 'madera', 'scifi', 'pop'];

  let audioCtx = null;
  let masterGain = null;
  let compressor = null;
  let noiseBuffer = null;
  let unlocked = false;

  const cfg = {
    enabled: true,
    volume: 0.8,
    theme: 'feria',
  };

  function configure(next) {
    if (!next || typeof next !== 'object') return;
    if (typeof next.enabled === 'boolean') cfg.enabled = next.enabled;
    if (typeof next.soundEnabled === 'boolean') cfg.enabled = next.soundEnabled;
    if (typeof next.volume === 'number' && next.volume >= 0 && next.volume <= 1) cfg.volume = next.volume;
    if (VALID_SOUND_THEMES.includes(next.theme)) cfg.theme = next.theme;
    if (VALID_SOUND_THEMES.includes(next.soundTheme)) cfg.theme = next.soundTheme;
    syncVolume();
  }

  function getConfig() {
    return { enabled: cfg.enabled, volume: cfg.volume, theme: cfg.theme };
  }

  function unlock() {
    try {
      if (!audioCtx) {
        const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtxClass) return false;
        audioCtx = new AudioCtxClass();

        compressor = audioCtx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-12, audioCtx.currentTime);
        compressor.knee.setValueAtTime(18, audioCtx.currentTime);
        compressor.ratio.setValueAtTime(6, audioCtx.currentTime);
        compressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
        compressor.release.setValueAtTime(0.15, audioCtx.currentTime);

        masterGain = audioCtx.createGain();
        masterGain.gain.setValueAtTime(cfg.enabled ? cfg.volume : 0, audioCtx.currentTime);

        masterGain.connect(compressor);
        compressor.connect(audioCtx.destination);

        const sr = audioCtx.sampleRate;
        const len = Math.floor(sr * 0.45);
        noiseBuffer = audioCtx.createBuffer(1, len, sr);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      }

      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      if (!unlocked) {
        const silentBuf = audioCtx.createBuffer(1, 1, 22050);
        const silentSrc = audioCtx.createBufferSource();
        silentSrc.buffer = silentBuf;
        silentSrc.connect(audioCtx.destination);
        silentSrc.start(0);
        unlocked = true;
      }

      syncVolume();
      return true;
    } catch (err) {
      console.warn('Web Audio API no disponible:', err);
      return false;
    }
  }

  function syncVolume() {
    if (!audioCtx || !masterGain) return;
    const target = cfg.enabled ? cfg.volume : 0;
    masterGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.015);
  }

  function ready() {
    if (!cfg.enabled || cfg.volume <= 0.001) return false;
    if (!audioCtx) unlock();
    if (!audioCtx) return false;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    syncVolume();
    return true;
  }

  function tone({ type = 'sine', freqStart, freqEnd = null, startOffset = 0, duration = 0.1, gain = 0.3, attack = 0.004 }) {
    const now = audioCtx.currentTime + startOffset;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== null && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), now + duration);
    }

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noiseBurst({ filterType = 'bandpass', freqStart = 1800, freqEnd = null, q = 2.0, startOffset = 0, duration = 0.05, gain = 0.4, attack = 0.002 }) {
    if (!noiseBuffer) return;
    const now = audioCtx.currentTime + startOffset;
    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== null) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  function playLaunch() {
    if (!ready()) return;
    const theme = cfg.theme;
    if (theme === 'feria') {
      noiseBurst({ filterType: 'bandpass', freqStart: 300, freqEnd: 2400, q: 1.3, duration: 0.28, gain: 0.46, attack: 0.03 });
      tone({ type: 'triangle', freqStart: 170, freqEnd: 540, duration: 0.22, gain: 0.32, attack: 0.015 });
    } else if (theme === 'arcade') {
      tone({ type: 'square', freqStart: 220, freqEnd: 880, duration: 0.15, gain: 0.2, attack: 0.004 });
      tone({ type: 'sawtooth', freqStart: 330, freqEnd: 1320, startOffset: 0.05, duration: 0.14, gain: 0.14, attack: 0.004 });
    } else if (theme === 'casino') {
      noiseBurst({ filterType: 'bandpass', freqStart: 1400, freqEnd: 3400, q: 2.2, duration: 0.24, gain: 0.36, attack: 0.02 });
      tone({ type: 'sine', freqStart: 880, freqEnd: 1760, duration: 0.18, gain: 0.22, attack: 0.01 });
    } else if (theme === 'madera') {
      [392, 493.88, 587.33].forEach((f, i) => {
        tone({ type: 'sine', freqStart: f, freqEnd: f * 0.98, startOffset: i * 0.045, duration: 0.1, gain: 0.28, attack: 0.002 });
      });
    } else if (theme === 'scifi') {
      tone({ type: 'sawtooth', freqStart: 140, freqEnd: 1200, duration: 0.28, gain: 0.18, attack: 0.01 });
      tone({ type: 'sine', freqStart: 280, freqEnd: 1680, startOffset: 0.03, duration: 0.24, gain: 0.22, attack: 0.01 });
    } else if (theme === 'pop') {
      tone({ type: 'sine', freqStart: 280, freqEnd: 760, duration: 0.11, gain: 0.34, attack: 0.003 });
      tone({ type: 'sine', freqStart: 420, freqEnd: 1080, startOffset: 0.07, duration: 0.12, gain: 0.3, attack: 0.003 });
    } else {
      noiseBurst({ filterType: 'highpass', freqStart: 1200, freqEnd: 4000, q: 0.9, duration: 0.25, gain: 0.2, attack: 0.04 });
      tone({ type: 'sine', freqStart: 392, freqEnd: 784, duration: 0.24, gain: 0.25, attack: 0.02 });
    }
  }

  /**
   * Reproduce un clic físico de pivote.
   * ringOrIndex acepta 'outer' | 'inner' o un índice numérico 0..5 para escalar sutilmente el tono entre N ruletas.
   */
  function playTick(ringOrIndex = 0, speedFactor = 0.5) {
    if (!ready()) return;
    const theme = cfg.theme;
    const sf = Math.max(0, Math.min(1, speedFactor));
    const idx = ringOrIndex === 'inner' ? 1 : ringOrIndex === 'outer' ? 0 : Math.max(0, Math.min(5, Number(ringOrIndex) || 0));
    const isSecondary = idx > 0;
    const pitchMul = 1 + idx * 0.14;

    if (theme === 'feria') {
      const baseBody = (idx === 1 ? 980 : 560) * (idx > 1 ? 1 + (idx - 1) * 0.11 : 1);
      const baseClick = (idx === 1 ? 2800 : 1850) * (idx > 1 ? 1 + (idx - 1) * 0.09 : 1);
      noiseBurst({
        filterType: 'bandpass',
        freqStart: baseClick + sf * 750,
        freqEnd: (baseClick + sf * 750) * 0.55,
        q: 2.5,
        duration: isSecondary ? 0.026 : 0.034,
        gain: isSecondary ? 0.48 : 0.60,
        attack: 0.001,
      });
      tone({
        type: 'triangle',
        freqStart: baseBody + sf * 280,
        freqEnd: isSecondary ? 260 : 150,
        duration: isSecondary ? 0.038 : 0.05,
        gain: isSecondary ? 0.38 : 0.48,
        attack: 0.001,
      });
    } else if (theme === 'arcade') {
      const basePitch = 440 * pitchMul;
      const pitch = basePitch + sf * 320;
      tone({ type: 'square', freqStart: pitch, freqEnd: pitch * 0.65, duration: 0.036, gain: isSecondary ? 0.19 : 0.23, attack: 0.001 });
    } else if (theme === 'casino') {
      const pitch = 1750 * pitchMul + sf * 620;
      noiseBurst({ filterType: 'bandpass', freqStart: pitch * 1.35, freqEnd: pitch * 0.8, q: 4.0, duration: 0.018, gain: 0.48, attack: 0.001 });
      tone({ type: 'sine', freqStart: pitch, freqEnd: pitch * 0.52, duration: 0.026, gain: isSecondary ? 0.32 : 0.40, attack: 0.001 });
    } else if (theme === 'madera') {
      const pitch = 480 * pitchMul + sf * 210;
      tone({ type: 'sine', freqStart: pitch, freqEnd: pitch * 0.88, duration: 0.06, gain: isSecondary ? 0.40 : 0.48, attack: 0.001 });
      tone({ type: 'triangle', freqStart: pitch * 2.7, freqEnd: pitch * 2.1, duration: 0.018, gain: 0.13, attack: 0.001 });
    } else if (theme === 'scifi') {
      const pitch = 820 * pitchMul + sf * 520;
      tone({ type: 'sawtooth', freqStart: pitch, freqEnd: pitch * 0.42, duration: 0.04, gain: isSecondary ? 0.15 : 0.19, attack: 0.001 });
      tone({ type: 'sine', freqStart: pitch * 1.5, freqEnd: pitch * 0.9, duration: 0.03, gain: 0.15, attack: 0.001 });
    } else if (theme === 'pop') {
      const base = 390 * pitchMul + sf * 260;
      tone({ type: 'sine', freqStart: base, freqEnd: base * 1.65, duration: 0.046, gain: isSecondary ? 0.34 : 0.42, attack: 0.002 });
    } else {
      const basePitch = 960 * pitchMul;
      const pitch = basePitch + sf * 360;
      tone({ type: 'sine', freqStart: pitch, freqEnd: pitch * 0.94, duration: 0.05, gain: isSecondary ? 0.32 : 0.38, attack: 0.001 });
      tone({ type: 'triangle', freqStart: pitch * 2, freqEnd: pitch * 1.85, duration: 0.024, gain: 0.11, attack: 0.001 });
    }
  }

  function playWin() {
    if (!ready()) return;
    const theme = cfg.theme;
    if (theme === 'feria') {
      const melody = [
        { f: 523.25, t: 0.00, d: 0.13, g: 0.30 },
        { f: 659.25, t: 0.10, d: 0.13, g: 0.30 },
        { f: 783.99, t: 0.20, d: 0.15, g: 0.33 },
        { f: 1046.5, t: 0.32, d: 0.58, g: 0.42 },
      ];
      melody.forEach((n) => {
        tone({ type: 'triangle', freqStart: n.f, startOffset: n.t, duration: n.d, gain: n.g, attack: 0.008 });
        tone({ type: 'sawtooth', freqStart: n.f, startOffset: n.t, duration: n.d * 0.85, gain: n.g * 0.32, attack: 0.01 });
      });
      noiseBurst({ filterType: 'bandpass', freqStart: 2800, freqEnd: 950, q: 1.0, startOffset: 0.30, duration: 0.2, gain: 0.34, attack: 0.005 });
    } else if (theme === 'arcade') {
      const notes = [
        { f: 523.25, t: 0.00, d: 0.08 },
        { f: 659.25, t: 0.08, d: 0.08 },
        { f: 783.99, t: 0.16, d: 0.08 },
        { f: 1046.5, t: 0.25, d: 0.35 },
      ];
      notes.forEach((n) => {
        tone({ type: 'square', freqStart: n.f, startOffset: n.t, duration: n.d, gain: 0.22, attack: 0.003 });
      });
    } else if (theme === 'casino') {
      const coins = [1318.5, 1760, 2093, 2637, 3136];
      coins.forEach((f, idx) => {
        tone({ type: 'sine', freqStart: f, startOffset: idx * 0.065, duration: 0.35, gain: 0.24, attack: 0.002 });
        tone({ type: 'triangle', freqStart: f * 1.5, startOffset: idx * 0.065, duration: 0.18, gain: 0.1, attack: 0.002 });
      });
    } else if (theme === 'madera') {
      const penta = [523.25, 587.33, 659.25, 783.99, 1046.5];
      penta.forEach((f, idx) => {
        tone({ type: 'sine', freqStart: f, startOffset: idx * 0.075, duration: 0.32, gain: 0.32, attack: 0.002 });
        tone({ type: 'triangle', freqStart: f * 2, startOffset: idx * 0.075, duration: 0.09, gain: 0.09, attack: 0.002 });
      });
    } else if (theme === 'scifi') {
      [440, 659.25, 880, 1318.5].forEach((f, idx) => {
        tone({ type: 'sawtooth', freqStart: f * 0.96, freqEnd: f, startOffset: idx * 0.07, duration: 0.5, gain: 0.13, attack: 0.015 });
        tone({ type: 'sine', freqStart: f, startOffset: idx * 0.07, duration: 0.65, gain: 0.22, attack: 0.015 });
      });
    } else if (theme === 'pop') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        tone({ type: 'sine', freqStart: f * 0.72, freqEnd: f, startOffset: idx * 0.075, duration: 0.16, gain: 0.34, attack: 0.004 });
      });
    } else {
      const chord = [523.25, 659.25, 783.99, 987.77, 1174.66];
      chord.forEach((f, idx) => {
        tone({ type: 'sine', freqStart: f, startOffset: idx * 0.055, duration: 0.78, gain: 0.24, attack: 0.015 });
      });
    }
  }

  function playCompleteFanfare() {
    if (!ready()) return;
    const theme = cfg.theme;
    if (theme === 'feria') {
      const fanfare = [
        { f: 523.25, t: 0.00, d: 0.11, g: 0.30 },
        { f: 659.25, t: 0.09, d: 0.11, g: 0.30 },
        { f: 783.99, t: 0.18, d: 0.11, g: 0.32 },
        { f: 1046.5, t: 0.28, d: 0.15, g: 0.36 },
        { f: 987.77, t: 0.44, d: 0.11, g: 0.30 },
        { f: 1046.5, t: 0.56, d: 0.80, g: 0.44 },
      ];
      fanfare.forEach((n) => {
        tone({ type: 'triangle', freqStart: n.f, startOffset: n.t, duration: n.d, gain: n.g, attack: 0.008 });
        tone({ type: 'sawtooth', freqStart: n.f, startOffset: n.t, duration: n.d * 0.85, gain: n.g * 0.3, attack: 0.01 });
      });
      [523.25, 659.25, 783.99, 1318.5].forEach((f) => {
        tone({ type: 'triangle', freqStart: f, startOffset: 0.56, duration: 0.8, gain: 0.2, attack: 0.015 });
      });
      noiseBurst({ filterType: 'bandpass', freqStart: 3000, freqEnd: 900, q: 1.0, startOffset: 0.54, duration: 0.26, gain: 0.38, attack: 0.005 });
    } else if (theme === 'arcade') {
      const notes = [
        { f: 523.25, t: 0.00, d: 0.08 },
        { f: 659.25, t: 0.08, d: 0.08 },
        { f: 783.99, t: 0.16, d: 0.08 },
        { f: 1046.5, t: 0.24, d: 0.14 },
        { f: 783.99, t: 0.39, d: 0.08 },
        { f: 1046.5, t: 0.48, d: 0.12 },
        { f: 1318.5, t: 0.61, d: 0.52 },
      ];
      notes.forEach((n) => {
        tone({ type: 'square', freqStart: n.f, startOffset: n.t, duration: n.d, gain: 0.24, attack: 0.003 });
      });
    } else if (theme === 'casino') {
      [1318.5, 1567.98, 1760, 2093, 2349.32, 2637.02, 3135.96].forEach((f, idx) => {
        tone({ type: 'sine', freqStart: f, startOffset: idx * 0.065, duration: 0.48, gain: 0.25, attack: 0.002 });
        tone({ type: 'triangle', freqStart: f * 1.5, startOffset: idx * 0.065, duration: 0.22, gain: 0.1, attack: 0.002 });
      });
    } else if (theme === 'madera') {
      const seq = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
      seq.forEach((f, idx) => {
        tone({ type: 'sine', freqStart: f, startOffset: idx * 0.075, duration: 0.42, gain: 0.32, attack: 0.002 });
      });
    } else if (theme === 'scifi') {
      [329.63, 440, 659.25, 880, 1318.5, 1760].forEach((f, idx) => {
        tone({ type: 'sawtooth', freqStart: f * 0.94, freqEnd: f, startOffset: idx * 0.07, duration: 0.65, gain: 0.13, attack: 0.015 });
        tone({ type: 'sine', freqStart: f, startOffset: idx * 0.07, duration: 0.85, gain: 0.22, attack: 0.015 });
      });
    } else if (theme === 'pop') {
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, idx) => {
        tone({ type: 'sine', freqStart: f * 0.72, freqEnd: f, startOffset: idx * 0.075, duration: 0.22, gain: 0.32, attack: 0.004 });
      });
    } else {
      const chord = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98, 2093.0];
      chord.forEach((f, idx) => {
        tone({ type: 'sine', freqStart: f, startOffset: idx * 0.06, duration: 1.05, gain: 0.24, attack: 0.015 });
      });
    }
  }

  function playAdd() {
    if (!ready()) return;
    if (cfg.theme === 'arcade') {
      tone({ type: 'square', freqStart: 520, freqEnd: 880, duration: 0.07, gain: 0.14 });
    } else {
      tone({ type: 'sine', freqStart: 587.33, freqEnd: 880, duration: 0.09, gain: 0.2 });
    }
  }

  function playRemove() {
    if (!ready()) return;
    if (cfg.theme === 'arcade') {
      tone({ type: 'square', freqStart: 420, freqEnd: 190, duration: 0.08, gain: 0.14 });
    } else {
      tone({ type: 'triangle', freqStart: 360, freqEnd: 180, duration: 0.09, gain: 0.2 });
    }
  }

  function playShuffle() {
    if (!ready()) return;
    const freqs = cfg.theme === 'arcade' ? [440, 587, 740, 880] : [523, 659, 784, 1046];
    freqs.forEach((f, i) => {
      tone({
        type: cfg.theme === 'arcade' ? 'square' : 'sine',
        freqStart: f,
        startOffset: i * 0.038,
        duration: 0.065,
        gain: cfg.theme === 'arcade' ? 0.12 : 0.17,
      });
    });
  }

  function playTestPreview(onAutoUnmute) {
    unlock();
    let changed = false;
    if (!cfg.enabled) {
      cfg.enabled = true;
      changed = true;
    }
    if (cfg.volume <= 0.01) {
      cfg.volume = 0.8;
      changed = true;
    }
    if (changed && typeof onAutoUnmute === 'function') {
      onAutoUnmute({ enabled: cfg.enabled, volume: cfg.volume });
    }
    if (!ready()) return;

    playTick(0, 0.8);
    setTimeout(() => playTick(1, 0.65), 110);
    setTimeout(() => playTick(2, 0.45), 220);
    setTimeout(() => {
      if (!ready()) return;
      const theme = cfg.theme;
      if (theme === 'arcade') {
        tone({ type: 'square', freqStart: 659.25, duration: 0.08, gain: 0.2 });
        tone({ type: 'square', freqStart: 1046.5, startOffset: 0.08, duration: 0.22, gain: 0.22 });
      } else if (theme === 'elegante') {
        tone({ type: 'sine', freqStart: 783.99, duration: 0.28, gain: 0.22 });
        tone({ type: 'sine', freqStart: 1174.66, startOffset: 0.06, duration: 0.32, gain: 0.22 });
      } else if (theme === 'casino') {
        tone({ type: 'sine', freqStart: 1760, duration: 0.22, gain: 0.24 });
        tone({ type: 'sine', freqStart: 2637, startOffset: 0.07, duration: 0.28, gain: 0.24 });
      } else if (theme === 'madera') {
        tone({ type: 'sine', freqStart: 659.25, duration: 0.16, gain: 0.3 });
        tone({ type: 'sine', freqStart: 1046.5, startOffset: 0.08, duration: 0.24, gain: 0.32 });
      } else if (theme === 'scifi') {
        tone({ type: 'sawtooth', freqStart: 660, freqEnd: 1320, duration: 0.22, gain: 0.15 });
        tone({ type: 'sine', freqStart: 1320, startOffset: 0.08, duration: 0.28, gain: 0.24 });
      } else if (theme === 'pop') {
        tone({ type: 'sine', freqStart: 480, freqEnd: 880, duration: 0.11, gain: 0.32 });
        tone({ type: 'sine', freqStart: 680, freqEnd: 1180, startOffset: 0.09, duration: 0.14, gain: 0.34 });
      } else {
        tone({ type: 'triangle', freqStart: 783.99, duration: 0.14, gain: 0.26 });
        tone({ type: 'triangle', freqStart: 1046.5, startOffset: 0.09, duration: 0.26, gain: 0.32 });
      }
    }, 360);
  }

  ['pointerdown', 'touchstart', 'click', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, () => unlock(), { passive: true });
  });

  window.RULETA_AUDIO = {
    VALID_SOUND_THEMES,
    configure,
    getConfig,
    unlock,
    syncVolume,
    playLaunch,
    playTick,
    playWin,
    playCompleteFanfare,
    playAdd,
    playRemove,
    playShuffle,
    playTestPreview,
  };
})();
