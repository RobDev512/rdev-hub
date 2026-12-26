/**
 * =========================================================================
 * RULETA UNIVERSAL v3.2 · MOTOR GRÁFICO CANVAS HD, ANILLOS CONCÉNTRICOS Y FÍSICA
 * (window.RULETA_WHEEL)
 * - Agrupación inteligente de 1 a 6 ruletas en máximo 2 ruedas concéntricas:
 *   • 1 -> [[0]]               (1 rueda, 1 anillo)
 *   • 2 -> [[0, 1]]            (1 rueda, 2 anillos concéntricos)
 *   • 3 -> [[0, 1, 2]]         (1 rueda, 3 anillos concéntricos)
 *   • 4 -> [[0, 1, 2], [3]]    (2 ruedas: 3 anillos + 1 anillo)
 *   • 5 -> [[0, 1, 2], [3, 4]] (2 ruedas: 3 anillos + 2 anillos)
 *   • 6 -> [[0, 1, 2], [3,4,5]](2 ruedas: 3 anillos + 3 anillos)
 * - Rebanadas proporcionales por peso (×1..×20) y selección ponderada exacta
 * - Física polígono ↔ pivotes en tiempo real en cada anillo (exterior e interiores)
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
  let mainZoneCache = { key: '', zones: {} };

  // Hasta 2 slots para modo 4..6 ruletas (Rueda A y Rueda B concéntricas)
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

  /**
   * Agrupa 1..6 ruletas en máximo 2 ruedas concéntricas (hasta 3 anillos por rueda).
   */
  function getWheelGroups(wheelCount) {
    const n = Math.max(1, Math.min(6, Math.round(Number(wheelCount) || 1)));
    if (n === 1) return [[0]];
    if (n === 2) return [[0, 1]];
    if (n === 3) return [[0, 1, 2]];
    if (n === 4) return [[0, 1, 2], [3]];
    if (n === 5) return [[0, 1, 2], [3, 4]];
    return [[0, 1, 2], [3, 4, 5]];
  }

  function findWheelPlacement(wheelIdx) {
    const groups = getWheelGroups(deps ? deps.state.wheelCount : 1);
    for (let g = 0; g < groups.length; g++) {
      const ringPos = groups[g].indexOf(wheelIdx);
      if (ringPos !== -1) {
        return {
          groupIdx: g,
          ringPos,
          ringCount: groups[g].length,
          groupCount: groups.length,
        };
      }
    }
    return { groupIdx: 0, ringPos: 0, ringCount: 1, groupCount: 1 };
  }

  function getWheelDirection(wheelIdx) {
    const placement = findWheelPlacement(wheelIdx);
    // Alterna dirección entre anillos dentro de la misma rueda: Exterior ↻, Medio ↺, Interior ↻
    return placement.ringPos % 2 === 0 ? 1 : -1;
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
   * Geometría radial exacta para 1, 2 o 3 anillos concéntricos dentro de un Canvas cuadrado.
   */
  function getConcentricLayout(size, ringCount) {
    const cx = size / 2;
    const cy = size / 2;
    const totalR = size / 2 - 8;
    const outerRimOuter = totalR;
    const outerR = totalR * 0.945;

    if (ringCount === 1) {
      const hubR = totalR * 0.215;
      return {
        cx,
        cy,
        totalR,
        outerRimOuter,
        outerR,
        hubR,
        rings: [
          {
            rInner: hubR,
            rOuter: outerR,
            sepOuter: outerRimOuter,
            pinOrbit: (outerR + outerRimOuter) / 2,
            pinR: Math.max(2.4, totalR * 0.015),
            isOuter: true,
          },
        ],
      };
    }

    if (ringCount === 2) {
      const hubR = totalR * 0.215;
      const outerInnerR = totalR * 0.600;
      const innerOuterR = totalR * 0.565;
      return {
        cx,
        cy,
        totalR,
        outerRimOuter,
        outerR,
        hubR,
        rings: [
          {
            rInner: outerInnerR,
            rOuter: outerR,
            sepOuter: outerRimOuter,
            pinOrbit: (outerR + outerRimOuter) / 2,
            pinR: Math.max(2.4, totalR * 0.015),
            isOuter: true,
          },
          {
            rInner: hubR,
            rOuter: innerOuterR,
            sepOuter: outerInnerR,
            pinOrbit: (innerOuterR + outerInnerR) / 2,
            pinR: Math.max(1.9, totalR * 0.0115),
            isOuter: false,
          },
        ],
      };
    }

    // 3 anillos concéntricos equilibrados
    const hubR = totalR * 0.175;
    const r0Inner = totalR * 0.710;
    const r1Outer = totalR * 0.680;
    const r1Inner = totalR * 0.445;
    const r2Outer = totalR * 0.415;
    return {
      cx,
      cy,
      totalR,
      outerRimOuter,
      outerR,
      hubR,
      rings: [
        {
          rInner: r0Inner,
          rOuter: outerR,
          sepOuter: outerRimOuter,
          pinOrbit: (outerR + outerRimOuter) / 2,
          pinR: Math.max(2.3, totalR * 0.0145),
          isOuter: true,
        },
        {
          rInner: r1Inner,
          rOuter: r1Outer,
          sepOuter: r0Inner,
          pinOrbit: (r1Outer + r0Inner) / 2,
          pinR: Math.max(1.8, totalR * 0.011),
          isOuter: false,
        },
        {
          rInner: hubR,
          rOuter: r2Outer,
          sepOuter: r1Inner,
          pinOrbit: (r2Outer + r1Inner) / 2,
          pinR: Math.max(1.7, totalR * 0.010),
          isOuter: false,
        },
      ],
    };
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
    const groups = getWheelGroups(deps.state.wheelCount);
    const dpr = Math.min(window.devicePixelRatio || 1, 3);

    if (groups.length === 1) {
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
      for (let g = 0; g < groups.length; g++) {
        const slot = multiSlots[g];
        if (!slot || !slot.wrapper || !slot.ctx) continue;
        const rect = slot.wrapper.getBoundingClientRect();
        if (rect.width <= 20 || rect.height <= 20) continue;
        const size = Math.max(180, Math.floor(Math.min(rect.width, rect.height)));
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

  function getInnerPointerGeom(size, ringSpec) {
    const cx = size / 2;
    const cy = size / 2;
    const totalR = size / 2 - 8;
    const t = Math.max(4.6, totalR * 0.029);
    const tipY = cy - ringSpec.rOuter + t * 0.55;
    const pivotY = cy - ringSpec.sepOuter - t * 0.68;
    const len = tipY - pivotY;
    const halfW = t * 0.78;
    return {
      t,
      px: cx,
      py: pivotY,
      tipY,
      pivotY,
      len,
      halfW,
      pad: 0.7,
      poly: [[0, len], [-halfW, 0], [halfW, 0]],
      pinOrbit: ringSpec.pinOrbit,
      pinR: ringSpec.pinR,
    };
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
    c.font = `800 ${Math.max(11, size * 0.04)}px Inter, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(shortHint ? '+ Mínimo 2 opciones' : '+ Agrega al menos 2 opciones', cx, cy - rOuter * 0.5);

    c.fillStyle = '#94a3b8';
    c.font = `600 ${Math.max(9.5, size * 0.031)}px Inter, sans-serif`;
    c.fillText(shortHint ? 'Edita esta ruleta →' : 'Agrega opciones en el panel →', cx, cy + rOuter * 0.5);
    c.restore();
  }

  function drawEmptyRingBand(c, cx, cy, rInner, rOuter, label, strokeHex, compact) {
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
    c.lineWidth = 1.4;
    c.strokeStyle = strokeHex;
    c.globalAlpha = 0.35;
    c.stroke();
    c.globalAlpha = 1;
    c.setLineDash([]);

    const band = rOuter - rInner;
    const fSize = Math.max(compact ? 7.8 : 8.5, Math.min(13, band * 0.17));
    c.fillStyle = '#94a3b8';
    c.font = `700 ${fSize}px Inter, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(truncateText(c, label, Math.max(40, rOuter * 1.15)), cx, cy - midR);
    c.restore();
  }

  function drawFinishedCanvasState(c, layout, size, compact, ringCount) {
    const { cx, cy, outerR, hubR, rings } = layout;
    c.save();
    const grad = c.createRadialGradient(cx, cy, hubR, cx, cy, outerR);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.55, '#0d262b');
    grad.addColorStop(1, '#0f1e36');
    c.beginPath();
    c.arc(cx, cy, outerR, 0, Math.PI * 2);
    c.fillStyle = grad;
    c.fill();

    // Solo dibujar anillos separadores reales cuando la rueda tiene 2 o 3 anillos
    if (ringCount >= 2) {
      for (let r = 1; r < rings.length; r++) {
        c.beginPath();
        c.arc(cx, cy, rings[r].sepOuter, 0, Math.PI * 2);
        c.lineWidth = 1.4;
        c.strokeStyle = 'rgba(52, 211, 153, 0.28)';
        c.stroke();
      }
    }

    c.fillStyle = '#34d399';
    c.font = `900 ${Math.max(12, size * (compact ? 0.05 : 0.046))}px Inter, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.shadowColor = 'rgba(16, 185, 129, 0.45)';
    c.shadowBlur = 10;
    const topY = ringCount >= 3 ? cy - outerR * 0.56 : cy - outerR * 0.48;
    c.fillText(compact ? '¡Terminado! ✓' : '¡Sorteo Terminado! ✓', cx, topY);

    c.shadowBlur = 0;
    c.fillStyle = '#cbd5e1';
    c.font = `600 ${Math.max(9.2, size * 0.03)}px Inter, sans-serif`;
    const botY = ringCount >= 3 ? cy + outerR * 0.56 : cy + outerR * 0.48;
    c.fillText(compact ? 'Ver resumen' : 'Revisa el resumen o inicia uno nuevo', cx, botY);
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
      c.lineWidth = 0.9;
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
    ringPos,
    ringCount,
    isCompact,
  }) {
    const state = deps.state;
    const n = items.length;
    const bandThickness = rOuter - rInner;
    const accent = getWheelAccent(wheelIdx);
    const isSingleRing = ringCount === 1;
    const isDeepInner = ringCount >= 3 && ringPos === 2;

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
        c.lineWidth = state.isCelebrating ? 2.8 + 2.2 * blinkWave : 2.8;
        c.strokeStyle = state.isCelebrating
          ? `rgba(254, 240, 138, ${0.45 + 0.55 * blinkWave})`
          : '#fef08a';
        c.shadowColor = accent.glow;
        c.shadowBlur = state.isCelebrating ? 10 + 14 * blinkWave : 12;
        c.stroke();
        c.shadowBlur = 0;
      }

      c.fillStyle = '#ffffff';
      const fontSize = Math.max(8.5, Math.min(isSingleRing ? (isCompact ? 15 : 20) : isDeepInner ? 11.5 : 15, bandThickness * 0.22));
      c.font = `800 ${fontSize}px Inter, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.shadowColor = 'rgba(0,0,0,0.55)';
      c.shadowBlur = 4;
      c.fillText(truncateText(c, formatSliceLabel(items[0]), rOuter * 1.1), cx, cy - (rInner + rOuter) / 2);

      if (!deps.isAutoAssignReady() && !deps.canSpinWithRemaining()) {
        const noticeText = isSingleRing && !isCompact ? 'Agrega al menos 2 opciones (tienes 1)' : 'Mín. 2 opciones (1)';
        const noticeFont = Math.max(7.8, Math.min(isSingleRing ? 11.5 : 9.2, bandThickness * 0.145));
        c.font = `700 ${noticeFont}px Inter, sans-serif`;
        const textW = Math.min(c.measureText(noticeText).width + 14, rOuter * 1.5);
        const pillH = noticeFont + 8;
        const pillY = cy + (rInner + rOuter) / 2;

        c.shadowBlur = 0;
        c.fillStyle = 'rgba(8, 13, 26, 0.86)';
        c.strokeStyle = 'rgba(251, 191, 36, 0.75)';
        c.lineWidth = 1.2;
        c.beginPath();
        if (typeof c.roundRect === 'function') {
          c.roundRect(cx - textW / 2, pillY - pillH / 2, textW, pillH, pillH / 2);
        } else {
          c.rect(cx - textW / 2, pillY - pillH / 2, textW, pillH);
        }
        c.fill();
        c.stroke();

        c.fillStyle = '#fde68a';
        c.fillText(truncateText(c, noticeText, textW - 10), cx, pillY);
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
          ? 2.6 + 2.4 * blinkWave
          : 2.6
        : Math.max(1.0, size * 0.0028);
      c.strokeStyle = isHighlighted
        ? state.isCelebrating
          ? `rgba(254, 249, 195, ${0.42 + 0.58 * blinkWave})`
          : '#fef08a'
        : 'rgba(8, 13, 26, 0.65)';
      if (isHighlighted) {
        c.shadowColor = accent.glow;
        c.shadowBlur = state.isCelebrating ? 10 + 14 * blinkWave : 11;
      }
      c.stroke();
      c.restore();

      c.save();
      c.translate(cx, cy);
      const midA = startA + sl.span / 2;
      c.rotate(midA);

      const midR = (rInner + rOuter) / 2;
      const arcSpan = 2 * midR * Math.sin(Math.min(sl.span / 2, Math.PI / 5));

      const maxFont = isSingleRing
        ? Math.min(isCompact ? 16 : 22, bandThickness * 0.145)
        : ringCount === 2
        ? Math.min(ringPos === 0 ? 17.5 : 13.5, bandThickness * 0.24)
        : Math.min(ringPos === 0 ? 13 : ringPos === 1 ? 11.8 : 10.5, bandThickness * 0.24);

      const minFont = isDeepInner ? 7.2 : (ringCount >= 3 || isCompact) ? 7.8 : 9.2;
      let fontSize = Math.max(minFont, Math.min(maxFont, arcSpan * 0.44));

      const paddingOuter = Math.max(6, bandThickness * 0.095);
      const paddingInner = Math.max(6, bandThickness * 0.105);
      const maxTextW = Math.max(20, bandThickness - paddingOuter - paddingInner);

      const label = formatSliceLabel(sl.item);
      c.font = `700 ${fontSize}px Inter, sans-serif`;
      const measured = c.measureText(label).width;

      if (measured > maxTextW && fontSize > minFont) {
        const scale = Math.max(0.7, maxTextW / measured);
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

  function drawInnerPointer(c, size, ringSpec, wheelIdx) {
    const state = deps.state;
    const accent = getWheelAccent(wheelIdx);
    const ip = getInnerPointerGeom(size, ringSpec);
    const ptrAngle = state.pointers[wheelIdx] ? state.pointers[wheelIdx].angle : 0;

    c.save();
    c.translate(ip.px, ip.pivotY);
    c.rotate((ptrAngle * Math.PI) / 180);

    c.beginPath();
    c.moveTo(0, ip.len);
    c.lineTo(-ip.halfW, 0);
    c.lineTo(ip.halfW, 0);
    c.closePath();
    c.fillStyle = accent.dot;
    c.shadowColor = accent.dot;
    c.shadowBlur = 7;
    c.fill();
    c.lineWidth = 1.3;
    c.strokeStyle = '#080d1a';
    c.stroke();

    c.beginPath();
    c.arc(0, ip.t * 0.22, Math.max(1.6, ip.t * 0.22), 0, Math.PI * 2);
    c.fillStyle = '#080d1a';
    c.fill();
    c.lineWidth = 1;
    c.strokeStyle = '#f8fafc';
    c.stroke();
    c.restore();
  }

  function drawConcentricWheelCanvas(c, size, wheelIndices, compact) {
    const state = deps.state;
    const ringCount = wheelIndices.length;
    const layout = getConcentricLayout(size, ringCount);
    const { cx, cy, outerRimOuter, outerR, hubR, rings } = layout;

    c.clearRect(0, 0, size, size);

    c.save();
    c.beginPath();
    c.arc(cx, cy, outerRimOuter, 0, Math.PI * 2);
    c.shadowColor = 'rgba(0, 0, 0, 0.56)';
    c.shadowBlur = compact ? 18 : 24;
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
    c.strokeStyle = state.gameFinished
      ? 'rgba(52, 211, 153, 0.65)'
      : getWheelAccent(wheelIndices[0]).border;
    c.stroke();

    if (state.gameFinished) {
      drawFinishedCanvasState(c, layout, size, compact, ringCount);
      c.save();
      c.beginPath();
      c.arc(cx, cy, hubR, 0, Math.PI * 2);
      c.fillStyle = '#080d1a';
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = 'rgba(52, 211, 153, 0.5)';
      c.stroke();
      c.restore();
      return;
    }

    // Dibujar cada anillo (exterior -> medio -> interior)
    for (let r = 0; r < ringCount; r++) {
      const wheelIdx = wheelIndices[r];
      const wheel = state.wheels[wheelIdx];
      const spec = rings[r];
      const accent = getWheelAccent(wheelIdx);

      if (r > 0) {
        c.save();
        c.beginPath();
        c.arc(cx, cy, spec.sepOuter, 0, Math.PI * 2);
        c.arc(cx, cy, spec.rOuter, 0, Math.PI * 2, true);
        const sepGrad = c.createRadialGradient(cx, cy, spec.rOuter, cx, cy, spec.sepOuter);
        sepGrad.addColorStop(0, '#0f172a');
        sepGrad.addColorStop(0.5, '#1e293b');
        sepGrad.addColorStop(1, '#080d1a');
        c.fillStyle = sepGrad;
        c.fill();

        c.beginPath();
        c.arc(cx, cy, spec.sepOuter, 0, Math.PI * 2);
        c.lineWidth = 1.4;
        c.strokeStyle = getWheelAccent(wheelIndices[r - 1]).border;
        c.stroke();

        c.beginPath();
        c.arc(cx, cy, spec.rOuter, 0, Math.PI * 2);
        c.lineWidth = 1.6;
        c.strokeStyle = accent.border;
        c.stroke();
        c.restore();
      }

      if (!wheel || wheel.items.length === 0) {
        if (ringCount === 1) {
          drawEmptySingleWheel(c, cx, cy, spec.rOuter, size, accent.border, compact);
        } else {
          const shortLbl = ringCount >= 3 ? `Mín. 2 · ${deps.getWheelName(wheelIdx)}` : `Mín. 2 en ${deps.getWheelName(wheelIdx)}`;
          drawEmptyRingBand(c, cx, cy, spec.rInner, spec.rOuter, shortLbl, accent.dot, compact);
        }
      } else {
        const slices = getSlices(wheel.items);
        drawRingSegments({
          c,
          size,
          cx,
          cy,
          rInner: spec.rInner,
          rOuter: spec.rOuter,
          items: wheel.items,
          slices,
          angle: state.angles[wheelIdx],
          wheelIdx,
          highlightIdx: state.highlights[wheelIdx],
          ringPos: r,
          ringCount,
          isCompact: compact,
        });
        drawRingPins(
          c,
          cx,
          cy,
          spec.pinOrbit,
          slices,
          state.angles[wheelIdx],
          spec.pinR,
          r === 0 ? '#f8fafc' : accent.text
        );
      }
    }

    // Centro (Hub)
    c.save();
    c.beginPath();
    c.arc(cx, cy, hubR, 0, Math.PI * 2);
    c.fillStyle = '#080d1a';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = getWheelAccent(wheelIndices[ringCount - 1]).border;
    c.stroke();
    c.restore();

    // Guía vertical + punteros físicos para anillos interiores (medio e interior)
    if (ringCount >= 2) {
      c.save();
      const beamGrad = c.createLinearGradient(cx, cy - outerR, cx, cy - hubR);
      beamGrad.addColorStop(0, 'rgba(251, 191, 36, 0.75)');
      beamGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.6)');
      beamGrad.addColorStop(1, 'rgba(251, 191, 36, 0.25)');
      c.beginPath();
      c.moveTo(cx, cy - outerR - 2);
      c.lineTo(cx, cy - hubR - 2);
      c.strokeStyle = beamGrad;
      c.lineWidth = 1.8;
      c.setLineDash([4, 4]);
      c.stroke();
      c.setLineDash([]);
      c.restore();

      for (let r = 1; r < ringCount; r++) {
        drawInnerPointer(c, size, rings[r], wheelIndices[r]);
      }
    }
  }

  function drawWheel() {
    if (!deps) return;
    const groups = getWheelGroups(deps.state.wheelCount);
    if (groups.length === 1) {
      if (mainCtx) {
        drawConcentricWheelCanvas(mainCtx, mainCanvasSize, groups[0], false);
      }
    } else {
      for (let g = 0; g < groups.length; g++) {
        const slot = multiSlots[g];
        if (slot && slot.ctx) {
          drawConcentricWheelCanvas(slot.ctx, slot.size || 280, groups[g], true);
        }
      }
    }
  }

  // =========================================================================
  // FÍSICA DE COLISIÓN FLECHAS ↔ PIVOTES
  // =========================================================================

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
    const groups = getWheelGroups(state.wheelCount);
    if (groups.length === 1) {
      if (deps.pointer) {
        const outerIdx = groups[0][0];
        deps.pointer.style.transform = `rotate(${state.pointers[outerIdx].angle.toFixed(2)}deg)`;
      }
    } else {
      for (let g = 0; g < groups.length; g++) {
        const slot = multiSlots[g];
        if (slot && slot.pointer) {
          const outerIdx = groups[g][0];
          slot.pointer.style.transform = `rotate(${state.pointers[outerIdx].angle.toFixed(2)}deg)`;
        }
      }
    }
  }

  function runPointerPhysics(dt) {
    if (!deps) return;
    const state = deps.state;
    const groups = getWheelGroups(state.wheelCount);

    for (let g = 0; g < groups.length; g++) {
      const wheelIndices = groups[g];
      const isMain = groups.length === 1;
      const size = isMain ? mainCanvasSize : (multiSlots[g] ? multiSlots[g].size || 280 : 280);
      const outerGeom = isMain ? mainOuterPtrGeom : (multiSlots[g] ? multiSlots[g].ptrGeom : null);
      const layout = getConcentricLayout(size, wheelIndices.length);

      for (let r = 0; r < wheelIndices.length; r++) {
        const wheelIdx = wheelIndices[r];
        const dir = r % 2 === 0 ? 1 : -1;
        const pushSign = dir > 0 ? -1 : 1;
        const geom = r === 0 ? outerGeom : getInnerPointerGeom(size, layout.rings[r]);
        stepPointer(
          state.pointers[wheelIdx],
          geom,
          getNearPins(geom, size, state.angles[wheelIdx], state.wheels[wheelIdx].items),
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
    if (!geom) return { reach: 0.04, slip: 0.04 };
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
    const placement = findWheelPlacement(wheelIdx);
    const isMain = placement.groupCount === 1;
    const slot = isMain ? null : multiSlots[placement.groupIdx];
    const size = isMain ? mainCanvasSize : (slot ? slot.size || 280 : 280);
    const outerGeom = isMain ? mainOuterPtrGeom : (slot ? slot.ptrGeom : null);
    const layout = getConcentricLayout(size, placement.ringCount);
    const ringSpec = layout.rings[placement.ringPos];
    const dir = placement.ringPos % 2 === 0 ? 1 : -1;
    const pushSign = dir > 0 ? -1 : 1;

    const cacheKey = `${size}_${placement.ringCount}`;
    if (isMain) {
      if (mainZoneCache.key !== cacheKey) {
        mainZoneCache = { key: cacheKey, zones: {} };
      }
      if (!mainZoneCache.zones[placement.ringPos]) {
        const geom = placement.ringPos === 0 ? outerGeom : getInnerPointerGeom(size, ringSpec);
        mainZoneCache.zones[placement.ringPos] = measurePointerZone(geom, size, pushSign, dir);
      }
      return mainZoneCache.zones[placement.ringPos];
    }

    if (!slot) return { reach: 0.04, slip: 0.04 };
    if (!slot.zoneCache || slot.zoneCache.key !== cacheKey) {
      slot.zoneCache = { key: cacheKey, zones: {} };
    }
    if (!slot.zoneCache.zones[placement.ringPos]) {
      const geom = placement.ringPos === 0 ? outerGeom : getInnerPointerGeom(size, ringSpec);
      slot.zoneCache.zones[placement.ringPos] = measurePointerZone(geom, size, pushSign, dir);
    }
    return slot.zoneCache.zones[placement.ringPos];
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
      size: 280,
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
    getWheelGroups,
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
