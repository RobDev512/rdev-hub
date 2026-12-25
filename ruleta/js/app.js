/**
 * =========================================================================
 * RULETA UNIVERSAL v3.1 · CONTROLADOR PRINCIPAL DE APLICACIÓN
 * - Orquesta estado global, modos de 1 y 2 ruletas, edición de listas y pestañas
 * - Modal previo de verificación de "Auto-eliminar al salir" antes del primer giro
 * - Animación de giro, parpadeo ganador (1.7s), auto-asignación final por descarte
 * - Modales (Resultado, Sorteo Completo, Ruletas Guardadas / JSON) y atajos Espacio / Escape
 * =========================================================================
 */
(function () {
  'use strict';

  const AUDIO = window.RULETA_AUDIO;
  const WHEEL = window.RULETA_WHEEL;
  const STORAGE = window.RULETA_STORAGE;

  if (!AUDIO || !WHEEL || !STORAGE) {
    console.error('Ruleta Universal: Faltan módulos base (RULETA_AUDIO, RULETA_WHEEL o RULETA_STORAGE).');
    return;
  }

  const MAX_ITEMS = 120;

  // Estado global
  const state = {
    appTitle: 'Ruleta Universal',
    mode: 1, // 1 o 2
    activeTab: 'r1', // 'r1' | 'r2' | 'results'
    gameFinished: false,

    r1: {
      name: 'Ruleta 1',
      items: [],
      removed: [],
      autoRemove: true,
    },
    r2: {
      name: 'Ruleta 2',
      items: [],
      removed: [],
      autoRemove: true,
    },

    // Resultados exclusivos del sorteo actual
    results: [],
    lastAutoResult: null,
    groupBy: 'r1', // 'r1' | 'r2'

    // Biblioteca de ruletas guardadas localmente
    presets: [],

    // Audio
    soundEnabled: true,
    volume: 0.8,
    soundTheme: 'feria',

    // Física de animación
    angle1: 0,
    angle2: 0,
    isSpinning: false,
    isCelebrating: false,
    celebrationStart: 0,
    celebrationDuration: 1700,
    spinTarget: 'both', // 'both' | 'r1' | 'r2'
    spinStartTime: 0,

    // Confirmación inicial de "Auto-eliminar al salir"
    hasConfirmedStart: false,
    pendingSpinTarget: 'both',

    // Estado angular de ambas flechas
    pointerOuter: { angle: 0, vel: 0 },
    pointerInner: { angle: 0, vel: 0 },
    lastFrameTime: 0,

    anim1: { active: false, start: 0, target: 0, duration: 0, done: true, lastIdx: -1 },
    anim2: { active: false, start: 0, target: 0, duration: 0, done: true, lastIdx: -1 },

    highlight1: -1,
    highlight2: -1,

    pendingResult: null,
  };

  // Referencias al DOM
  const el = {
    appTitle: document.getElementById('editable-app-title'),
    mode1Btn: document.getElementById('mode-1-btn'),
    mode2Btn: document.getElementById('mode-2-btn'),
    openPresetsBtn: document.getElementById('open-presets-btn'),
    presetsCountBadge: document.getElementById('presets-count-badge'),
    mobileAudioToggleBtn: document.getElementById('mobile-audio-toggle-btn'),
    mobileAudioIcon: document.getElementById('mobile-audio-icon'),
    mobileAudioChevron: document.getElementById('mobile-audio-chevron'),
    audioControlsBar: document.getElementById('audio-controls-bar'),

    // Audio
    soundToggleBtn: document.getElementById('sound-toggle-btn'),
    soundIconOn: document.getElementById('sound-icon-on'),
    soundIconOff: document.getElementById('sound-icon-off'),
    soundLabel: document.getElementById('sound-label'),
    volumeSlider: document.getElementById('volume-slider'),
    volumeValue: document.getElementById('volume-value'),
    soundThemeSelect: document.getElementById('sound-theme-select'),
    testSoundBtn: document.getElementById('test-sound-btn'),

    // Ruleta y Canvas
    wheelStage: document.getElementById('wheel-stage'),
    pointerWrap: document.getElementById('wheel-pointer-wrap'),
    canvasWrapper: document.getElementById('wheel-canvas-wrapper'),
    canvas: document.getElementById('wheel-canvas'),
    pointer: document.getElementById('wheel-pointer'),
    wheelGlow: document.getElementById('wheel-glow'),
    statusDot: document.getElementById('status-dot'),
    statusText: document.getElementById('status-text'),
    badgeR1Label: document.getElementById('badge-r1-label'),
    badgeR1Count: document.getElementById('badge-r1-count'),
    badgeR2Wrap: document.getElementById('badge-r2-wrap'),
    badgeR2Label: document.getElementById('badge-r2-label'),
    badgeR2Count: document.getElementById('badge-r2-count'),
    dualLegend: document.getElementById('dual-legend'),
    legendR1Name: document.getElementById('legend-r1-name'),
    legendR2Name: document.getElementById('legend-r2-name'),
    finishedBanner: document.getElementById('finished-banner'),
    bannerNewGameBtn: document.getElementById('banner-new-game-btn'),

    // Tickers en vivo
    liveTickersGrid: document.getElementById('live-tickers-grid'),
    liveR1Dot: document.getElementById('live-r1-dot'),
    liveR1Label: document.getElementById('live-r1-label'),
    liveR1Value: document.getElementById('live-r1-value'),
    liveR2Card: document.getElementById('live-r2-card'),
    liveR2Dot: document.getElementById('live-r2-dot'),
    liveR2Label: document.getElementById('live-r2-label'),
    liveR2Value: document.getElementById('live-r2-value'),

    // Botones de giro
    centerSpinBtn: document.getElementById('center-spin-btn'),
    centerSpinLabel: document.getElementById('center-spin-label'),
    mainSpinBtn: document.getElementById('main-spin-btn'),
    mainSpinIcon: document.getElementById('main-spin-icon'),
    mainSpinText: document.getElementById('main-spin-text'),
    dualSpinControls: document.getElementById('dual-spin-controls'),
    spinR1OnlyBtn: document.getElementById('spin-r1-only-btn'),
    spinR2OnlyBtn: document.getElementById('spin-r2-only-btn'),
    newGameDualBtn: document.getElementById('new-game-dual-btn'),
    newGameSingleBtn: document.getElementById('new-game-single-btn'),

    // Pestañas laterales
    panelTabsGrid: document.getElementById('panel-tabs-grid'),
    tabBtnR1: document.getElementById('tab-btn-r1'),
    tabLabelR1: document.getElementById('tab-label-r1'),
    tabBadgeR1: document.getElementById('tab-badge-r1'),
    tabBtnR2: document.getElementById('tab-btn-r2'),
    tabLabelR2: document.getElementById('tab-label-r2'),
    tabBadgeR2: document.getElementById('tab-badge-r2'),
    tabBtnResults: document.getElementById('tab-btn-results'),
    tabBadgeResults: document.getElementById('tab-badge-results'),
    panelR1: document.getElementById('panel-r1'),
    panelR2: document.getElementById('panel-r2'),
    panelResults: document.getElementById('panel-results'),

    // Controles R1
    r1NameInput: document.getElementById('r1-name-input'),
    r1AddForm: document.getElementById('r1-add-form'),
    r1ItemInput: document.getElementById('r1-item-input'),
    r1BulkToggle: document.getElementById('r1-bulk-toggle'),
    r1BulkBox: document.getElementById('r1-bulk-box'),
    r1BulkTextarea: document.getElementById('r1-bulk-textarea'),
    r1BulkAppend: document.getElementById('r1-bulk-append'),
    r1BulkReplace: document.getElementById('r1-bulk-replace'),
    r1GenPrefix: document.getElementById('r1-gen-prefix'),
    r1GenCount: document.getElementById('r1-gen-count'),
    r1GenReplace: document.getElementById('r1-gen-replace'),
    r1GenAppend: document.getElementById('r1-gen-append'),
    r1AutoRemove: document.getElementById('r1-auto-remove'),
    r1RestoreBtn: document.getElementById('r1-restore-btn'),
    r1RemovedCount: document.getElementById('r1-removed-count'),
    r1ShuffleBtn: document.getElementById('r1-shuffle-btn'),
    r1SortBtn: document.getElementById('r1-sort-btn'),
    r1ClearBtn: document.getElementById('r1-clear-btn'),
    r1ItemsList: document.getElementById('r1-items-list'),
    r1EmptyState: document.getElementById('r1-empty-state'),

    // Controles R2
    r2NameInput: document.getElementById('r2-name-input'),
    r2AddForm: document.getElementById('r2-add-form'),
    r2ItemInput: document.getElementById('r2-item-input'),
    r2BulkToggle: document.getElementById('r2-bulk-toggle'),
    r2BulkBox: document.getElementById('r2-bulk-box'),
    r2BulkTextarea: document.getElementById('r2-bulk-textarea'),
    r2BulkAppend: document.getElementById('r2-bulk-append'),
    r2BulkReplace: document.getElementById('r2-bulk-replace'),
    r2GenPrefix: document.getElementById('r2-gen-prefix'),
    r2GenCount: document.getElementById('r2-gen-count'),
    r2GenReplace: document.getElementById('r2-gen-replace'),
    r2GenAppend: document.getElementById('r2-gen-append'),
    r2AutoRemove: document.getElementById('r2-auto-remove'),
    r2RestoreBtn: document.getElementById('r2-restore-btn'),
    r2RemovedCount: document.getElementById('r2-removed-count'),
    r2ShuffleBtn: document.getElementById('r2-shuffle-btn'),
    r2SortBtn: document.getElementById('r2-sort-btn'),
    r2ClearBtn: document.getElementById('r2-clear-btn'),
    r2ItemsList: document.getElementById('r2-items-list'),
    r2EmptyState: document.getElementById('r2-empty-state'),

    // Resultados
    resultsStatusPill: document.getElementById('results-status-pill'),
    copyResultsBtn: document.getElementById('copy-results-btn'),
    copyResultsLabel: document.getElementById('copy-results-label'),
    exportExcelBtn: document.getElementById('export-excel-btn'),
    resultsNewGameBtn: document.getElementById('results-new-game-btn'),
    clearResultsBtn: document.getElementById('clear-results-btn'),
    groupedResultsSection: document.getElementById('grouped-results-section'),
    groupedResultsHeading: document.getElementById('grouped-results-heading'),
    groupByR1Btn: document.getElementById('group-by-r1-btn'),
    groupByR2Btn: document.getElementById('group-by-r2-btn'),
    groupedResultsCards: document.getElementById('grouped-results-cards'),
    resultsListHeading: document.getElementById('results-list-heading'),
    resultsList: document.getElementById('results-list'),
    resultsEmpty: document.getElementById('results-empty'),

    // Modal 1: Resultado de giro normal
    resultModal: document.getElementById('result-modal'),
    modalCloseX: document.getElementById('modal-close-x'),
    modalTitleHeading: document.getElementById('modal-title-heading'),
    modalR1Card: document.getElementById('modal-r1-card'),
    modalR1Bar: document.getElementById('modal-r1-bar'),
    modalR1Title: document.getElementById('modal-r1-title'),
    modalR1Value: document.getElementById('modal-r1-value'),
    modalConnector: document.getElementById('modal-connector'),
    modalR2Card: document.getElementById('modal-r2-card'),
    modalR2Bar: document.getElementById('modal-r2-bar'),
    modalR2Title: document.getElementById('modal-r2-title'),
    modalR2Value: document.getElementById('modal-r2-value'),
    modalLastPreview: document.getElementById('modal-last-preview'),
    modalLastPreviewTitle: document.getElementById('modal-last-preview-title'),
    modalLastPreviewText: document.getElementById('modal-last-preview-text'),
    modalPrimaryBtn: document.getElementById('modal-primary-btn'),
    modalKeepBtn: document.getElementById('modal-keep-btn'),

    // Modal 2: Sorteo Completo
    completeModal: document.getElementById('complete-modal'),
    completeCloseX: document.getElementById('complete-close-x'),
    completeModalHeading: document.getElementById('complete-modal-heading'),
    completeAutoBox: document.getElementById('complete-auto-box'),
    completeAutoText: document.getElementById('complete-auto-text'),
    completeSummaryList: document.getElementById('complete-summary-list'),
    completeCopyBtn: document.getElementById('complete-copy-btn'),
    completeCopyLabel: document.getElementById('complete-copy-label'),
    completeExcelBtn: document.getElementById('complete-excel-btn'),
    completeNewGameBtn: document.getElementById('complete-new-game-btn'),

    // Modal 3: Ruletas Guardadas y JSON
    presetsModal: document.getElementById('presets-modal'),
    presetsCloseX: document.getElementById('presets-close-x'),
    savePresetForm: document.getElementById('save-preset-form'),
    presetNameInput: document.getElementById('preset-name-input'),
    presetsList: document.getElementById('presets-list'),
    presetsEmpty: document.getElementById('presets-empty'),
    exportJsonBtn: document.getElementById('export-json-btn'),
    importJsonBtn: document.getElementById('import-json-btn'),
    importJsonFile: document.getElementById('import-json-file'),

    // Modal 4: Verificación antes del primer giro
    preSpinModal: document.getElementById('pre-spin-modal'),
    preSpinCloseX: document.getElementById('pre-spin-close-x'),
    preSpinR1Name: document.getElementById('pre-spin-r1-name'),
    preSpinR1Pill: document.getElementById('pre-spin-r1-pill'),
    preSpinR1Desc: document.getElementById('pre-spin-r1-desc'),
    preSpinR1Toggle: document.getElementById('pre-spin-r1-toggle'),
    preSpinR2Row: document.getElementById('pre-spin-r2-row'),
    preSpinR2Name: document.getElementById('pre-spin-r2-name'),
    preSpinR2Pill: document.getElementById('pre-spin-r2-pill'),
    preSpinR2Desc: document.getElementById('pre-spin-r2-desc'),
    preSpinR2Toggle: document.getElementById('pre-spin-r2-toggle'),
    preSpinConfirmBtn: document.getElementById('pre-spin-confirm-btn'),
    preSpinCancelBtn: document.getElementById('pre-spin-cancel-btn'),

    confettiCanvas: document.getElementById('confetti-canvas'),
    toastContainer: document.getElementById('toast-container'),
  };

  // =========================================================================
  // 1. UTILIDADES GENERALES
  // =========================================================================

  function saveState() {
    STORAGE.saveState(state);
  }

  function getR1Name() {
    return (state.r1.name || '').trim() || 'Ruleta 1';
  }

  function getR2Name() {
    return (state.r2.name || '').trim() || 'Ruleta 2';
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function parseBulkText(raw) {
    return String(raw || '')
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .map((s) => s.slice(0, 44));
  }

  function getTimeStr() {
    return new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  }

  function showToast(message, options = {}) {
    const { actionLabel = null, onAction = null, duration = 3200 } = options;
    const toast = document.createElement('div');
    toast.className =
      'pointer-events-auto flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-slate-900/95 border border-slate-700/80 text-slate-100 text-xs sm:text-sm font-medium shadow-2xl backdrop-blur-md transition-all duration-300 opacity-0 translate-y-2 w-full';

    const span = document.createElement('span');
    span.textContent = message;
    toast.appendChild(span);

    if (actionLabel && typeof onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-300 font-bold text-xs shrink-0 transition';
      btn.textContent = actionLabel;
      btn.addEventListener('click', () => {
        onAction();
        toast.remove();
      });
      toast.appendChild(btn);
    }

    el.toastContainer.appendChild(toast);
    requestAnimationFrame(() => toast.classList.remove('opacity-0', 'translate-y-2'));

    setTimeout(() => {
      toast.classList.add('opacity-0', 'translate-y-2');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  function isAutoAssignReady() {
    if (state.gameFinished || state.results.length === 0) return false;
    if (state.mode === 1) {
      return state.r1.autoRemove && state.r1.items.length === 1;
    }
    return (
      state.r1.autoRemove &&
      state.r2.autoRemove &&
      state.r1.items.length === 1 &&
      state.r2.items.length === 1
    );
  }

  function isFinalSingleSpinDual() {
    if (state.gameFinished || state.mode !== 2 || state.results.length === 0) return false;
    const c1 = state.r1.items.length;
    const c2 = state.r2.items.length;
    return (c1 === 1 && c2 >= 2) || (c2 === 1 && c1 >= 2);
  }

  function checkIfGameFinished() {
    if (state.results.length === 0) {
      state.gameFinished = false;
      return false;
    }
    if (state.mode === 1) {
      state.gameFinished = state.r1.items.length === 0;
    } else {
      state.gameFinished = state.r1.items.length === 0 || state.r2.items.length === 0;
    }
    return state.gameFinished;
  }

  // =========================================================================
  // 2. PRESETS Y RESPALDO JSON
  // =========================================================================

  function applyConfigSnapshot(cfg, sourceLabel = 'Ruleta cargada') {
    if (!cfg || typeof cfg !== 'object') return false;

    if (typeof cfg.appTitle === 'string' && cfg.appTitle.trim()) {
      state.appTitle = cfg.appTitle.trim().slice(0, 48);
    }
    state.mode = cfg.mode === 2 ? 2 : 1;

    if (cfg.r1 && typeof cfg.r1 === 'object') {
      state.r1.name = (typeof cfg.r1.name === 'string' && cfg.r1.name.trim()) ? cfg.r1.name.trim().slice(0, 24) : 'Ruleta 1';
      state.r1.items = Array.isArray(cfg.r1.items)
        ? cfg.r1.items.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim().slice(0, 44))
        : [];
      state.r1.removed = [];
      state.r1.autoRemove = typeof cfg.r1.autoRemove === 'boolean' ? cfg.r1.autoRemove : true;
    }

    if (cfg.r2 && typeof cfg.r2 === 'object') {
      state.r2.name = (typeof cfg.r2.name === 'string' && cfg.r2.name.trim()) ? cfg.r2.name.trim().slice(0, 24) : 'Ruleta 2';
      state.r2.items = Array.isArray(cfg.r2.items)
        ? cfg.r2.items.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim().slice(0, 44))
        : [];
      state.r2.removed = [];
      state.r2.autoRemove = typeof cfg.r2.autoRemove === 'boolean' ? cfg.r2.autoRemove : true;
    }

    if (AUDIO.VALID_SOUND_THEMES.includes(cfg.soundTheme)) {
      state.soundTheme = cfg.soundTheme;
    }

    state.results = [];
    state.lastAutoResult = null;
    state.gameFinished = false;
    state.hasConfirmedStart = false;
    state.highlight1 = -1;
    state.highlight2 = -1;

    el.appTitle.textContent = state.appTitle;
    el.r1NameInput.value = getR1Name();
    el.r2NameInput.value = getR2Name();
    el.r1AutoRemove.checked = state.r1.autoRemove;
    el.r2AutoRemove.checked = state.r2.autoRemove;

    saveState();
    updateSoundUI();
    renderAllLists();
    renderResults();
    switchTab('r1');
    updateUI();
    WHEEL.drawWheel();
    AUDIO.playShuffle();
    showToast(sourceLabel);
    return true;
  }

  function updatePresetsBadge() {
    if (!el.presetsCountBadge) return;
    const count = state.presets.length;
    el.presetsCountBadge.textContent = count;
    el.presetsCountBadge.classList.toggle('hidden', count === 0);
  }

  function renderPresetsList() {
    updatePresetsBadge();
    el.presetsList.innerHTML = '';

    if (state.presets.length === 0) {
      el.presetsEmpty.classList.remove('hidden');
      return;
    }

    el.presetsEmpty.classList.add('hidden');
    const frag = document.createDocumentFragment();
    state.presets.forEach((p) => {
      const r1Count = p.r1 && Array.isArray(p.r1.items) ? p.r1.items.length : 0;
      const r2Count = p.r2 && Array.isArray(p.r2.items) ? p.r2.items.length : 0;
      const modeLabel = p.mode === 2 ? `🎯🎯 2 Ruletas (${r1Count} y ${r2Count})` : `🎯 1 Ruleta (${r1Count})`;

      const card = document.createElement('div');
      card.className = 'flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-900/90 border border-slate-800/90 hover:border-indigo-500/40 transition';
      card.innerHTML = `
        <div class="min-w-0 flex-1">
          <p class="text-sm font-bold text-white truncate">${escapeHtml(p.presetName)}</p>
          <p class="text-[11px] text-slate-400 truncate">${escapeHtml(modeLabel)} · ${escapeHtml(p.savedAt || '')}</p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-load-preset="${escapeHtml(p.id)}"
            class="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/35 text-cyan-200 font-bold text-xs transition active:scale-95"
          >
            Cargar
          </button>
          <button
            type="button"
            data-del-preset="${escapeHtml(p.id)}"
            class="p-1.5 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/15 transition"
            title="Eliminar ruleta guardada"
            aria-label="Eliminar ${escapeHtml(p.presetName)}"
          >
            <svg class="w-4 h-4 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      `;
      frag.appendChild(card);
    });
    el.presetsList.appendChild(frag);
  }

  function openPresetsModal() {
    if (state.isSpinning || state.isCelebrating) return;
    AUDIO.unlock();
    renderPresetsList();
    el.presetNameInput.value = '';
    el.presetsModal.classList.remove('hidden');
    el.presetsModal.classList.add('flex');
  }

  function closePresetsModal() {
    el.presetsModal.classList.add('hidden');
    el.presetsModal.classList.remove('flex');
  }

  function saveCurrentAsPreset(name) {
    const clean = (name || '').trim();
    if (!clean) {
      showToast('Escribe un nombre para guardar.');
      el.presetNameInput.focus();
      return;
    }
    const total = state.r1.items.length + state.r1.removed.length + state.r2.items.length + state.r2.removed.length;
    if (total === 0) {
      showToast('No hay opciones que guardar.');
      return;
    }
    const snap = STORAGE.buildConfigSnapshot(state, clean, getR1Name(), getR2Name());
    const existing = state.presets.findIndex((p) => p.presetName.toLowerCase() === snap.presetName.toLowerCase());
    if (existing !== -1) {
      snap.id = state.presets[existing].id;
      state.presets.splice(existing, 1);
    }
    state.presets.unshift(snap);
    if (state.presets.length > 40) state.presets.length = 40;
    STORAGE.savePresets(state.presets);
    renderPresetsList();
    el.presetNameInput.value = '';
    AUDIO.playAdd();
    showToast(existing !== -1 ? `"${snap.presetName}" actualizada ✓` : `"${snap.presetName}" guardada ✓`);
  }

  function deletePreset(id) {
    const idx = state.presets.findIndex((p) => p.id === id);
    if (idx === -1) return;
    const [removed] = state.presets.splice(idx, 1);
    STORAGE.savePresets(state.presets);
    renderPresetsList();
    AUDIO.playRemove();
    showToast(`"${removed.presetName}" eliminada.`, {
      actionLabel: 'Deshacer',
      duration: 5000,
      onAction: () => {
        state.presets.splice(Math.min(idx, state.presets.length), 0, removed);
        STORAGE.savePresets(state.presets);
        renderPresetsList();
      },
    });
  }

  function exportCurrentToJSON() {
    const filename = STORAGE.exportConfigJSON(state, getR1Name(), getR2Name());
    AUDIO.playAdd();
    showToast(`Archivo "${filename}" descargado.`);
  }

  function importFromJSONFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const cfg = STORAGE.parseImportedConfig(ev.target.result);
        if (!cfg) {
          showToast('El archivo JSON no tiene un formato válido de Ruleta Universal.');
          return;
        }
        applyConfigSnapshot(cfg, '¡Ruleta importada desde JSON! ✓');
        closePresetsModal();
      } catch (err) {
        console.warn('Error importando JSON:', err);
        showToast('No se pudo leer el archivo JSON.');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  // =========================================================================
  // 3. GIRO, MODAL PREVIO DE AUTO-ELIMINAR Y AUTO-ASIGNACIÓN FINAL
  // =========================================================================

  function syncPreSpinModalUI() {
    const isDual = state.mode === 2;
    el.preSpinR1Name.textContent = getR1Name();
    el.preSpinR1Toggle.checked = state.r1.autoRemove;
    el.preSpinR1Pill.textContent = state.r1.autoRemove ? 'ACTIVADO' : 'DESACTIVADO';
    el.preSpinR1Pill.className = state.r1.autoRemove
      ? 'text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 shrink-0'
      : 'text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 shrink-0';
    el.preSpinR1Desc.textContent = state.r1.autoRemove
      ? 'Retirará la opción ganadora al salir para no repetir.'
      : 'Conservará todas las opciones en la ruleta (puede repetirse).';

    el.preSpinR2Row.classList.toggle('hidden', !isDual);
    if (isDual) {
      el.preSpinR2Name.textContent = getR2Name();
      el.preSpinR2Toggle.checked = state.r2.autoRemove;
      el.preSpinR2Pill.textContent = state.r2.autoRemove ? 'ACTIVADO' : 'DESACTIVADO';
      el.preSpinR2Pill.className = state.r2.autoRemove
        ? 'text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 shrink-0'
        : 'text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 shrink-0';
      el.preSpinR2Desc.textContent = state.r2.autoRemove
        ? 'Retirará la opción ganadora al salir para no repetir.'
        : 'Conservará todas las opciones en la ruleta (puede repetirse).';
    }
  }

  function openPreSpinModal(requestedTarget) {
    state.pendingSpinTarget = requestedTarget;
    syncPreSpinModalUI();
    el.preSpinModal.classList.remove('hidden');
    el.preSpinModal.classList.add('flex');
  }

  function closePreSpinModal() {
    el.preSpinModal.classList.add('hidden');
    el.preSpinModal.classList.remove('flex');
  }

  function triggerAutoAssignLast() {
    if (state.isSpinning || state.isCelebrating || !isAutoAssignReady()) return;

    AUDIO.unlock();
    closeResultModal();

    let entry = null;
    if (state.mode === 1) {
      const val1 = state.r1.items[0];
      const col1 = WHEEL.getR1Color(0, 1);
      entry = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        r1Val: val1,
        r1Color: col1,
        r2Val: null,
        r2Color: null,
        target: 'r1',
        autoAssigned: true,
        time: getTimeStr(),
      };
      state.results.unshift(entry);
      state.r1.items.splice(0, 1);
      state.r1.removed.push(val1);
    } else {
      const val1 = state.r1.items[0];
      const col1 = WHEEL.getR1Color(0, 1);
      const val2 = state.r2.items[0];
      const col2 = WHEEL.getR2Color(0, 1);
      entry = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        r1Val: val1,
        r1Color: col1,
        r2Val: val2,
        r2Color: col2,
        target: 'both',
        autoAssigned: true,
        time: getTimeStr(),
      };
      state.results.unshift(entry);
      state.r1.items.splice(0, 1);
      state.r1.removed.push(val1);
      state.r2.items.splice(0, 1);
      state.r2.removed.push(val2);
    }

    state.lastAutoResult = entry;
    state.highlight1 = -1;
    state.highlight2 = -1;
    state.gameFinished = true;

    saveState();
    renderAllLists();
    renderResults();
    WHEEL.drawWheel();
    updateUI();

    AUDIO.playCompleteFanfare();
    WHEEL.launchConfetti(true);
    openCompleteModal(entry);
  }

  function startSpin(requestedTarget = 'both', bypassPreCheck = false) {
    AUDIO.unlock();
    if (state.isSpinning || state.isCelebrating) return;

    if (state.gameFinished) {
      openCompleteModal(state.lastAutoResult);
      return;
    }

    const spinTarget = state.mode === 1 ? 'r1' : requestedTarget;

    if ((spinTarget === 'both' || spinTarget === 'r1') && isAutoAssignReady()) {
      triggerAutoAssignLast();
      return;
    }

    const allowFinalSingleDual = spinTarget === 'both' && isFinalSingleSpinDual();

    if (!allowFinalSingleDual && (spinTarget === 'both' || spinTarget === 'r1') && state.r1.items.length < 2) {
      const msg =
        state.mode === 1
          ? 'Agrega al menos 2 opciones para girar.'
          : `Agrega al menos 2 opciones en "${getR1Name()}" para girar.`;
      showToast(msg);
      switchTab('r1');
      el.r1ItemInput.focus();
      return;
    }
    if (!allowFinalSingleDual && state.mode === 2 && (spinTarget === 'both' || spinTarget === 'r2') && state.r2.items.length < 2) {
      showToast(`Agrega al menos 2 opciones en "${getR2Name()}" para girar.`);
      switchTab('r2');
      el.r2ItemInput.focus();
      return;
    }

    if (!bypassPreCheck && !state.hasConfirmedStart && state.results.length === 0) {
      openPreSpinModal(requestedTarget);
      return;
    }

    closePreSpinModal();
    closeResultModal();
    closeCompleteModal();
    AUDIO.playLaunch();

    state.hasConfirmedStart = true;
    state.isSpinning = true;
    state.spinTarget = spinTarget;
    state.spinStartTime = performance.now();
    state.lastFrameTime = state.spinStartTime;
    state.highlight1 = -1;
    state.highlight2 = -1;

    const baseDur = 4500 + WHEEL.secureRandom() * 750;
    const stagger = 620;
    const willSpin1 = (spinTarget === 'both' || spinTarget === 'r1') && state.r1.items.length >= 2;
    const willSpin2 = state.mode === 2 && (spinTarget === 'both' || spinTarget === 'r2') && state.r2.items.length >= 2;
    const zones = WHEEL.getPointerZones();

    if (willSpin1) {
      state.anim1 = {
        active: true,
        start: state.angle1,
        target: WHEEL.computeTargetAngle(state.angle1, state.r1.items.length, +1, 6, 8, zones.outer),
        duration: baseDur,
        done: false,
        lastIdx: WHEEL.getIndexAtTop(state.angle1, state.r1.items.length),
      };
    } else {
      state.anim1 = { active: false, start: state.angle1, target: state.angle1, duration: 0, done: true, lastIdx: -1 };
    }

    if (willSpin2) {
      state.anim2 = {
        active: true,
        start: state.angle2,
        target: WHEEL.computeTargetAngle(state.angle2, state.r2.items.length, -1, 6, 9, zones.inner),
        duration: willSpin1 ? baseDur + stagger : baseDur,
        done: false,
        lastIdx: WHEEL.getIndexAtTop(state.angle2, state.r2.items.length),
      };
    } else {
      state.anim2 = { active: false, start: state.angle2, target: state.angle2, duration: 0, done: true, lastIdx: -1 };
    }

    updateUI();
    requestAnimationFrame(animateSpin);
  }

  function animateSpin(now) {
    if (!state.isSpinning) return;
    const elapsed = now - state.spinStartTime;
    const dt = Math.min(0.05, Math.max(0.001, (now - state.lastFrameTime) / 1000));
    state.lastFrameTime = now;

    const r1Moving = state.anim1.active && !state.anim1.done;
    const r2Moving = state.anim2.active && !state.anim2.done;

    if (r1Moving) {
      const p = Math.min(elapsed / state.anim1.duration, 1);
      const eased = WHEEL.easeOutQuart(p);
      const prev = state.angle1;
      state.angle1 = state.anim1.start + (state.anim1.target - state.anim1.start) * eased;

      const idx = WHEEL.getIndexAtTop(state.angle1, state.r1.items.length);
      if (idx !== state.anim1.lastIdx && idx !== -1) {
        state.anim1.lastIdx = idx;
        const vel = Math.abs(state.angle1 - prev);
        WHEEL.triggerPointerSnap('outer', Math.min(1, vel * 4.2));
        updateLiveTickers();
      }

      if (p >= 1) {
        state.angle1 = ((state.angle1 % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        state.anim1.done = true;
      }
    }

    if (r2Moving) {
      const p = Math.min(elapsed / state.anim2.duration, 1);
      const eased = WHEEL.easeOutQuart(p);
      const prev = state.angle2;
      state.angle2 = state.anim2.start + (state.anim2.target - state.anim2.start) * eased;

      const idx = WHEEL.getIndexAtTop(state.angle2, state.r2.items.length);
      if (idx !== state.anim2.lastIdx && idx !== -1) {
        state.anim2.lastIdx = idx;
        const vel = Math.abs(state.angle2 - prev);
        WHEEL.triggerPointerSnap('inner', Math.min(1, vel * 4.2));
        updateLiveTickers();
      }

      if (p >= 1) {
        state.angle2 = ((state.angle2 % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        state.anim2.done = true;
      }
    }

    WHEEL.runPointerPhysics(dt);
    WHEEL.drawWheel();

    if (!state.anim1.done || !state.anim2.done) {
      requestAnimationFrame(animateSpin);
    } else {
      state.isSpinning = false;
      finishSpin();
    }
  }

  function runCelebrationBlink(now) {
    if (!state.isCelebrating) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - state.lastFrameTime) / 1000));
    state.lastFrameTime = now;

    WHEEL.runPointerPhysics(dt);
    WHEEL.drawWheel();

    if (now - state.celebrationStart < state.celebrationDuration) {
      requestAnimationFrame(runCelebrationBlink);
    } else {
      state.isCelebrating = false;
      WHEEL.drawWheel();
      WHEEL.kickIdlePhysics();
      updateUI();
      if (state.pendingResult) {
        openResultModal(state.pendingResult);
      }
    }
  }

  function finishSpin() {
    const target = state.spinTarget;
    const idx1 = target === 'both' || target === 'r1' ? WHEEL.getIndexAtTop(state.angle1, state.r1.items.length) : -1;
    const idx2 = state.mode === 2 && (target === 'both' || target === 'r2') ? WHEEL.getIndexAtTop(state.angle2, state.r2.items.length) : -1;

    state.highlight1 = idx1;
    state.highlight2 = idx2;

    const r1Val = idx1 !== -1 ? state.r1.items[idx1] : null;
    const r1Color = idx1 !== -1 ? WHEEL.getR1Color(idx1, state.r1.items.length) : '#6366f1';
    const r2Val = idx2 !== -1 ? state.r2.items[idx2] : null;
    const r2Color = idx2 !== -1 ? WHEEL.getR2Color(idx2, state.r2.items.length) : '#06b6d4';

    state.isCelebrating = true;
    state.celebrationStart = performance.now();
    state.lastFrameTime = state.celebrationStart;

    WHEEL.drawWheel();
    updateLiveTickers();
    updateUI();

    AUDIO.playWin();
    WHEEL.launchConfetti(false);

    const entry = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      r1Val,
      r1Color,
      r2Val,
      r2Color,
      target,
      autoAssigned: false,
      time: getTimeStr(),
    };

    state.results.unshift(entry);
    saveState();
    renderResults();

    state.pendingResult = {
      target,
      r1Val,
      r1Idx: idx1,
      r1Color,
      r2Val,
      r2Idx: idx2,
      r2Color,
    };

    requestAnimationFrame(runCelebrationBlink);
  }

  function resolvePendingResult(applyAutoRemove) {
    const res = state.pendingResult;
    closeResultModal();
    if (!res) return;

    if (applyAutoRemove) {
      if (res.r1Val && state.r1.autoRemove) {
        const idx =
          res.r1Idx >= 0 && state.r1.items[res.r1Idx] === res.r1Val
            ? res.r1Idx
            : state.r1.items.indexOf(res.r1Val);
        if (idx !== -1) {
          state.r1.items.splice(idx, 1);
          state.r1.removed.push(res.r1Val);
          state.highlight1 = -1;
        }
      }
      if (state.mode === 2 && res.r2Val && state.r2.autoRemove) {
        const idx =
          res.r2Idx >= 0 && state.r2.items[res.r2Idx] === res.r2Val
            ? res.r2Idx
            : state.r2.items.indexOf(res.r2Val);
        if (idx !== -1) {
          state.r2.items.splice(idx, 1);
          state.r2.removed.push(res.r2Val);
          state.highlight2 = -1;
        }
      }
    }

    const finishedNow = checkIfGameFinished();
    saveState();
    renderAllLists();
    renderResults();
    WHEEL.drawWheel();
    updateUI();

    if (finishedNow) {
      setTimeout(() => {
        AUDIO.playCompleteFanfare();
        WHEEL.launchConfetti(true);
        openCompleteModal(null);
      }, 260);
      return;
    }

    if (applyAutoRemove && isAutoAssignReady()) {
      setTimeout(() => {
        if (!state.isSpinning && !state.isCelebrating && isAutoAssignReady()) {
          triggerAutoAssignLast();
        }
      }, 360);
    }
  }

  function startNewGame(silent = false) {
    if (state.isSpinning || state.isCelebrating) return;
    AUDIO.unlock();
    closePreSpinModal();
    closeResultModal();
    closeCompleteModal();

    if (state.r1.removed.length > 0) {
      state.r1.items.push(...state.r1.removed);
      state.r1.removed = [];
    }
    if (state.r2.removed.length > 0) {
      state.r2.items.push(...state.r2.removed);
      state.r2.removed = [];
    }

    state.results = [];
    state.lastAutoResult = null;
    state.gameFinished = false;
    state.hasConfirmedStart = false;
    state.highlight1 = -1;
    state.highlight2 = -1;

    saveState();
    renderAllLists();
    renderResults();
    WHEEL.drawWheel();
    updateUI();

    if (!silent) {
      AUDIO.playShuffle();
      showToast('Nuevo sorteo listo. Resultados limpiados.');
    }
  }

  // =========================================================================
  // 4. MODALES DE RESULTADO Y SORTEO COMPLETO
  // =========================================================================

  function openResultModal(res) {
    const isBoth = state.mode === 2 && res.target === 'both';
    el.modalTitleHeading.textContent = isBoth ? '¡Resultado Combinado!' : '¡Tenemos Ganador!';

    if (res.r1Val) {
      el.modalR1Card.classList.remove('hidden');
      el.modalR1Title.textContent = getR1Name();
      el.modalR1Value.textContent = res.r1Val;
      el.modalR1Bar.style.backgroundColor = res.r1Color;
    } else {
      el.modalR1Card.classList.add('hidden');
    }

    el.modalConnector.classList.toggle('hidden', !isBoth);

    if (state.mode === 2 && res.r2Val) {
      el.modalR2Card.classList.remove('hidden');
      el.modalR2Title.textContent = getR2Name();
      el.modalR2Value.textContent = res.r2Val;
      el.modalR2Bar.style.backgroundColor = res.r2Color;
    } else {
      el.modalR2Card.classList.add('hidden');
    }

    const rem1 = res.r1Val && state.r1.autoRemove
      ? state.r1.items.filter((_, i) => i !== res.r1Idx)
      : [...state.r1.items];
    const rem2 = state.mode === 2 && res.r2Val && state.r2.autoRemove
      ? state.r2.items.filter((_, i) => i !== res.r2Idx)
      : [...state.r2.items];

    let willAutoAssign = false;
    if (state.mode === 1 && state.r1.autoRemove && rem1.length === 1) {
      willAutoAssign = true;
      el.modalLastPreviewTitle.innerHTML = '<span>⚡</span> ¡Solo queda 1 opción libre!';
      el.modalLastPreviewText.textContent = `Queda: ${rem1[0]}`;
      el.modalPrimaryBtn.textContent = '✨ Asignar última opción automáticamente';
    } else if (state.mode === 2 && state.r1.autoRemove && state.r2.autoRemove && rem1.length === 1 && rem2.length === 1) {
      willAutoAssign = true;
      el.modalLastPreviewTitle.innerHTML = '<span>⚡</span> ¡Solo queda 1 pareja libre!';
      el.modalLastPreviewText.textContent = `Queda: ${rem1[0]} → ${rem2[0]}`;
      el.modalPrimaryBtn.textContent = '✨ Asignar última pareja automáticamente';
    } else {
      el.modalPrimaryBtn.textContent = 'Aceptar y continuar';
    }

    el.modalLastPreview.classList.toggle('hidden', !willAutoAssign);

    const willRemoveSomething =
      (res.r1Val && state.r1.autoRemove) || (state.mode === 2 && res.r2Val && state.r2.autoRemove);
    el.modalKeepBtn.classList.toggle('hidden', !willRemoveSomething);

    el.resultModal.classList.remove('hidden');
    el.resultModal.classList.add('flex');
  }

  function closeResultModal() {
    el.resultModal.classList.add('hidden');
    el.resultModal.classList.remove('flex');
    state.pendingResult = null;
  }

  function openCompleteModal(autoEntry = null) {
    const targetAuto = autoEntry || state.results.find((r) => r.autoAssigned) || null;
    if (targetAuto) {
      el.completeAutoBox.classList.remove('hidden');
      if (targetAuto.r1Val && targetAuto.r2Val) {
        el.completeAutoText.innerHTML = `${escapeHtml(targetAuto.r1Val)} <span class="text-amber-300 mx-1">→</span> ${escapeHtml(targetAuto.r2Val)}`;
      } else {
        el.completeAutoText.textContent = targetAuto.r1Val || targetAuto.r2Val || '';
      }
      el.completeModalHeading.textContent =
        state.mode === 2 ? '🎉 ¡Última pareja asignada automáticamente!' : '🎉 ¡Última opción asignada automáticamente!';
    } else {
      el.completeAutoBox.classList.add('hidden');
      el.completeModalHeading.textContent = '🎉 ¡Sorteo completado!';
    }

    el.completeSummaryList.innerHTML = '';
    const ordered = [...state.results].reverse();
    ordered.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'flex items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-900/90 border border-slate-800/90';

      const badge = item.autoAssigned
        ? '<span class="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/35 text-amber-300 text-[10px] font-extrabold shrink-0">⚡ Auto</span>'
        : `<span class="text-[11px] font-bold text-slate-500 shrink-0">#${idx + 1}</span>`;

      const mainLine = item.r1Val && item.r2Val
        ? `<p class="text-sm font-extrabold text-white truncate">${escapeHtml(item.r1Val)}</p><p class="text-xs font-semibold text-cyan-300 truncate">→ ${escapeHtml(item.r2Val)}</p>`
        : `<p class="text-sm font-extrabold text-white truncate">${escapeHtml(item.r1Val || item.r2Val)}</p>`;

      card.innerHTML = `
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="w-3 h-3 rounded-full shrink-0" style="background-color:${item.r1Color || item.r2Color};"></span>
          <div class="min-w-0">${mainLine}</div>
        </div>
        ${badge}
      `;
      el.completeSummaryList.appendChild(card);
    });

    el.completeCopyLabel.textContent = 'Copiar para WhatsApp';
    el.completeModal.classList.remove('hidden');
    el.completeModal.classList.add('flex');
  }

  function closeCompleteModal() {
    el.completeModal.classList.add('hidden');
    el.completeModal.classList.remove('flex');
  }

  // =========================================================================
  // 5. INTERFAZ, PESTAÑAS, LISTAS Y EXPORTACIÓN DE RESULTADOS
  // =========================================================================

  function setMode(newMode) {
    if (state.isSpinning || state.isCelebrating || state.mode === newMode) return;
    AUDIO.unlock();

    if (state.r1.removed.length > 0) {
      state.r1.items.push(...state.r1.removed);
      state.r1.removed = [];
    }
    if (state.r2.removed.length > 0) {
      state.r2.items.push(...state.r2.removed);
      state.r2.removed = [];
    }
    state.results = [];
    state.lastAutoResult = null;
    state.gameFinished = false;
    state.hasConfirmedStart = false;
    state.highlight1 = -1;
    state.highlight2 = -1;

    state.mode = newMode;
    if (newMode === 1 && state.activeTab === 'r2') {
      state.activeTab = 'r1';
    }

    saveState();
    renderAllLists();
    renderResults();
    switchTab(state.activeTab);
    updateUI();
    WHEEL.drawWheel();
    AUDIO.playTick(newMode === 2 ? 'inner' : 'outer', 0.7);
  }

  function switchTab(tab) {
    if (state.mode === 1 && tab === 'r2') tab = 'r1';
    state.activeTab = tab;

    const tabs = [
      { key: 'r1', btn: el.tabBtnR1, panel: el.panelR1, activeClass: 'bg-indigo-500 text-white shadow-md' },
      { key: 'r2', btn: el.tabBtnR2, panel: el.panelR2, activeClass: 'bg-cyan-500 text-slate-950 shadow-md' },
      { key: 'results', btn: el.tabBtnResults, panel: el.panelResults, activeClass: 'bg-emerald-500 text-slate-950 shadow-md' },
    ];

    tabs.forEach((t) => {
      const isHiddenTab = t.key === 'r2' && state.mode === 1;
      if (isHiddenTab) {
        t.btn.classList.add('hidden');
        t.panel.classList.add('hidden');
        t.panel.classList.remove('flex');
        return;
      }

      t.btn.classList.remove('hidden');
      const isActive = t.key === tab;
      t.btn.className = `py-2 px-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 min-w-0 ${
        isActive ? t.activeClass : 'text-slate-400 hover:text-white'
      }`;

      if (isActive) {
        t.panel.classList.remove('hidden');
        t.panel.classList.add('flex');
      } else {
        t.panel.classList.add('hidden');
        t.panel.classList.remove('flex');
      }
    });
  }

  function syncWheelLabels() {
    const n1 = getR1Name();
    const n2 = getR2Name();

    el.badgeR1Label.textContent = n1;
    el.badgeR2Label.textContent = n2;
    el.legendR1Name.textContent = n1;
    el.legendR2Name.textContent = n2;
    el.liveR1Label.textContent = n1;
    el.liveR2Label.textContent = n2;
    el.tabLabelR1.textContent = n1;
    el.tabLabelR2.textContent = n2;
    el.spinR1OnlyBtn.textContent = `Solo ${n1}`;
    el.spinR2OnlyBtn.textContent = `Solo ${n2}`;
    if (el.groupByR1Btn) el.groupByR1Btn.textContent = n1;
    if (el.groupByR2Btn) el.groupByR2Btn.textContent = n2;
  }

  function updateLiveTickers() {
    const i1 = WHEEL.getIndexAtTop(state.angle1, state.r1.items.length);
    if (i1 !== -1 && state.r1.items[i1]) {
      el.liveR1Dot.style.backgroundColor = WHEEL.getR1Color(i1, state.r1.items.length);
      el.liveR1Value.textContent = state.r1.items[i1];
      el.liveR1Value.className = 'text-xs sm:text-sm font-bold text-white truncate';
    } else {
      el.liveR1Dot.style.backgroundColor = '#475569';
      el.liveR1Value.textContent = state.gameFinished ? 'Completado ✓' : '—';
      el.liveR1Value.className = 'text-xs sm:text-sm font-bold text-slate-500 truncate';
    }

    if (state.mode === 2) {
      const i2 = WHEEL.getIndexAtTop(state.angle2, state.r2.items.length);
      if (i2 !== -1 && state.r2.items[i2]) {
        el.liveR2Dot.style.backgroundColor = WHEEL.getR2Color(i2, state.r2.items.length);
        el.liveR2Value.textContent = state.r2.items[i2];
        el.liveR2Value.className = 'text-xs sm:text-sm font-bold text-white truncate';
      } else {
        el.liveR2Dot.style.backgroundColor = '#475569';
        el.liveR2Value.textContent = state.gameFinished ? 'Completado ✓' : '—';
        el.liveR2Value.className = 'text-xs sm:text-sm font-bold text-slate-500 truncate';
      }
    }
  }

  function updateUI() {
    const isDual = state.mode === 2;
    const c1 = state.r1.items.length;
    const c2 = state.r2.items.length;
    const finished = state.gameFinished;
    const autoReady = isAutoAssignReady();
    const finalSingleDual = isFinalSingleSpinDual();

    syncWheelLabels();

    const activeModeCls =
      'px-2.5 sm:px-3.5 py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-sm font-extrabold transition flex items-center gap-1 sm:gap-1.5 bg-gradient-to-r from-indigo-500 to-cyan-500 text-slate-950 shadow-md';
    const idleModeCls =
      'px-2.5 sm:px-3.5 py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-sm font-bold transition flex items-center gap-1 sm:gap-1.5 text-slate-400 hover:text-white';

    el.mode1Btn.setAttribute('aria-selected', String(!isDual));
    el.mode2Btn.setAttribute('aria-selected', String(isDual));
    el.mode1Btn.className = !isDual ? activeModeCls : idleModeCls;
    el.mode2Btn.className = isDual ? activeModeCls : idleModeCls;

    el.badgeR2Wrap.classList.toggle('hidden', !isDual);
    el.dualLegend.classList.toggle('hidden', !isDual);
    el.dualLegend.classList.toggle('flex', isDual);
    el.liveR2Card.classList.toggle('hidden', !isDual);
    el.liveTickersGrid.className = isDual
      ? 'mt-2 mb-4 w-full max-w-lg grid grid-cols-2 gap-2.5'
      : 'mt-2 mb-4 w-full max-w-lg grid grid-cols-1 gap-2.5';
    el.dualSpinControls.classList.toggle('hidden', !isDual);
    el.panelTabsGrid.className = isDual
      ? 'grid grid-cols-3 gap-1.5 bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800/90 mb-5'
      : 'grid grid-cols-2 gap-1.5 bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800/90 mb-5';

    const showSingleReset = !isDual && (state.results.length > 0 || state.r1.removed.length > 0);
    el.newGameSingleBtn.classList.toggle('hidden', !showSingleReset);
    el.finishedBanner.classList.toggle('hidden', !finished);

    el.badgeR1Count.textContent = c1;
    el.badgeR2Count.textContent = c2;
    el.tabBadgeR1.textContent = c1;
    el.tabBadgeR2.textContent = c2;
    el.tabBadgeResults.textContent = state.results.length;

    if (finished) {
      el.resultsStatusPill.textContent = 'Terminado ✓';
      el.resultsStatusPill.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300';
    } else if (state.results.length > 0) {
      el.resultsStatusPill.textContent = 'En curso';
      el.resultsStatusPill.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300';
    } else {
      el.resultsStatusPill.textContent = 'Sin iniciar';
      el.resultsStatusPill.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400';
    }

    const canSpinMain = finished
      ? true
      : autoReady || finalSingleDual
      ? true
      : isDual
      ? c1 >= 2 && c2 >= 2
      : c1 >= 2;

    el.centerSpinBtn.disabled = state.isSpinning || state.isCelebrating || !canSpinMain;
    el.mainSpinBtn.disabled = state.isSpinning || state.isCelebrating || !canSpinMain;
    el.spinR1OnlyBtn.disabled = state.isSpinning || state.isCelebrating || finished || c1 < 2;
    el.spinR2OnlyBtn.disabled = state.isSpinning || state.isCelebrating || finished || c2 < 2;
    el.newGameDualBtn.disabled = state.isSpinning || state.isCelebrating;

    if (state.isSpinning) {
      el.statusDot.className = 'inline-block w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping';
      el.statusText.textContent = 'Girando...';
      el.mainSpinIcon.textContent = '🎡';
      el.mainSpinText.textContent = 'Girando...';
      el.centerSpinLabel.textContent = '...';
      el.wheelGlow.classList.add('wheel-spinning-glow');
    } else if (state.isCelebrating) {
      el.statusDot.className = 'inline-block w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping';
      el.statusText.textContent = '¡Tenemos ganador!';
      el.mainSpinIcon.textContent = '✨';
      el.mainSpinText.textContent = '¡Ganador seleccionado!';
      el.centerSpinLabel.textContent = '★';
      el.wheelGlow.classList.add('wheel-spinning-glow');
    } else if (finished) {
      el.statusDot.className = 'inline-block w-2.5 h-2.5 rounded-full bg-emerald-400';
      el.statusText.textContent = '¡Sorteo terminado! ✓';
      el.mainSpinIcon.textContent = '🏆';
      el.mainSpinText.textContent = 'Ver Resumen del Sorteo';
      el.centerSpinLabel.textContent = 'VER';
      el.wheelGlow.classList.remove('wheel-spinning-glow');
    } else if (autoReady) {
      el.statusDot.className = 'inline-block w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse';
      el.statusText.textContent = isDual
        ? '¡Queda 1 pareja! Lista para asignar directo'
        : '¡Queda 1 opción! Lista para asignar directo';
      el.mainSpinIcon.textContent = '⚡';
      el.mainSpinText.textContent = isDual ? 'Asignar Última Pareja' : 'Asignar Última Opción';
      el.centerSpinLabel.textContent = 'ASIGNAR';
      el.wheelGlow.classList.remove('wheel-spinning-glow');
    } else if (finalSingleDual) {
      el.statusDot.className = 'inline-block w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse';
      el.statusText.textContent = 'Último turno · Girar para asignar';
      el.mainSpinIcon.textContent = '🎡';
      el.mainSpinText.textContent = 'Girar Último Turno (Espacio)';
      el.centerSpinLabel.textContent = 'GIRAR';
      el.wheelGlow.classList.remove('wheel-spinning-glow');
    } else if (!canSpinMain) {
      el.statusDot.className = 'inline-block w-2.5 h-2.5 rounded-full bg-slate-500';
      if (!isDual) {
        el.statusText.textContent =
          c1 === 1 ? 'Agrega al menos 2 opciones (tienes 1)' : 'Agrega al menos 2 opciones para comenzar';
      } else {
        el.statusText.textContent =
          c1 < 2 && c2 < 2
            ? 'Agrega al menos 2 opciones en ambas ruletas'
            : c1 < 2
            ? `Agrega al menos 2 opciones en "${getR1Name()}"`
            : `Agrega al menos 2 opciones en "${getR2Name()}"`;
      }
      el.mainSpinIcon.textContent = '➕';
      el.mainSpinText.textContent = 'Agrega al menos 2 opciones para girar';
      el.centerSpinLabel.textContent = c1 === 0 && (!isDual || c2 === 0) ? 'VACÍA' : 'MÍN. 2';
      el.wheelGlow.classList.remove('wheel-spinning-glow');
    } else {
      el.statusDot.className = 'inline-block w-2.5 h-2.5 rounded-full bg-emerald-400';
      el.statusText.textContent = 'Lista para girar';
      el.mainSpinIcon.textContent = '🎡';
      el.mainSpinText.textContent = isDual ? 'Girar Ambas Ruletas (Espacio)' : 'Girar Ruleta (Espacio)';
      el.centerSpinLabel.textContent = 'GIRAR';
      el.wheelGlow.classList.remove('wheel-spinning-glow');
    }

    updateLiveTickers();
  }

  function updateSoundUI() {
    const active = state.soundEnabled && state.volume > 0;
    el.soundToggleBtn.setAttribute('aria-pressed', String(active));

    if (active) {
      el.soundToggleBtn.className =
        'flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-bold transition active:scale-95 shrink-0';
      el.soundIconOn.classList.remove('hidden');
      el.soundIconOff.classList.add('hidden');
      el.soundLabel.textContent = 'Sonido: ON';
      if (el.mobileAudioIcon) el.mobileAudioIcon.textContent = '🔊';
    } else {
      el.soundToggleBtn.className =
        'flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-bold transition active:scale-95 shrink-0';
      el.soundIconOn.classList.add('hidden');
      el.soundIconOff.classList.remove('hidden');
      el.soundLabel.textContent = 'Silenciado';
      if (el.mobileAudioIcon) el.mobileAudioIcon.textContent = '🔇';
    }

    const pct = Math.round(state.volume * 100);
    el.volumeSlider.value = pct;
    el.volumeValue.textContent = `${pct}%`;
    el.soundThemeSelect.value = state.soundTheme;

    AUDIO.configure({
      enabled: state.soundEnabled,
      volume: state.volume,
      theme: state.soundTheme,
    });
  }

  function renderWheelList(wheelKey) {
    const isR1 = wheelKey === 'r1';
    const items = state[wheelKey].items;
    const removed = state[wheelKey].removed;
    const listEl = isR1 ? el.r1ItemsList : el.r2ItemsList;
    const emptyEl = isR1 ? el.r1EmptyState : el.r2EmptyState;
    const restoreBtn = isR1 ? el.r1RestoreBtn : el.r2RestoreBtn;
    const removedCountEl = isR1 ? el.r1RemovedCount : el.r2RemovedCount;
    const colorFn = isR1 ? WHEEL.getR1Color : WHEEL.getR2Color;

    listEl.innerHTML = '';

    if (removed.length > 0) {
      restoreBtn.classList.remove('hidden');
      removedCountEl.textContent = removed.length;
    } else {
      restoreBtn.classList.add('hidden');
    }

    if (items.length === 0) {
      emptyEl.classList.remove('hidden');
    } else {
      emptyEl.classList.add('hidden');
      const frag = document.createDocumentFragment();
      items.forEach((item, idx) => {
        const color = colorFn(idx, items.length);
        const row = document.createElement('div');
        row.className =
          'flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900/75 hover:bg-slate-800/90 border border-slate-800/80 transition';
        row.innerHTML = `
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-3 h-3 rounded-full shrink-0" style="background-color:${color};"></span>
            <span class="text-sm font-medium text-slate-200 truncate">${escapeHtml(item)}</span>
          </div>
          <button
            type="button"
            data-del-item="${idx}"
            class="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/15 transition shrink-0"
            aria-label="Eliminar ${escapeHtml(item)}"
          >
            <svg class="w-4 h-4 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        `;
        frag.appendChild(row);
      });
      listEl.appendChild(frag);
    }
  }

  function renderAllLists() {
    renderWheelList('r1');
    renderWheelList('r2');
    updateUI();
    WHEEL.kickIdlePhysics();
  }

  function renderResults() {
    const total = state.results.length;
    el.tabBadgeResults.textContent = total;
    el.resultsList.innerHTML = '';
    el.groupedResultsCards.innerHTML = '';

    el.copyResultsBtn.disabled = total === 0;
    if (el.exportExcelBtn) el.exportExcelBtn.disabled = total === 0;

    if (total === 0) {
      el.resultsEmpty.classList.remove('hidden');
      el.clearResultsBtn.classList.add('hidden');
      el.groupedResultsSection.classList.add('hidden');
      el.resultsListHeading.classList.add('hidden');
      return;
    }

    el.resultsEmpty.classList.add('hidden');
    el.clearResultsBtn.classList.remove('hidden');
    el.resultsListHeading.classList.remove('hidden');

    const grouped = state.mode === 2 ? STORAGE.buildGroupedResults(state.results, state.groupBy) : [];
    if (grouped.length > 0) {
      el.groupedResultsSection.classList.remove('hidden');
      const byR2 = state.groupBy === 'r2';

      el.groupByR1Btn.className = !byR2
        ? 'px-2.5 py-1 rounded-lg bg-indigo-500 text-white transition max-w-[110px] truncate'
        : 'px-2.5 py-1 rounded-lg text-slate-400 hover:text-white transition max-w-[110px] truncate';
      el.groupByR2Btn.className = byR2
        ? 'px-2.5 py-1 rounded-lg bg-cyan-500 text-slate-950 font-extrabold transition max-w-[110px] truncate'
        : 'px-2.5 py-1 rounded-lg text-slate-400 hover:text-white transition max-w-[110px] truncate';

      const badgeTheme = byR2
        ? 'bg-indigo-500/15 border-indigo-500/25 text-indigo-200'
        : 'bg-cyan-500/15 border-cyan-500/25 text-cyan-200';
      const countTheme = byR2
        ? 'bg-cyan-500/20 text-cyan-200'
        : 'bg-indigo-500/20 text-indigo-200';

      const gFrag = document.createDocumentFragment();
      grouped.forEach((g) => {
        const card = document.createElement('div');
        card.className = 'p-3 rounded-2xl bg-slate-900/85 border border-slate-800/90 space-y-1.5';
        const badges = g.values
          .map(
            (v) =>
              `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-semibold ${badgeTheme}">${escapeHtml(
                v.val
              )}${v.auto ? '<span class="text-amber-300 font-extrabold">⚡</span>' : ''}</span>`
          )
          .join(' ');
        card.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color:${g.color};"></span>
              <span class="text-xs sm:text-sm font-bold text-white truncate">${escapeHtml(g.key)}</span>
            </div>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${countTheme}">${g.values.length}</span>
          </div>
          <div class="flex flex-wrap gap-1.5 pt-0.5">${badges}</div>
        `;
        gFrag.appendChild(card);
      });
      el.groupedResultsCards.appendChild(gFrag);
    } else {
      el.groupedResultsSection.classList.add('hidden');
    }

    const frag = document.createDocumentFragment();
    state.results.forEach((entry, idx) => {
      const num = total - idx;
      const row = document.createElement('div');
      row.className = 'flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900/65 border border-slate-800/75';

      let textHtml = '';
      if (entry.r1Val && entry.r2Val) {
        textHtml = `<span class="font-bold text-indigo-200">${escapeHtml(entry.r1Val)}</span> <span class="text-slate-500">→</span> <span class="font-semibold text-cyan-200">${escapeHtml(entry.r2Val)}</span>`;
      } else if (entry.r1Val) {
        textHtml = `<span class="font-bold text-indigo-200">${escapeHtml(entry.r1Val)}</span>`;
      } else {
        textHtml = `<span class="font-semibold text-cyan-200">${escapeHtml(entry.r2Val)}</span>`;
      }

      const autoPill = entry.autoAssigned
        ? '<span class="ml-1.5 px-1.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/35 text-amber-300 text-[9px] font-extrabold shrink-0">⚡ Auto</span>'
        : '';

      row.innerHTML = `
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5 text-xs sm:text-[13px] truncate">
            <span class="text-[10px] font-bold text-slate-500 shrink-0">#${num}</span>
            <span class="truncate">${textHtml}</span>
            ${autoPill}
          </div>
          <p class="text-[10px] text-slate-500 pl-5">${escapeHtml(entry.time)}</p>
        </div>
        <button
          type="button"
          data-del-result="${entry.id}"
          class="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/15 transition shrink-0"
          title="Eliminar este resultado"
          aria-label="Eliminar resultado"
        >
          <svg class="w-3.5 h-3.5 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      `;
      frag.appendChild(row);
    });
    el.resultsList.appendChild(frag);
  }

  async function copyResultsWhatsApp(labelEl = null) {
    if (state.results.length === 0) return;
    const formatted = STORAGE.formatWhatsAppText(state);
    const ok = await STORAGE.copyTextReliable(formatted);
    if (ok) {
      AUDIO.playAdd();
      showToast('¡Resultados copiados para WhatsApp!');
      if (labelEl) {
        const prev = labelEl.textContent;
        labelEl.textContent = '¡Copiado! ✓';
        setTimeout(() => {
          labelEl.textContent = prev;
        }, 2200);
      }
    } else {
      showToast('No se pudo copiar automáticamente.');
    }
  }

  function exportResultsExcel() {
    if (state.results.length === 0) {
      showToast('Aún no hay resultados para exportar.');
      return;
    }
    const res = STORAGE.exportResultsExcel(state, getR1Name(), getR2Name());
    if (!res.ok) return;
    AUDIO.playAdd();
    if (res.format === 'xlsx') {
      showToast(`Excel "${res.filename}" descargado.`);
    } else {
      showToast('Descargado como CSV (compatible con Excel).');
    }
  }

  // =========================================================================
  // 6. EDICIÓN DE LISTAS Y GESTIÓN DE RESULTADOS
  // =========================================================================

  function isBusy() {
    return state.isSpinning || state.isCelebrating;
  }

  function isAnyModalOpen() {
    return [el.resultModal, el.completeModal, el.presetsModal, el.preSpinModal].some(
      (m) => m && !m.classList.contains('hidden')
    );
  }

  function afterListChange() {
    state.highlight1 = -1;
    state.highlight2 = -1;
    checkIfGameFinished();
    saveState();
    renderAllLists();
    WHEEL.drawWheel();
  }

  function blockIfBusy() {
    if (isBusy()) {
      showToast('Espera a que termine el giro.');
      return true;
    }
    return false;
  }

  function addItems(wheelKey, values, replace = false) {
    if (blockIfBusy()) return 0;
    const wheel = state[wheelKey];
    if (replace) {
      wheel.items = [];
      wheel.removed = [];
    }
    let added = 0;
    for (const v of values) {
      if (wheel.items.length + wheel.removed.length >= MAX_ITEMS) {
        showToast(`Máximo ${MAX_ITEMS} opciones por ruleta.`);
        break;
      }
      wheel.items.push(v);
      added++;
    }
    if (added > 0 || replace) {
      AUDIO.playAdd();
      afterListChange();
    }
    return added;
  }

  function removeItemAt(wheelKey, idx) {
    if (blockIfBusy()) return;
    const wheel = state[wheelKey];
    if (idx < 0 || idx >= wheel.items.length) return;
    const [val] = wheel.items.splice(idx, 1);
    AUDIO.playRemove();
    afterListChange();
    showToast(`"${val}" eliminada.`, {
      actionLabel: 'Deshacer',
      onAction: () => {
        if (isBusy()) return;
        wheel.items.splice(Math.min(idx, wheel.items.length), 0, val);
        afterListChange();
      },
    });
  }

  function shuffleWheel(wheelKey) {
    if (blockIfBusy()) return;
    const arr = state[wheelKey].items;
    if (arr.length < 2) return;
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(WHEEL.secureRandom() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    AUDIO.playShuffle();
    afterListChange();
  }

  function sortWheel(wheelKey) {
    if (blockIfBusy()) return;
    const arr = state[wheelKey].items;
    if (arr.length < 2) return;
    arr.sort((a, b) => a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' }));
    AUDIO.playShuffle();
    afterListChange();
  }

  function clearWheel(wheelKey) {
    if (blockIfBusy()) return;
    const wheel = state[wheelKey];
    if (wheel.items.length === 0 && wheel.removed.length === 0) return;
    const backupItems = [...wheel.items];
    const backupRemoved = [...wheel.removed];
    wheel.items = [];
    wheel.removed = [];
    AUDIO.playRemove();
    afterListChange();
    showToast('Lista limpiada.', {
      actionLabel: 'Deshacer',
      duration: 5000,
      onAction: () => {
        if (isBusy()) return;
        wheel.items = backupItems;
        wheel.removed = backupRemoved;
        afterListChange();
      },
    });
  }

  function restoreRemoved(wheelKey) {
    if (blockIfBusy()) return;
    const wheel = state[wheelKey];
    if (wheel.removed.length === 0) return;
    wheel.items.push(...wheel.removed);
    wheel.removed = [];
    AUDIO.playShuffle();
    afterListChange();
    showToast('Opciones restauradas.');
  }

  function generateItems(wheelKey, replace) {
    const prefixEl = wheelKey === 'r1' ? el.r1GenPrefix : el.r2GenPrefix;
    const countEl = wheelKey === 'r1' ? el.r1GenCount : el.r2GenCount;
    const prefix = (prefixEl.value || '').trim();
    let count = parseInt(countEl.value, 10);
    if (!Number.isFinite(count) || count < 1) count = 1;
    if (count > 40) count = 40;
    countEl.value = count;

    const start = replace ? 1 : state[wheelKey].items.length + state[wheelKey].removed.length + 1;
    const values = [];
    for (let i = 0; i < count; i++) {
      values.push((prefix ? `${prefix} ${start + i}` : String(start + i)).slice(0, 44));
    }
    const added = addItems(wheelKey, values, replace);
    if (added > 0) showToast(replace ? `Lista generada (${added}).` : `${added} opciones añadidas.`);
  }

  function bindWheelPanel(wheelKey) {
    const p = wheelKey;
    const nameInput = el[`${p}NameInput`];
    const addForm = el[`${p}AddForm`];
    const itemInput = el[`${p}ItemInput`];
    const bulkToggle = el[`${p}BulkToggle`];
    const bulkBox = el[`${p}BulkBox`];
    const bulkTextarea = el[`${p}BulkTextarea`];

    nameInput.addEventListener('input', () => {
      state[p].name = nameInput.value;
      syncWheelLabels();
      WHEEL.drawWheel();
      saveState();
    });
    nameInput.addEventListener('blur', () => {
      if (!nameInput.value.trim()) {
        nameInput.value = p === 'r1' ? 'Ruleta 1' : 'Ruleta 2';
        state[p].name = nameInput.value;
        syncWheelLabels();
        WHEEL.drawWheel();
        saveState();
      }
    });

    addForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = itemInput.value.trim().slice(0, 44);
      if (!val) return;
      if (addItems(p, [val]) > 0) itemInput.value = '';
      itemInput.focus();
    });

    bulkToggle.addEventListener('click', () => {
      const show = bulkBox.classList.contains('hidden');
      bulkBox.classList.toggle('hidden', !show);
      if (show) bulkTextarea.focus();
    });

    el[`${p}BulkAppend`].addEventListener('click', () => {
      const values = parseBulkText(bulkTextarea.value);
      if (values.length === 0) return showToast('No hay opciones para añadir.');
      const added = addItems(p, values);
      if (added > 0) {
        bulkTextarea.value = '';
        bulkBox.classList.add('hidden');
        showToast(`${added} opciones añadidas.`);
      }
    });

    el[`${p}BulkReplace`].addEventListener('click', () => {
      const values = parseBulkText(bulkTextarea.value);
      if (values.length === 0) return showToast('No hay opciones para reemplazar.');
      const added = addItems(p, values, true);
      bulkTextarea.value = '';
      bulkBox.classList.add('hidden');
      showToast(`Lista reemplazada (${added}).`);
    });

    el[`${p}GenReplace`].addEventListener('click', () => generateItems(p, true));
    el[`${p}GenAppend`].addEventListener('click', () => generateItems(p, false));

    el[`${p}AutoRemove`].addEventListener('change', (e) => {
      state[p].autoRemove = e.target.checked;
      saveState();
      WHEEL.drawWheel();
      updateUI();
    });

    el[`${p}RestoreBtn`].addEventListener('click', () => restoreRemoved(p));
    el[`${p}ShuffleBtn`].addEventListener('click', () => shuffleWheel(p));
    el[`${p}SortBtn`].addEventListener('click', () => sortWheel(p));
    el[`${p}ClearBtn`].addEventListener('click', () => clearWheel(p));

    el[`${p}ItemsList`].addEventListener('click', (e) => {
      const btn = e.target.closest('[data-del-item]');
      if (!btn) return;
      removeItemAt(p, parseInt(btn.getAttribute('data-del-item'), 10));
    });
  }

  function returnValueToWheel(wheel, val) {
    if (!val) return;
    const i = wheel.removed.indexOf(val);
    if (i !== -1) {
      wheel.removed.splice(i, 1);
      wheel.items.push(val);
    }
  }

  function deleteResult(id) {
    if (blockIfBusy()) return;
    const idx = state.results.findIndex((r) => String(r.id) === String(id));
    if (idx === -1) return;
    const [entry] = state.results.splice(idx, 1);
    returnValueToWheel(state.r1, entry.r1Val);
    if (state.mode === 2) returnValueToWheel(state.r2, entry.r2Val);
    if (state.lastAutoResult && state.lastAutoResult.id === entry.id) state.lastAutoResult = null;
    if (state.results.length === 0) state.hasConfirmedStart = false;
    AUDIO.playRemove();
    afterListChange();
    renderResults();
    updateUI();
    showToast('Resultado eliminado (la opción volvió a la ruleta).');
  }

  function clearResultsOnly() {
    if (blockIfBusy()) return;
    if (state.results.length === 0) return;
    state.results = [];
    state.lastAutoResult = null;
    state.gameFinished = false;
    state.hasConfirmedStart = false;
    AUDIO.playRemove();
    saveState();
    renderResults();
    WHEEL.drawWheel();
    updateUI();
    showToast('Resultados limpiados (las opciones retiradas siguen fuera).');
  }

  // =========================================================================
  // 7. EVENTOS Y ATAJOS DE TECLADO
  // =========================================================================

  function bindEvents() {
    // Título editable (solo texto plano, sin HTML pegado)
    el.appTitle.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        el.appTitle.blur();
      }
    });
    el.appTitle.addEventListener('paste', (e) => {
      e.preventDefault();
      const plain = (e.clipboardData || window.clipboardData)
        .getData('text/plain')
        .replace(/[\r\n]+/g, ' ')
        .trim()
        .slice(0, 48);
      if (plain) {
        el.appTitle.textContent = plain;
        state.appTitle = plain;
        saveState();
      }
    });
    el.appTitle.addEventListener('input', () => {
      const txt = (el.appTitle.textContent || '').trim().slice(0, 48);
      if (txt) {
        state.appTitle = txt;
        saveState();
      }
    });
    el.appTitle.addEventListener('blur', () => {
      const txt = (el.appTitle.textContent || '').trim().slice(0, 48);
      state.appTitle = txt || 'Ruleta Universal';
      el.appTitle.textContent = state.appTitle;
      saveState();
    });

    // Modo 1 / 2 ruletas
    el.mode1Btn.addEventListener('click', () => setMode(1));
    el.mode2Btn.addEventListener('click', () => setMode(2));

    // Audio
    el.mobileAudioToggleBtn.addEventListener('click', () => {
      const show = el.audioControlsBar.classList.contains('hidden');
      el.audioControlsBar.classList.toggle('hidden', !show);
      el.audioControlsBar.classList.toggle('flex', show);
      el.mobileAudioToggleBtn.setAttribute('aria-expanded', String(show));
      el.mobileAudioChevron.style.transform = show ? 'rotate(180deg)' : '';
    });

    el.soundToggleBtn.addEventListener('click', () => {
      AUDIO.unlock();
      const active = state.soundEnabled && state.volume > 0;
      state.soundEnabled = !active;
      if (state.soundEnabled && state.volume <= 0.01) state.volume = 0.8;
      updateSoundUI();
      saveState();
      if (state.soundEnabled) AUDIO.playTick('outer', 0.6);
    });

    el.volumeSlider.addEventListener('input', () => {
      state.volume = Math.max(0, Math.min(1, Number(el.volumeSlider.value) / 100));
      if (state.volume > 0) state.soundEnabled = true;
      updateSoundUI();
      saveState();
    });
    el.volumeSlider.addEventListener('change', () => AUDIO.playTick('outer', 0.6));

    el.soundThemeSelect.addEventListener('change', () => {
      if (AUDIO.VALID_SOUND_THEMES.includes(el.soundThemeSelect.value)) {
        state.soundTheme = el.soundThemeSelect.value;
        updateSoundUI();
        saveState();
        AUDIO.playTestPreview(({ enabled, volume }) => {
          state.soundEnabled = enabled;
          state.volume = volume;
          saveState();
          updateSoundUI();
        });
      }
    });

    el.testSoundBtn.addEventListener('click', () => {
      AUDIO.playTestPreview(({ enabled, volume }) => {
        state.soundEnabled = enabled;
        state.volume = volume;
        saveState();
        updateSoundUI();
      });
    });

    // Giro
    el.canvas.addEventListener('click', () => {
      if (!isAnyModalOpen()) startSpin('both');
    });
    el.centerSpinBtn.addEventListener('click', () => startSpin('both'));
    el.mainSpinBtn.addEventListener('click', () => startSpin('both'));
    el.spinR1OnlyBtn.addEventListener('click', () => startSpin('r1'));
    el.spinR2OnlyBtn.addEventListener('click', () => startSpin('r2'));
    el.newGameDualBtn.addEventListener('click', () => startNewGame());
    el.newGameSingleBtn.addEventListener('click', () => startNewGame());
    el.bannerNewGameBtn.addEventListener('click', () => startNewGame());

    // Pestañas
    el.tabBtnR1.addEventListener('click', () => switchTab('r1'));
    el.tabBtnR2.addEventListener('click', () => switchTab('r2'));
    el.tabBtnResults.addEventListener('click', () => switchTab('results'));

    // Paneles de cada ruleta
    bindWheelPanel('r1');
    bindWheelPanel('r2');

    // Resultados
    el.copyResultsBtn.addEventListener('click', () => copyResultsWhatsApp(el.copyResultsLabel));
    el.exportExcelBtn.addEventListener('click', () => exportResultsExcel());
    el.resultsNewGameBtn.addEventListener('click', () => startNewGame());
    el.clearResultsBtn.addEventListener('click', () => clearResultsOnly());
    el.groupByR1Btn.addEventListener('click', () => {
      state.groupBy = 'r1';
      saveState();
      renderResults();
    });
    el.groupByR2Btn.addEventListener('click', () => {
      state.groupBy = 'r2';
      saveState();
      renderResults();
    });
    el.resultsList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-del-result]');
      if (btn) deleteResult(btn.getAttribute('data-del-result'));
    });

    // Modal de resultado
    el.modalPrimaryBtn.addEventListener('click', () => resolvePendingResult(true));
    el.modalKeepBtn.addEventListener('click', () => resolvePendingResult(false));
    el.modalCloseX.addEventListener('click', () => resolvePendingResult(true));

    // Modal de sorteo completo
    el.completeCloseX.addEventListener('click', () => closeCompleteModal());
    el.completeCopyBtn.addEventListener('click', () => copyResultsWhatsApp(el.completeCopyLabel));
    el.completeExcelBtn.addEventListener('click', () => exportResultsExcel());
    el.completeNewGameBtn.addEventListener('click', () => startNewGame());
    el.completeModal.addEventListener('click', (e) => {
      if (e.target === el.completeModal) closeCompleteModal();
    });

    // Modal de ruletas guardadas
    el.openPresetsBtn.addEventListener('click', () => openPresetsModal());
    el.presetsCloseX.addEventListener('click', () => closePresetsModal());
    el.presetsModal.addEventListener('click', (e) => {
      if (e.target === el.presetsModal) closePresetsModal();
    });
    el.savePresetForm.addEventListener('submit', (e) => {
      e.preventDefault();
      saveCurrentAsPreset(el.presetNameInput.value);
    });
    el.presetsList.addEventListener('click', (e) => {
      const loadBtn = e.target.closest('[data-load-preset]');
      if (loadBtn) {
        if (isBusy()) return;
        const p = state.presets.find((x) => x.id === loadBtn.getAttribute('data-load-preset'));
        if (p) {
          applyConfigSnapshot(p, `"${p.presetName}" cargada ✓`);
          closePresetsModal();
        }
        return;
      }
      const delBtn = e.target.closest('[data-del-preset]');
      if (delBtn) deletePreset(delBtn.getAttribute('data-del-preset'));
    });
    el.exportJsonBtn.addEventListener('click', () => exportCurrentToJSON());
    el.importJsonBtn.addEventListener('click', () => el.importJsonFile.click());
    el.importJsonFile.addEventListener('change', () => {
      const file = el.importJsonFile.files && el.importJsonFile.files[0];
      if (file) importFromJSONFile(file);
      el.importJsonFile.value = '';
    });

    // Modal de verificación antes del primer giro
    el.preSpinR1Toggle.addEventListener('change', () => {
      state.r1.autoRemove = el.preSpinR1Toggle.checked;
      el.r1AutoRemove.checked = state.r1.autoRemove;
      saveState();
      syncPreSpinModalUI();
    });
    el.preSpinR2Toggle.addEventListener('change', () => {
      state.r2.autoRemove = el.preSpinR2Toggle.checked;
      el.r2AutoRemove.checked = state.r2.autoRemove;
      saveState();
      syncPreSpinModalUI();
    });
    el.preSpinConfirmBtn.addEventListener('click', () => {
      closePreSpinModal();
      state.hasConfirmedStart = true;
      updateUI();
      startSpin(state.pendingSpinTarget || 'both', true);
    });
    el.preSpinCancelBtn.addEventListener('click', () => closePreSpinModal());
    el.preSpinCloseX.addEventListener('click', () => closePreSpinModal());

    // Teclado: Espacio para girar, Escape para cerrar modales
    document.addEventListener('keydown', (e) => {
      const t = e.target;
      const typing =
        t &&
        (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);

      if (e.key === 'Escape') {
        if (!el.resultModal.classList.contains('hidden')) resolvePendingResult(true);
        else if (!el.preSpinModal.classList.contains('hidden')) closePreSpinModal();
        else if (!el.presetsModal.classList.contains('hidden')) closePresetsModal();
        else if (!el.completeModal.classList.contains('hidden')) closeCompleteModal();
        return;
      }

      if ((e.code === 'Space' || e.key === ' ') && !typing) {
        if (t && t.tagName === 'BUTTON') return;
        e.preventDefault();
        if (!el.preSpinModal.classList.contains('hidden')) {
          el.preSpinConfirmBtn.click();
          return;
        }
        if (isAnyModalOpen()) return;
        startSpin('both');
      }
    });
  }

  // =========================================================================
  // 8. INICIALIZACIÓN
  // =========================================================================

  function init() {
    STORAGE.loadStateInto(state, AUDIO.VALID_SOUND_THEMES);

    WHEEL.init({
      state,
      canvas: el.canvas,
      canvasWrapper: el.canvasWrapper,
      pointer: el.pointer,
      pointerWrap: el.pointerWrap,
      stage: el.wheelStage,
      confettiCanvas: el.confettiCanvas,
      getR1Name,
      getR2Name,
      isAutoAssignReady,
      isFinalSingleSpinDual,
    });

    bindEvents();

    el.appTitle.textContent = state.appTitle;
    el.r1NameInput.value = getR1Name();
    el.r2NameInput.value = getR2Name();
    el.r1AutoRemove.checked = state.r1.autoRemove;
    el.r2AutoRemove.checked = state.r2.autoRemove;

    state.lastAutoResult = state.results.find((r) => r && r.autoAssigned) || null;
    state.hasConfirmedStart = state.results.length > 0;
    checkIfGameFinished();

    updateSoundUI();
    renderAllLists();
    renderResults();
    updatePresetsBadge();
    switchTab('r1');
    WHEEL.resizeCanvas();
    updateUI();
    WHEEL.applyOuterPointerTransform();
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
