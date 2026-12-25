/**
 * =========================================================================
 * RULETA UNIVERSAL v3.1 · CANVAS HD, FÍSICA DE PIVOTES Y CONFETI (window.RULETA_WHEEL)
 * - Renderizado Canvas HD de 1 ruleta o 2 ruletas concéntricas
 * - Colisión polígono ↔ pivotes en tiempo real en ambas flechas (exterior e interior)
 * - Parpadeo luminoso ganador (1.7s) y motor de confeti en pantalla completa
 * =========================================================================
 */
(function () {
  'use strict';

  const PALETTE_R1 = [
    '#6366f1', // Indigo
    '#ec4899', // Pink
    '#f59e0b', // Amber
    '#8b5cf6', // Violet
    '#f43f5e', // Rose
    '#f97316', // Orange
    '#a855f7', // Purple
    '#e11d48', // Crimson
    '#3b82f6', // Blue
    '#d946ef', // Fuchsia
  ];

  const PALETTE_R2 = [
    '#06b6d4', // Cyan
    '#10b981', // Emerald
    '#3b82f6', // Blue
    '#14b8a6', // Teal
    '#0284c7', // Sky Deep
    '#059669', // Emerald Deep
    '#0ea5e9', // Sky
    '#22c55e', // Green
  ];

  const OUTER_PTR_SHAPE = [
    [24, 53], [6, 16], [5.2, 11], [8, 7.2], [12, 6],
    [36, 6], [40, 7.2], [42.8, 11], [42, 16],
  ];
  const PTR_MAX_DEG = 85;
  const PTR_STEP_DEG = 0.5;

  let deps = null;
  let ctx = null;
  let canvasSize = 440;
  let outerPtrGeom = null;
  let pointerZoneCache = { size: 0, outer: null, inner: null };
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

  function getR1Color(idx, total) {
    if (total > 1 && idx === total - 1 && idx % PALETTE_R1.length === 0) return PALETTE_R1[2];
    return PALETTE_R1[idx % PALETTE_R1.length];
  }

  function getR2Color(idx, total) {
    if (total > 1 && idx === total - 1 && idx % PALETTE_R2.length === 0) return PALETTE_R2[2];
    return PALETTE_R2[idx % PALETTE_R2.length];
  }

  function shadeColor(hex, percent) {
    const num = parseInt(hex.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.min(255, Math.max(0, (num >> 16) + amt));
    const G = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amt));
    const B = Math.min(255, Math.max(0, (num & 0x0000ff) + amt));
    return `rgb(${R}, ${G}, ${B})`;
  }

  function getIndexAtTop(angle, count) {
    if (count <= 0) return -1;
    const sliceAngle = (2 * Math.PI) / count;
    const twoPi = 2 * Math.PI;
    const localAngle = (((-Math.PI / 2 - angle) % twoPi) + twoPi) % twoPi;
    return Math.floor(localAngle / sliceAngle) % count;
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

  function positionOuterPointer() {
    if (!deps) return;
    const wrap = deps.pointerWrap;
    const stage = deps.stage;
    const pointer = deps.pointer;
    if (!wrap || !pointer) return;

    const cw = pointer.clientWidth || wrap.offsetWidth;
    const ch = pointer.clientHeight || wrap.offsetHeight;
    if (!cw || !ch) return;

    const sc = Math.min(cw / 48, ch / 56);
    const offX = (cw - 48 * sc) / 2;
    const offY = (ch - 56 * sc) / 2;

    const totalR = canvasSize / 2 - 8;
    const tipY = canvasSize / 2 - totalR * 0.915;
    const top = tipY - (offY + 53 * sc);
    wrap.style.top = `${top.toFixed(1)}px`;
    if (stage) stage.style.marginTop = `${Math.max(4, Math.ceil(-top) + 4)}px`;

    const pivotX = canvasSize / 2;
    const pivotY = top + ch * 0.18;
    outerPtrGeom = {
      px: pivotX,
      py: pivotY,
      pad: 1.5 * sc,
      poly: OUTER_PTR_SHAPE.map(([vx, vy]) => [offX + vx * sc - cw / 2, offY + vy * sc - ch * 0.18]),
    };
  }

  function resizeCanvas() {
    if (!deps || !ctx) return;
    const rect = deps.canvasWrapper.getBoundingClientRect();
    const size = Math.max(190, Math.floor(Math.min(rect.width, rect.height)));
    const dpr = Math.min(window.devicePixelRatio || 1, 3);

    canvasSize = size;
    deps.canvas.width = Math.floor(size * dpr);
    deps.canvas.height = Math.floor(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    positionOuterPointer();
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

  function drawEmptySingleWheel(cx, cy, rOuter, rInner, size) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, rOuter - 14, 0, Math.PI * 2);
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.35)';
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = `800 ${Math.max(12.5, size * 0.036)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+ Agrega al menos 2 opciones', cx, cy - rOuter * 0.52);

    ctx.fillStyle = '#94a3b8';
    ctx.font = `600 ${Math.max(11, size * 0.029)}px Inter, sans-serif`;
    ctx.fillText('Agrega opciones en el panel →', cx, cy + rOuter * 0.52);
    ctx.restore();
  }

  function drawEmptyRingBand(cx, cy, rInner, rOuter, label, strokeHex) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
    ctx.arc(cx, cy, rInner, 0, Math.PI * 2, true);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    const midR = (rInner + rOuter) / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, midR, 0, Math.PI * 2);
    ctx.setLineDash([6, 7]);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = strokeHex;
    ctx.globalAlpha = 0.35;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);

    const band = rOuter - rInner;
    ctx.fillStyle = '#94a3b8';
    ctx.font = `700 ${Math.max(9.5, Math.min(13.5, band * 0.16))}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(truncateText(ctx, label, rOuter * 1.15), cx, cy - midR);
    ctx.restore();
  }

  function drawFinishedCanvasState(cx, cy, outerR, hubR, size) {
    ctx.save();
    const grad = ctx.createRadialGradient(cx, cy, hubR, cx, cy, outerR);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.55, '#0d262b');
    grad.addColorStop(1, '#0f1e36');
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, outerR * 0.62, 0, Math.PI * 2);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.font = `900 ${Math.max(15, size * 0.048)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(16, 185, 129, 0.45)';
    ctx.shadowBlur = 12;
    ctx.fillText('¡Sorteo Terminado! ✓', cx, cy - outerR * 0.46);

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `600 ${Math.max(11, size * 0.03)}px Inter, sans-serif`;
    ctx.fillText('Revisa el resumen o inicia uno nuevo', cx, cy + outerR * 0.46);
    ctx.restore();
  }

  function drawRingPins(cx, cy, orbitR, count, angle, pinR, fillColor) {
    if (count <= 1) return;
    const sliceAngle = (2 * Math.PI) / count;
    for (let i = 0; i < count; i++) {
      const a = angle + i * sliceAngle;
      const px = cx + Math.cos(a) * orbitR;
      const py = cy + Math.sin(a) * orbitR;
      ctx.beginPath();
      ctx.arc(px, py, pinR, 0, Math.PI * 2);
      ctx.fillStyle = fillColor;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(8, 13, 26, 0.8)';
      ctx.stroke();
    }
  }

  function drawRingSegments({ cx, cy, rInner, rOuter, items, angle, colorFn, highlightIdx, isInner, isSingleMode }) {
    const state = deps.state;
    const n = items.length;
    const bandThickness = rOuter - rInner;

    let blinkWave = 1;
    if (state.isCelebrating) {
      const elapsed = performance.now() - state.celebrationStart;
      blinkWave = 0.5 + 0.5 * Math.sin((elapsed / 1000) * Math.PI * 7.5);
    }

    if (n === 1) {
      const baseColor = colorFn(0, 1);
      const isHighlighted = !state.isSpinning && highlightIdx === 0;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
      ctx.arc(cx, cy, rInner, 0, Math.PI * 2, true);
      const grad = ctx.createRadialGradient(cx, cy, rInner, cx, cy, rOuter);
      grad.addColorStop(0, isHighlighted ? shadeColor(baseColor, Math.round(14 + 14 * blinkWave)) : baseColor);
      grad.addColorStop(1, isHighlighted ? shadeColor(baseColor, Math.round(2 + 8 * blinkWave)) : shadeColor(baseColor, -14));
      ctx.fillStyle = grad;
      ctx.fill();

      if (isHighlighted) {
        ctx.lineWidth = state.isCelebrating ? 3.2 + 2.4 * blinkWave : 3.2;
        ctx.strokeStyle = state.isCelebrating
          ? `rgba(254, 240, 138, ${0.45 + 0.55 * blinkWave})`
          : '#fef08a';
        ctx.shadowColor = isInner ? 'rgba(34, 211, 238, 0.95)' : 'rgba(250, 204, 21, 0.95)';
        ctx.shadowBlur = state.isCelebrating ? 10 + 16 * blinkWave : 14;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      ctx.fillStyle = '#ffffff';
      const fontSize = Math.max(10.5, Math.min(isSingleMode ? 20 : isInner ? 13 : 17, bandThickness * 0.22));
      ctx.font = `800 ${fontSize}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 4;
      ctx.fillText(truncateText(ctx, items[0], rOuter * 1.15), cx, cy - (rInner + rOuter) / 2);

      if (!deps.isAutoAssignReady() && !deps.isFinalSingleSpinDual()) {
        const noticeText = isSingleMode
          ? 'Agrega al menos 2 opciones (tienes 1)'
          : isInner
          ? 'Mín. 2 opciones (tienes 1)'
          : 'Agrega al menos 2 opciones (tienes 1)';
        const noticeFont = Math.max(9, Math.min(isSingleMode ? 12.5 : isInner ? 9.5 : 11.5, bandThickness * 0.14));
        ctx.font = `700 ${noticeFont}px Inter, sans-serif`;
        const textW = Math.min(ctx.measureText(noticeText).width + 18, rOuter * 1.65);
        const pillH = noticeFont + 10;
        const pillY = cy + (rInner + rOuter) / 2;

        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(8, 13, 26, 0.84)';
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(cx - textW / 2, pillY - pillH / 2, textW, pillH, pillH / 2);
        } else {
          ctx.rect(cx - textW / 2, pillY - pillH / 2, textW, pillH);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fde68a';
        ctx.fillText(truncateText(ctx, noticeText, textW - 14), cx, pillY);
      }

      ctx.restore();
      return;
    }

    const sliceAngle = (2 * Math.PI) / n;

    for (let i = 0; i < n; i++) {
      const startA = angle + i * sliceAngle;
      const endA = startA + sliceAngle;
      const baseColor = colorFn(i, n);
      const isHighlighted = !state.isSpinning && i === highlightIdx;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter, startA, endA);
      ctx.arc(cx, cy, rInner, endA, startA, true);
      ctx.closePath();

      const grad = ctx.createRadialGradient(cx, cy, rInner, cx, cy, rOuter);
      grad.addColorStop(0, isHighlighted ? shadeColor(baseColor, Math.round(14 + 16 * blinkWave)) : baseColor);
      grad.addColorStop(1, isHighlighted ? shadeColor(baseColor, Math.round(2 + 10 * blinkWave)) : shadeColor(baseColor, -16));
      ctx.fillStyle = grad;
      ctx.fill();

      if (isHighlighted && state.isCelebrating) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.06 + 0.22 * blinkWave).toFixed(3)})`;
        ctx.fill();
      }

      ctx.lineWidth = isHighlighted
        ? state.isCelebrating
          ? 3.2 + 2.8 * blinkWave
          : 3.2
        : Math.max(1.2, canvasSize * 0.003);
      ctx.strokeStyle = isHighlighted
        ? state.isCelebrating
          ? `rgba(254, 249, 195, ${0.42 + 0.58 * blinkWave})`
          : '#fef08a'
        : 'rgba(8, 13, 26, 0.65)';
      if (isHighlighted) {
        ctx.shadowColor = state.isCelebrating
          ? isInner
            ? 'rgba(103, 232, 249, 0.98)'
            : 'rgba(250, 204, 21, 0.98)'
          : 'rgba(250, 204, 21, 0.85)';
        ctx.shadowBlur = state.isCelebrating ? 12 + 18 * blinkWave : 14;
      }
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(cx, cy);
      const midA = startA + sliceAngle / 2;
      ctx.rotate(midA);

      const midR = (rInner + rOuter) / 2;
      const arcSpan = 2 * midR * Math.sin(Math.min(sliceAngle / 2, Math.PI / 5));

      const maxFont = isSingleMode
        ? Math.min(22, bandThickness * 0.14)
        : isInner
        ? Math.min(13.5, bandThickness * 0.2)
        : Math.min(18, bandThickness * 0.25);

      let fontSize = Math.min(maxFont, arcSpan * 0.45);
      fontSize = Math.max(isInner ? 8.5 : 10, fontSize);

      const paddingOuter = Math.max(10, bandThickness * 0.1);
      const paddingInner = Math.max(10, bandThickness * 0.12);
      const maxTextW = Math.max(30, bandThickness - paddingOuter - paddingInner);

      const label = items[i];
      ctx.font = `700 ${fontSize}px Inter, sans-serif`;
      const measured = ctx.measureText(label).width;

      if (measured > maxTextW && fontSize > (isInner ? 8.5 : 10)) {
        const scale = Math.max(0.72, maxTextW / measured);
        fontSize = Math.max(isInner ? 8.2 : 9.8, fontSize * scale);
        ctx.font = `700 ${fontSize}px Inter, sans-serif`;
      }

      const displayText = truncateText(ctx, label, maxTextW);

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1;

      ctx.fillText(displayText, rOuter - paddingOuter, 0);
      ctx.restore();
    }
  }

  function drawWheel() {
    if (!deps || !ctx) return;
    const state = deps.state;
    const size = canvasSize;
    const cx = size / 2;
    const cy = size / 2;
    const totalR = size / 2 - 8;

    const outerRimOuter = totalR;
    const outerR = totalR * 0.945;
    const hubR = totalR * 0.215;

    ctx.clearRect(0, 0, size, size);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, outerRimOuter, 0, Math.PI * 2);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.restore();

    const rimGrad = ctx.createLinearGradient(0, 0, size, size);
    rimGrad.addColorStop(0, '#334155');
    rimGrad.addColorStop(0.5, '#1e293b');
    rimGrad.addColorStop(1, '#0f172a');
    ctx.beginPath();
    ctx.arc(cx, cy, outerRimOuter, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = state.gameFinished ? 'rgba(52, 211, 153, 0.65)' : 'rgba(129, 140, 248, 0.35)';
    ctx.stroke();

    if (state.gameFinished) {
      drawFinishedCanvasState(cx, cy, outerR, hubR, size);
      return;
    }

    if (state.mode === 1) {
      if (state.r1.items.length === 0) {
        drawEmptySingleWheel(cx, cy, outerR, hubR, size);
      } else {
        drawRingSegments({
          cx,
          cy,
          rInner: hubR,
          rOuter: outerR,
          items: state.r1.items,
          angle: state.angle1,
          colorFn: getR1Color,
          highlightIdx: state.highlight1,
          isInner: false,
          isSingleMode: true,
        });
        drawRingPins(cx, cy, (outerR + outerRimOuter) / 2, state.r1.items.length, state.angle1, Math.max(2.6, totalR * 0.015), '#f8fafc');
      }

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
      ctx.fillStyle = '#080d1a';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.45)';
      ctx.stroke();
      ctx.restore();
    } else {
      const outerInnerR = totalR * 0.60;
      const innerOuterR = totalR * 0.565;

      if (state.r1.items.length === 0) {
        drawEmptyRingBand(cx, cy, outerInnerR, outerR, `Agrega al menos 2 en ${deps.getR1Name()}`, '#818cf8');
      } else {
        drawRingSegments({
          cx,
          cy,
          rInner: outerInnerR,
          rOuter: outerR,
          items: state.r1.items,
          angle: state.angle1,
          colorFn: getR1Color,
          highlightIdx: state.highlight1,
          isInner: false,
          isSingleMode: false,
        });
        drawRingPins(cx, cy, (outerR + outerRimOuter) / 2, state.r1.items.length, state.angle1, Math.max(2.6, totalR * 0.015), '#f8fafc');
      }

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, outerInnerR, 0, Math.PI * 2);
      ctx.arc(cx, cy, innerOuterR, 0, Math.PI * 2, true);
      const sepGrad = ctx.createRadialGradient(cx, cy, innerOuterR, cx, cy, outerInnerR);
      sepGrad.addColorStop(0, '#0f172a');
      sepGrad.addColorStop(0.5, '#1e293b');
      sepGrad.addColorStop(1, '#080d1a');
      ctx.fillStyle = sepGrad;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, outerInnerR, 0, Math.PI * 2);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.55)';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, innerOuterR, 0, Math.PI * 2);
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
      ctx.stroke();
      ctx.restore();

      if (state.r2.items.length === 0) {
        drawEmptyRingBand(cx, cy, hubR, innerOuterR, `Mín. 2 en ${deps.getR2Name()}`, '#22d3ee');
      } else {
        drawRingSegments({
          cx,
          cy,
          rInner: hubR,
          rOuter: innerOuterR,
          items: state.r2.items,
          angle: state.angle2,
          colorFn: getR2Color,
          highlightIdx: state.highlight2,
          isInner: true,
          isSingleMode: false,
        });
        drawRingPins(cx, cy, (innerOuterR + outerInnerR) / 2, state.r2.items.length, state.angle2, Math.max(2.1, totalR * 0.0115), '#67e8f9');
      }

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
      ctx.fillStyle = '#080d1a';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
      ctx.stroke();
      ctx.restore();

      ctx.save();
      const beamGrad = ctx.createLinearGradient(cx, cy - outerR, cx, cy - hubR);
      beamGrad.addColorStop(0, 'rgba(251, 191, 36, 0.85)');
      beamGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.7)');
      beamGrad.addColorStop(1, 'rgba(34, 211, 238, 0.2)');
      ctx.beginPath();
      ctx.moveTo(cx, cy - outerR - 2);
      ctx.lineTo(cx, cy - hubR - 2);
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      const ip = getInnerPointerDims(totalR, cy);
      const triSize = ip.t;
      const pivotY = ip.pivotY;

      ctx.save();
      ctx.translate(cx, pivotY);
      ctx.rotate((state.pointerInner.angle * Math.PI) / 180);

      ctx.beginPath();
      ctx.moveTo(0, ip.len);
      ctx.lineTo(-ip.halfW, 0);
      ctx.lineTo(ip.halfW, 0);
      ctx.closePath();
      ctx.fillStyle = '#22d3ee';
      ctx.shadowColor = 'rgba(34, 211, 238, 0.85)';
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#080d1a';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, triSize * 0.22, Math.max(1.8, triSize * 0.22), 0, Math.PI * 2);
      ctx.fillStyle = '#080d1a';
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = '#f8fafc';
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    }
  }

  // =========================================================================
  // FÍSICA DE COLISIÓN FLECHA ↔ PIVOTES
  // =========================================================================

  function getOuterPointerGeom() {
    if (!outerPtrGeom) return null;
    const totalR = canvasSize / 2 - 8;
    return {
      ...outerPtrGeom,
      pinOrbit: (totalR * 0.945 + totalR) / 2,
      pinR: Math.max(2.6, totalR * 0.015),
    };
  }

  function getInnerPointerGeom() {
    const totalR = canvasSize / 2 - 8;
    const cy = canvasSize / 2;
    const innerOuterR = totalR * 0.565;
    const outerInnerR = totalR * 0.6;
    const d = getInnerPointerDims(totalR, cy);
    return {
      px: canvasSize / 2,
      py: d.pivotY,
      pad: 0.7,
      poly: [[0, d.len], [-d.halfW, 0], [d.halfW, 0]],
      pinOrbit: (innerOuterR + outerInnerR) / 2,
      pinR: Math.max(2.1, totalR * 0.0115),
    };
  }

  function getNearPins(geom, wheelAngle, count) {
    if (!geom || !deps || count <= 1 || deps.state.gameFinished) return [];
    const c = canvasSize / 2;
    const slice = (2 * Math.PI) / count;
    const pins = [];
    for (let i = 0; i < count; i++) {
      const a = wheelAngle + i * slice;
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

  function applyOuterPointerTransform() {
    if (deps && deps.pointer) {
      deps.pointer.style.transform = `rotate(${deps.state.pointerOuter.angle.toFixed(2)}deg)`;
    }
  }

  function runPointerPhysics(dt) {
    if (!deps) return;
    const state = deps.state;
    const gOut = getOuterPointerGeom();
    stepPointer(state.pointerOuter, gOut, getNearPins(gOut, state.angle1, state.r1.items.length), -1, dt);
    if (state.mode === 2) {
      const gIn = getInnerPointerGeom();
      stepPointer(state.pointerInner, gIn, getNearPins(gIn, state.angle2, state.r2.items.length), +1, dt);
    } else {
      state.pointerInner.angle = 0;
      state.pointerInner.vel = 0;
    }
    applyOuterPointerTransform();
  }

  function pointersAtRest() {
    if (!deps) return true;
    const state = deps.state;
    return (
      state.pointerOuter.angle === 0 && state.pointerOuter.vel === 0 &&
      state.pointerInner.angle === 0 && state.pointerInner.vel === 0
    );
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

  function triggerPointerSnap(ringType, speedFactor) {
    if (!deps) return;
    const state = deps.state;
    const ptr = ringType === 'outer' ? state.pointerOuter : state.pointerInner;
    const pushSign = ringType === 'outer' ? -1 : 1;
    ptr.vel += pushSign * speedFactor * 240;
    if (window.RULETA_AUDIO) {
      window.RULETA_AUDIO.playTick(ringType, speedFactor);
    }
  }

  function measurePointerZone(geom, pushSign, travelSign) {
    if (!geom) return { reach: 0, slip: 0 };
    const c = canvasSize / 2;
    const pinAt = (d) => {
      const a = -Math.PI / 2 + travelSign * d;
      return [[c + Math.cos(a) * geom.pinOrbit, c + Math.sin(a) * geom.pinOrbit]];
    };
    let reach = null;
    let ang = 0;
    let touched = false;
    for (let d = -0.5; d <= 0.9; d += 0.002) {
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

  function getPointerZones() {
    if (pointerZoneCache.size !== canvasSize || !pointerZoneCache.outer) {
      pointerZoneCache = {
        size: canvasSize,
        outer: measurePointerZone(getOuterPointerGeom(), -1, +1),
        inner: measurePointerZone(getInnerPointerGeom(), +1, -1),
      };
    }
    return pointerZoneCache;
  }

  function computeTargetAngle(currentAngle, count, direction, minSpins, maxSpins, zone = null) {
    if (count <= 1) return currentAngle;
    const sliceAngle = (2 * Math.PI) / count;
    const spins = minSpins + Math.floor(secureRandom() * (maxSpins - minSpins + 1));
    const offset = secureRandom() * 2 * Math.PI;
    let tentative = currentAngle + direction * (spins * 2 * Math.PI + offset);

    const twoPi = 2 * Math.PI;
    const localAtEnd = (((-Math.PI / 2 - tentative) % twoPi) + twoPi) % twoPi;
    const posInSlice = localAtEnd % sliceAngle;

    const edge = sliceAngle * 0.08;
    const reach = (zone ? zone.reach : 0) + 0.012;
    const slip = (zone ? zone.slip : 0) + 0.012;
    let lo = Math.max(edge, direction > 0 ? reach : slip);
    let hi = sliceAngle - Math.max(edge, direction > 0 ? slip : reach);
    if (lo > hi) {
      lo = hi = (lo + hi) / 2;
    }
    const clamped = Math.max(lo, Math.min(hi, posInSlice));
    tentative -= clamped - posInSlice;
    return tentative;
  }

  // =========================================================================
  // MOTOR DE CONFETI EN PANTALLA COMPLETA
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
    const colors = [...PALETTE_R1, ...PALETTE_R2, '#facc15', '#34d399'];
    confettiParticles = [];

    const baseCount = extraFestive ? 175 : 110;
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

  function init(options) {
    deps = options;
    ctx = deps.canvas.getContext('2d');

    window.addEventListener('resize', scheduleResize);
    window.addEventListener('orientationchange', scheduleResize);
    if ('ResizeObserver' in window && deps.canvasWrapper) {
      new ResizeObserver(scheduleResize).observe(deps.canvasWrapper);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => drawWheel());
    }
  }

  window.RULETA_WHEEL = {
    PALETTE_R1,
    PALETTE_R2,
    init,
    secureRandom,
    getR1Color,
    getR2Color,
    getIndexAtTop,
    easeOutQuart,
    resizeCanvas,
    scheduleResize,
    drawWheel,
    runPointerPhysics,
    kickIdlePhysics,
    applyOuterPointerTransform,
    triggerPointerSnap,
    getPointerZones,
    computeTargetAngle,
    launchConfetti,
  };
})();
