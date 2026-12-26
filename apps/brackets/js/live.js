/**
 * =========================================================================
 * TORNEO EN VIVO v1.3 · PÁGINA HERMANA (ESPECTADORES + MULTI-SALA + ÁRBITRO)
 * - Con ?room=CODIGO: consulta la sala Room_<CODIGO> cada 12s y permite arbitrar
 *   al Organizador dueño de la sala (o al Admin Maestro del Hub).
 * - Sin ?room=: conserva la compatibilidad con el torneo por defecto (App_brackets).
 * =========================================================================
 */
(function () {
  'use strict';

  const AUDIO = window.BRACKETS_AUDIO;
  const STORAGE = window.BRACKETS_STORAGE;
  const ROOMS = window.BRACKETS_ROOMS;
  const REFRESH_INTERVAL_MS = 12000;
  const roomCodeParam = ROOMS
    ? ROOMS.sanitizeRoomCode(new URLSearchParams(window.location.search).get('room') || '')
    : '';

  let fullCloudData = null; // { presets, activeState }
  let active = null;        // activeState object
  let roomOwner = '';
  let lastUpdatedAt = '';
  let isSaving = false;
  let scoreSaveTimer = null;
  let refreshTimer = null;
  let connectorRaf = null;

  const TEAM_COLORS = ['#818cf8', '#22d3ee', '#34d399', '#fbbf24', '#fb7185', '#c084fc', '#fb923c', '#2dd4bf'];

  const el = {
    liveTitle: document.getElementById('live-title'),
    liveStatusPill: document.getElementById('live-status-pill'),
    liveRoomBadge: document.getElementById('live-room-badge'),
    liveRefreshBtn: document.getElementById('live-refresh-btn'),
    liveCopyLinkBtn: document.getElementById('live-copy-link-btn'),
    liveEditorLink: document.getElementById('live-editor-link'),
    liveOrgBtn: document.getElementById('live-org-btn'),
    rdevAuthBtn: document.getElementById('rdev-auth-btn'),

    liveRoleBanner: document.getElementById('live-role-banner'),
    liveRoleDot: document.getElementById('live-role-dot'),
    liveRoleText: document.getElementById('live-role-text'),
    liveUpdatedAt: document.getElementById('live-updated-at'),

    liveEmpty: document.getElementById('live-empty'),
    liveEmptyTitle: document.getElementById('live-empty-title'),
    liveEmptyDesc: document.getElementById('live-empty-desc'),
    liveChampionBanner: document.getElementById('live-champion-banner'),
    liveChampionName: document.getElementById('live-champion-name'),
    liveChampionMembers: document.getElementById('live-champion-members'),
    liveRunnerupName: document.getElementById('live-runnerup-name'),
    liveThirdBadge: document.getElementById('live-third-badge'),
    liveThirdName: document.getElementById('live-third-name'),
    liveConsBadge: document.getElementById('live-cons-badge'),
    liveConsChampName: document.getElementById('live-cons-champ-name'),

    liveUpNextSection: document.getElementById('live-up-next-section'),
    liveUpNextCount: document.getElementById('live-up-next-count'),
    liveUpNextGrid: document.getElementById('live-up-next-grid'),

    liveBracketSection: document.getElementById('live-bracket-section'),
    liveModeHint: document.getElementById('live-mode-hint'),
    liveBracketCanvasWrap: document.getElementById('live-bracket-canvas-wrap'),
    liveBracketConnectors: document.getElementById('live-bracket-connectors'),
    liveBracketBoard: document.getElementById('live-bracket-board'),
    liveThirdWrap: document.getElementById('live-third-wrap'),
    liveThirdMatch: document.getElementById('live-third-match'),
    liveConsWrap: document.getElementById('live-cons-wrap'),
    liveConsCanvasWrap: document.getElementById('live-cons-canvas-wrap'),
    liveConsConnectors: document.getElementById('live-cons-connectors'),
    liveConsBoard: document.getElementById('live-cons-board'),

    liveTeamsSection: document.getElementById('live-teams-section'),
    liveTeamsGrid: document.getElementById('live-teams-grid'),

    confettiCanvas: document.getElementById('confetti-canvas'),
    toastContainer: document.getElementById('toast-container'),
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isAdminMode() {
    return Boolean(window.RDEV_CLOUD && typeof window.RDEV_CLOUD.isAdmin === 'function' && window.RDEV_CLOUD.isAdmin());
  }

  function canReferee() {
    if (roomCodeParam) {
      return Boolean(ROOMS && ROOMS.canEditRoom(roomOwner));
    }
    return isAdminMode();
  }

  function showToast(msg) {
    const toast = document.createElement('div');
    toast.className = 'pointer-events-auto px-4 py-2.5 rounded-2xl bg-slate-900/95 border border-slate-700/80 text-slate-100 text-xs sm:text-sm font-medium shadow-2xl backdrop-blur-md transition-all duration-300 opacity-0 translate-y-2';
    toast.textContent = msg;
    el.toastContainer.appendChild(toast);
    requestAnimationFrame(function () { toast.classList.remove('opacity-0', 'translate-y-2'); });
    setTimeout(function () {
      toast.classList.add('opacity-0', 'translate-y-2');
      setTimeout(function () { toast.remove(); }, 300);
    }, 2800);
  }

  function formatTimeLabel(isoStr) {
    if (!isoStr) return 'Vista local';
    try {
      const d = new Date(isoStr);
      return 'Actualizado: ' + d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch (_) {
      return 'Actualizado';
    }
  }

  function cloneEntrant(e) {
    if (!e) return null;
    return {
      id: e.id,
      name: e.name,
      bye: Boolean(e.bye),
      seed: e.seed || null,
      members: Array.isArray(e.members) ? e.members.slice() : [],
    };
  }

  let confettiAnimId = null;
  function launchConfetti() {
    const canvas = el.confettiCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = (canvas.width = window.innerWidth);
    const h = (canvas.height = window.innerHeight);
    const palette = ['#22d3ee', '#818cf8', '#34d399', '#fbbf24', '#fb7185', '#c084fc'];
    const particles = [];
    for (let i = 0; i < 120; i++) {
      particles.push({
        x: w * (0.2 + Math.random() * 0.6),
        y: h * 0.15 + Math.random() * h * 0.12,
        vx: (Math.random() - 0.5) * 10,
        vy: -Math.random() * 9 - 3,
        size: 5 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 1,
      });
    }
    if (confettiAnimId) cancelAnimationFrame(confettiAnimId);
    function frame() {
      ctx.clearRect(0, 0, w, h);
      let alive = 0;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.life <= 0 || p.y > h + 30) continue;
        alive++;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.25;
        p.rot += p.vrot;
        p.life -= 0.009;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
      if (alive > 0) confettiAnimId = requestAnimationFrame(frame);
      else { ctx.clearRect(0, 0, w, h); confettiAnimId = null; }
    }
    confettiAnimId = requestAnimationFrame(frame);
  }

  // =========================================================================
  // LÓGICA DE AVANCE (SOLO MODO ÁRBITRO ADMIN)
  // =========================================================================

  function clearDownstreamInTree(rounds, fromRound, fromMatch) {
    let r = fromRound + 1;
    let m = Math.floor(fromMatch / 2);
    let slotKey = fromMatch % 2 === 0 ? 'a' : 'b';
    while (r < rounds.length) {
      const target = rounds[r].matches[m];
      if (!target) break;
      target[slotKey] = null;
      target.scoreA = '';
      target.scoreB = '';
      const hadWinner = Boolean(target.winner);
      target.winner = null;
      if (!hadWinner && r + 1 >= rounds.length) break;
      slotKey = m % 2 === 0 ? 'a' : 'b';
      m = Math.floor(m / 2);
      r++;
    }
  }

  function propagateWinnerInTree(rounds, roundIdx, matchIdx, winnerObj) {
    const nextRound = rounds[roundIdx + 1];
    if (!nextRound) return;
    const nextMatch = nextRound.matches[Math.floor(matchIdx / 2)];
    if (nextMatch) {
      nextMatch[matchIdx % 2 === 0 ? 'a' : 'b'] = winnerObj ? cloneEntrant(winnerObj) : null;
    }
  }

  function syncThirdPlace(bracket) {
    if (!bracket || !bracket.thirdPlace || bracket.rounds.length < 2) return;
    const semi = bracket.rounds[bracket.rounds.length - 2];
    const tp = bracket.thirdPlace;
    function loserOf(m) {
      if (!m || !m.winner || !m.a || !m.b) return null;
      const l = m.winner.id === m.a.id ? m.b : m.a;
      return l && !l.bye ? cloneEntrant(l) : null;
    }
    const nextA = loserOf(semi.matches[0]);
    const nextB = loserOf(semi.matches[1]);
    if ((tp.a ? tp.a.id : null) !== (nextA ? nextA.id : null) || (tp.b ? tp.b.id : null) !== (nextB ? nextB.id : null)) {
      tp.a = nextA;
      tp.b = nextB;
      tp.scoreA = '';
      tp.scoreB = '';
      tp.winner = null;
    }
  }

  function syncConsolation(bracket) {
    if (!bracket || !bracket.consolation || !bracket.consolation.rounds.length) return;
    const mainR0 = bracket.rounds[0].matches;
    const cRounds = bracket.consolation.rounds;
    const cR0 = cRounds[0].matches;
    for (let m = 0; m < mainR0.length; m++) {
      const mm = mainR0[m];
      const cIdx = Math.floor(m / 2);
      const cSide = m % 2 === 0 ? 'a' : 'b';
      const cm = cR0[cIdx];
      if (!cm) continue;
      let nextEnt = null;
      if ((mm.a && mm.a.bye) || (mm.b && mm.b.bye)) {
        nextEnt = { id: 'cbye_' + m, name: 'BYE', bye: true, seed: null, members: [] };
      } else if (mm.winner && mm.a && mm.b) {
        const l = mm.winner.id === mm.a.id ? mm.b : mm.a;
        nextEnt = cloneEntrant(l);
      }
      if ((cm[cSide] ? cm[cSide].id : null) !== (nextEnt ? nextEnt.id : null)) {
        cm[cSide] = nextEnt;
        cm.scoreA = '';
        cm.scoreB = '';
        if (cm.winner) {
          clearDownstreamInTree(cRounds, 0, cIdx);
          cm.winner = null;
        }
      }
    }
    for (let c = 0; c < cR0.length; c++) {
      const cm = cR0[c];
      if (cm.winner) continue;
      if (cm.a && cm.a.bye && cm.b && !cm.b.bye) {
        cm.winner = cloneEntrant(cm.b);
        propagateWinnerInTree(cRounds, 0, c, cm.winner);
      } else if (cm.b && cm.b.bye && cm.a && !cm.a.bye) {
        cm.winner = cloneEntrant(cm.a);
        propagateWinnerInTree(cRounds, 0, c, cm.winner);
      }
    }
  }

  async function pushLiveUpdate() {
    if (!canReferee() || !active) return;
    isSaving = true;
    el.liveUpdatedAt.textContent = 'Guardando en vivo...';
    try {
      let resp = null;
      if (roomCodeParam && ROOMS) {
        resp = await ROOMS.publishRoom(roomCodeParam, active);
      } else if (window.RDEV_CLOUD && window.RDEV_CLOUD.isConfigured()) {
        const payload = {
          presets: (fullCloudData && Array.isArray(fullCloudData.presets)) ? fullCloudData.presets : STORAGE.loadPresets(),
          activeState: active,
        };
        resp = await window.RDEV_CLOUD.saveApp('brackets', payload);
      }
      if (resp && resp.ok) {
        lastUpdatedAt = resp.updatedAt || new Date().toISOString();
        el.liveUpdatedAt.textContent = formatTimeLabel(lastUpdatedAt) + ' · Guardado';
        if (!roomCodeParam) STORAGE.saveState(active);
      } else {
        el.liveUpdatedAt.textContent = 'Error al guardar';
        showToast((resp && resp.error) || 'No se pudo guardar en Sheets.');
      }
    } catch (_) {
      el.liveUpdatedAt.textContent = 'Sin conexión al guardar';
      showToast('Error de red al guardar.');
    } finally {
      isSaving = false;
    }
  }

  function handlePickWinner(tree, roundIdx, matchIdx, side) {
    if (!canReferee() || !active || !active.bracket) return;
    const b = active.bracket;
    const isThird = tree === 'third';
    const isCons = tree === 'cons';
    const rounds = isCons ? (b.consolation && b.consolation.rounds) : b.rounds;
    const match = isThird ? b.thirdPlace : (rounds && rounds[roundIdx] && rounds[roundIdx].matches[matchIdx]);
    if (!match || !match.a || !match.b || match.a.bye || match.b.bye) return;

    const chosen = side === 'a' ? match.a : match.b;
    if (match.winner && match.winner.id === chosen.id) return;

    if (isThird) {
      match.winner = cloneEntrant(chosen);
      AUDIO.playAdvance();
    } else {
      if (match.winner) clearDownstreamInTree(rounds, roundIdx, matchIdx);
      match.winner = cloneEntrant(chosen);
      propagateWinnerInTree(rounds, roundIdx, matchIdx, match.winner);
      if (!isCons) {
        syncThirdPlace(b);
        if (roundIdx === 0) syncConsolation(b);
      }
      const isFinal = roundIdx === rounds.length - 1;
      if (isFinal) {
        AUDIO.playChampion();
        launchConfetti();
        showToast((isCons ? 'Campeón Consolación: ' : 'Campeón: ') + match.winner.name);
      } else {
        AUDIO.playAdvance();
      }
    }

    renderAll();
    pushLiveUpdate();
  }

  // =========================================================================
  // RENDERIZADO
  // =========================================================================

  function updateRoleUI() {
    const admin = canReferee();
    const org = ROOMS ? ROOMS.getOrgUser() : null;
    if (el.liveRoomBadge) {
      el.liveRoomBadge.classList.toggle('hidden', !roomCodeParam);
      if (roomCodeParam) el.liveRoomBadge.textContent = 'Sala: ' + roomCodeParam;
    }
    if (el.liveOrgBtn) {
      const span = el.liveOrgBtn.querySelector('span');
      if (span) span.textContent = org ? ('@' + org.username) : 'Organizador';
    }

    el.liveEditorLink.classList.toggle('hidden', !admin);
    el.liveEditorLink.classList.toggle('flex', admin);

    const roomTag = roomCodeParam ? (' · Sala ' + roomCodeParam) : '';
    if (admin) {
      el.liveRoleBanner.className = 'px-4 py-2.5 rounded-2xl bg-emerald-500/12 border border-emerald-400/40 flex flex-wrap items-center justify-between gap-2 text-xs';
      el.liveRoleDot.className = 'w-2 h-2 rounded-full bg-emerald-400 animate-pulse';
      el.liveRoleText.innerHTML = '<strong>Modo Árbitro / Organizador activo' + escapeHtml(roomTag) + '</strong> · Toca al ganador o edita marcadores para actualizar a todos en vivo.';
      el.liveModeHint.textContent = 'Toca el nombre ganador en cada partido · Se guarda solo en Google Sheets';
    } else {
      el.liveRoleBanner.className = 'px-4 py-2.5 rounded-2xl bg-cyan-500/10 border border-cyan-400/30 flex flex-wrap items-center justify-between gap-2 text-xs';
      el.liveRoleDot.className = 'w-2 h-2 rounded-full bg-cyan-400';
      el.liveRoleText.innerHTML = '<strong>Modo Espectador' + escapeHtml(roomTag) + '</strong> (solo lectura · se actualiza automáticamente cada 12s).';
      el.liveModeHint.textContent = 'Desliza horizontalmente para ver todas las rondas';
    }
  }

  function buildMatchCardHtml(match, tree, roundKey, matchIdx, isFinal, isConsolation) {
    const admin = canReferee();
    const ready = Boolean(match.a && match.b && !match.a.bye && !match.b.bye);
    const aWon = Boolean(match.winner && match.a && match.winner.id === match.a.id);
    const bWon = Boolean(match.winner && match.b && match.winner.id === match.b.id);
    const aLost = Boolean(match.winner && match.a && !match.a.bye && !aWon);
    const bLost = Boolean(match.winner && match.b && !match.b.bye && !bWon);

    function slotHtml(entrant, side, won, lost, scoreVal) {
      const isBye = Boolean(entrant && entrant.bye);
      const isTbd = !entrant;
      const cls = 'bracket-slot' + (won ? ' is-winner' : '') + (lost ? ' is-loser' : '') + (isBye ? ' is-bye' : '') + (isTbd ? ' is-tbd' : '');
      const label = isTbd ? 'Por definir' : (isBye ? 'BYE' : entrant.name);
      const seedText = entrant && entrant.seed && !isBye ? String(entrant.seed) : '–';
      const canAct = admin && ready && !isBye && !isTbd;
      const membersText = (!isTbd && !isBye && Array.isArray(entrant.members) && entrant.members.length)
        ? entrant.members.join(' · ')
        : '';

      return (
        '<div class="' + cls + '">' +
          '<button type="button" class="bracket-slot-btn" data-pick-tree="' + tree + '" data-pick-round="' + roundKey + '" data-pick-match="' + matchIdx + '" data-pick-side="' + side + '"' + (canAct ? '' : ' disabled') + '>' +
            '<span class="bracket-seed">' + seedText + '</span>' +
            '<span class="bracket-name-wrap">' +
              '<span class="bracket-name">' + escapeHtml(label) + '</span>' +
              (membersText ? '<span class="bracket-members">' + escapeHtml(membersText) + '</span>' : '') +
            '</span>' +
          '</button>' +
          '<input type="number" min="0" max="999" class="bracket-score-input" data-score-tree="' + tree + '" data-score-round="' + roundKey + '" data-score-match="' + matchIdx + '" data-score-side="' + side + '" value="' + escapeHtml(scoreVal == null ? '' : scoreVal) + '" placeholder="-"' + (canAct ? '' : ' disabled') + ' />' +
        '</div>'
      );
    }

    const boxAttr = (tree === 'main' || tree === 'cons') ? ' data-match-box="' + roundKey + '_' + matchIdx + '"' : '';
    return (
      '<div class="bracket-match' + (isConsolation ? ' is-consolation' : '') + (isFinal ? ' is-final' : '') + (ready ? ' is-ready' : '') + '"' + boxAttr + '>' +
        slotHtml(match.a, 'a', aWon, aLost, match.scoreA) +
        slotHtml(match.b, 'b', bWon, bLost, match.scoreB) +
      '</div>'
    );
  }

  function renderTreeInto(boardEl, rounds, tree, isConsolation) {
    boardEl.innerHTML = rounds.map(function (round, rIdx) {
      const isFinalRound = rIdx === rounds.length - 1;
      return (
        '<div class="bracket-round">' +
          '<div class="bracket-round-header">' +
            '<p class="bracket-round-title"' + (isConsolation ? ' style="color:#d8b4fe;"' : '') + '>' + escapeHtml(round.label) + '</p>' +
            '<p class="bracket-round-sub">' + round.matches.length + (round.matches.length === 1 ? ' partido' : ' partidos') + '</p>' +
          '</div>' +
          '<div class="bracket-matches">' +
            round.matches.map(function (m, mIdx) {
              return buildMatchCardHtml(m, tree, String(rIdx), mIdx, isFinalRound, isConsolation);
            }).join('') +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function drawConnectors(wrapEl, svgEl, boardEl, rounds, isConsolation) {
    if (!wrapEl || !svgEl || !boardEl || !Array.isArray(rounds) || rounds.length < 2) {
      if (svgEl) svgEl.innerHTML = '';
      return;
    }
    const wrapRect = wrapEl.getBoundingClientRect();
    if (!wrapRect.width || !wrapRect.height) return;
    svgEl.setAttribute('viewBox', '0 0 ' + Math.ceil(wrapRect.width) + ' ' + Math.ceil(wrapRect.height));
    svgEl.setAttribute('width', String(Math.ceil(wrapRect.width)));
    svgEl.setAttribute('height', String(Math.ceil(wrapRect.height)));
    const defaultStroke = isConsolation ? 'rgba(192,132,252,0.34)' : 'rgba(56,189,248,0.34)';
    const wonStroke = isConsolation ? '#c084fc' : '#34d399';
    const paths = [];
    for (let r = 0; r < rounds.length - 1; r++) {
      const ms = rounds[r].matches;
      for (let m = 0; m < ms.length; m++) {
        const f = boardEl.querySelector('[data-match-box="' + r + '_' + m + '"]');
        const t = boardEl.querySelector('[data-match-box="' + (r + 1) + '_' + Math.floor(m / 2) + '"]');
        if (!f || !t) continue;
        const fr = f.getBoundingClientRect();
        const tr = t.getBoundingClientRect();
        const x1 = fr.right - wrapRect.left;
        const y1 = fr.top - wrapRect.top + fr.height / 2;
        const x2 = tr.left - wrapRect.left;
        const y2 = tr.top - wrapRect.top + tr.height / 2;
        const midX = x1 + (x2 - x1) / 2;
        const won = Boolean(ms[m].winner);
        paths.push('<path d="M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' H ' + midX.toFixed(1) + ' V ' + y2.toFixed(1) + ' H ' + x2.toFixed(1) + '" fill="none" stroke="' + (won ? wonStroke : defaultStroke) + '" stroke-width="' + (won ? '2.2' : '1.5') + '" stroke-linecap="round" stroke-linejoin="round" />');
      }
    }
    svgEl.innerHTML = paths.join('');
  }

  function scheduleConnectors() {
    if (connectorRaf) cancelAnimationFrame(connectorRaf);
    connectorRaf = requestAnimationFrame(function () {
      connectorRaf = null;
      if (!active || !active.bracket) return;
      drawConnectors(el.liveBracketCanvasWrap, el.liveBracketConnectors, el.liveBracketBoard, active.bracket.rounds, false);
      if (active.consolationEnabled !== false && active.bracket.consolation) {
        drawConnectors(el.liveConsCanvasWrap, el.liveConsConnectors, el.liveConsBoard, active.bracket.consolation.rounds, true);
      }
    });
  }

  function renderUpNext() {
    if (!active || !active.bracket) {
      el.liveUpNextSection.classList.add('hidden');
      return;
    }
    const items = [];
    const b = active.bracket;
    b.rounds.forEach(function (rnd, rIdx) {
      rnd.matches.forEach(function (m, mIdx) {
        if (m.a && m.b && !m.a.bye && !m.b.bye && !m.winner) {
          items.push({ label: rnd.label, tree: 'main', r: rIdx, m: mIdx, match: m, color: 'cyan' });
        }
      });
    });
    if (active.thirdPlaceEnabled !== false && b.thirdPlace && b.thirdPlace.a && b.thirdPlace.b && !b.thirdPlace.winner) {
      items.push({ label: '3er Lugar', tree: 'third', r: 0, m: 0, match: b.thirdPlace, color: 'amber' });
    }
    if (active.consolationEnabled !== false && b.consolation && Array.isArray(b.consolation.rounds)) {
      b.consolation.rounds.forEach(function (rnd, rIdx) {
        rnd.matches.forEach(function (m, mIdx) {
          if (m.a && m.b && !m.a.bye && !m.b.bye && !m.winner) {
            items.push({ label: rnd.label, tree: 'cons', r: rIdx, m: mIdx, match: m, color: 'purple' });
          }
        });
      });
    }

    el.liveUpNextSection.classList.toggle('hidden', items.length === 0);
    el.liveUpNextCount.textContent = String(items.length);
    el.liveUpNextGrid.innerHTML = items.slice(0, 6).map(function (it) {
      const m = it.match;
      const badgeCls = it.color === 'purple'
        ? 'bg-purple-500/20 text-purple-200 border-purple-400/35'
        : (it.color === 'amber' ? 'bg-amber-500/20 text-amber-200 border-amber-400/35' : 'bg-cyan-500/15 text-cyan-200 border-cyan-400/35');
      const aMem = Array.isArray(m.a.members) && m.a.members.length ? ' (' + m.a.members.join(', ') + ')' : '';
      const bMem = Array.isArray(m.b.members) && m.b.members.length ? ' (' + m.b.members.join(', ') + ')' : '';
      return (
        '<div class="p-3 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">' +
          '<span class="inline-block px-2 py-0.5 rounded-full border text-[10px] font-extrabold uppercase ' + badgeCls + '">' + escapeHtml(it.label) + '</span>' +
          '<div class="space-y-1 text-xs">' +
            '<p class="font-extrabold text-white truncate">' + escapeHtml(m.a.name) + '<span class="text-slate-400 font-medium">' + escapeHtml(aMem) + '</span></p>' +
            '<p class="text-[10px] font-black text-slate-500 uppercase">vs</p>' +
            '<p class="font-extrabold text-white truncate">' + escapeHtml(m.b.name) + '<span class="text-slate-400 font-medium">' + escapeHtml(bMem) + '</span></p>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderTeams() {
    const teams = active && Array.isArray(active.teams) ? active.teams : [];
    el.liveTeamsSection.classList.toggle('hidden', teams.length === 0);
    if (!teams.length) {
      el.liveTeamsGrid.innerHTML = '';
      return;
    }
    el.liveTeamsGrid.innerHTML = teams.map(function (t, idx) {
      const color = TEAM_COLORS[idx % TEAM_COLORS.length];
      const members = Array.isArray(t.members) ? t.members : [];
      return (
        '<div class="p-3.5 rounded-2xl bg-slate-900/85 border border-slate-800 space-y-2">' +
          '<div class="flex items-center gap-2">' +
            '<span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:' + color + ';"></span>' +
            '<h3 class="text-sm font-black text-white truncate">' + escapeHtml(t.name) + '</h3>' +
          '</div>' +
          (members.length
            ? '<p class="text-xs text-slate-300 leading-relaxed">' + members.map(function (m) {
                const name = typeof m === 'string' ? m : m.name;
                return escapeHtml(name);
              }).join(' · ') + '</p>'
            : '<p class="text-xs text-slate-500 italic">Sin integrantes registrados</p>') +
        '</div>'
      );
    }).join('');
  }

  function renderAll() {
    updateRoleUI();
    if (!active || !active.bracket || !Array.isArray(active.bracket.rounds)) {
      el.liveEmpty.classList.remove('hidden');
      el.liveChampionBanner.classList.add('hidden');
      el.liveUpNextSection.classList.add('hidden');
      el.liveBracketSection.classList.add('hidden');
      renderTeams();
      return;
    }

    el.liveEmpty.classList.add('hidden');
    el.liveBracketSection.classList.remove('hidden');
    el.liveTitle.textContent = active.title || 'Torneo en Vivo';
    document.title = (active.title || 'Torneo en Vivo') + ' · EN VIVO';

    const b = active.bracket;
    renderUpNext();
    renderTreeInto(el.liveBracketBoard, b.rounds, 'main', false);

    const showThird = active.thirdPlaceEnabled !== false && b.thirdPlace;
    el.liveThirdWrap.classList.toggle('hidden', !showThird);
    if (showThird) el.liveThirdMatch.innerHTML = buildMatchCardHtml(b.thirdPlace, 'third', '0', 0, false, false);

    const showCons = active.consolationEnabled !== false && b.consolation && Array.isArray(b.consolation.rounds);
    el.liveConsWrap.classList.toggle('hidden', !showCons);
    if (showCons) renderTreeInto(el.liveConsBoard, b.consolation.rounds, 'cons', true);

    const finalMatch = b.rounds[b.rounds.length - 1].matches[0];
    const consFinal = showCons ? b.consolation.rounds[b.consolation.rounds.length - 1].matches[0] : null;
    if (finalMatch && finalMatch.winner) {
      el.liveChampionBanner.classList.remove('hidden');
      el.liveChampionName.textContent = finalMatch.winner.name;
      el.liveChampionMembers.textContent = Array.isArray(finalMatch.winner.members) && finalMatch.winner.members.length
        ? finalMatch.winner.members.join(' · ')
        : '';
      const runnerUp = finalMatch.a && finalMatch.b ? (finalMatch.winner.id === finalMatch.a.id ? finalMatch.b : finalMatch.a) : null;
      el.liveRunnerupName.textContent = runnerUp && !runnerUp.bye ? runnerUp.name : '—';
      if (showThird && b.thirdPlace.winner) {
        el.liveThirdBadge.classList.remove('hidden');
        el.liveThirdName.textContent = b.thirdPlace.winner.name;
      } else {
        el.liveThirdBadge.classList.add('hidden');
      }
      if (consFinal && consFinal.winner) {
        el.liveConsBadge.classList.remove('hidden');
        el.liveConsChampName.textContent = consFinal.winner.name;
      } else {
        el.liveConsBadge.classList.add('hidden');
      }
    } else {
      el.liveChampionBanner.classList.add('hidden');
    }

    renderTeams();
    scheduleConnectors();
  }

  // =========================================================================
  // CARGA EN VIVO DESDE GOOGLE SHEETS (App_brackets)
  // =========================================================================

  async function fetchLiveData(manual) {
    if (isSaving) return;
    if (document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('bracket-score-input')) {
      return;
    }

    if (roomCodeParam && ROOMS) {
      try {
        const resp = await ROOMS.fetchRoom(roomCodeParam);
        if (resp && resp.ok && !resp.empty && resp.data) {
          roomOwner = resp.owner || '';
          active = resp.data;
          lastUpdatedAt = resp.updatedAt || '';
          el.liveUpdatedAt.textContent = formatTimeLabel(lastUpdatedAt);
          renderAll();
          if (manual) showToast('Marcador actualizado.');
          return;
        }
        roomOwner = (resp && resp.owner) || '';
        active = null;
        if (el.liveEmptyTitle) el.liveEmptyTitle.textContent = 'Sala ' + roomCodeParam + ' sin torneo publicado';
        if (el.liveEmptyDesc) el.liveEmptyDesc.innerHTML = 'Esta sala aún no tiene llaves sorteadas. El organizador debe entrar en <strong>Torneo &amp; Equipos</strong>, sortear las llaves y pulsar <strong>Vista en Vivo</strong>.';
        el.liveUpdatedAt.textContent = 'Sala vacía';
        renderAll();
        if (manual) showToast('Esta sala aún no tiene llaves publicadas.');
        return;
      } catch (_) {
        el.liveUpdatedAt.textContent = 'Sin conexión';
        if (manual) showToast('No se pudo conectar a Google Sheets.');
        return;
      }
    }

    const cloud = window.RDEV_CLOUD;
    if (cloud && cloud.isConfigured()) {
      try {
        const resp = await cloud.fetchApp('brackets');
        if (resp && resp.ok && !resp.empty && resp.data && resp.data.activeState) {
          fullCloudData = resp.data;
          active = resp.data.activeState;
          lastUpdatedAt = resp.updatedAt || '';
          el.liveUpdatedAt.textContent = formatTimeLabel(lastUpdatedAt);
          renderAll();
          if (manual) showToast('Marcador actualizado.');
          return;
        }
      } catch (_) {
        if (manual) showToast('No se pudo conectar a Google Sheets.');
      }
    }

    // Respaldo local si aún no se sube a Sheets
    const local = STORAGE.loadState();
    if (local && local.bracket) {
      active = local;
      el.liveUpdatedAt.textContent = 'Copia local (aún no en Sheets)';
      renderAll();
    } else {
      el.liveUpdatedAt.textContent = 'Sin torneo en vivo';
      renderAll();
    }
  }

  function bindEvents() {
    document.addEventListener('pointerdown', function () { AUDIO.unlock(); }, { once: true });

    let resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(scheduleConnectors, 80);
    });

    el.liveRefreshBtn.addEventListener('click', function () { fetchLiveData(true); });
    el.liveCopyLinkBtn.addEventListener('click', function () {
      STORAGE.copyTextReliable(window.location.href).then(function (ok) {
        if (ok) showToast('Enlace en vivo copiado para compartir.');
      });
    });

    if (el.liveOrgBtn && ROOMS) {
      el.liveOrgBtn.addEventListener('click', function () {
        ROOMS.openOrgModal(function () {
          renderAll();
        });
      });
    }

    function onPick(e) {
      if (!canReferee()) return;
      const btn = e.target.closest('[data-pick-tree]');
      if (!btn || btn.disabled) return;
      handlePickWinner(
        btn.getAttribute('data-pick-tree'),
        parseInt(btn.getAttribute('data-pick-round'), 10),
        parseInt(btn.getAttribute('data-pick-match'), 10),
        btn.getAttribute('data-pick-side')
      );
    }

    function onScore(e) {
      if (!canReferee() || !active || !active.bracket) return;
      const inp = e.target.closest('[data-score-tree]');
      if (!inp) return;
      const tree = inp.getAttribute('data-score-tree');
      const rIdx = parseInt(inp.getAttribute('data-score-round'), 10);
      const mIdx = parseInt(inp.getAttribute('data-score-match'), 10);
      const side = inp.getAttribute('data-score-side');
      let match = null;
      if (tree === 'third') match = active.bracket.thirdPlace;
      else if (tree === 'cons') match = active.bracket.consolation && active.bracket.consolation.rounds[rIdx] && active.bracket.consolation.rounds[rIdx].matches[mIdx];
      else match = active.bracket.rounds[rIdx] && active.bracket.rounds[rIdx].matches[mIdx];
      if (!match) return;
      if (side === 'a') match.scoreA = inp.value;
      else match.scoreB = inp.value;
      clearTimeout(scoreSaveTimer);
      scoreSaveTimer = setTimeout(pushLiveUpdate, 900);
    }

    [el.liveBracketBoard, el.liveThirdMatch, el.liveConsBoard].forEach(function (container) {
      container.addEventListener('click', onPick);
      container.addEventListener('input', onScore);
    });
  }

  function init() {
    bindEvents();
    if (window.RDEV_CLOUD && typeof window.RDEV_CLOUD.bindAdminTrigger === 'function') {
      window.RDEV_CLOUD.bindAdminTrigger(el.rdevAuthBtn, function () {
        renderAll();
      }, { variant: 'header' });
    }
    window.addEventListener('brackets:org-changed', renderAll);
    fetchLiveData(false);
    refreshTimer = setInterval(function () { fetchLiveData(false); }, REFRESH_INTERVAL_MS);
  }

  init();
})();
