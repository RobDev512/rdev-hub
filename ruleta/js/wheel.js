/**
 * =========================================================================
 * RULETA UNIVERSAL v3.2 · MOTOR GRÁFICO CANVAS HD, FÍSICA Y CONFETI
 * (window.RULETA_WHEEL)
 * - Modos 1 y 2 ruletas: Escenario concéntrico clásico (1 rueda completa o 2 anillos)
 * - Modos 3 a 6 ruletas: Cuadrícula de ruletas individuales lado a lado en HD
 * - Rebanadas proporcionales por peso (×1..×20) y selección aleatoria ponderada exacta
 * - Física en tiempo real polígono ↔ pivotes en cada flecha + confeti pantalla completa
 * =========================================================================
 */
(function () {
  'use strict';

  const PALETTES = [
    // R1: Índigo / Rosa / Ámbar / Violeta
    ['#6366f1', '#ec4899', '#f59e0b', '#8b5cf6', '#f43f5e', '#f97316', '#a855f7', '#e11d48', '#3b82f6', '#d946ef'],
    // R2: Cian / Esmeralda / Azul / Turquesa
    ['#06b6d4', '#10b981', '#3b82f6', '#14b8a6', '#0284c7', '#059669', '#0ea5e9', '#22c55e'],
    // R3: Ámbar / Naranja / Coral / Dorado
    ['#f59e0b', '#f97316', '#eab308', '#ef4444', '#fb923c', '#d97706', '#f43f5e', '#fbbf24'],
    // R4: Esmeralda / Lima / Jade / Cian
    ['#10b981', '#22c55e', '#14b8a6', '#84cc16', '#059669', '#06b6d4', '#16a34a', '#2dd4bf'],
    // R5: Fucsia / Violeta / Rosa / Púrpura
    ['#ec4899', '#a855f7', '#d946ef', '#f43f5e', '#8b5cf6', '#e11d48', '#c026d3', '#fb7185'],
    // R6: Cielo / Azul Real / Índigo / Turquesa
    ['#38bdf8', '#3b82f6', '#6366f1', '#06b6d4', '#0284c7', '#818cf8', '#0ea5e9', '#2dd4bf'],
  ];

  const WHEEL_ACCENTS = [
    { hex: '#6366f1', text: '#a5b4fc', border: 'rgba(129, 140, 248, 0.45)', glow: 'rgba(250, 204, 21, 0.95)', dot: '#818cf8' },
    { hex: '#06b6d4', text: '#67e8f9', border: 'rgba(34, 211, 238, 0.48)', glow: 'rgba(103, 232, 249, 0.95)', dot: '#22d3ee' },
    { hex: '#f59e0b', text: '#fcd34d', border: 'rgba(251, 191, 36, 0.48)', glow: 'rgba(253, 224, 71, 0.95)', dot: '#fbbf24' },
    { hex: '#10b981', text: '#6ee7b7', border: 'rgba(52, 211, 153, 0.48)', glow: 'rgba(110, 231, 183, 0.95)', dot: '#34d399' },
    { hex: '#ec4899', text: '#f9a8d4', border: 'rgba(244, 114, 182, 0.48)', glow: 'rgba(249, 168, 212, 0.95)', dot: '#f472b6' },
    { hex: '#38bdf8', text: '#bae6fd', border: 'rgba(125, 211, 252, 0.48)', glow: 'rgba(186, 230, 253, 0.95)', dot: '#38bdf8' },
  ];

  const OUTER_PTR_SHAPE = [
    [24, 53], [6, 16], [5.2, 11], [8, 7.2], [12, 6],
    [36, 6], [40, 7.2], [42.8, 11], [42, 16],
  ];
  const PTR_MAX_DEG = 85;
  const PTR_STEP_DEG = 0.5;

  let deps = null;
  let mainCtx = null;
  let mainCanvasSize = 440;
  let mainOuterPtrGeom = null;
  let mainZoneCache = { size: 0, outer: null, inner: null };

  // Slots individuales para modo 3..6 ruletas
  // Cada slot: { index, wrapper, stage, canvas, ctx, pointerWrap, pointer, size, ptrGeom, zoneCache }
  let multiSlots = [];
  let resizeObservers = [];

  let idleRaf = null;
  let idleUntil = 0;
  let resizeRaf = null;
  let confettiParticles = [];
  let confettiAnimId = null;

  function secureRandom() {
    if (window.crypto && window.crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return arr[0] / 4294967296;
    }
    return Math.random();
  }

  function getWheelDirection(wheelIdx) {
    return wheelIdx % 2 === 0 ? 1 : -1;
  }

  function getWheelAccent(wheelIdx) {
    return WHEEL_ACCENTS[wheelIdx % WHEEL_ACCENTS.length];
  }

  function getWheelColor(wheelIdx, itemIdx, total) {
    const pal = PALETTES[wheelIdx % PALETTES.length];
    if (total > 1 && itemIdx === total - 1 && itemIdx % pal.length === 0) {
      return pal[2 % pal.length];
    }
    return pal[itemIdx % pal.length];
  }

  function shadeColor(hex, percent) {
    const num = parseInt(String(hex || '#6366f1').replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.min(255, Math.max(0, (num >> 16) + amt));
    const G = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amt));
    const B = Math.min(255, Math.max(0, (num & 0x0000ff) + amt));
    return `rgb(${R}, ${G}, ${B})`;
  }

  /**
   * Calcula la geometría angular acumulada de cada opción según su peso.
   */
  function getSlices(items) {
    if (!Array.isArray(items) || items.length === 0) return [];
    let totalWeight = 0;
    const weights = items.map((it) => {
      const w = it && typeof it === 'object' ? Math.max(1, Number(it.weight) || 1) : 1;
      totalWeight += w;
      return w;
    });
    if (totalWeight <= 0) return [];

    const twoPi = 2 * Math.PI;
    const slices = [];
    let cursor = 0;
    for (let i = 0; i < items.length; i++) {
      const span = (weights[i] / totalWeight) * twoPi;
      const obj = items[i] && typeof items[i] === 'object' ? items[i] : { text: String(items[i]), weight: 1 };
      slices.push({
        index: i,
        item: obj,
        text: obj.text,
        weight: weights[i],
        totalWeight,
        startOffset: cursor,
        endOffset: i === items.length - 1 ? twoPi : cursor + span,
        span,
      });
      cursor += span;
    }
    return slices;
  }

  function getIndexAtTop(angle, items) {
    if (!Array.isArray(items) || items.length === 0) return -1;
    if (items.length === 1) return 0;
    const slices = getSlices(items);
    if (!slices.length) return -1;
    const twoPi = 2 * Math.PI;
    const localAngle = (((-Math.PI / 2 - angle) % twoPi) + twoPi) % twoPi;
    for (let i = 0; i < slices.length; i++) {
      if (localAngle >= slices[i].startOffset && localAngle < slices[i].endOffset) {
        return i;
      }
    }
    return slices.length - 1;
  }

  function truncateText(context, text, maxWidth) {
    if (context.measureText(text).width <= maxWidth) return text;
    let trimmed = text;
    while (trimmed.length > 1 && context.measureText(trimmed + '…').width > maxWidth) {
      trimmed = trimmed.slice(0, -1);
    }
    return trimmed + '…';
  }

  function easeOutQuart(t) {
    return 1 - Math.pow(1 - t, 4.3);
  }

  function computeSvgPointerPlacement(size, wrap, pointer, stage) {
    if (!wrap || !pointer) return null;
    const cw = pointer.clientWidth || wrap.offsetWidth;
    const ch = pointer.clientHeight || wrap.offsetHeight;
    if (!cw || !ch) return null;

    const sc = Math.min(cw / 48, ch / 56);
    const offX = (cw - 48 * sc) / 2;
    const offY = (ch - 56 * sc) / 2;

    const totalR = size / 2 - 8;
    const tipY = size / 2 - totalR * 0.915;
    const top = tipY - (offY + 53 * sc);
    wrap.style.top = `${top.toFixed(1)}px`;
    if (stage) stage.style.marginTop = `${Math.max(4, Math.ceil(-top) + 4)}px`;

    const pivotX = size / 2;
    const pivotY = top + ch * 0.18;
    return {
      px: pivotX,
      py: pivotY,
      pad: 1.5 * sc,
      poly: OUTER_PTR_SHAPE.map(([vx, vy]) => [offX + vx * sc - cw / 2, offY + vy * sc - ch * 0.18]),
      pinOrbit: (totalR * 0.945 + totalR) / 2,
      pinR: Math.max(2.3, totalR * 0.015),
    };
  }

  function resizeCanvas() {
    if (!deps) return;
    const state = deps.state;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);

    if (state.wheelCount <= 2) {
      if (deps.canvasWrapper && mainCtx) {
        const rect = deps.canvasWrapper.getBoundingClientRect();
        if (rect.width > 20 && rect.height > 20) {
          const size = Math.max(190, Math.floor(Math.min(rect.width, rect.height)));
          mainCanvasSize = size;
          deps.canvas.width = Math.floor(size * dpr);
          deps.canvas.height = Math.floor(size * dpr);
          mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          mainOuterPtrGeom = computeSvgPointerPlacement(size, deps.pointerWrap, deps.pointer, deps.stage);
        }
      }
    } else {
      for (let i = 0; i < state.wheelCount; i++) {
        const slot = multiSlots[i];
        if (!slot || !slot.wrapper || !slot.ctx) continue;
        const rect = slot.wrapper.getBoundingClientRect();
        if (rect.width <= 20 || rect.height <= 20) continue;
        const size = Math.max(150, Math.floor(Math.min(rect.width, rect.height)));
        slot.size = size;
        slot.canvas.width = Math.floor(size * dpr);
        slot.canvas.height = Math.floor(size * dpr);
        slot.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        slot.ptrGeom = computeSvgPointerPlacement(size, slot.pointerWrap, slot.pointer, slot.stage);
      }
    }

    drawWheel();
    kickIdlePhysics();
  }

  function scheduleResize() {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = null;
      resizeCanvas();
    });
  }

  function getInnerPointerDims(totalR, cy) {
    const t = Math.max(5.5, totalR * 0.032);
    const tipY = cy - totalR * 0.565 + t * 0.55;
    const pivotY = cy - totalR * 0.628;
    return { t, tipY, pivotY, len: tipY - pivotY, halfW: t * 0.78 };
  }

  // =========================================================================
  // RENDERIZADO DE ANILLOS Y RUEDAS EN CANVAS HD
  // =========================================================================

  function drawEmptySingleWheel(c, cx, cy, rOuter, size, accentBorder, shortHint) {
    c.save();
    c.beginPath();
    c.arc(cx, cy, rOuter, 0, Math.PI * 2);
    c.fillStyle = '#0f172a';
    c.fill();

    c.beginPath();
    c.arc(cx, cy, Math.max(20, rOuter - 12), 0, Math.PI * 2);
    c.setLineDash([7, 7]);
    c.lineWidth = 1.8;
    c.strokeStyle = accentBorder || 'rgba(129, 140, 248, 0.35)';
    c.stroke();
    c.setLineDash([]);

    c.fillStyle = '#e2e8f0';
    c.font = `800 ${Math.max(11, size * 0.042)}px Inter, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(shortHint ? '+ Mínimo 2 opciones' : '+ Agrega al menos 2 opciones', cx, cy - rOuter * 0.5);

    c.fillStyle = '#94a3b8';
    c.font = `600 ${Math.max(9.5, size * 0.033)}px Inter, sans-serif`;
    c.fillText(shortHint ? 'Edita esta ruleta →' : 'Agrega opciones en el panel →', cx, cy + rOuter * 0.5);
    c.restore();
  }

  function drawEmptyRingBand(c, cx, cy, rInner, rOuter, label, strokeHex) {
    c.save();
    c.beginPath();
    c.arc(cx, cy, rOuter, 0, Math.PI * 2);
    c.arc(cx, cy, rInner, 0, Math.PI * 2, true);
    c.fillStyle = '#0f172a';
    c.fill();

    const midR = (rInner + rOuter) / 2;
    c.beginPath();
    c.arc(cx, cy, midR, 0, Math.PI * 2);
    c.setLineDash([6, 7]);
    c.lineWidth = 1.6;
    c.strokeStyle = strokeHex;
    c.globalAlpha = 0.35;
    c.stroke();
    c.globalAlpha = 1;
    c.setLineDash([]);

    const band = rOuter - rInner;
    c.fillStyle = '#94a3b8';
    c.font = `700 ${Math.max(9.5, Math.min(13.5, band * 0.16))}px Inter, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(truncateText(c, label, rOuter * 1.15), cx, cy - midR);
    c.restore();
  }

  function drawFinishedCanvasState(c, cx, cy, outerR, hubR, size, compact) {
    c.save();
    const grad = c.createRadialGradient(cx, cy, hubR, cx, cy, outerR);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.55, '#0d262b');
    grad.addColorStop(1, '#0f1e36');
    c.beginPath();
    c.arc(cx, cy, outerR, 0, Math.PI * 2);
    c.fillStyle = grad;
    c.fill();

    c.beginPath();
    c.arc(cx, cy, outerR * 0.62, 0, Math.PI * 2);
    c.lineWidth = 1.5;
    c.strokeStyle = 'rgba(52, 211, 153, 0.35)';
    c.stroke();

    c.fillStyle = '#34d399';
    c.font = `900 ${Math.max(12.5, size * (compact ? 0.055 : 0.048))}px Inter, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.shadowColor = 'rgba(16, 185, 129, 0.45)';
    c.shadowBlur = 10;
    c.fillText(compact ? '¡Terminado! ✓' : '¡Sorteo Terminado! ✓', cx, cy - outerR * 0.48);

    c.shadowBlur = 0;
    c.fillStyle = '#cbd5e1';
    c.font = `600 ${Math.max(9.5, size * 0.032)}px Inter, sans-serif`;
    c.fillText(compact ? 'Ver resumen' : 'Revisa el resumen o inicia uno nuevo', cx, cy + outerR * 0.48);
    c.restore();
  }

  function drawRingPins(c, cx, cy, orbitR, slices, angle, pinR, fillColor) {
    if (!slices || slices.length <= 1) return;
    for (let i = 0; i < slices.length; i++) {
      const a = angle + slices[i].startOffset;
      const px = cx + Math.cos(a) * orbitR;
      const py = cy + Math.sin(a) * orbitR;
      c.beginPath();
      c.arc(px, py, pinR, 0, Math.PI * 2);
      c.fillStyle = fillColor;
      c.fill();
      c.lineWidth = 1;
      c.strokeStyle = 'rgba(8, 13, 26, 0.82)';
      c.stroke();
    }
  }

  function formatSliceLabel(itemObj) {
    if (!itemObj) return '';
    if (typeof itemObj === 'string') return itemObj;
    return itemObj.weight > 1 ? `${itemObj.text} ×${itemObj.weight}` : itemObj.text;
  }

  function drawRingSegments({
    c,
    size,
    cx,
    cy,
    rInner,
    rOuter,
    items,
    slices,
    angle,
    wheelIdx,
    highlightIdx,
    isInner,
    isSingleMode,
    isCompact,
  }) {
    const state = deps.state;
    const n = items.length;
    const bandThickness = rOuter - rInner;
    const accent = getWheelAccent(wheelIdx);

    let blinkWave = 1;
    if (state.isCelebrating) {
      const elapsed = performance.now() - state.celebrationStart;
      blinkWave = 0.5 + 0.5 * Math.sin((elapsed / 1000) * Math.PI * 7.5);
    }

    if (n === 1) {
      const baseColor = getWheelColor(wheelIdx, 0, 1);
      const isHighlighted = !state.isSpinning && highlightIdx === 0;
      c.save();
      c.beginPath();
      c.arc(cx, cy, rOuter, 0, Math.PI * 2);
      c.arc(cx, cy, rInner, 0, Math.PI * 2, true);
      const grad = c.createRadialGradient(cx, cy, rInner, cx, cy, rOuter);
      grad.addColorStop(0, isHighlighted ? shadeColor(baseColor, Math.round(14 + 14 * blinkWave)) : baseColor);
      grad.addColorStop(1, isHighlighted ? shadeColor(baseColor, Math.round(2 + 8 * blinkWave)) : shadeColor(baseColor, -14));
      c.fillStyle = grad;
      c.fill();

      if (isHighlighted) {
        c.lineWidth = state.isCelebrating ? 3 + 2.2 * blinkWave : 3;
        c.strokeStyle = state.isCelebrating
          ? `rgba(254, 240, 138, ${0.45 + 0.55 * blinkWave})`
          : '#fef08a';
        c.shadowColor = accent.glow;
        c.shadowBlur = state.isCelebrating ? 10 + 14 * blinkWave : 12;
        c.stroke();
        c.shadowBlur = 0;
      }

      c.fillStyle = '#ffffff';
      const fontSize = Math.max(10, Math.min(isCompact ? 14 : isSingleMode ? 20 : isInner ? 13 : 17, bandThickness * 0.22));
      c.font = `800 ${fontSize}px Inter, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.shadowColor = 'rgba(0,0,0,0.55)';
      c.shadowBlur = 4;
      c.fillText(truncateText(c, formatSliceLabel(items[0]), rOuter * 1.15), cx, cy - (rInner + rOuter) / 2);

      if (!deps.isAutoAssignReady() && !deps.canSpinWithRemaining()) {
        const noticeText = isCompact || isInner ? 'Mín. 2 opciones (hay 1)' : 'Agrega al menos 2 opciones (tienes 1)';
        const noticeFont = Math.max(8.5, Math.min(isCompact ? 10 : isSingleMode ? 12.5 : isInner ? 9.5 : 11.5, bandThickness * 0.14));
        c.font = `700 ${noticeFont}px Inter, sans-serif`;
        const textW = Math.min(c.measureText(noticeText).width + 16, rOuter * 1.65);
        const pillH = noticeFont + 9;
        const pillY = cy + (rInner + rOuter) / 2;

        c.shadowBlur = 0;
        c.fillStyle = 'rgba(8, 13, 26, 0.86)';
        c.strokeStyle = 'rgba(251, 191, 36, 0.75)';
        c.lineWidth = 1.3;
        c.beginPath();
        if (typeof c.roundRect === 'function') {
          c.roundRect(cx - textW / 2, pillY - pillH / 2, textW, pillH, pillH / 2);
        } else {
          c.rect(cx - textW / 2, pillY - pillH / 2, textW, pillH);
        }
        c.fill();
        c.stroke();

        c.fillStyle = '#fde68a';
        c.fillText(truncateText(c, noticeText, textW - 12), cx, pillY);
      }

      c.restore();
      return;
    }

    for (let i = 0; i < slices.length; i++) {
      const sl = slices[i];
      const startA = angle + sl.startOffset;
      const endA = angle + sl.endOffset;
      const baseColor = getWheelColor(wheelIdx, i, n);
      const isHighlighted = !state.isSpinning && i === highlightIdx;

      c.save();
      c.beginPath();
      c.arc(cx, cy, rOuter, startA, endA);
      c.arc(cx, cy, rInner, endA, startA, true);
      c.closePath();

      const grad = c.createRadialGradient(cx, cy, rInner, cx, cy, rOuter);
      grad.addColorStop(0, isHighlighted ? shadeColor(baseColor, Math.round(14 + 16 * blinkWave)) : baseColor);
      grad.addColorStop(1, isHighlighted ? shadeColor(baseColor, Math.round(2 + 10 * blinkWave)) : shadeColor(baseColor, -16));
      c.fillStyle = grad;
      c.fill();

      if (isHighlighted && state.isCelebrating) {
        c.fillStyle = `rgba(255, 255, 255, ${(0.06 + 0.22 * blinkWave).toFixed(3)})`;
        c.fill();
      }

      c.lineWidth = isHighlighted
        ? state.isCelebrating
          ? 2.8 + 2.5 * blinkWave
          : 2.8
        : Math.max(1.1, size * 0.003);
      c.strokeStyle = isHighlighted
        ? state.isCelebrating
          ? `rgba(254, 249, 195, ${0.42 + 0.58 * blinkWave})`
          : '#fef08a'
        : 'rgba(8, 13, 26, 0.65)';
      if (isHighlighted) {
        c.shadowColor = accent.glow;
        c.shadowBlur = state.isCelebrating ? 10 + 16 * blinkWave : 12;
      }
      c.stroke();
      c.restore();

      c.save();
      c.translate(cx, cy);
      const midA = startA + sl.span / 2;
      c.rotate(midA);

      const midR = (rInner + rOuter) / 2;
      const arcSpan = 2 * midR * Math.sin(Math.min(sl.span / 2, Math.PI / 5));

      const maxFont = isCompact
        ? Math.min(14.5, bandThickness * 0.16)
        : isSingleMode
        ? Math.min(22, bandThickness * 0.14)
        : isInner
        ? Math.min(13.5, bandThickness * 0.2)
        : Math.min(18, bandThickness * 0.25);

      const minFont = isCompact || isInner ? 8.2 : 9.6;
      let fontSize = Math.max(minFont, Math.min(maxFont, arcSpan * 0.45));

      const paddingOuter = Math.max(8, bandThickness * 0.095);
      const paddingInner = Math.max(8, bandThickness * 0.115);
      const maxTextW = Math.max(24, bandThickness - paddingOuter - paddingInner);

      const label = formatSliceLabel(sl.item);
      c.font = `700 ${fontSize}px Inter, sans-serif`;
      const measured = c.measureText(label).width;

      if (measured > maxTextW && fontSize > minFont) {
        const scale = Math.max(0.72, maxTextW / measured);
        fontSize = Math.max(minFont, fontSize * scale);
        c.font = `700 ${fontSize}px Inter, sans-serif`;
      }

      const displayText = truncateText(c, label, maxTextW);

      c.textAlign = 'right';
      c.textBaseline = 'middle';
      c.fillStyle = '#ffffff';
      c.shadowColor = 'rgba(0, 0, 0, 0.55)';
      c.shadowBlur = 4;
      c.shadowOffsetY = 1;

      c.fillText(displayText, rOuter - paddingOuter, 0);
      c.restore();
    }
  }

  function drawSingleFullWheelOnCanvas(c, size, wheelIdx, compact) {
    const state = deps.state;
    const wheel = state.wheels[wheelIdx];
    const accent = getWheelAccent(wheelIdx);
    const cx = size / 2;
    const cy = size / 2;
    const totalR = size / 2 - 8;
    const outerRimOuter = totalR;
    const outerR = totalR * 0.945;
    const hubR = totalR * (compact ? 0.235 : 0.215);

    c.clearRect(0, 0, size, size);

    c.save();
    c.beginPath();
    c.arc(cx, cy, outerRimOuter, 0, Math.PI * 2);
    c.shadowColor = 'rgba(0, 0, 0, 0.55)';
    c.shadowBlur = compact ? 16 : 24;
    c.fillStyle = '#0f172a';
    c.fill();
    c.restore();

    const rimGrad = c.createLinearGradient(0, 0, size, size);
    rimGrad.addColorStop(0, '#334155');
    rimGrad.addColorStop(0.5, '#1e293b');
    rimGrad.addColorStop(1, '#0f172a');
    c.beginPath();
    c.arc(cx, cy, outerRimOuter, 0, Math.PI * 2);
    c.fillStyle = rimGrad;
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = state.gameFinished ? 'rgba(52, 211, 153, 0.65)' : accent.border;
    c.stroke();

    if (state.gameFinished) {
      drawFinishedCanvasState(c, cx, cy, outerR, hubR, size, compact);
      return;
    }

    if (!wheel || wheel.items.length === 0) {
      drawEmptySingleWheel(c, cx, cy, outerR, size, accent.border, compact);
    } else {
      const slices = getSlices(wheel.items);
      drawRingSegments({
        c,
        size,
        cx,
        cy,
        rInner: hubR,
        rOuter: outerR,
        items: wheel.items,
        slices,
        angle: state.angles[wheelIdx],
        wheelIdx,
        highlightIdx: state.highlights[wheelIdx],
        isInner: false,
        isSingleMode: true,
        isCompact: compact,
      });
      drawRingPins(
        c,
        cx,
        cy,
        (outerR + outerRimOuter) / 2,
        slices,
        state.angles[wheelIdx],
        Math.max(2.2, totalR * 0.015),
        '#f8fafc'
      );
    }

    c.save();
    c.beginPath();
    c.arc(cx, cy, hubR, 0, Math.PI * 2);
    c.fillStyle = '#080d1a';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = accent.border;
    c.stroke();
    c.restore();
  }

  function drawDualConcentricCanvas() {
    const state = deps.state;
    const c = mainCtx;
    const size = mainCanvasSize;
    const cx = size / 2;
    const cy = size / 2;
    const totalR = size / 2 - 8;

    const outerRimOuter = totalR;
    const outerR = totalR * 0.945;
    const outerInnerR = totalR * 0.60;
    const innerOuterR = totalR * 0.565;
    const hubR = totalR * 0.215;

    c.clearRect(0, 0, size, size);

    c.save();
    c.beginPath();
    c.arc(cx, cy, outerRimOuter, 0, Math.PI * 2);
    c.shadowColor = 'rgba(0, 0, 0, 0.58)';
    c.shadowBlur = 24;
    c.fillStyle = '#0f172a';
    c.fill();
    c.restore();

    const rimGrad = c.createLinearGradient(0, 0, size, size);
    rimGrad.addColorStop(0, '#334155');
    rimGrad.addColorStop(0.5, '#1e293b');
    rimGrad.addColorStop(1, '#0f172a');
    c.beginPath();
    c.arc(cx, cy, outerRimOuter, 0, Math.PI * 2);
    c.fillStyle = rimGrad;
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = state.gameFinished ? 'rgba(52, 211, 153, 0.65)' : 'rgba(129, 140, 248, 0.35)';
    c.stroke();

    if (state.gameFinished) {
      drawFinishedCanvasState(c, cx, cy, outerR, hubR, size, false);
      return;
    }

    const w0 = state.wheels[0];
    const w1 = state.wheels[1];

    if (w0.items.length === 0) {
      drawEmptyRingBand(c, cx, cy, outerInnerR, outerR, `Agrega al menos 2 en ${deps.getWheelName(0)}`, '#818cf8');
    } else {
      const slices0 = getSlices(w0.items);
      drawRingSegments({
        c,
        size,
        cx,
        cy,
        rInner: outerInnerR,
        rOuter: outerR,
        items: w0.items,
        slices: slices0,
        angle: state.angles[0],
        wheelIdx: 0,
        highlightIdx: state.highlights[0],
        isInner: false,
        isSingleMode: false,
        isCompact: false,
      });
      drawRingPins(c, cx, cy, (outerR + outerRimOuter) / 2, slices0, state.angles[0], Math.max(2.6, totalR * 0.015), '#f8fafc');
    }

    c.save();
    c.beginPath();
    c.arc(cx, cy, outerInnerR, 0, Math.PI * 2);
    c.arc(cx, cy, innerOuterR, 0, Math.PI * 2, true);
    const sepGrad = c.createRadialGradient(cx, cy, innerOuterR, cx, cy, outerInnerR);
    sepGrad.addColorStop(0, '#0f172a');
    sepGrad.addColorStop(0.5, '#1e293b');
    sepGrad.addColorStop(1, '#080d1a');
    c.fillStyle = sepGrad;
    c.fill();

    c.beginPath();
    c.arc(cx, cy, outerInnerR, 0, Math.PI * 2);
    c.lineWidth = 1.6;
    c.strokeStyle = 'rgba(129, 140, 248, 0.55)';
    c.stroke();

    c.beginPath();
    c.arc(cx, cy, innerOuterR, 0, Math.PI * 2);
    c.lineWidth = 1.8;
    c.strokeStyle = 'rgba(34, 211, 238, 0.65)';
    c.stroke();
    c.restore();

    if (w1.items.length === 0) {
      drawEmptyRingBand(c, cx, cy, hubR, innerOuterR, `Mín. 2 en ${deps.getWheelName(1)}`, '#22d3ee');
    } else {
      const slices1 = getSlices(w1.items);
      drawRingSegments({
        c,
        size,
        cx,
        cy,
        rInner: hubR,
        rOuter: innerOuterR,
        items: w1.items,
        slices: slices1,
        angle: state.angles[1],
        wheelIdx: 1,
        highlightIdx: state.highlights[1],
        isInner: true,
        isSingleMode: false,
        isCompact: false,
      });
      drawRingPins(c, cx, cy, (innerOuterR + outerInnerR) / 2, slices1, state.angles[1], Math.max(2.1, totalR * 0.0115), '#67e8f9');
    }

    c.save();
    c.beginPath();
    c.arc(cx, cy, hubR, 0, Math.PI * 2);
    c.fillStyle = '#080d1a';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = 'rgba(34, 211, 238, 0.45)';
    c.stroke();
    c.restore();

    // Guía vertical + flecha física interior
    c.save();
    const beamGrad = c.createLinearGradient(cx, cy - outerR, cx, cy - hubR);
    beamGrad.addColorStop(0, 'rgba(251, 191, 36, 0.85)');
    beamGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.7)');
    beamGrad.addColorStop(1, 'rgba(34, 211, 238, 0.2)');
    c.beginPath();
    c.moveTo(cx, cy - outerR - 2);
    c.lineTo(cx, cy - hubR - 2);
    c.strokeStyle = beamGrad;
    c.lineWidth = 2;
    c.setLineDash([4, 4]);
    c.stroke();
    c.setLineDash([]);

    const ip = getInnerPointerDims(totalR, cy);
    const triSize = ip.t;

    c.save();
    c.translate(cx, ip.pivotY);
    c.rotate((state.pointers[1].angle * Math.PI) / 180);

    c.beginPath();
    c.moveTo(0, ip.len);
    c.lineTo(-ip.halfW, 0);
    c.lineTo(ip.halfW, 0);
    c.closePath();
    c.fillStyle = '#22d3ee';
    c.shadowColor = 'rgba(34, 211, 238, 0.85)';
    c.shadowBlur = 8;
    c.fill();
    c.lineWidth = 1.4;
    c.strokeStyle = '#080d1a';
    c.stroke();

    c.beginPath();
    c.arc(0, triSize * 0.22, Math.max(1.8, triSize * 0.22), 0, Math.PI * 2);
    c.fillStyle = '#080d1a';
    c.fill();
    c.lineWidth = 1.1;
    c.strokeStyle = '#f8fafc';
    c.stroke();
    c.restore();
    c.restore();
  }

  function drawWheel() {
    if (!deps) return;
    const state = deps.state;
    if (state.wheelCount === 1) {
      if (mainCtx) drawSingleFullWheelOnCanvas(mainCtx, mainCanvasSize, 0, false);
    } else if (state.wheelCount === 2) {
      if (mainCtx) drawDualConcentricCanvas();
    } else {
      for (let i = 0; i < state.wheelCount; i++) {
        const slot = multiSlots[i];
        if (slot && slot.ctx) {
          drawSingleFullWheelOnCanvas(slot.ctx, slot.size || 240, i, true);
        }
      }
    }
  }

  // =========================================================================
  // FÍSICA DE COLISIÓN FLECHAS ↔ PIVOTES
  // =========================================================================

  function getMainInnerPointerGeom() {
    const totalR = mainCanvasSize / 2 - 8;
    const cy = mainCanvasSize / 2;
    const innerOuterR = totalR * 0.565;
    const outerInnerR = totalR * 0.6;
    const d = getInnerPointerDims(totalR, cy);
    return {
      px: mainCanvasSize / 2,
      py: d.pivotY,
      pad: 0.7,
      poly: [[0, d.len], [-d.halfW, 0], [d.halfW, 0]],
      pinOrbit: (innerOuterR + outerInnerR) / 2,
      pinR: Math.max(2.1, totalR * 0.0115),
    };
  }

  function getNearPins(geom, size, wheelAngle, items) {
    if (!geom || !deps || !items || items.length <= 1 || deps.state.gameFinished) return [];
    const c = size / 2;
    const slices = getSlices(items);
    const pins = [];
    for (let i = 0; i < slices.length; i++) {
      const a = wheelAngle + slices[i].startOffset;
      let d = (a + Math.PI / 2) % (2 * Math.PI);
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      if (Math.abs(d) < 0.75) {
        pins.push([c + Math.cos(a) * geom.pinOrbit, c + Math.sin(a) * geom.pinOrbit]);
      }
    }
    return pins;
  }

  function distToSegmentSq(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const len = dx * dx + dy * dy;
    let t = len > 0 ? ((px - ax) * dx + (py - ay) * dy) / len : 0;
    t = Math.max(0, Math.min(1, t));
    const qx = ax + t * dx - px;
    const qy = ay + t * dy - py;
    return qx * qx + qy * qy;
  }

  function pointerOverlaps(geom, deg, pins) {
    if (!pins.length) return false;
    const rad = (deg * Math.PI) / 180;
    const cs = Math.cos(rad);
    const sn = Math.sin(rad);
    const pts = geom.poly.map(([x, y]) => [geom.px + x * cs - y * sn, geom.py + x * sn + y * cs]);
    const r = geom.pinR + geom.pad;
    const r2 = r * r;
    for (const [qx, qy] of pins) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if ((yi > qy) !== (yj > qy) && qx < ((xj - xi) * (qy - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) return true;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        if (distToSegmentSq(qx, qy, pts[j][0], pts[j][1], pts[i][0], pts[i][1]) < r2) return true;
      }
    }
    return false;
  }

  function stepPointer(ptr, geom, pins, pushSign, dt) {
    if (!geom) {
      ptr.angle = 0;
      ptr.vel = 0;
      return;
    }

    if (pointerOverlaps(geom, ptr.angle, pins)) {
      let found = null;
      for (let m = PTR_STEP_DEG; m <= 2 * PTR_MAX_DEG; m += PTR_STEP_DEG) {
        const a = ptr.angle + pushSign * m;
        if (Math.abs(a) > PTR_MAX_DEG) break;
        if (!pointerOverlaps(geom, a, pins)) { found = a; break; }
      }
      if (found === null) {
        for (let m = PTR_STEP_DEG; m <= 2 * PTR_MAX_DEG; m += PTR_STEP_DEG) {
          const a = ptr.angle - pushSign * m;
          if (Math.abs(a) > PTR_MAX_DEG) break;
          if (!pointerOverlaps(geom, a, pins)) { found = a; break; }
        }
      }
      if (found !== null) {
        ptr.angle = found;
        if (ptr.vel * pushSign < 0) ptr.vel = 0;
      }
    }

    const stiffness = 380;
    const damping = 17;
    ptr.vel += (-stiffness * ptr.angle - damping * ptr.vel) * dt;
    let target = ptr.angle + ptr.vel * dt;
    target = Math.max(-PTR_MAX_DEG, Math.min(PTR_MAX_DEG, target));

    if (pins.length) {
      const delta = target - ptr.angle;
      const steps = Math.max(1, Math.ceil(Math.abs(delta) / PTR_STEP_DEG));
      for (let k = 1; k <= steps; k++) {
        const a = ptr.angle + (delta * k) / steps;
        if (pointerOverlaps(geom, a, pins)) {
          target = ptr.angle + (delta * (k - 1)) / steps;
          ptr.vel = -ptr.vel * 0.18;
          break;
        }
      }
    }
    ptr.angle = target;

    if (Math.abs(ptr.angle) < 0.05 && Math.abs(ptr.vel) < 0.6) {
      ptr.angle = 0;
      ptr.vel = 0;
    }
  }

  function applyPointerTransforms() {
    if (!deps) return;
    const state = deps.state;
    if (state.wheelCount <= 2) {
      if (deps.pointer) {
        deps.pointer.style.transform = `rotate(${state.pointers[0].angle.toFixed(2)}deg)`;
      }
    } else {
      for (let i = 0; i < state.wheelCount; i++) {
        const slot = multiSlots[i];
        if (slot && slot.pointer) {
          slot.pointer.style.transform = `rotate(${state.pointers[i].angle.toFixed(2)}deg)`;
        }
      }
    }
  }

  function runPointerPhysics(dt) {
    if (!deps) return;
    const state = deps.state;
    if (state.wheelCount <= 2) {
      stepPointer(
        state.pointers[0],
        mainOuterPtrGeom,
        getNearPins(mainOuterPtrGeom, mainCanvasSize, state.angles[0], state.wheels[0].items),
        -1,
        dt
      );
      if (state.wheelCount === 2) {
        const gIn = getMainInnerPointerGeom();
        stepPointer(
          state.pointers[1],
          gIn,
          getNearPins(gIn, mainCanvasSize, state.angles[1], state.wheels[1].items),
          +1,
          dt
        );
      } else {
        state.pointers[1].angle = 0;
        state.pointers[1].vel = 0;
      }
    } else {
      for (let i = 0; i < state.wheelCount; i++) {
        const slot = multiSlots[i];
        const dir = getWheelDirection(i);
        const pushSign = dir > 0 ? -1 : 1;
        const geom = slot ? slot.ptrGeom : null;
        const sz = slot ? slot.size : 240;
        stepPointer(
          state.pointers[i],
          geom,
          getNearPins(geom, sz, state.angles[i], state.wheels[i].items),
          pushSign,
          dt
        );
      }
    }
    applyPointerTransforms();
  }

  function pointersAtRest() {
    if (!deps) return true;
    const state = deps.state;
    for (let i = 0; i < state.wheelCount; i++) {
      if (state.pointers[i].angle !== 0 || state.pointers[i].vel !== 0) return false;
    }
    return true;
  }

  function idleTick(now) {
    idleRaf = null;
    if (!deps) return;
    const state = deps.state;
    if (state.isSpinning || state.isCelebrating) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - state.lastFrameTime) / 1000));
    state.lastFrameTime = now;
    const wasResting = pointersAtRest();
    runPointerPhysics(dt);
    if (!(wasResting && pointersAtRest())) drawWheel();
    if (now < idleUntil) idleRaf = requestAnimationFrame(idleTick);
  }

  function kickIdlePhysics() {
    if (!deps) return;
    const state = deps.state;
    if (state.isSpinning || state.isCelebrating) return;
    idleUntil = performance.now() + 1600;
    if (!idleRaf) {
      state.lastFrameTime = performance.now();
      idleRaf = requestAnimationFrame(idleTick);
    }
  }

  function triggerPointerSnap(wheelIdx, speedFactor) {
    if (!deps) return;
    const state = deps.state;
    const ptr = state.pointers[wheelIdx];
    if (!ptr) return;
    const dir = getWheelDirection(wheelIdx);
    const pushSign = dir > 0 ? -1 : 1;
    ptr.vel += pushSign * speedFactor * 240;

    if (window.RULETA_AUDIO) {
      if (state.wheelCount <= 2) {
        window.RULETA_AUDIO.playTick(wheelIdx === 0 ? 'outer' : 'inner', speedFactor);
      } else {
        window.RULETA_AUDIO.playTick(wheelIdx, speedFactor);
      }
    }
  }

  function measurePointerZone(geom, size, pushSign, travelSign) {
    if (!geom) return { reach: 0, slip: 0 };
    const c = size / 2;
    const pinAt = (d) => {
      const a = -Math.PI / 2 + travelSign * d;
      return [[c + Math.cos(a) * geom.pinOrbit, c + Math.sin(a) * geom.pinOrbit]];
    };
    let reach = null;
    let ang = 0;
    let touched = false;
    for (let d = -0.5; d <= 0.9; d += 0.0025) {
      const pins = pinAt(d);
      if (pointerOverlaps(geom, ang, pins)) {
        if (reach === null) reach = -d;
        touched = true;
        let freed = false;
        for (let m = PTR_STEP_DEG; m <= 170; m += PTR_STEP_DEG) {
          const a2 = ang + pushSign * m;
          if (!pointerOverlaps(geom, a2, pins)) { ang = a2; freed = true; break; }
        }
        if (!freed) return { reach: reach || 0, slip: 0.9 };
      }
      while (Math.abs(ang) > 1e-6) {
        const next = Math.abs(ang) <= PTR_STEP_DEG ? 0 : ang - Math.sign(ang) * PTR_STEP_DEG;
        if (pointerOverlaps(geom, next, pins)) break;
        ang = next;
      }
      if (touched && ang === 0 && d > 0) return { reach: Math.max(0, reach || 0), slip: d };
    }
    return { reach: Math.max(0, reach || 0), slip: 0.9 };
  }

  function getZoneForWheel(wheelIdx) {
    const state = deps.state;
    if (state.wheelCount <= 2) {
      if (mainZoneCache.size !== mainCanvasSize || !mainZoneCache.outer) {
        mainZoneCache = {
          size: mainCanvasSize,
          outer: measurePointerZone(mainOuterPtrGeom, mainCanvasSize, -1, +1),
          inner: measurePointerZone(getMainInnerPointerGeom(), mainCanvasSize, +1, -1),
        };
      }
      return wheelIdx === 0 ? mainZoneCache.outer : mainZoneCache.inner;
    }

    const slot = multiSlots[wheelIdx];
    if (!slot || !slot.ptrGeom) return { reach: 0.04, slip: 0.04 };
    const dir = getWheelDirection(wheelIdx);
    const pushSign = dir > 0 ? -1 : 1;
    if (!slot.zoneCache || slot.zoneCache.size !== slot.size) {
      slot.zoneCache = {
        size: slot.size,
        zone: measurePointerZone(slot.ptrGeom, slot.size, pushSign, dir),
      };
    }
    return slot.zoneCache.zone;
  }

  /**
   * Selecciona primero la opción ganadora con probabilidad exacta proporcional a su peso,
   * y luego calcula el ángulo destino seguro dentro de su arco evitando colisión de pivotes.
   */
  function computeTargetAngle(currentAngle, items, direction, minSpins, maxSpins, zone = null) {
    if (!Array.isArray(items) || items.length <= 1) return currentAngle;
    const slices = getSlices(items);
    if (slices.length <= 1) return currentAngle;

    const totalWeight = slices[0].totalWeight;
    let r = secureRandom() * totalWeight;
    let winIdx = slices.length - 1;
    for (let i = 0; i < slices.length; i++) {
      r -= slices[i].weight;
      if (r <= 0) {
        winIdx = i;
        break;
      }
    }

    const winSlice = slices[winIdx];
    const span = winSlice.span;
    const edge = span * 0.08;
    const reach = (zone ? zone.reach : 0) + 0.012;
    const slip = (zone ? zone.slip : 0) + 0.012;
    let lo = Math.max(edge, direction > 0 ? reach : slip);
    let hi = span - Math.max(edge, direction > 0 ? slip : reach);
    if (lo > hi) {
      lo = hi = span / 2;
    }
    const posInSlice = lo + secureRandom() * Math.max(0, hi - lo);
    const desiredLocal = winSlice.startOffset + posInSlice;

    const twoPi = 2 * Math.PI;
    const desiredAngleMod = (((-Math.PI / 2 - desiredLocal) % twoPi) + twoPi) % twoPi;
    const currMod = ((currentAngle % twoPi) + twoPi) % twoPi;
    const spins = minSpins + Math.floor(secureRandom() * (maxSpins - minSpins + 1));

    if (direction > 0) {
      let forwardDelta = desiredAngleMod - currMod;
      if (forwardDelta <= 0) forwardDelta += twoPi;
      return currentAngle + spins * twoPi + forwardDelta;
    }
    let backwardDelta = currMod - desiredAngleMod;
    if (backwardDelta <= 0) backwardDelta += twoPi;
    return currentAngle - (spins * twoPi + backwardDelta);
  }

  // =========================================================================
  // CONFETI EN PANTALLA COMPLETA
  // =========================================================================

  function launchConfetti(extraFestive = false) {
    if (!deps || !deps.confettiCanvas) return;
    const cCanvas = deps.confettiCanvas;
    const cCtx = cCanvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    cCanvas.width = window.innerWidth * dpr;
    cCanvas.height = window.innerHeight * dpr;
    cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cCanvas.classList.remove('hidden');

    const w = window.innerWidth;
    const h = window.innerHeight;
    const colors = [...PALETTES[0], ...PALETTES[1], '#facc15', '#34d399'];
    confettiParticles = [];

    const baseCount = extraFestive ? 180 : 115;
    const count = Math.min(baseCount, Math.max(75, Math.floor(w / 8)));
    for (let i = 0; i < count; i++) {
      const fromLeft = i % 2 === 0;
      confettiParticles.push({
        x: fromLeft ? w * 0.12 + Math.random() * w * 0.25 : w * 0.63 + Math.random() * w * 0.25,
        y: h * 0.35 + (Math.random() - 0.5) * 120,
        vx: (Math.random() - 0.5) * 15 + (fromLeft ? 3.2 : -3.2),
        vy: -Math.random() * (extraFestive ? 14.5 : 12.5) - 5,
        size: 6 + Math.random() * 6.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        vRot: (Math.random() - 0.5) * 15,
        opacity: 1,
        shape: Math.random() > 0.35 ? 'rect' : 'circle',
      });
    }

    if (confettiAnimId) cancelAnimationFrame(confettiAnimId);

    function tick() {
      cCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      let alive = 0;
      for (const p of confettiParticles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.31;
        p.vx *= 0.99;
        p.rotation += p.vRot;
        if (p.y > window.innerHeight * 0.72) p.opacity -= 0.022;

        if (p.opacity > 0.02 && p.y < window.innerHeight + 40) {
          alive++;
          cCtx.save();
          cCtx.globalAlpha = Math.max(0, p.opacity);
          cCtx.translate(p.x, p.y);
          cCtx.rotate((p.rotation * Math.PI) / 180);
          cCtx.fillStyle = p.color;
          if (p.shape === 'rect') {
            cCtx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
          } else {
            cCtx.beginPath();
            cCtx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
            cCtx.fill();
          }
          cCtx.restore();
        }
      }
      if (alive > 0) {
        confettiAnimId = requestAnimationFrame(tick);
      } else {
        cCanvas.classList.add('hidden');
        confettiAnimId = null;
      }
    }
    confettiAnimId = requestAnimationFrame(tick);
  }

  function registerMultiSlots(slotDefs) {
    multiSlots = (slotDefs || []).map((s, idx) => ({
      index: idx,
      wrapper: s.wrapper,
      stage: s.stage,
      canvas: s.canvas,
      ctx: s.canvas ? s.canvas.getContext('2d') : null,
      pointerWrap: s.pointerWrap,
      pointer: s.pointer,
      size: 240,
      ptrGeom: null,
      zoneCache: null,
    }));

    if ('ResizeObserver' in window) {
      multiSlots.forEach((slot) => {
        if (slot.wrapper) {
          const ro = new ResizeObserver(scheduleResize);
          ro.observe(slot.wrapper);
          resizeObservers.push(ro);
        }
      });
    }
  }

  function init(options) {
    deps = options;
    mainCtx = deps.canvas ? deps.canvas.getContext('2d') : null;

    if (Array.isArray(deps.multiSlots)) {
      registerMultiSlots(deps.multiSlots);
    }

    window.addEventListener('resize', scheduleResize);
    window.addEventListener('orientationchange', scheduleResize);
    if ('ResizeObserver' in window && deps.canvasWrapper) {
      const ro = new ResizeObserver(scheduleResize);
      ro.observe(deps.canvasWrapper);
      resizeObservers.push(ro);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => drawWheel());
    }
  }

  window.RULETA_WHEEL = {
    PALETTES,
    WHEEL_ACCENTS,
    init,
    registerMultiSlots,
    secureRandom,
    getWheelDirection,
    getWheelAccent,
    getWheelColor,
    getSlices,
    getIndexAtTop,
    easeOutQuart,
    resizeCanvas,
    scheduleResize,
    drawWheel,
    runPointerPhysics,
    kickIdlePhysics,
    applyPointerTransforms,
    triggerPointerSnap,
    getZoneForWheel,
    computeTargetAngle,
    launchConfetti,
  };
})();
