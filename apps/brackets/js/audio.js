/**
 * =========================================================================
 * TORNEO & EQUIPOS v1.0 · SINTETIZADOR WEB AUDIO API (window.BRACKETS_AUDIO)
 * Sin archivos de audio externos.
 * =========================================================================
 */
window.BRACKETS_AUDIO = (function () {
  'use strict';

  let ctx = null;
  let enabled = true;

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function unlock() {
    ensureContext();
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
  }

  function isEnabled() {
    return enabled;
  }

  function tone(freq, duration, type, volume, delay, endFreq) {
    if (!enabled) return;
    const ac = ensureContext();
    if (!ac) return;

    const now = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();

    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.08, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playClick() {
    tone(520, 0.055, 'triangle', 0.055, 0, 380);
  }

  function playAdd() {
    tone(480, 0.08, 'sine', 0.07, 0, 680);
  }

  function playRemove() {
    tone(320, 0.09, 'triangle', 0.06, 0, 170);
  }

  function playShuffle() {
    const notes = [330, 415, 494, 587];
    notes.forEach(function (f, i) {
      tone(f, 0.07, 'sine', 0.045, i * 0.04);
    });
  }

  function playAdvance() {
    tone(523.25, 0.11, 'triangle', 0.08, 0, 659.25);
    tone(783.99, 0.16, 'sine', 0.065, 0.06);
  }

  function playChampion() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach(function (f, i) {
      tone(f, 0.28, 'triangle', 0.09, i * 0.09);
    });
    tone(1046.5, 0.55, 'sine', 0.075, 0.38);
    tone(1318.5, 0.55, 'sine', 0.055, 0.42);
  }

  return {
    unlock: unlock,
    setEnabled: setEnabled,
    isEnabled: isEnabled,
    playClick: playClick,
    playAdd: playAdd,
    playRemove: playRemove,
    playShuffle: playShuffle,
    playAdvance: playAdvance,
    playChampion: playChampion,
  };
})();
