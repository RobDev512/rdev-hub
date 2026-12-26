/**
 * =========================================================================
 * TORNEO & EQUIPOS v1.0 · LÓGICA PRINCIPAL (RDev × Gemini • Hub)
 * - Modo 1: Equipos Aleatorios (cantidad o tamaño, balance por nivel, capitán)
 * - Modo 2: Llaves de Eliminación Directa (2 a 32 competidores, BYEs automáticos,
 *   marcadores, partido 3er lugar, simular ronda, confeti y podio)
 * - Guardado local + Presets + JSON + WhatsApp + Excel (.xlsx/CSV) + Auto-Sync Sheets
 * =========================================================================
 */
(function () {
  'use strict';

  const AUDIO = window.BRACKETS_AUDIO;
  const STORAGE = window.BRACKETS_STORAGE;
  const MAX_PARTICIPANTS = 64;
  const MAX_BRACKET_PARTICIPANTS = 32;

  const TEAM_COLORS = [
    { border: 'rgba(99, 102, 241, 0.45)', dot: '#818cf8', bg: 'rgba(99, 102, 241, 0.14)', text: '#c7d2fe' },
    { border: 'rgba(6, 182, 212, 0.45)', dot: '#22d3ee', bg: 'rgba(6, 182, 212, 0.14)', text: '#a5f3fc' },
    { border: 'rgba(16, 185, 129, 0.45)', dot: '#34d399', bg: 'rgba(16, 185, 129, 0.14)', text: '#a7f3d0' },
    { border: 'rgba(245, 158, 11, 0.45)', dot: '#fbbf24', bg: 'rgba(245, 158, 11, 0.14)', text: '#fde68a' },
    { border: 'rgba(244, 63, 94, 0.45)', dot: '#fb7185', bg: 'rgba(244, 63, 94, 0.14)', text: '#fecdd3' },
    { border: 'rgba(168, 85, 247, 0.45)', dot: '#c084fc', bg: 'rgba(168, 85, 247, 0.14)', text: '#e9d5ff' },
    { border: 'rgba(249, 115, 22, 0.45)', dot: '#fb923c', bg: 'rgba(249, 115, 22, 0.14)', text: '#fed7aa' },
    { border: 'rgba(20, 184, 166, 0.45)', dot: '#2dd4bf', bg: 'rgba(20, 184, 166, 0.14)', text: '#99f6e4' },
  ];

  const DEFAULT_PARTICIPANTS = [
    'Aguilas', 'Lobos', 'Tigres', 'Halcones',
    'Cobras', 'Jaguares', 'Panteras', 'Zorros',
  ];

  const state = {
    title: 'Torneo & Equipos',
    mode: 'teams',
    soundEnabled: true,
    participants: [],
    teamSettings: {
      splitMode: 'count',
      splitValue: 2,
      balance: false,
      captain: true,
    },
    teams: [],
    thirdPlaceEnabled: true,
    bracket: null,
    presets: [],
  };

  const el = {
    editableTitle: document.getElementById('editable-title'),
    modeTeamsBtn: document.getElementById('mode-teams-btn'),
    modeBracketBtn: document.getElementById('mode-bracket-btn'),
    openPresetsBtn: document.getElementById('open-presets-btn'),
    presetsCountBadge: document.getElementById('presets-count-badge'),
    soundToggleBtn: document.getElementById('sound-toggle-btn'),
    soundIconOn: document.getElementById('sound-icon-on'),
    soundIconOff: document.getElementById('sound-icon-off'),
    rdevAuthBtn: document.getElementById('rdev-auth-btn'),

    participantsCount: document.getElementById('participants-count'),
    addParticipantForm: document.getElementById('add-participant-form'),
    participantInput: document.getElementById('participant-input'),
    bulkToggleBtn: document.getElementById('bulk-toggle-btn'),
    bulkBox: document.getElementById('bulk-box'),
    bulkTextarea: document.getElementById('bulk-textarea'),
    bulkAppendBtn: document.getElementById('bulk-append-btn'),
    bulkReplaceBtn: document.getElementById('bulk-replace-btn'),
    genPrefix: document.getElementById('gen-prefix'),
    genCount: document.getElementById('gen-count'),
    genReplaceBtn: document.getElementById('gen-replace-btn'),
    genAppendBtn: document.getElementById('gen-append-btn'),
    shuffleBtn: document.getElementById('shuffle-btn'),
    sortBtn: document.getElementById('sort-btn'),
    clearAllBtn: document.getElementById('clear-all-btn'),
    participantsList: document.getElementById('participants-list'),
    participantsEmpty: document.getElementById('participants-empty'),

    viewTeams: document.getElementById('view-teams'),
    teamSplitMode: document.getElementById('team-split-mode'),
    teamSplitLabel: document.getElementById('team-split-label'),
    teamSplitValue: document.getElementById('team-split-value'),
    teamBalanceToggle: document.getElementById('team-balance-toggle'),
    teamCaptainToggle: document.getElementById('team-captain-toggle'),
    generateTeamsBtn: document.getElementById('generate-teams-btn'),
    sendTeamsToBracketBtn: document.getElementById('send-teams-to-bracket-btn'),
    copyTeamsBtn: document.getElementById('copy-teams-btn'),
    exportTeamsExcelBtn: document.getElementById('export-teams-excel-btn'),
    teamsGrid: document.getElementById('teams-grid'),
    teamsEmpty: document.getElementById('teams-empty'),

    viewBracket: document.getElementById('view-bracket'),
    generateBracketBtn: document.getElementById('generate-bracket-btn'),
    simulateRoundBtn: document.getElementById('simulate-round-btn'),
    resetBracketBtn: document.getElementById('reset-bracket-btn'),
    copyBracketBtn: document.getElementById('copy-bracket-btn'),
    exportBracketExcelBtn: document.getElementById('export-bracket-excel-btn'),
    thirdPlaceToggle: document.getElementById('third-place-toggle'),
    championBanner: document.getElementById('champion-banner'),
    championNameDisplay: document.getElementById('champion-name-display'),
    runnerupNameDisplay: document.getElementById('runnerup-name-display'),
    thirdBadge: document.getElementById('third-badge'),
    thirdNameDisplay: document.getElementById('third-name-display'),
    bracketBoardWrap: document.getElementById('bracket-board-wrap'),
    bracketBoard: document.getElementById('bracket-board'),
    thirdPlaceWrap: document.getElementById('third-place-wrap'),
    thirdPlaceMatch: document.getElementById('third-place-match'),
    bracketEmpty: document.getElementById('bracket-empty'),

    presetsModal: document.getElementById('presets-modal'),
    presetsCloseX: document.getElementById('presets-close-x'),
    savePresetForm: document.getElementById('save-preset-form'),
    presetNameInput: document.getElementById('preset-name-input'),
    presetsList: document.getElementById('presets-list'),
    presetsEmpty: document.getElementById('presets-empty'),
    bracketsCloudBox: document.getElementById('brackets-cloud-box'),
    bracketsCloudStatus: document.getElementById('brackets-cloud-status'),
    bracketsCloudSaveBtn: document.getElementById('brackets-cloud-save-btn'),
    bracketsCloudLoadBtn: document.getElementById('brackets-cloud-load-btn'),
    exportJsonBtn: document.getElementById('export-json-btn'),
    importJsonBtn: document.getElementById('import-json-btn'),
    importJsonFile: document.getElementById('import-json-file'),

    championModal: document.getElementById('champion-modal'),
    championCloseX: document.getElementById('champion-close-x'),
    modalChampionName: document.getElementById('modal-champion-name'),
    modalRunnerupName: document.getElementById('modal-runnerup-name'),
    modalThirdRow: document.getElementById('modal-third-row'),
    modalThirdName: document.getElementById('modal-third-name'),
    modalChampWhatsapp: document.getElementById('modal-champ-whatsapp'),
    modalChampExcel: document.getElementById('modal-champ-excel'),
    modalChampReset: document.getElementById('modal-champ-reset'),

    confettiCanvas: document.getElementById('confetti-canvas'),
    toastContainer: document.getElementById('toast-container'),
  };

  // =========================================================================
  // 1. UTILIDADES
  // =========================================================================

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function secureRandom() {
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      window.crypto.getRandomValues(buf);
      return buf[0] / 4294967296;
    }
    return Math.random();
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(secureRandom() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function showToast(message, options) {
    const opts = options || {};
    const toast = document.createElement('div');
    toast.className =
      'pointer-events-auto flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-slate-900/95 border border-slate-700/80 text-slate-100 text-xs sm:text-sm font-medium shadow-2xl backdrop-blur-md transition-all duration-300 opacity-0 translate-y-2 w-full';

    const span = document.createElement('span');
    span.textContent = message;
    toast.appendChild(span);

    if (opts.actionLabel && typeof opts.onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-300 font-bold text-xs shrink-0 transition';
      btn.textContent = opts.actionLabel;
      btn.addEventListener('click', function () {
        opts.onAction();
        toast.remove();
      });
      toast.appendChild(btn);
    }

    el.toastContainer.appendChild(toast);
    requestAnimationFrame(function () {
      toast.classList.remove('opacity-0', 'translate-y-2');
    });

    setTimeout(function () {
      toast.classList.add('opacity-0', 'translate-y-2');
      setTimeout(function () { toast.remove(); }, 300);
    }, opts.duration || 3000);
  }

  function isAdminMode() {
    return Boolean(window.RDEV_CLOUD && typeof window.RDEV_CLOUD.isAdmin === 'function' && window.RDEV_CLOUD.isAdmin());
  }

  function saveState() {
    STORAGE.saveState(state);
    triggerCloudAutoSave();
  }

  // =========================================================================
  // 2. CONFETI LIGERO EN CANVAS
  // =========================================================================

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

    for (let i = 0; i < 140; i++) {
      particles.push({
        x: w * (0.2 + secureRandom() * 0.6),
        y: h * 0.15 + secureRandom() * h * 0.15,
        vx: (secureRandom() - 0.5) * 11,
        vy: -secureRandom() * 10 - 3,
        size: 5 + secureRandom() * 6,
        rot: secureRandom() * Math.PI * 2,
        vrot: (secureRandom() - 0.5) * 0.25,
        color: palette[Math.floor(secureRandom() * palette.length)],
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
        p.vy += 0.26;
        p.vx *= 0.992;
        p.rot += p.vrot;
        p.life -= 0.008;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
      if (alive > 0) {
        confettiAnimId = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, w, h);
        confettiAnimId = null;
      }
    }

    confettiAnimId = requestAnimationFrame(frame);
  }

  // =========================================================================
  // 3. MODO DE TRABAJO Y PARTICIPANTES
  // =========================================================================

  function setMode(mode) {
    state.mode = mode === 'bracket' ? 'bracket' : 'teams';
    const isTeams = state.mode === 'teams';

    el.viewTeams.classList.toggle('hidden', !isTeams);
    el.viewBracket.classList.toggle('hidden', isTeams);

    el.modeTeamsBtn.className = isTeams
      ? 'px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-extrabold transition flex items-center gap-1.5 bg-gradient-to-r from-indigo-500 to-cyan-500 text-slate-950 shadow-md'
      : 'px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 text-slate-400 hover:text-white';

    el.modeBracketBtn.className = !isTeams
      ? 'px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-extrabold transition flex items-center gap-1.5 bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 shadow-md'
      : 'px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 text-slate-400 hover:text-white';

    saveState();
  }

  function updateSoundUI() {
    AUDIO.setEnabled(state.soundEnabled);
    el.soundToggleBtn.setAttribute('aria-pressed', String(state.soundEnabled));
    el.soundIconOn.classList.toggle('hidden', !state.soundEnabled);
    el.soundIconOff.classList.toggle('hidden', state.soundEnabled);
    el.soundToggleBtn.className = state.soundEnabled
      ? 'px-2.5 py-1.5 rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-700/80 text-emerald-300 text-xs font-bold transition active:scale-95 shrink-0'
      : 'px-2.5 py-1.5 rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-700/80 text-slate-500 text-xs font-bold transition active:scale-95 shrink-0';
  }

  function parseBulk(raw) {
    return String(raw || '')
      .split(/[\n,;]+/)
      .map(function (s) { return STORAGE.normalizeParticipant(s); })
      .filter(Boolean);
  }

  function renderParticipants() {
    const count = state.participants.length;
    el.participantsCount.textContent = String(count);
    el.participantsList.innerHTML = '';
    el.participantsEmpty.classList.toggle('hidden', count > 0);

    const frag = document.createDocumentFragment();
    state.participants.forEach(function (p, idx) {
      const row = document.createElement('div');
      row.className = 'flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/85 border border-slate-800/90 hover:border-slate-700 transition';
      row.innerHTML =
        '<div class="flex items-center gap-2 min-w-0 flex-1">' +
          '<span class="text-[11px] font-bold text-slate-500 w-5 text-right tabular-nums shrink-0">' + (idx + 1) + '.</span>' +
          '<span class="text-xs sm:text-sm font-semibold text-slate-100 truncate">' + escapeHtml(p.name) + '</span>' +
        '</div>' +
        '<div class="flex items-center gap-1 shrink-0">' +
          '<button type="button" data-cycle-level="' + escapeHtml(p.id) + '" class="px-1.5 py-0.5 rounded-md bg-slate-800 hover:bg-cyan-500/20 border border-slate-700 text-[10px] font-extrabold text-cyan-200 tabular-nums transition" title="Nivel para balancear equipos (clic para cambiar 1 a 5)">Nv ' + (p.level || 3) + '</button>' +
          '<button type="button" data-remove-part="' + escapeHtml(p.id) + '" class="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/15 transition" aria-label="Eliminar ' + escapeHtml(p.name) + '">' +
            '<svg class="w-3.5 h-3.5 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
          '</button>' +
        '</div>';
      frag.appendChild(row);
    });
    el.participantsList.appendChild(frag);
  }

  // =========================================================================
  // 4. MOTOR DE EQUIPOS ALEATORIOS / BALANCEADOS
  // =========================================================================

  function generateTeams() {
    AUDIO.unlock();
    const list = state.participants;
    if (list.length < 2) {
      showToast('Añade al menos 2 participantes para generar equipos.');
      el.participantInput.focus();
      return;
    }

    const mode = state.teamSettings.splitMode;
    const val = Math.max(2, Math.min(16, parseInt(state.teamSettings.splitValue, 10) || 2));
    const numTeams = mode === 'count'
      ? Math.max(2, Math.min(list.length, val))
      : Math.max(2, Math.ceil(list.length / val));

    let ordered = shuffleArray(list);
    if (state.teamSettings.balance) {
      ordered.sort(function (a, b) {
        return (b.level || 3) - (a.level || 3);
      });
    }

    const teams = Array.from({ length: numTeams }, function (_, idx) {
      return {
        id: 'team_' + idx,
        name: 'Equipo ' + (idx + 1),
        members: [],
        captainId: null,
      };
    });

    if (state.teamSettings.balance) {
      // Snake draft para equilibrar niveles entre equipos
      ordered.forEach(function (member, idx) {
        const round = Math.floor(idx / numTeams);
        const pos = idx % numTeams;
        const teamIdx = round % 2 === 0 ? pos : (numTeams - 1 - pos);
        teams[teamIdx].members.push({ id: member.id, name: member.name, level: member.level || 3 });
      });
    } else {
      ordered.forEach(function (member, idx) {
        teams[idx % numTeams].members.push({ id: member.id, name: member.name, level: member.level || 3 });
      });
    }

    if (state.teamSettings.captain) {
      teams.forEach(function (team) {
        if (team.members.length > 0) {
          const pick = team.members[Math.floor(secureRandom() * team.members.length)];
          team.captainId = pick.id;
        }
      });
    }

    state.teams = teams;
    saveState();
    renderTeams();
    AUDIO.playShuffle();
    showToast(numTeams + ' equipos generados.');
  }

  function renderTeams() {
    const hasTeams = state.teams.length > 0;
    el.teamsEmpty.classList.toggle('hidden', hasTeams);
    el.teamsGrid.classList.toggle('hidden', !hasTeams);
    el.sendTeamsToBracketBtn.disabled = !hasTeams || state.teams.length < 2;
    el.copyTeamsBtn.disabled = !hasTeams;
    el.exportTeamsExcelBtn.disabled = !hasTeams;

    el.teamSplitMode.value = state.teamSettings.splitMode;
    el.teamSplitLabel.textContent = state.teamSettings.splitMode === 'count' ? 'Equipos:' : 'Por equipo:';
    el.teamSplitValue.value = String(state.teamSettings.splitValue);
    el.teamBalanceToggle.checked = Boolean(state.teamSettings.balance);
    el.teamCaptainToggle.checked = Boolean(state.teamSettings.captain);

    if (!hasTeams) {
      el.teamsGrid.innerHTML = '';
      return;
    }

    el.teamsGrid.innerHTML = state.teams.map(function (team, idx) {
      const c = TEAM_COLORS[idx % TEAM_COLORS.length];
      const avg = team.members.length
        ? (team.members.reduce(function (s, m) { return s + (m.level || 3); }, 0) / team.members.length).toFixed(1)
        : '0';

      const membersHtml = team.members.map(function (m, mIdx) {
        const isCap = team.captainId && team.captainId === m.id;
        return (
          '<li class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-950/70 border border-slate-800/80">' +
            '<div class="flex items-center gap-2 min-w-0">' +
              '<span class="text-[10px] font-bold text-slate-500 w-4">' + (mIdx + 1) + '.</span>' +
              '<span class="text-xs sm:text-sm font-semibold text-slate-100 truncate">' + escapeHtml(m.name) + '</span>' +
              (isCap ? '<span class="px-1.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[9px] font-extrabold uppercase shrink-0">Cap</span>' : '') +
            '</div>' +
            (state.teamSettings.balance
              ? '<span class="text-[10px] font-bold text-cyan-300 tabular-nums shrink-0">Nv ' + (m.level || 3) + '</span>'
              : '') +
          '</li>'
        );
      }).join('');

      return (
        '<article class="rounded-2xl p-3.5 bg-slate-900/90 border flex flex-col gap-2.5" style="border-color:' + c.border + ';">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<div class="flex items-center gap-2 min-w-0 flex-1">' +
              '<span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:' + c.dot + ';"></span>' +
              '<input type="text" maxlength="28" data-team-name="' + idx + '" value="' + escapeHtml(team.name) + '" aria-label="Nombre del equipo ' + (idx + 1) + '" class="bg-transparent text-sm font-black text-white outline-none focus:ring-1 focus:ring-cyan-400/50 rounded px-1 -ml-1 min-w-0 flex-1" />' +
            '</div>' +
            '<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0" style="background:' + c.bg + ';color:' + c.text + ';">' +
              team.members.length + (state.teamSettings.balance ? ' · Nv ' + avg : '') +
            '</span>' +
          '</div>' +
          '<ul class="space-y-1.5">' + membersHtml + '</ul>' +
        '</article>'
      );
    }).join('');
  }

  function sendTeamsToBracket() {
    if (state.teams.length < 2) {
      showToast('Necesitas al menos 2 equipos para crear las llaves.');
      return;
    }
    const entries = state.teams.map(function (t) {
      return { id: t.id, name: t.name.trim() || 'Equipo' };
    });
    state.bracket = buildBracket(entries);
    setMode('bracket');
    renderBracket();
    AUDIO.playShuffle();
    showToast('Equipos enviados a Llaves de Torneo.');
  }

  // =========================================================================
  // 5. MOTOR DE LLAVES DE TORNEO (ELIMINACIÓN DIRECTA)
  // =========================================================================

  function nextPowerOf2(n) {
    let p = 1;
    while (p < n) p *= 2;
    return p;
  }

  function getRoundLabel(roundIdx, totalRounds) {
    const remaining = totalRounds - roundIdx;
    if (remaining === 1) return 'Gran Final';
    if (remaining === 2) return 'Semifinal';
    if (remaining === 3) return 'Cuartos';
    if (remaining === 4) return 'Octavos';
    if (remaining === 5) return 'Dieciseisavos';
    return 'Ronda ' + (roundIdx + 1);
  }

  function buildSeedOrder(size) {
    // Genera emparejamientos estándar para distribuir BYEs uniformemente
    let seeds = [1, 2];
    while (seeds.length < size) {
      const nextSize = seeds.length * 2;
      const expanded = [];
      for (let i = 0; i < seeds.length; i++) {
        expanded.push(seeds[i]);
        expanded.push(nextSize + 1 - seeds[i]);
      }
      seeds = expanded;
    }
    return seeds;
  }

  function cloneEntrant(e) {
    if (!e) return null;
    return { id: e.id, name: e.name, bye: Boolean(e.bye), seed: e.seed || null };
  }

  function buildBracket(rawEntrants) {
    const trimmed = rawEntrants.slice(0, MAX_BRACKET_PARTICIPANTS);
    const shuffled = shuffleArray(trimmed);
    const size = nextPowerOf2(shuffled.length);
    const totalRounds = Math.max(1, Math.round(Math.log2(size)));
    const seedOrder = buildSeedOrder(size);

    const slotBySeed = {};
    for (let s = 1; s <= size; s++) {
      if (s <= shuffled.length) {
        slotBySeed[s] = { id: shuffled[s - 1].id, name: shuffled[s - 1].name, bye: false, seed: s };
      } else {
        slotBySeed[s] = { id: 'bye_' + s, name: 'BYE', bye: true, seed: s };
      }
    }

    const rounds = [];
    for (let r = 0; r < totalRounds; r++) {
      const matchCount = size / Math.pow(2, r + 1);
      const matches = [];
      for (let m = 0; m < matchCount; m++) {
        const a = r === 0 ? cloneEntrant(slotBySeed[seedOrder[m * 2]]) : null;
        const b = r === 0 ? cloneEntrant(slotBySeed[seedOrder[m * 2 + 1]]) : null;
        matches.push({
          id: 'r' + r + '_m' + m,
          a: a,
          b: b,
          scoreA: '',
          scoreB: '',
          winner: null,
        });
      }
      rounds.push({
        label: getRoundLabel(r, totalRounds),
        matches: matches,
      });
    }

    const bracket = {
      size: size,
      rounds: rounds,
      thirdPlace: totalRounds >= 2
        ? { id: 'third_place', a: null, b: null, scoreA: '', scoreB: '', winner: null }
        : null,
    };

    // Avanzar automáticamente los BYEs de la Ronda 1
    rounds[0].matches.forEach(function (match, mIdx) {
      if (match.a && match.a.bye && match.b && !match.b.bye) {
        match.winner = cloneEntrant(match.b);
        propagateWinner(bracket, 0, mIdx, match.winner);
      } else if (match.b && match.b.bye && match.a && !match.a.bye) {
        match.winner = cloneEntrant(match.a);
        propagateWinner(bracket, 0, mIdx, match.winner);
      }
    });

    return bracket;
  }

  function clearDownstream(bracket, fromRound, fromMatch) {
    let r = fromRound + 1;
    let m = Math.floor(fromMatch / 2);
    let slotKey = fromMatch % 2 === 0 ? 'a' : 'b';

    while (r < bracket.rounds.length) {
      const target = bracket.rounds[r].matches[m];
      if (!target) break;
      target[slotKey] = null;
      target.scoreA = '';
      target.scoreB = '';
      const hadWinner = Boolean(target.winner);
      target.winner = null;

      if (!hadWinner && r + 1 >= bracket.rounds.length) break;
      slotKey = m % 2 === 0 ? 'a' : 'b';
      m = Math.floor(m / 2);
      r++;
    }

    syncThirdPlaceParticipants(bracket);
  }

  function propagateWinner(bracket, roundIdx, matchIdx, winnerObj) {
    const nextRound = bracket.rounds[roundIdx + 1];
    if (nextRound) {
      const nextMatchIdx = Math.floor(matchIdx / 2);
      const slotKey = matchIdx % 2 === 0 ? 'a' : 'b';
      const nextMatch = nextRound.matches[nextMatchIdx];
      if (nextMatch) {
        nextMatch[slotKey] = winnerObj ? cloneEntrant(winnerObj) : null;
      }
    }
    syncThirdPlaceParticipants(bracket);
  }

  function syncThirdPlaceParticipants(bracket) {
    if (!bracket || !bracket.thirdPlace) return;
    const totalRounds = bracket.rounds.length;
    if (totalRounds < 2) return;
    const semiRound = bracket.rounds[totalRounds - 2];
    const tp = bracket.thirdPlace;

    function loserOf(match) {
      if (!match || !match.winner || !match.a || !match.b) return null;
      const loser = match.winner.id === match.a.id ? match.b : match.a;
      return loser && !loser.bye ? cloneEntrant(loser) : null;
    }

    const nextA = loserOf(semiRound.matches[0]);
    const nextB = loserOf(semiRound.matches[1]);
    const prevAId = tp.a ? tp.a.id : null;
    const prevBId = tp.b ? tp.b.id : null;
    const nextAId = nextA ? nextA.id : null;
    const nextBId = nextB ? nextB.id : null;

    if (prevAId !== nextAId || prevBId !== nextBId) {
      tp.a = nextA;
      tp.b = nextB;
      tp.scoreA = '';
      tp.scoreB = '';
      tp.winner = null;
    }
  }

  function getTournamentSummary() {
    const b = state.bracket;
    if (!b || !b.rounds.length) return null;
    const finalMatch = b.rounds[b.rounds.length - 1].matches[0];
    if (!finalMatch || !finalMatch.winner) return null;
    const runnerUp = finalMatch.a && finalMatch.b
      ? (finalMatch.winner.id === finalMatch.a.id ? finalMatch.b : finalMatch.a)
      : null;
    const third = b.thirdPlace && state.thirdPlaceEnabled && b.thirdPlace.winner
      ? b.thirdPlace.winner
      : null;
    return {
      champion: finalMatch.winner,
      runnerUp: runnerUp && !runnerUp.bye ? runnerUp : null,
      third: third,
    };
  }

  function generateBracket() {
    AUDIO.unlock();
    if (state.participants.length < 2) {
      showToast('Añade al menos 2 participantes para sortear las llaves.');
      el.participantInput.focus();
      return;
    }
    if (state.participants.length > MAX_BRACKET_PARTICIPANTS) {
      showToast('Se tomarán los primeros ' + MAX_BRACKET_PARTICIPANTS + ' participantes.');
    }
    state.bracket = buildBracket(state.participants);
    saveState();
    renderBracket();
    AUDIO.playShuffle();
    showToast('Llaves sorteadas (' + state.bracket.size + ' lugares).');
  }

  function selectMatchWinner(roundIdx, matchIdx, side, silent) {
    const b = state.bracket;
    if (!b) return;
    const isThird = roundIdx === 'third';
    const match = isThird ? b.thirdPlace : (b.rounds[roundIdx] && b.rounds[roundIdx].matches[matchIdx]);
    if (!match || !match.a || !match.b) return;
    if (match.a.bye || match.b.bye) return;

    const chosen = side === 'a' ? match.a : match.b;
    const changed = !match.winner || match.winner.id !== chosen.id;
    if (!changed) return;

    if (isThird) {
      match.winner = cloneEntrant(chosen);
      saveState();
      renderBracket();
      if (!silent) AUDIO.playAdvance();
      return;
    }

    // Limpiar rondas siguientes solo si ya había un ganador distinto
    if (match.winner) {
      clearDownstream(b, roundIdx, matchIdx);
    }

    match.winner = cloneEntrant(chosen);
    propagateWinner(b, roundIdx, matchIdx, match.winner);

    const isFinal = roundIdx === b.rounds.length - 1;
    saveState();
    renderBracket();

    if (isFinal) {
      if (!silent) {
        AUDIO.playChampion();
        launchConfetti();
        openChampionModal();
      }
    } else if (!silent) {
      AUDIO.playAdvance();
    }
  }

  function simulateCurrentRound() {
    const b = state.bracket;
    if (!b) return;
    AUDIO.unlock();

    let resolved = 0;
    for (let r = 0; r < b.rounds.length; r++) {
      const pending = b.rounds[r].matches.filter(function (m) {
        return m.a && m.b && !m.a.bye && !m.b.bye && !m.winner;
      });
      if (pending.length > 0) {
        b.rounds[r].matches.forEach(function (m, mIdx) {
          if (m.a && m.b && !m.a.bye && !m.b.bye && !m.winner) {
            const side = secureRandom() < 0.5 ? 'a' : 'b';
            selectMatchWinner(r, mIdx, side, true);
            resolved++;
          }
        });
        break;
      }
    }

    if (resolved === 0 && state.thirdPlaceEnabled && b.thirdPlace && b.thirdPlace.a && b.thirdPlace.b && !b.thirdPlace.winner) {
      selectMatchWinner('third', 0, secureRandom() < 0.5 ? 'a' : 'b', true);
      resolved = 1;
    }

    if (resolved === 0) {
      showToast('No hay partidos pendientes en la ronda actual.');
      return;
    }

    const summary = getTournamentSummary();
    if (summary && summary.champion) {
      AUDIO.playChampion();
      launchConfetti();
      openChampionModal();
    } else {
      AUDIO.playAdvance();
      showToast(resolved + (resolved === 1 ? ' partido resuelto' : ' partidos resueltos') + ' al azar.');
    }
  }

  function resetBracketProgress() {
    const b = state.bracket;
    if (!b) return;
    for (let r = 0; r < b.rounds.length; r++) {
      b.rounds[r].matches.forEach(function (m) {
        if (r > 0) {
          m.a = null;
          m.b = null;
        }
        m.scoreA = '';
        m.scoreB = '';
        m.winner = null;
      });
    }
    if (b.thirdPlace) {
      b.thirdPlace.a = null;
      b.thirdPlace.b = null;
      b.thirdPlace.scoreA = '';
      b.thirdPlace.scoreB = '';
      b.thirdPlace.winner = null;
    }
    b.rounds[0].matches.forEach(function (m, mIdx) {
      if (m.a && m.a.bye && m.b && !m.b.bye) {
        m.winner = cloneEntrant(m.b);
        propagateWinner(b, 0, mIdx, m.winner);
      } else if (m.b && m.b.bye && m.a && !m.a.bye) {
        m.winner = cloneEntrant(m.a);
        propagateWinner(b, 0, mIdx, m.winner);
      }
    });
    saveState();
    renderBracket();
    AUDIO.playRemove();
    showToast('Avances del torneo reiniciados.');
  }

  function buildMatchCardHtml(match, roundKey, matchIdx, isFinal) {
    const ready = Boolean(match.a && match.b && !match.a.bye && !match.b.bye);
    const aWon = Boolean(match.winner && match.a && match.winner.id === match.a.id);
    const bWon = Boolean(match.winner && match.b && match.winner.id === match.b.id);
    const aLost = Boolean(match.winner && match.a && !match.a.bye && !aWon);
    const bLost = Boolean(match.winner && match.b && !match.b.bye && !bWon);

    function slotHtml(entrant, side, won, lost, scoreVal) {
      const isBye = Boolean(entrant && entrant.bye);
      const isTbd = !entrant;
      const cls =
        'bracket-slot' +
        (won ? ' is-winner' : '') +
        (lost ? ' is-loser' : '') +
        (isBye ? ' is-bye' : '') +
        (isTbd ? ' is-tbd' : '');
      const label = isTbd ? 'Por definir' : (isBye ? 'BYE (pase directo)' : entrant.name);
      const seedText = entrant && entrant.seed && !isBye ? String(entrant.seed) : '–';
      const clickable = ready && !isBye && !isTbd;

      return (
        '<div class="' + cls + '">' +
          '<button type="button" class="bracket-slot-btn" data-pick-round="' + roundKey + '" data-pick-match="' + matchIdx + '" data-pick-side="' + side + '"' + (clickable ? '' : ' disabled') + ' title="' + (clickable ? 'Clic para avanzar a ' + escapeHtml(label) : escapeHtml(label)) + '">' +
            '<span class="bracket-seed">' + seedText + '</span>' +
            '<span class="bracket-name">' + escapeHtml(label) + '</span>' +
          '</button>' +
          '<input type="number" min="0" max="999" class="bracket-score-input" data-score-round="' + roundKey + '" data-score-match="' + matchIdx + '" data-score-side="' + side + '" value="' + escapeHtml(scoreVal == null ? '' : scoreVal) + '" placeholder="-" aria-label="Marcador"' + (clickable ? '' : ' disabled') + ' />' +
        '</div>'
      );
    }

    return (
      '<div class="bracket-match' + (isFinal ? ' is-final' : '') + (ready ? ' is-ready' : '') + '">' +
        slotHtml(match.a, 'a', aWon, aLost, match.scoreA) +
        slotHtml(match.b, 'b', bWon, bLost, match.scoreB) +
      '</div>'
    );
  }

  function renderBracket() {
    const b = state.bracket;
    const hasBracket = Boolean(b && Array.isArray(b.rounds) && b.rounds.length > 0);
    el.bracketEmpty.classList.toggle('hidden', hasBracket);
    el.bracketBoardWrap.classList.toggle('hidden', !hasBracket);
    el.simulateRoundBtn.disabled = !hasBracket;
    el.resetBracketBtn.disabled = !hasBracket;
    el.copyBracketBtn.disabled = !hasBracket;
    el.exportBracketExcelBtn.disabled = !hasBracket;
    el.thirdPlaceToggle.checked = Boolean(state.thirdPlaceEnabled);

    if (!hasBracket) {
      el.bracketBoard.innerHTML = '';
      el.thirdPlaceWrap.classList.add('hidden');
      el.championBanner.classList.add('hidden');
      return;
    }

    el.bracketBoard.innerHTML = b.rounds.map(function (round, rIdx) {
      const isFinalRound = rIdx === b.rounds.length - 1;
      const matchesHtml = round.matches.map(function (match, mIdx) {
        return buildMatchCardHtml(match, String(rIdx), mIdx, isFinalRound);
      }).join('');
      return (
        '<div class="bracket-round">' +
          '<div class="bracket-round-header">' +
            '<p class="bracket-round-title">' + escapeHtml(round.label) + '</p>' +
            '<p class="bracket-round-sub">' + round.matches.length + (round.matches.length === 1 ? ' partido' : ' partidos') + '</p>' +
          '</div>' +
          '<div class="bracket-matches">' + matchesHtml + '</div>' +
        '</div>'
      );
    }).join('');

    const showThird = Boolean(state.thirdPlaceEnabled && b.thirdPlace);
    el.thirdPlaceWrap.classList.toggle('hidden', !showThird);
    if (showThird) {
      el.thirdPlaceMatch.innerHTML = buildMatchCardHtml(b.thirdPlace, 'third', 0, false);
    }

    const summary = getTournamentSummary();
    if (summary && summary.champion) {
      el.championBanner.classList.remove('hidden');
      el.championNameDisplay.textContent = summary.champion.name;
      el.runnerupNameDisplay.textContent = summary.runnerUp ? summary.runnerUp.name : '—';
      if (summary.third) {
        el.thirdBadge.classList.remove('hidden');
        el.thirdNameDisplay.textContent = summary.third.name;
      } else {
        el.thirdBadge.classList.add('hidden');
      }
    } else {
      el.championBanner.classList.add('hidden');
    }
  }

  function openChampionModal() {
    const summary = getTournamentSummary();
    if (!summary || !summary.champion) return;
    el.modalChampionName.textContent = summary.champion.name;
    el.modalRunnerupName.textContent = summary.runnerUp ? summary.runnerUp.name : '—';
    if (summary.third) {
      el.modalThirdRow.classList.remove('hidden');
      el.modalThirdName.textContent = summary.third.name;
    } else {
      el.modalThirdRow.classList.add('hidden');
    }
    el.championModal.classList.remove('hidden');
    el.championModal.classList.add('flex');
  }

  function closeChampionModal() {
    el.championModal.classList.add('hidden');
    el.championModal.classList.remove('flex');
  }

  // =========================================================================
  // 6. PRESETS, JSON Y NUBE RDEV (App_brackets)
  // =========================================================================

  function updatePresetsBadge() {
    const count = state.presets.length;
    el.presetsCountBadge.textContent = String(count);
    el.presetsCountBadge.classList.toggle('hidden', count === 0);
  }

  function renderPresetsList() {
    updatePresetsBadge();
    el.presetsList.innerHTML = '';
    if (!state.presets.length) {
      el.presetsEmpty.classList.remove('hidden');
      return;
    }
    el.presetsEmpty.classList.add('hidden');
    const frag = document.createDocumentFragment();
    state.presets.forEach(function (p) {
      const card = document.createElement('div');
      card.className = 'flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-900/90 border border-slate-800/90';
      const pCount = Array.isArray(p.participants) ? p.participants.length : 0;
      const modeLabel = p.bracket ? 'Con llaves' : (Array.isArray(p.teams) && p.teams.length ? p.teams.length + ' equipos' : 'Solo lista');
      card.innerHTML =
        '<div class="min-w-0 flex-1">' +
          '<p class="text-sm font-bold text-white truncate">' + escapeHtml(p.presetName) + '</p>' +
          '<p class="text-[11px] text-slate-400 truncate">' + pCount + ' participantes · ' + modeLabel + '</p>' +
        '</div>' +
        '<div class="flex items-center gap-1.5 shrink-0">' +
          '<button type="button" data-load-preset="' + escapeHtml(p.id) + '" class="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/35 text-cyan-200 font-bold text-xs transition">Cargar</button>' +
          '<button type="button" data-del-preset="' + escapeHtml(p.id) + '" class="p-1.5 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/15 transition" aria-label="Eliminar">' +
            '<svg class="w-4 h-4 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
          '</button>' +
        '</div>';
      frag.appendChild(card);
    });
    el.presetsList.appendChild(frag);
  }

  function openPresetsModal() {
    updateAdminUI();
    renderPresetsList();
    el.presetNameInput.value = '';
    el.presetsModal.classList.remove('hidden');
    el.presetsModal.classList.add('flex');
  }

  function closePresetsModal() {
    el.presetsModal.classList.add('hidden');
    el.presetsModal.classList.remove('flex');
  }

  function applySnapshot(src, toastMsg) {
    if (!src || typeof src !== 'object') return;
    if (typeof src.title === 'string' && src.title.trim()) state.title = src.title.trim().slice(0, 48);
    if (src.mode === 'bracket' || src.mode === 'teams') state.mode = src.mode;
    if (Array.isArray(src.participants)) {
      state.participants = src.participants.map(STORAGE.normalizeParticipant).filter(Boolean).slice(0, MAX_PARTICIPANTS);
    }
    if (src.teamSettings && typeof src.teamSettings === 'object') {
      state.teamSettings = Object.assign({}, state.teamSettings, src.teamSettings);
    }
    state.teams = Array.isArray(src.teams) ? src.teams : [];
    state.thirdPlaceEnabled = src.thirdPlaceEnabled !== false;
    state.bracket = src.bracket && Array.isArray(src.bracket.rounds) ? src.bracket : null;

    el.editableTitle.textContent = state.title;
    saveState();
    setMode(state.mode);
    renderParticipants();
    renderTeams();
    renderBracket();
    if (toastMsg) showToast(toastMsg);
  }

  function updateAdminUI() {
    if (el.bracketsCloudBox) {
      el.bracketsCloudBox.classList.toggle('hidden', !isAdminMode());
    }
  }

  function setCloudStatus(kind, text) {
    if (!el.bracketsCloudStatus) return;
    const cls = {
      online: 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300',
      syncing: 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-200',
      warn: 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200',
    };
    el.bracketsCloudStatus.className = cls[kind] || cls.online;
    el.bracketsCloudStatus.textContent = text;
  }

  function buildCloudPayload() {
    return {
      presets: state.presets,
      activeState: {
        title: state.title,
        mode: state.mode,
        participants: state.participants,
        teamSettings: state.teamSettings,
        teams: state.teams,
        thirdPlaceEnabled: state.thirdPlaceEnabled,
        bracket: state.bracket,
      },
    };
  }

  function triggerCloudAutoSave() {
    if (!isAdminMode() || !window.RDEV_CLOUD || typeof window.RDEV_CLOUD.scheduleAutoSave !== 'function') return;
    window.RDEV_CLOUD.scheduleAutoSave(
      'brackets',
      buildCloudPayload,
      {
        onStart: function () { setCloudStatus('syncing', 'Auto-Sync...'); },
        onSuccess: function () { setCloudStatus('online', 'Auto-Sync OK'); },
        onError: function () { setCloudStatus('warn', 'Error de Sync'); },
      },
      2200
    );
  }

  async function syncFromCloud(manual) {
    const cloud = window.RDEV_CLOUD;
    if (!cloud || !cloud.isConfigured()) return;
    setCloudStatus('syncing', 'Sincronizando...');
    try {
      const resp = await cloud.fetchApp('brackets');
      if (resp && resp.ok && !resp.empty && resp.data) {
        if (Array.isArray(resp.data.presets)) {
          state.presets = resp.data.presets.slice(0, STORAGE.MAX_PRESETS);
          STORAGE.savePresets(state.presets);
          renderPresetsList();
        }
        if (manual && resp.data.activeState) {
          applySnapshot(resp.data.activeState, 'Torneo cargado desde Google Sheets.');
        } else if (manual) {
          showToast('Sincronizado con App_brackets.');
        }
        setCloudStatus('online', 'En linea');
      } else {
        setCloudStatus('online', 'Hoja vacia');
        if (manual) showToast('La hoja App_brackets aun no tiene datos.');
      }
    } catch (_) {
      setCloudStatus('warn', 'Sin conexion');
      if (manual) showToast('Error de conexion con Google Sheets.');
    }
  }

  async function saveToCloudManual() {
    const cloud = window.RDEV_CLOUD;
    if (!cloud || !cloud.isConfigured()) return;
    if (!isAdminMode()) {
      cloud.openAuthModal(function (admin) {
        updateAdminUI();
        if (admin) saveToCloudManual();
      });
      return;
    }
    setCloudStatus('syncing', 'Guardando...');
    try {
      const resp = await cloud.saveApp('brackets', buildCloudPayload());
      if (resp && resp.ok) {
        setCloudStatus('online', 'Guardado OK');
        AUDIO.playAdd();
        showToast('Guardado en Google Sheets (App_brackets).');
      } else {
        setCloudStatus('warn', 'Error al guardar');
        showToast((resp && resp.error) || 'No se pudo guardar.');
      }
    } catch (_) {
      setCloudStatus('warn', 'Error de red');
      showToast('Error de red al guardar en Sheets.');
    }
  }

  // =========================================================================
  // 7. EVENTOS
  // =========================================================================

  function bindEvents() {
    document.addEventListener('pointerdown', function () { AUDIO.unlock(); }, { once: true });

    el.editableTitle.addEventListener('blur', function () {
      state.title = el.editableTitle.textContent.trim().slice(0, 48) || 'Torneo & Equipos';
      el.editableTitle.textContent = state.title;
      saveState();
    });
    el.editableTitle.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        el.editableTitle.blur();
      }
    });

    el.modeTeamsBtn.addEventListener('click', function () { AUDIO.playClick(); setMode('teams'); });
    el.modeBracketBtn.addEventListener('click', function () { AUDIO.playClick(); setMode('bracket'); });

    el.soundToggleBtn.addEventListener('click', function () {
      state.soundEnabled = !state.soundEnabled;
      updateSoundUI();
      saveState();
      if (state.soundEnabled) AUDIO.playAdd();
    });

    // Participantes
    el.addParticipantForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const item = STORAGE.normalizeParticipant(el.participantInput.value);
      if (!item) return;
      if (state.participants.length >= MAX_PARTICIPANTS) {
        showToast('Maximo ' + MAX_PARTICIPANTS + ' participantes.');
        return;
      }
      state.participants.push(item);
      el.participantInput.value = '';
      saveState();
      renderParticipants();
      AUDIO.playAdd();
    });

    el.bulkToggleBtn.addEventListener('click', function () {
      el.bulkBox.classList.toggle('hidden');
      if (!el.bulkBox.classList.contains('hidden')) el.bulkTextarea.focus();
    });

    el.bulkAppendBtn.addEventListener('click', function () {
      const incoming = parseBulk(el.bulkTextarea.value);
      if (!incoming.length) return;
      const space = MAX_PARTICIPANTS - state.participants.length;
      const slice = incoming.slice(0, Math.max(0, space));
      state.participants.push.apply(state.participants, slice);
      el.bulkTextarea.value = '';
      el.bulkBox.classList.add('hidden');
      saveState();
      renderParticipants();
      AUDIO.playAdd();
      showToast(slice.length + ' participantes añadidos.');
    });

    el.bulkReplaceBtn.addEventListener('click', function () {
      const incoming = parseBulk(el.bulkTextarea.value);
      if (!incoming.length) return;
      state.participants = incoming.slice(0, MAX_PARTICIPANTS);
      el.bulkTextarea.value = '';
      el.bulkBox.classList.add('hidden');
      saveState();
      renderParticipants();
      AUDIO.playShuffle();
      showToast('Lista reemplazada (' + state.participants.length + ').');
    });

    function runGenerator(replace) {
      const prefix = el.genPrefix.value.trim() || 'Jugador';
      const count = Math.max(2, Math.min(MAX_PARTICIPANTS, parseInt(el.genCount.value, 10) || 8));
      const start = replace ? 1 : state.participants.length + 1;
      const generated = [];
      for (let i = 0; i < count; i++) {
        generated.push({
          id: 'p_' + Date.now() + '_' + i + '_' + Math.random().toString(36).slice(2, 5),
          name: prefix + ' ' + (start + i),
          level: 3,
        });
      }
      if (replace) {
        state.participants = generated.slice(0, MAX_PARTICIPANTS);
      } else {
        const space = MAX_PARTICIPANTS - state.participants.length;
        state.participants.push.apply(state.participants, generated.slice(0, Math.max(0, space)));
      }
      saveState();
      renderParticipants();
      AUDIO.playShuffle();
      showToast(generated.length + ' participantes generados.');
    }

    el.genReplaceBtn.addEventListener('click', function () { runGenerator(true); });
    el.genAppendBtn.addEventListener('click', function () { runGenerator(false); });

    el.shuffleBtn.addEventListener('click', function () {
      if (state.participants.length < 2) return;
      state.participants = shuffleArray(state.participants);
      saveState();
      renderParticipants();
      AUDIO.playShuffle();
    });

    el.sortBtn.addEventListener('click', function () {
      if (state.participants.length < 2) return;
      state.participants.sort(function (a, b) {
        return a.name.localeCompare(b.name, 'es', { numeric: true, sensitivity: 'base' });
      });
      saveState();
      renderParticipants();
      AUDIO.playClick();
    });

    el.clearAllBtn.addEventListener('click', function () {
      if (!state.participants.length) return;
      const backup = state.participants.slice();
      state.participants = [];
      saveState();
      renderParticipants();
      AUDIO.playRemove();
      showToast('Lista de participantes limpiada.', {
        actionLabel: 'Deshacer',
        onAction: function () {
          state.participants = backup;
          saveState();
          renderParticipants();
        },
      });
    });

    el.participantsList.addEventListener('click', function (e) {
      const rmBtn = e.target.closest('[data-remove-part]');
      if (rmBtn) {
        const id = rmBtn.getAttribute('data-remove-part');
        state.participants = state.participants.filter(function (p) { return p.id !== id; });
        saveState();
        renderParticipants();
        AUDIO.playRemove();
        return;
      }
      const lvlBtn = e.target.closest('[data-cycle-level]');
      if (lvlBtn) {
        const id = lvlBtn.getAttribute('data-cycle-level');
        const target = state.participants.find(function (p) { return p.id === id; });
        if (target) {
          target.level = (target.level || 3) >= 5 ? 1 : (target.level || 3) + 1;
          saveState();
          renderParticipants();
          AUDIO.playClick();
        }
      }
    });

    // Equipos
    el.teamSplitMode.addEventListener('change', function (e) {
      state.teamSettings.splitMode = e.target.value === 'size' ? 'size' : 'count';
      el.teamSplitLabel.textContent = state.teamSettings.splitMode === 'count' ? 'Equipos:' : 'Por equipo:';
      saveState();
    });
    el.teamSplitValue.addEventListener('change', function (e) {
      state.teamSettings.splitValue = Math.max(2, Math.min(16, parseInt(e.target.value, 10) || 2));
      e.target.value = String(state.teamSettings.splitValue);
      saveState();
    });
    el.teamBalanceToggle.addEventListener('change', function (e) {
      state.teamSettings.balance = e.target.checked;
      saveState();
      renderTeams();
    });
    el.teamCaptainToggle.addEventListener('change', function (e) {
      state.teamSettings.captain = e.target.checked;
      saveState();
    });

    el.generateTeamsBtn.addEventListener('click', generateTeams);
    el.sendTeamsToBracketBtn.addEventListener('click', sendTeamsToBracket);

    el.teamsGrid.addEventListener('input', function (e) {
      const input = e.target.closest('[data-team-name]');
      if (!input) return;
      const idx = parseInt(input.getAttribute('data-team-name'), 10);
      if (state.teams[idx]) {
        state.teams[idx].name = input.value.slice(0, 28);
        saveState();
      }
    });

    el.copyTeamsBtn.addEventListener('click', function () {
      if (!state.teams.length) return;
      STORAGE.copyTextReliable(STORAGE.formatTeamsWhatsApp(state)).then(function (ok) {
        if (ok) {
          AUDIO.playAdd();
          showToast('Equipos copiados para WhatsApp.');
        }
      });
    });

    el.exportTeamsExcelBtn.addEventListener('click', function () {
      const res = STORAGE.exportTeamsExcel(state);
      if (res.ok) {
        AUDIO.playAdd();
        showToast('Archivo descargado: ' + res.filename);
      }
    });

    // Llaves
    el.generateBracketBtn.addEventListener('click', generateBracket);
    el.simulateRoundBtn.addEventListener('click', simulateCurrentRound);
    el.resetBracketBtn.addEventListener('click', resetBracketProgress);

    el.thirdPlaceToggle.addEventListener('change', function (e) {
      state.thirdPlaceEnabled = e.target.checked;
      saveState();
      renderBracket();
    });

    function handleBracketClick(e) {
      const btn = e.target.closest('[data-pick-round]');
      if (!btn || btn.disabled) return;
      const rawRound = btn.getAttribute('data-pick-round');
      const roundKey = rawRound === 'third' ? 'third' : parseInt(rawRound, 10);
      const matchIdx = parseInt(btn.getAttribute('data-pick-match'), 10);
      const side = btn.getAttribute('data-pick-side');
      selectMatchWinner(roundKey, matchIdx, side, false);
    }

    function handleBracketScore(e) {
      const inp = e.target.closest('[data-score-round]');
      if (!inp || !state.bracket) return;
      const rawRound = inp.getAttribute('data-score-round');
      const isThird = rawRound === 'third';
      const roundIdx = isThird ? 'third' : parseInt(rawRound, 10);
      const matchIdx = parseInt(inp.getAttribute('data-score-match'), 10);
      const side = inp.getAttribute('data-score-side');
      const match = isThird ? state.bracket.thirdPlace : (state.bracket.rounds[roundIdx] && state.bracket.rounds[roundIdx].matches[matchIdx]);
      if (!match) return;
      if (side === 'a') match.scoreA = inp.value;
      else match.scoreB = inp.value;
      saveState();
    }

    el.bracketBoard.addEventListener('click', handleBracketClick);
    el.bracketBoard.addEventListener('input', handleBracketScore);
    el.thirdPlaceMatch.addEventListener('click', handleBracketClick);
    el.thirdPlaceMatch.addEventListener('input', handleBracketScore);

    function copyBracket() {
      if (!state.bracket) return;
      STORAGE.copyTextReliable(STORAGE.formatBracketWhatsApp(state, getTournamentSummary())).then(function (ok) {
        if (ok) {
          AUDIO.playAdd();
          showToast('Llaves copiadas para WhatsApp.');
        }
      });
    }

    function exportBracket() {
      const res = STORAGE.exportBracketExcel(state, getTournamentSummary());
      if (res.ok) {
        AUDIO.playAdd();
        showToast('Archivo descargado: ' + res.filename);
      }
    }

    el.copyBracketBtn.addEventListener('click', copyBracket);
    el.exportBracketExcelBtn.addEventListener('click', exportBracket);

    // Modal Campeón
    el.championCloseX.addEventListener('click', closeChampionModal);
    el.championModal.addEventListener('click', function (e) {
      if (e.target === el.championModal) closeChampionModal();
    });
    el.modalChampWhatsapp.addEventListener('click', copyBracket);
    el.modalChampExcel.addEventListener('click', exportBracket);
    el.modalChampReset.addEventListener('click', function () {
      closeChampionModal();
      generateBracket();
    });

    // Modal Guardados / JSON / Nube
    el.openPresetsBtn.addEventListener('click', openPresetsModal);
    el.presetsCloseX.addEventListener('click', closePresetsModal);
    el.presetsModal.addEventListener('click', function (e) {
      if (e.target === el.presetsModal) closePresetsModal();
    });

    el.savePresetForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const name = el.presetNameInput.value.trim();
      if (!name) return;
      const snap = {
        id: 'bp_' + Date.now(),
        presetName: name,
        title: state.title,
        mode: state.mode,
        participants: state.participants.slice(),
        teamSettings: Object.assign({}, state.teamSettings),
        teams: JSON.parse(JSON.stringify(state.teams)),
        thirdPlaceEnabled: state.thirdPlaceEnabled,
        bracket: state.bracket ? JSON.parse(JSON.stringify(state.bracket)) : null,
      };
      state.presets.unshift(snap);
      if (state.presets.length > STORAGE.MAX_PRESETS) state.presets.length = STORAGE.MAX_PRESETS;
      STORAGE.savePresets(state.presets);
      triggerCloudAutoSave();
      el.presetNameInput.value = '';
      renderPresetsList();
      AUDIO.playAdd();
      showToast('Guardado: ' + name);
    });

    el.presetsList.addEventListener('click', function (e) {
      const loadBtn = e.target.closest('[data-load-preset]');
      if (loadBtn) {
        const found = state.presets.find(function (p) { return p.id === loadBtn.getAttribute('data-load-preset'); });
        if (found) {
          applySnapshot(found, 'Torneo cargado: ' + found.presetName);
          closePresetsModal();
        }
        return;
      }
      const delBtn = e.target.closest('[data-del-preset]');
      if (delBtn) {
        const id = delBtn.getAttribute('data-del-preset');
        state.presets = state.presets.filter(function (p) { return p.id !== id; });
        STORAGE.savePresets(state.presets);
        triggerCloudAutoSave();
        renderPresetsList();
        AUDIO.playRemove();
      }
    });

    el.bracketsCloudSaveBtn.addEventListener('click', saveToCloudManual);
    el.bracketsCloudLoadBtn.addEventListener('click', function () { syncFromCloud(true); });

    el.exportJsonBtn.addEventListener('click', function () {
      const file = STORAGE.exportJSON(state);
      AUDIO.playAdd();
      showToast('Respaldo descargado: ' + file);
    });
    el.importJsonBtn.addEventListener('click', function () {
      el.importJsonFile.value = '';
      el.importJsonFile.click();
    });
    el.importJsonFile.addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const src = STORAGE.parseImportedJSON(reader.result);
          if (!src) {
            showToast('Archivo JSON invalido.');
            return;
          }
          applySnapshot(src, 'Torneo importado desde JSON.');
          closePresetsModal();
        } catch (_) {
          showToast('No se pudo leer el JSON.');
        }
      };
      reader.readAsText(file, 'utf-8');
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!el.presetsModal.classList.contains('hidden')) closePresetsModal();
        else if (!el.championModal.classList.contains('hidden')) closeChampionModal();
      }
    });
  }

  // =========================================================================
  // 8. INICIALIZACIÓN
  // =========================================================================

  function init() {
    state.presets = STORAGE.loadPresets();
    const saved = STORAGE.loadState();

    if (saved && Array.isArray(saved.participants)) {
      state.title = typeof saved.title === 'string' && saved.title.trim() ? saved.title.trim() : 'Torneo & Equipos';
      state.mode = saved.mode === 'bracket' ? 'bracket' : 'teams';
      state.soundEnabled = saved.soundEnabled !== false;
      state.participants = saved.participants.map(STORAGE.normalizeParticipant).filter(Boolean);
      if (saved.teamSettings && typeof saved.teamSettings === 'object') {
        state.teamSettings = Object.assign({}, state.teamSettings, saved.teamSettings);
      }
      state.teams = Array.isArray(saved.teams) ? saved.teams : [];
      state.thirdPlaceEnabled = saved.thirdPlaceEnabled !== false;
      state.bracket = saved.bracket && Array.isArray(saved.bracket.rounds) ? saved.bracket : null;
    } else {
      state.participants = DEFAULT_PARTICIPANTS.map(function (name, i) {
        return { id: 'seed_' + i, name: name, level: 3 };
      });
    }

    el.editableTitle.textContent = state.title;
    updateSoundUI();
    updatePresetsBadge();
    renderParticipants();
    renderTeams();
    renderBracket();
    setMode(state.mode);
    bindEvents();
    updateAdminUI();

    if (window.RDEV_CLOUD && typeof window.RDEV_CLOUD.bindAdminTrigger === 'function') {
      window.RDEV_CLOUD.bindAdminTrigger(el.rdevAuthBtn, function (isAdmin) {
        updateAdminUI();
        if (isAdmin) syncFromCloud(false);
      }, { variant: 'header' });
    }
    if (isAdminMode()) {
      syncFromCloud(false);
    }
  }

  init();
})();
