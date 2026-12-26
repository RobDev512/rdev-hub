/**
 * =========================================================================
 * PROYECTMAPG · MOTOR DE AUDIO SUTIL (WEB AUDIO API)
 * =========================================================================
 */
window.PMG_AUDIO = (function () {
  'use strict';

  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!enabled) return null;
    try {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (_) {
      return null;
    }
  }

  function blip(freq, dur = 0.06, type = 'sine', vol = 0.08, endFreq = null) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    setEnabled(flag) {
      enabled = Boolean(flag);
    },
    click: () => blip(520, 0.045, 'sine', 0.05, 640),
    check: () => blip(620, 0.08, 'triangle', 0.07, 940),
    move: () => blip(420, 0.07, 'sine', 0.06, 720),
    save: () => {
      blip(523.25, 0.08, 'triangle', 0.07);
      setTimeout(() => blip(783.99, 0.12, 'triangle', 0.08), 75);
    },
    del: () => blip(300, 0.09, 'triangle', 0.06, 160),
  };
})();