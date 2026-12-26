/**
 * =========================================================================
 * PROYECTMAPG v1.2 · LÓGICA PRINCIPAL (HUB CENTRAL ROBDEV × G)
 * =========================================================================
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'proyectmapg_robdev_v1';
  const DATA = window.PMG_DATA;
  const UIAudio = window.PMG_AUDIO;

  const {
    STATUS_ORDER,
    STATUS_META,
    PRIORITY_META,
    DEFAULT_HUB_TITLE,
    DEFAULT_PROJECTS,
  } = DATA;

  const state = {
    hubTitle: DEFAULT_HUB_TITLE,
    projects: [],
    view: 'kanban',
    search: '',
    category: 'all',
    priority: 'all',
    portfolioMode: false,
    soundEnabled: true,
    activeDetailId: null,
    draggedId: null,
    storageMode: 'local',
    hasUnsavedChanges: false,
    confirmDeleteArmed: false,
    confirmResetArmed: false,
  };

  const el = {
    toastContainer: document.getElementById('toast-container'),
    hubTitle: document.getElementById('hub-title'),
    btnNewProject: document.getElementById('btn-new-project'),
    btnSaveChanges: document.getElementById('btn-save-changes'),
    btnSaveLabel: document.getElementById('btn-save-label'),
    unsavedDot: document.getElementById('unsaved-dot'),
    btnPortfolioMode: document.getElementById('btn-portfolio-mode'),
    portfolioIcon: document.getElementById('portfolio-icon'),
    portfolioLabel: document.getElementById('portfolio-label'),
    portfolioBanner: document.getElementById('portfolio-banner'),
    btnExitPortfolio: document.getElementById('btn-exit-portfolio'),
    btnOpenData: document.getElementById('btn-open-data'),
    btnAuth: document.getElementById('rdev-auth-btn'),
    portfolioBannerText: document.getElementById('portfolio-banner-text'),
    btnSoundToggle: document.getElementById('btn-sound-toggle'),

    statPublished: document.getElementById('stat-published'),
    statProgress: document.getElementById('stat-progress'),
    statPending: document.getElementById('stat-pending'),
    statIdeas: document.getElementById('stat-ideas'),
    statGlobalPct: document.getElementById('stat-global-pct'),
    statGlobalBar: document.getElementById('stat-global-bar'),

    viewKanbanBtn: document.getElementById('view-kanban-btn'),
    viewRoadmapBtn: document.getElementById('view-roadmap-btn'),
    viewGridBtn: document.getElementById('view-grid-btn'),
    searchInput: document.getElementById('search-input'),
    filterCategory: document.getElementById('filter-category'),
    filterPriority: document.getElementById('filter-priority'),
    viewKanban: document.getElementById('view-kanban'),
    viewRoadmap: document.getElementById('view-roadmap'),
    viewGrid: document.getElementById('view-grid'),
    emptyFilterState: document.getElementById('empty-filter-state'),
    btnClearFilters: document.getElementById('btn-clear-filters'),

    detailModal: document.getElementById('detail-modal'),
    detailCloseX: document.getElementById('detail-close-x'),
    detailAccentBar: document.getElementById('detail-accent-bar'),
    detailEmoji: document.getElementById('detail-emoji'),
    detailStatusBadge: document.getElementById('detail-status-badge'),
    detailVersionBadge: document.getElementById('detail-version-badge'),
    detailDateBadge: document.getElementById('detail-date-badge'),
    detailTitle: document.getElementById('detail-title'),
    detailDesc: document.getElementById('detail-desc'),
    detailTags: document.getElementById('detail-tags'),
    detailUrlWrap: document.getElementById('detail-url-wrap'),
    detailUrlLink: document.getElementById('detail-url-link'),
    detailProgressPct: document.getElementById('detail-progress-pct'),
    detailProgressBar: document.getElementById('detail-progress-bar'),
    detailQuickStatus: document.getElementById('detail-quick-status'),
    detailTasksCount: document.getElementById('detail-tasks-count'),
    detailTasksList: document.getElementById('detail-tasks-list'),
    detailAddTaskForm: document.getElementById('detail-add-task-form'),
    detailNewTaskInput: document.getElementById('detail-new-task-input'),
    detailDeleteBtn: document.getElementById('detail-delete-btn'),
    detailEditBtn: document.getElementById('detail-edit-btn'),

    editorModal: document.getElementById('editor-modal'),
    editorCloseX: document.getElementById('editor-close-x'),
    editorHeading: document.getElementById('editor-heading'),
    projectForm: document.getElementById('project-form'),
    formId: document.getElementById('form-id'),
    formEmoji: document.getElementById('form-emoji'),
    btnOpenIconPicker: document.getElementById('btn-open-icon-picker'),
    formIconPreview: document.getElementById('form-icon-preview'),
    iconPickerModal: document.getElementById('icon-picker-modal'),
    iconPickerCloseX: document.getElementById('icon-picker-close-x'),
    iconPickerCount: document.getElementById('icon-picker-count'),
    iconPickerSearch: document.getElementById('icon-picker-search'),
    iconPickerCats: document.getElementById('icon-picker-cats'),
    iconPickerGrid: document.getElementById('icon-picker-grid'),
    iconPickerShowing: document.getElementById('icon-picker-showing'),
    iconPickerLoadMore: document.getElementById('icon-picker-load-more'),
    formTitle: document.getElementById('form-title'),
    formStatus: document.getElementById('form-status'),
    formCategory: document.getElementById('form-category'),
    formVersion: document.getElementById('form-version'),
    formPriority: document.getElementById('form-priority'),
    formDate: document.getElementById('form-date'),
    formDesc: document.getElementById('form-desc'),
    formUrl: document.getElementById('form-url'),
    formTags: document.getElementById('form-tags'),
    formProgress: document.getElementById('form-progress'),
    formProgressVal: document.getElementById('form-progress-val'),
    editorCancelBtn: document.getElementById('editor-cancel-btn'),

    dataModal: document.getElementById('data-modal'),
    dataCloseX: document.getElementById('data-close-x'),
    storageStatusPill: document.getElementById('storage-status-pill'),
    btnDownloadDataJs: document.getElementById('btn-download-datajs'),
    btnCopyDataJs: document.getElementById('btn-copy-datajs'),
    btnCopyDataJsLabel: document.getElementById('btn-copy-datajs-label'),
    btnExportJson: document.getElementById('btn-export-json'),
    btnImportJson: document.getElementById('btn-import-json'),
    inputImportJson: document.getElementById('input-import-json'),
    btnCopySummary: document.getElementById('btn-copy-summary'),
    btnResetDefaults: document.getElementById('btn-reset-defaults'),
  };

  function renderProjIconHtml(val, cls = 'w-5 h-5') {
    if (window.RDEV_ICONS && typeof window.RDEV_ICONS.renderIcon === 'function') {
      return window.RDEV_ICONS.renderIcon(val, cls);
    }
    return escapeHtml(val || '');
  }

  function setEditorIcon(val) {
    const clean = String(val || 'ico:rocket').trim() || 'ico:rocket';
    if (el.formEmoji) el.formEmoji.value = clean;
    if (el.formIconPreview) el.formIconPreview.innerHTML = renderProjIconHtml(clean, 'w-5 h-5 text-cyan-300');
  }

  const iconPickerState = {
    category: 'Todos',
    search: '',
    limit: 120,
  };

  function renderIconPickerCats() {
    if (!el.iconPickerCats || !window.RDEV_ICONS || typeof window.RDEV_ICONS.getGalleryCatalog !== 'function') return;
    const catalog = window.RDEV_ICONS.getGalleryCatalog();
    el.iconPickerCats.innerHTML = catalog.categories
      .map((cat) => {
        const active = iconPickerState.category === cat;
        return `<button type="button" data-icon-cat="${escapeHtml(cat)}" class="px-2.5 py-1 rounded-full text-[11px] font-bold transition border ${active ? 'bg-cyan-500/20 border-cyan-400/55 text-cyan-200' : 'bg-slate-900/80 border-slate-700/70 text-slate-400 hover:text-white'}">${escapeHtml(cat)}</button>`;
      })
      .join('');
  }

  function renderIconPickerGrid(resetLimit = false) {
    if (!el.iconPickerGrid || !window.RDEV_ICONS || typeof window.RDEV_ICONS.getGalleryCatalog !== 'function') return;
    if (resetLimit) iconPickerState.limit = 120;
    const catalog = window.RDEV_ICONS.getGalleryCatalog();
    const q = iconPickerState.search.trim().toLowerCase();
    const currentVal = (el.formEmoji && el.formEmoji.value) || 'ico:rocket';

    const filtered = catalog.items.filter((item) => {
      if (iconPickerState.category === 'Destacados' && !item.featured) return false;
      if (
        iconPickerState.category !== 'Todos' &&
        iconPickerState.category !== 'Destacados' &&
        item.category !== iconPickerState.category
      ) {
        return false;
      }
      if (q && item.searchText.indexOf(q) === -1) return false;
      return true;
    });

    if (el.iconPickerCount) el.iconPickerCount.textContent = `${catalog.total} SVG`;

    const slice = filtered.slice(0, iconPickerState.limit);
    if (!slice.length) {
      el.iconPickerGrid.innerHTML = '<p class="col-span-full py-10 text-center text-xs text-slate-400">No encontramos iconos con esa búsqueda.</p>';
    } else {
      el.iconPickerGrid.innerHTML = slice
        .map((item) => {
          const isSelected = currentVal === item.id;
          return `<button type="button" data-pick-icon="${escapeHtml(item.id)}" title="${escapeHtml(item.name)}" class="aspect-square rounded-xl border flex items-center justify-center transition active:scale-90 ${isSelected ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 ring-1 ring-cyan-400/50' : 'bg-slate-900/75 border-slate-800 text-slate-300 hover:bg-slate-800 hover:border-cyan-400/45 hover:text-cyan-200'}">${renderProjIconHtml(item.id, 'w-5 h-5')}</button>`;
        })
        .join('');
    }

    if (el.iconPickerShowing) {
      el.iconPickerShowing.textContent = `Mostrando ${slice.length} de ${filtered.length} iconos`;
    }
    if (el.iconPickerLoadMore) {
      el.iconPickerLoadMore.classList.toggle('hidden', filtered.length <= slice.length);
    }
  }

  function openIconPickerModal() {
    if (!el.iconPickerModal) return;
    iconPickerState.category = 'Todos';
    iconPickerState.search = '';
    iconPickerState.limit = 120;
    if (el.iconPickerSearch) el.iconPickerSearch.value = '';
    renderIconPickerCats();
    renderIconPickerGrid(true);
    el.iconPickerModal.classList.remove('hidden');
    el.iconPickerModal.classList.add('flex');
    setTimeout(() => { if (el.iconPickerSearch) el.iconPickerSearch.focus(); }, 60);
  }

  function closeIconPickerModal() {
    if (!el.iconPickerModal) return;
    el.iconPickerModal.classList.add('hidden');
    el.iconPickerModal.classList.remove('flex');
  }

  function cloneDeep(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function getProjectProgress(proj) {
    if (Array.isArray(proj.tasks) && proj.tasks.length > 0) {
      const done = proj.tasks.filter((t) => t.done).length;
      return Math.round((done / proj.tasks.length) * 100);
    }
    if (proj.status === 'published') return 100;
    const p = Number(proj.progress);
    return Number.isFinite(p) ? Math.max(0, Math.min(100, Math.round(p))) : 0;
  }

  function copyTextReliable(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  function showToast(message, options = {}) {
    const { actionLabel = null, onAction = null, duration = 3400 } = options;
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

  function setUnsavedIndicator(flag) {
    state.hasUnsavedChanges = Boolean(flag);
    if (el.unsavedDot) el.unsavedDot.classList.toggle('hidden', !state.hasUnsavedChanges);
  }

  function detectStorageSupport() {
    try {
      localStorage.setItem('__pmg_test__', '1');
      localStorage.removeItem('__pmg_test__');
      state.storageMode = 'local';
    } catch (_) {
      state.storageMode = 'restricted';
    }
    updateStorageStatusUI();
  }

  function updateStorageStatusUI() {
    if (!el.storageStatusPill) return;
    if (state.storageMode === 'local') {
      el.storageStatusPill.textContent = '🟢 Guardado local automático activo (GitHub Pages / Navegador)';
      el.storageStatusPill.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-300 border border-emerald-400/35';
    } else {
      el.storageStatusPill.textContent = '🟡 Almacenamiento restringido · Descarga js/data.js para fijar cambios';
      el.storageStatusPill.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/15 text-amber-300 border border-amber-400/35';
    }
  }

  function loadState() {
    detectStorageSupport();
    let raw = null;
    try {
      if (state.storageMode === 'local') raw = localStorage.getItem(STORAGE_KEY);
    } catch (_) {}
    if (!raw) {
      try { raw = sessionStorage.getItem(STORAGE_KEY); } catch (_) {}
    }

    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (typeof parsed.hubTitle === 'string' && parsed.hubTitle.trim()) state.hubTitle = parsed.hubTitle.trim();
        state.projects = Array.isArray(parsed.projects) && parsed.projects.length ? parsed.projects : cloneDeep(DEFAULT_PROJECTS);
        if (['kanban', 'roadmap', 'grid'].includes(parsed.view)) state.view = parsed.view;
        if (typeof parsed.soundEnabled === 'boolean') state.soundEnabled = parsed.soundEnabled;
        UIAudio.setEnabled(state.soundEnabled);
        return;
      } catch (_) {}
    }

    state.hubTitle = DEFAULT_HUB_TITLE;
    state.projects = cloneDeep(DEFAULT_PROJECTS);
    UIAudio.setEnabled(state.soundEnabled);
  }

  function saveState(markUnsaved = true) {
    const serialized = JSON.stringify({
      hubTitle: state.hubTitle,
      projects: state.projects,
      view: state.view,
      soundEnabled: state.soundEnabled,
    });

    let savedLocal = false;
    try {
      localStorage.setItem(STORAGE_KEY, serialized);
      savedLocal = true;
      state.storageMode = 'local';
    } catch (_) {
      state.storageMode = 'restricted';
    }
    try { sessionStorage.setItem(STORAGE_KEY, serialized); } catch (_) {}

    updateStorageStatusUI();
    if (markUnsaved) {
      setUnsavedIndicator(true);
      if (window.RDEV_CLOUD && typeof window.RDEV_CLOUD.scheduleAutoSave === 'function' && window.RDEV_CLOUD.isAdmin()) {
        window.RDEV_CLOUD.scheduleAutoSave(
          'proyectmapg',
          () => ({ hubTitle: state.hubTitle, projects: state.projects }),
          {
            onStart: () => {
              if (el.btnSaveLabel) el.btnSaveLabel.textContent = '☁️ Sync...';
            },
            onSuccess: () => {
              setUnsavedIndicator(false);
              if (el.btnSaveLabel) {
                el.btnSaveLabel.textContent = '☁️ Guardado';
                setTimeout(() => { el.btnSaveLabel.textContent = 'Guardar'; }, 1800);
              }
            },
            onError: () => {
              if (el.btnSaveLabel) el.btnSaveLabel.textContent = 'Guardar';
            },
          },
          2400
        );
      }
    }
    return savedLocal;
  }

  function buildUpdatedDataJsSource() {
    const exportObj = {
      DEFAULT_HUB_TITLE: state.hubTitle,
      STATUS_ORDER,
      STATUS_META,
      PRIORITY_META,
      DEFAULT_PROJECTS: state.projects,
    };
    return (
      '/**\n' +
      ' * PROYECTMAPG · DATOS BASE Y CATÁLOGO DE PROYECTOS (robdev × G)\n' +
      ' * Generado automáticamente el ' + new Date().toLocaleString('es-MX') + '\n' +
      ' */\n' +
      'window.PMG_DATA = ' + JSON.stringify(exportObj, null, 2) + ';\n'
    );
  }

  function downloadUpdatedDataJs() {
    const src = buildUpdatedDataJsSource();
    const blob = new Blob([src], { type: 'application/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'data.js';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setUnsavedIndicator(false);
    UIAudio.save();
    showToast('data.js descargado · Reemplaza js/data.js en tu carpeta y haz push. ✓');
  }

  function copyUpdatedDataJs() {
    const src = buildUpdatedDataJsSource();
    if (copyTextReliable(src)) {
      setUnsavedIndicator(false);
      UIAudio.save();
      showToast('¡Código de js/data.js copiado! Pégalo en tu archivo.');
      if (el.btnCopyDataJsLabel) {
        const prev = el.btnCopyDataJsLabel.textContent;
        el.btnCopyDataJsLabel.textContent = '¡Copiado! ✓';
        setTimeout(() => { el.btnCopyDataJsLabel.textContent = prev; }, 2200);
      }
    } else {
      showToast('No se pudo copiar. Usa el botón de descargar data.js.');
    }
  }

    async function handleManualSaveClick() {
        saveState(false);

        // Si Google Sheets no está configurado, funciona igual que antes
        if (!window.PMG_CLOUD || !window.PMG_CLOUD.isConfigured()) {
        UIAudio.save();
        setUnsavedIndicator(false);
        el.btnSaveLabel.textContent = 'Guardado ✓';
        setTimeout(() => { el.btnSaveLabel.textContent = 'Guardar'; }, 1800);
        showToast('Guardado en tu navegador. Para subirlo a GitHub Pages, descarga js/data.js.', {
            actionLabel: 'Descargar data.js',
            duration: 4800,
            onAction: downloadUpdatedDataJs,
        });
        return;
        }

        // Pedir sesión Admin con el modal unificado si aún no está activa
        if (!isPmgAdmin()) {
          if (window.RDEV_CLOUD && typeof window.RDEV_CLOUD.openAuthModal === 'function') {
            window.RDEV_CLOUD.openAuthModal((isAdmin) => syncAdminAccessUI(isAdmin));
          }
          return;
        }

        el.btnSaveLabel.textContent = 'Subiendo...';
        el.btnSaveChanges.disabled = true;

        try {
        const resp = await window.PMG_CLOUD.saveCloudState(
            { hubTitle: state.hubTitle, projects: state.projects }
        );

        if (resp && resp.ok) {
            setUnsavedIndicator(false);
            UIAudio.save();
            el.btnSaveLabel.textContent = '☁️ Guardado';
            setTimeout(() => { el.btnSaveLabel.textContent = 'Guardar'; }, 2200);
            showToast('☁️ ¡Guardado en Google Sheets! Ya está actualizado para todos.');
        } else {
            if (resp && (resp.authError || /usuario|contraseña|pin/i.test(String(resp.error || '')))) {
              window.PMG_CLOUD.clearSavedPin();
              togglePortfolioMode(true, true);
            }
            el.btnSaveLabel.textContent = 'Guardar';
            showToast('❌ ' + (resp && resp.error ? resp.error : 'No se pudo guardar en la nube.'));
        }
        } catch (err) {
        console.warn('Error guardando en la nube:', err);
        el.btnSaveLabel.textContent = 'Guardar';
        showToast('❌ Error de conexión con Google Sheets.');
        } finally {
        el.btnSaveChanges.disabled = false;
        }
    }

  function exportJSON() {
    const payload = {
      app: 'ProyectMapG',
      version: 'v1.2',
      exportedAt: new Date().toISOString(),
      hubTitle: state.hubTitle,
      projects: state.projects,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `proyectmapg_robdev_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    UIAudio.save();
    showToast('Respaldo JSON descargado.');
  }

  function importJSONFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target.result || ''));
        const list = Array.isArray(parsed) ? parsed : parsed.projects;
        if (!Array.isArray(list) || !list.length) return showToast('El archivo JSON no contiene proyectos válidos.');
        if (typeof parsed.hubTitle === 'string' && parsed.hubTitle.trim()) {
          state.hubTitle = parsed.hubTitle.trim();
          el.hubTitle.textContent = state.hubTitle;
        }
        state.projects = list;
        saveState(true);
        renderAll();
        closeDataModal();
        UIAudio.save();
        showToast(`¡Se importaron ${list.length} proyectos!`);
      } catch (_) {
        showToast('No se pudo leer el archivo JSON.');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  function copyRoadmapSummary() {
    const lines = [`🗺️ *${state.hubTitle} · Roadmap robdev × G*`, ''];
    STATUS_ORDER.forEach((st) => {
      const items = state.projects.filter((p) => p.status === st);
      if (!items.length) return;
      const meta = STATUS_META[st];
      lines.push(`${meta.emoji} *${meta.label} (${items.length}):*`);
      items.forEach((p) => {
        const pct = getProjectProgress(p);
        const prefix = p.emoji && !String(p.emoji).startsWith('ico:') ? `${p.emoji} ` : '';
        lines.push(`• ${prefix}*${p.title}* (${p.version || 'v1.0'} · ${pct}%)${p.url ? ` — ${p.url}` : ''}`);
      });
      lines.push('');
    });
    if (copyTextReliable(lines.join('\n').trim())) {
      UIAudio.check();
      showToast('Roadmap copiado listo para WhatsApp o Notas.');
    }
  }

  function getFilteredProjects() {
    const q = state.search.trim().toLowerCase();
    return state.projects.filter((p) => {
      if (state.category !== 'all' && p.category !== state.category) return false;
      if (state.priority !== 'all' && p.priority !== state.priority) return false;
      if (q) {
        const text = [p.title, p.description, p.category, p.version, ...(Array.isArray(p.tags) ? p.tags : [])].join(' ').toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }

  function renderStats() {
    const counts = { published: 0, in_progress: 0, pending: 0, ideas: 0 };
    let sumPct = 0;
    state.projects.forEach((p) => {
      if (counts[p.status] !== undefined) counts[p.status]++;
      sumPct += getProjectProgress(p);
    });
    el.statPublished.textContent = counts.published;
    el.statProgress.textContent = counts.in_progress;
    el.statPending.textContent = counts.pending;
    el.statIdeas.textContent = counts.ideas;
    const globalPct = state.projects.length ? Math.round(sumPct / state.projects.length) : 0;
    el.statGlobalPct.textContent = `${globalPct}%`;
    el.statGlobalBar.style.width = `${globalPct}%`;
  }

  function renderTagsHtml(tags, limit = 3) {
    if (!Array.isArray(tags) || !tags.length) return '';
    const slice = tags.slice(0, limit);
    const extra = tags.length > limit ? `<span class="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-800/80 text-slate-400">+${tags.length - limit}</span>` : '';
    return slice.map((t) => `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-800/90 text-slate-300 border border-slate-700/60">${escapeHtml(t)}</span>`).join('') + extra;
  }

  function renderProjectCardHtml(proj, draggable = false) {
    const pct = getProjectProgress(proj);
    const pMeta = PRIORITY_META[proj.priority] || PRIORITY_META.media;
    const sMeta = STATUS_META[proj.status] || STATUS_META.pending;
    const tasksTotal = Array.isArray(proj.tasks) ? proj.tasks.length : 0;
    const tasksDone = tasksTotal ? proj.tasks.filter((t) => t.done).length : 0;
    const openLinkHtml = proj.url
      ? `<a href="${escapeHtml(proj.url)}" target="_blank" rel="noopener noreferrer" data-stop-card="true" class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-400/35 text-emerald-200 text-[10px] font-extrabold transition shrink-0">🌐 Abrir</a>`
      : '';
    const dragAttr = draggable && !state.portfolioMode ? 'draggable="true"' : '';

    return `
      <article ${dragAttr} data-project-id="${escapeHtml(proj.id)}" class="kanban-card group cursor-pointer p-3.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800/95 border border-slate-800/90 hover:border-cyan-400/45 shadow-lg flex flex-col gap-2.5">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-9 h-9 rounded-xl bg-slate-950/90 border border-slate-800 flex items-center justify-center text-cyan-300 shrink-0">${renderProjIconHtml(proj.emoji, 'w-5 h-5')}</span>
            <div class="min-w-0">
              <h3 class="text-xs sm:text-sm font-extrabold text-white group-hover:text-cyan-200 transition leading-snug truncate">${escapeHtml(proj.title)}</h3>
              <div class="flex items-center gap-1.5 mt-0.5">
                <span class="text-[10px] font-bold text-cyan-300/90">${escapeHtml(proj.version || 'v1.0')}</span>
                <span class="text-slate-600">·</span>
                <span class="text-[10px] text-slate-400 truncate">${escapeHtml(proj.category || 'Herramienta')}</span>
              </div>
            </div>
          </div>
          ${openLinkHtml}
        </div>
        <p class="text-[11px] text-slate-400 leading-relaxed line-clamp-2">${escapeHtml(proj.description || '')}</p>
        <div class="flex flex-wrap gap-1">${renderTagsHtml(proj.tags, 3)}</div>
        <div class="space-y-1 pt-0.5">
          <div class="flex items-center justify-between text-[10px]">
            <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md ${pMeta.cls} font-bold">${pMeta.emoji} ${pMeta.label}</span>
            <span class="font-extrabold text-slate-300 tabular-nums">${tasksTotal ? `☑️ ${tasksDone}/${tasksTotal} · ` : ''}${pct}%</span>
          </div>
          <div class="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div class="h-full rounded-full bg-gradient-to-r ${sMeta.accentGrad} transition-all duration-300" style="width: ${pct}%;"></div>
          </div>
        </div>
      </article>
    `;
  }

  function renderKanban(filtered) {
    el.viewKanban.innerHTML = '';
    STATUS_ORDER.forEach((st) => {
      const meta = STATUS_META[st];
      const items = filtered.filter((p) => p.status === st);
      const col = document.createElement('div');
      col.className = `kanban-column glass-card rounded-3xl p-3 sm:p-3.5 border ${meta.colBorder} flex flex-col gap-3 min-h-[220px]`;
      col.dataset.status = st;
      col.innerHTML = `
        <div class="flex items-center justify-between gap-2 px-1">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${meta.dotColor}; box-shadow: 0 0 10px ${meta.dotColor};"></span>
            <h2 class="text-xs sm:text-sm font-black text-white truncate">${meta.emoji} ${meta.label}</h2>
          </div>
          <span class="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-slate-950/90 border border-slate-800 text-slate-300 tabular-nums">${items.length}</span>
        </div>
        <div class="flex flex-col gap-2.5 flex-1">
          ${items.length ? items.map((p) => renderProjectCardHtml(p, true)).join('') : '<div class="py-8 px-3 text-center rounded-2xl border border-dashed border-slate-800 text-[11px] text-slate-500">Sin proyectos en esta fase</div>'}
        </div>
      `;
      col.addEventListener('dragover', (e) => {
        if (state.portfolioMode || !state.draggedId) return;
        e.preventDefault();
        col.classList.add('drag-over');
      });
      col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
      col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('drag-over');
        if (state.portfolioMode || !state.draggedId) return;
        moveProjectStatus(state.draggedId, st);
        state.draggedId = null;
      });
      el.viewKanban.appendChild(col);
    });
  }

  function renderRoadmap(filtered) {
    el.viewRoadmap.innerHTML = '<div class="roadmap-rail absolute left-2.5 sm:left-4 top-2 bottom-2 w-1 rounded-full"></div>';
    STATUS_ORDER.forEach((st) => {
      const items = filtered.filter((p) => p.status === st);
      if (!items.length) return;
      const meta = STATUS_META[st];
      const section = document.createElement('div');
      section.className = 'relative space-y-3';
      section.innerHTML = `
        <div class="flex items-center gap-2.5">
          <span class="absolute -left-[22px] sm:-left-[30px] w-4 h-4 rounded-full border-2 border-[#070b14]" style="background-color:${meta.dotColor}; box-shadow:0 0 12px ${meta.dotColor};"></span>
          <h2 class="text-sm sm:text-base font-black text-white">${meta.emoji} ${meta.label}</h2>
          <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${meta.badgeClass}">${items.length}</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${items.map((proj) => {
            const pct = getProjectProgress(proj);
            const openBtn = proj.url ? `<a href="${escapeHtml(proj.url)}" target="_blank" rel="noopener noreferrer" data-stop-card="true" class="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-400/35 text-emerald-200 text-[11px] font-bold transition">🌐 Abrir</a>` : '';
            return `
              <article data-project-id="${escapeHtml(proj.id)}" class="glass-card cursor-pointer hover:border-cyan-400/45 rounded-2xl p-4 transition flex flex-col gap-2.5">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class="w-10 h-10 rounded-xl bg-slate-950/90 border border-slate-800 flex items-center justify-center text-cyan-300 shrink-0">${renderProjIconHtml(proj.emoji, 'w-6 h-6')}</span>
                    <div class="min-w-0">
                      <h3 class="text-sm font-black text-white truncate">${escapeHtml(proj.title)}</h3>
                      <p class="text-[11px] text-slate-400">${escapeHtml(proj.version || 'v1.0')} · Meta: ${escapeHtml(proj.targetDate || 'Pendiente')}</p>
                    </div>
                  </div>
                  ${openBtn}
                </div>
                <p class="text-xs text-slate-300 leading-relaxed line-clamp-2">${escapeHtml(proj.description || '')}</p>
                <div class="flex flex-wrap gap-1">${renderTagsHtml(proj.tags, 4)}</div>
                <div class="flex items-center gap-2 pt-1">
                  <div class="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden"><div class="h-full rounded-full bg-gradient-to-r ${meta.accentGrad}" style="width:${pct}%"></div></div>
                  <span class="text-[11px] font-extrabold text-cyan-300 tabular-nums">${pct}%</span>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `;
      el.viewRoadmap.appendChild(section);
    });
  }

  function renderGrid(filtered) {
    el.viewGrid.innerHTML = filtered.map((proj) => {
      const sMeta = STATUS_META[proj.status] || STATUS_META.pending;
      const pct = getProjectProgress(proj);
      const openBtn = proj.url
        ? `<a href="${escapeHtml(proj.url)}" target="_blank" rel="noopener noreferrer" data-stop-card="true" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-400/35 text-emerald-200 text-xs font-extrabold transition">🌐 Abrir sitio</a>`
        : `<span class="text-[11px] font-semibold text-slate-500">${escapeHtml(proj.targetDate || '')}</span>`;
      return `
        <article data-project-id="${escapeHtml(proj.id)}" class="glass-card cursor-pointer hover:border-cyan-400/50 rounded-3xl p-5 transition flex flex-col justify-between gap-3.5 relative overflow-hidden">
          <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${sMeta.accentGrad}"></div>
          <div class="space-y-3">
            <div class="flex items-start justify-between gap-2">
              <span class="w-11 h-11 rounded-2xl bg-slate-950/90 border border-slate-800 flex items-center justify-center text-cyan-300 shrink-0">${renderProjIconHtml(proj.emoji, 'w-6 h-6')}</span>
              <span class="text-[10px] font-extrabold px-2.5 py-1 rounded-full ${sMeta.badgeClass}">${sMeta.emoji} ${sMeta.label}</span>
            </div>
            <div>
              <h3 class="text-base font-black text-white leading-snug">${escapeHtml(proj.title)}</h3>
              <p class="text-[11px] font-semibold text-cyan-300 mt-0.5">${escapeHtml(proj.version || 'v1.0')} · ${escapeHtml(proj.category || '')}</p>
            </div>
            <p class="text-xs text-slate-300 leading-relaxed">${escapeHtml(proj.description || '')}</p>
            <div class="flex flex-wrap gap-1.5">${renderTagsHtml(proj.tags, 4)}</div>
          </div>
          <div class="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 flex-1">
              <div class="w-20 h-1.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full rounded-full bg-gradient-to-r ${sMeta.accentGrad}" style="width:${pct}%"></div></div>
              <span class="text-[11px] font-extrabold text-slate-300 tabular-nums">${pct}%</span>
            </div>
            ${openBtn}
          </div>
        </article>
      `;
    }).join('');
  }

  function updateViewTabsUI() {
    [
      { key: 'kanban', btn: el.viewKanbanBtn, sec: el.viewKanban },
      { key: 'roadmap', btn: el.viewRoadmapBtn, sec: el.viewRoadmap },
      { key: 'grid', btn: el.viewGridBtn, sec: el.viewGrid },
    ].forEach((v) => {
      const active = state.view === v.key;
      v.btn.className = active
        ? 'flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-extrabold transition flex items-center justify-center gap-1.5 bg-gradient-to-r from-indigo-500 to-cyan-500 text-slate-950 shadow-md'
        : 'flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 text-slate-400 hover:text-white';
      v.sec.classList.toggle('hidden', !active);
    });
  }

  function renderAll() {
    renderStats();
    updateViewTabsUI();
    const filtered = getFilteredProjects();
    const isEmpty = !filtered.length;
    el.emptyFilterState.classList.toggle('hidden', !isEmpty);
    if (state.view === 'kanban') {
      el.viewKanban.classList.toggle('hidden', isEmpty);
      if (!isEmpty) renderKanban(filtered);
    } else if (state.view === 'roadmap') {
      el.viewRoadmap.classList.toggle('hidden', isEmpty);
      if (!isEmpty) renderRoadmap(filtered);
    } else {
      el.viewGrid.classList.toggle('hidden', isEmpty);
      if (!isEmpty) renderGrid(filtered);
    }
  }

  function moveProjectStatus(id, newStatus) {
    const proj = state.projects.find((p) => p.id === id);
    if (!proj || proj.status === newStatus) return;
    proj.status = newStatus;
    if (newStatus === 'published' && (!proj.tasks || !proj.tasks.length)) proj.progress = 100;
    saveState(true);
    renderAll();
    UIAudio.move();
    showToast(`"${proj.title}" movido a ${STATUS_META[newStatus].label}.`);
  }

  function openDetailModal(id) {
    const proj = state.projects.find((p) => p.id === id);
    if (!proj) return;
    state.activeDetailId = id;
    state.confirmDeleteArmed = false;
    el.detailDeleteBtn.textContent = '🗑️ Eliminar';
    const sMeta = STATUS_META[proj.status] || STATUS_META.pending;
    const pct = getProjectProgress(proj);

    el.detailAccentBar.className = `absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${sMeta.accentGrad}`;
    el.detailEmoji.innerHTML = renderProjIconHtml(proj.emoji, 'w-6 h-6 text-cyan-300');
    el.detailStatusBadge.textContent = `${sMeta.emoji} ${sMeta.label}`;
    el.detailStatusBadge.className = `text-[10px] font-extrabold px-2 py-0.5 rounded-full ${sMeta.badgeClass}`;
    el.detailVersionBadge.textContent = proj.version || 'v1.0';
    el.detailDateBadge.textContent = proj.targetDate || 'Sin fecha';
    el.detailTitle.textContent = proj.title;
    el.detailDesc.textContent = proj.description || 'Sin descripción.';
    el.detailTags.innerHTML = renderTagsHtml(proj.tags, 10);

    if (proj.url && proj.url.trim()) {
      el.detailUrlWrap.classList.remove('hidden');
      el.detailUrlLink.href = proj.url.trim();
    } else {
      el.detailUrlWrap.classList.add('hidden');
    }

    el.detailProgressPct.textContent = `${pct}%`;
    el.detailProgressBar.style.width = `${pct}%`;
    el.detailQuickStatus.value = proj.status;
    renderDetailTasks(proj);

    el.detailModal.classList.remove('hidden');
    el.detailModal.classList.add('flex');
  }

  function renderDetailTasks(proj) {
    const tasks = Array.isArray(proj.tasks) ? proj.tasks : [];
    const done = tasks.filter((t) => t.done).length;
    el.detailTasksCount.textContent = `${done}/${tasks.length}`;
    const pct = getProjectProgress(proj);
    el.detailProgressPct.textContent = `${pct}%`;
    el.detailProgressBar.style.width = `${pct}%`;

    if (!tasks.length) {
      el.detailTasksList.innerHTML = '<p class="text-xs text-slate-500 italic py-1">Aún no hay tareas en este checklist.</p>';
      return;
    }

    el.detailTasksList.innerHTML = tasks.map((t) => `
      <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800/80">
        <label class="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer select-none">
          <input type="checkbox" data-toggle-task="${escapeHtml(t.id)}" ${t.done ? 'checked' : ''} ${state.portfolioMode ? 'disabled' : ''} class="w-4 h-4 accent-cyan-400 rounded cursor-pointer shrink-0" />
          <span class="text-xs sm:text-sm ${t.done ? 'line-through text-slate-500' : 'text-slate-200'} break-words">${escapeHtml(t.text)}</span>
        </label>
        <button type="button" data-del-task="${escapeHtml(t.id)}" class="edit-only p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/15 transition shrink-0" title="Quitar tarea">✕</button>
      </div>
    `).join('');
  }

  function closeDetailModal() {
    el.detailModal.classList.add('hidden');
    el.detailModal.classList.remove('flex');
    state.activeDetailId = null;
    state.confirmDeleteArmed = false;
  }

  function openEditorModal(projectId = null) {
    const proj = projectId ? state.projects.find((p) => p.id === projectId) : null;
    el.editorHeading.textContent = proj ? 'Editar Proyecto' : 'Nuevo Proyecto';
    el.formId.value = proj ? proj.id : '';
    setEditorIcon(proj ? proj.emoji || 'ico:rocket' : 'ico:rocket');
    el.formTitle.value = proj ? proj.title : '';
    el.formStatus.value = proj ? proj.status : 'pending';
    el.formCategory.value = proj ? proj.category : 'Herramienta';
    el.formVersion.value = proj ? proj.version || 'v1.0' : 'v0.1';
    el.formPriority.value = proj ? proj.priority || 'media' : 'media';
    el.formDate.value = proj ? proj.targetDate || '' : 'Dic 2026';
    el.formDesc.value = proj ? proj.description || '' : '';
    el.formUrl.value = proj ? proj.url || '' : '';
    el.formTags.value = proj && Array.isArray(proj.tags) ? proj.tags.join(', ') : '';
    const prog = proj ? getProjectProgress(proj) : 0;
    el.formProgress.value = prog;
    el.formProgressVal.textContent = `${prog}%`;

    el.editorModal.classList.remove('hidden');
    el.editorModal.classList.add('flex');
    setTimeout(() => el.formTitle.focus(), 60);
  }

  function closeEditorModal() {
    el.editorModal.classList.add('hidden');
    el.editorModal.classList.remove('flex');
  }

  function openDataModal() {
    state.confirmResetArmed = false;
    el.btnResetDefaults.textContent = '🔄 Restaurar proyectos base de js/data.js';
    updateStorageStatusUI();
    el.dataModal.classList.remove('hidden');
    el.dataModal.classList.add('flex');
  }

  function closeDataModal() {
    el.dataModal.classList.add('hidden');
    el.dataModal.classList.remove('flex');
    state.confirmResetArmed = false;
  }

  function isPmgAdmin() {
    return Boolean(window.RDEV_CLOUD && typeof window.RDEV_CLOUD.isAdmin === 'function' && window.RDEV_CLOUD.isAdmin());
  }

  function syncAdminAccessUI(isAdmin) {
    if (isAdmin) {
      togglePortfolioMode(false, true);
      showToast('🔓 Sesión Admin activa · Edición y Auto-Sync habilitados.');
    } else {
      togglePortfolioMode(true, true);
    }
  }

  function togglePortfolioMode(forceValue = null, silent = false) {
    const admin = isPmgAdmin();
    state.portfolioMode = admin ? (forceValue !== null ? Boolean(forceValue) : !state.portfolioMode) : true;
    document.body.classList.toggle('portfolio-mode', state.portfolioMode);
    el.portfolioBanner.classList.toggle('hidden', !state.portfolioMode);
    el.btnPortfolioMode.classList.toggle('hidden', !admin);
    el.btnExitPortfolio.classList.toggle('hidden', !admin);
    el.btnPortfolioMode.setAttribute('aria-pressed', String(state.portfolioMode));
    el.hubTitle.contentEditable = String(!state.portfolioMode);

    if (el.portfolioBannerText) {
      el.portfolioBannerText.innerHTML = admin
        ? 'Vista de <strong>Portafolio</strong> activa (solo lectura). Ideal para presentar o compartir tus proyectos.'
        : 'Vista de <strong>Portafolio público</strong> (solo lectura). Inicia sesión como Admin para editar.';
    }

    if (state.portfolioMode) {
      el.portfolioIcon.textContent = '✏️';
      el.portfolioLabel.textContent = 'Editar';
      el.btnPortfolioMode.className = admin
        ? 'flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-200 font-bold text-xs transition active:scale-95'
        : 'hidden';
    } else {
      el.portfolioIcon.textContent = '👁️';
      el.portfolioLabel.textContent = 'Modo Portafolio';
      el.btnPortfolioMode.className = 'flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-200 font-bold text-xs transition active:scale-95';
    }
    renderAll();
    if (!silent) UIAudio.click();
  }

  function updateSoundButtonUI() {
    UIAudio.setEnabled(state.soundEnabled);
    el.btnSoundToggle.setAttribute('aria-pressed', String(state.soundEnabled));
    el.btnSoundToggle.textContent = state.soundEnabled ? '🔊' : '🔇';
    el.btnSoundToggle.className = state.soundEnabled
      ? 'px-2.5 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-emerald-300 font-bold text-xs transition active:scale-95'
      : 'px-2.5 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-500 font-bold text-xs transition active:scale-95';
  }

  function bindEvents() {
    el.hubTitle.addEventListener('blur', () => {
      state.hubTitle = el.hubTitle.textContent.trim() || DEFAULT_HUB_TITLE;
      el.hubTitle.textContent = state.hubTitle;
      saveState(true);
    });
    el.hubTitle.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); el.hubTitle.blur(); }
    });

    el.btnNewProject.addEventListener('click', () => { UIAudio.click(); openEditorModal(null); });
    el.btnSaveChanges.addEventListener('click', handleManualSaveClick);
    el.btnPortfolioMode.addEventListener('click', () => togglePortfolioMode());
    el.btnExitPortfolio.addEventListener('click', () => togglePortfolioMode(false));
    el.btnOpenData.addEventListener('click', () => { UIAudio.click(); openDataModal(); });
    el.btnSoundToggle.addEventListener('click', () => {
      state.soundEnabled = !state.soundEnabled;
      updateSoundButtonUI();
      saveState(false);
      if (state.soundEnabled) UIAudio.click();
    });

    el.viewKanbanBtn.addEventListener('click', () => { state.view = 'kanban'; saveState(false); renderAll(); UIAudio.click(); });
    el.viewRoadmapBtn.addEventListener('click', () => { state.view = 'roadmap'; saveState(false); renderAll(); UIAudio.click(); });
    el.viewGridBtn.addEventListener('click', () => { state.view = 'grid'; saveState(false); renderAll(); UIAudio.click(); });

    el.searchInput.addEventListener('input', (e) => { state.search = e.target.value; renderAll(); });
    el.filterCategory.addEventListener('change', (e) => { state.category = e.target.value; renderAll(); });
    el.filterPriority.addEventListener('change', (e) => { state.priority = e.target.value; renderAll(); });
    el.btnClearFilters.addEventListener('click', () => {
      state.search = ''; state.category = 'all'; state.priority = 'all';
      el.searchInput.value = ''; el.filterCategory.value = 'all'; el.filterPriority.value = 'all';
      renderAll(); UIAudio.click();
    });

    [el.viewKanban, el.viewRoadmap, el.viewGrid].forEach((container) => {
      container.addEventListener('click', (e) => {
        if (e.target.closest('[data-stop-card]')) return;
        const card = e.target.closest('[data-project-id]');
        if (!card) return;
        UIAudio.click();
        openDetailModal(card.dataset.projectId);
      });
    });

    el.viewKanban.addEventListener('dragstart', (e) => {
      const card = e.target.closest('[data-project-id]');
      if (!card || state.portfolioMode) return;
      state.draggedId = card.dataset.projectId;
      card.classList.add('dragging');
      if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', state.draggedId); }
    });
    el.viewKanban.addEventListener('dragend', (e) => {
      const card = e.target.closest('[data-project-id]');
      if (card) card.classList.remove('dragging');
      state.draggedId = null;
      document.querySelectorAll('.kanban-column.drag-over').forEach((c) => c.classList.remove('drag-over'));
    });

    el.detailCloseX.addEventListener('click', closeDetailModal);
    el.detailModal.addEventListener('click', (e) => { if (e.target === el.detailModal) closeDetailModal(); });
    el.detailQuickStatus.addEventListener('change', (e) => {
      if (!state.activeDetailId) return;
      moveProjectStatus(state.activeDetailId, e.target.value);
      openDetailModal(state.activeDetailId);
    });
    el.detailTasksList.addEventListener('change', (e) => {
      const cb = e.target.closest('[data-toggle-task]');
      if (!cb || !state.activeDetailId) return;
      const proj = state.projects.find((p) => p.id === state.activeDetailId);
      const task = proj && proj.tasks && proj.tasks.find((t) => t.id === cb.dataset.toggleTask);
      if (!task) return;
      task.done = cb.checked;
      saveState(true); renderDetailTasks(proj); renderAll(); UIAudio.check();
    });
    el.detailTasksList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-del-task]');
      if (!btn || !state.activeDetailId) return;
      const proj = state.projects.find((p) => p.id === state.activeDetailId);
      if (!proj || !Array.isArray(proj.tasks)) return;
      proj.tasks = proj.tasks.filter((t) => t.id !== btn.dataset.delTask);
      saveState(true); renderDetailTasks(proj); renderAll(); UIAudio.del();
    });
    el.detailAddTaskForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = el.detailNewTaskInput.value.trim();
      if (!text || !state.activeDetailId) return;
      const proj = state.projects.find((p) => p.id === state.activeDetailId);
      if (!proj) return;
      if (!Array.isArray(proj.tasks)) proj.tasks = [];
      proj.tasks.push({ id: 't_' + Date.now(), text, done: false });
      el.detailNewTaskInput.value = '';
      saveState(true); renderDetailTasks(proj); renderAll(); UIAudio.check();
    });
    el.detailEditBtn.addEventListener('click', () => { const id = state.activeDetailId; closeDetailModal(); openEditorModal(id); });
    el.detailDeleteBtn.addEventListener('click', () => {
      if (!state.activeDetailId) return;
      if (!state.confirmDeleteArmed) {
        state.confirmDeleteArmed = true;
        el.detailDeleteBtn.textContent = '⚠️ ¿Confirmar borrado?';
        return;
      }
      const proj = state.projects.find((p) => p.id === state.activeDetailId);
      state.projects = state.projects.filter((p) => p.id !== state.activeDetailId);
      saveState(true); closeDetailModal(); renderAll(); UIAudio.del();
      if (proj) showToast(`"${proj.title}" eliminado.`);
    });

    el.editorCloseX.addEventListener('click', closeEditorModal);
    el.editorCancelBtn.addEventListener('click', closeEditorModal);
    el.editorModal.addEventListener('click', (e) => { if (e.target === el.editorModal) closeEditorModal(); });
    el.formProgress.addEventListener('input', (e) => { el.formProgressVal.textContent = `${e.target.value}%`; });

    if (el.btnOpenIconPicker) el.btnOpenIconPicker.addEventListener('click', openIconPickerModal);
    if (el.iconPickerCloseX) el.iconPickerCloseX.addEventListener('click', closeIconPickerModal);
    if (el.iconPickerModal) {
      el.iconPickerModal.addEventListener('click', (e) => {
        if (e.target === el.iconPickerModal) closeIconPickerModal();
      });
    }
    if (el.iconPickerSearch) {
      el.iconPickerSearch.addEventListener('input', (e) => {
        iconPickerState.search = e.target.value;
        renderIconPickerGrid(true);
      });
    }
    if (el.iconPickerCats) {
      el.iconPickerCats.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-icon-cat]');
        if (!btn) return;
        iconPickerState.category = btn.getAttribute('data-icon-cat');
        renderIconPickerCats();
        renderIconPickerGrid(true);
      });
    }
    if (el.iconPickerGrid) {
      el.iconPickerGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-pick-icon]');
        if (!btn) return;
        setEditorIcon(btn.getAttribute('data-pick-icon'));
        closeIconPickerModal();
        UIAudio.click();
      });
    }
    if (el.iconPickerLoadMore) {
      el.iconPickerLoadMore.addEventListener('click', () => {
        iconPickerState.limit += 120;
        renderIconPickerGrid(false);
      });
    }

    el.projectForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = el.formTitle.value.trim();
      if (!title) return;
      const id = el.formId.value.trim();
      const data = {
        emoji: el.formEmoji.value.trim() || 'ico:rocket',
        title,
        status: el.formStatus.value,
        category: el.formCategory.value,
        version: el.formVersion.value.trim() || 'v1.0',
        priority: el.formPriority.value,
        targetDate: el.formDate.value.trim() || 'Sin fecha',
        description: el.formDesc.value.trim(),
        url: el.formUrl.value.trim(),
        tags: el.formTags.value.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 8),
        progress: Number(el.formProgress.value) || 0,
      };
      if (id) {
        const existing = state.projects.find((p) => p.id === id);
        if (existing) Object.assign(existing, data);
        showToast(`"${title}" actualizado.`);
      } else {
        state.projects.unshift({ id: 'proj_' + Date.now(), ...data, tasks: [] });
        showToast(`"${title}" añadido a ProyectMapG.`);
      }
      saveState(true); closeEditorModal(); renderAll(); UIAudio.save();
    });

    el.dataCloseX.addEventListener('click', closeDataModal);
    el.dataModal.addEventListener('click', (e) => { if (e.target === el.dataModal) closeDataModal(); });
    el.btnDownloadDataJs.addEventListener('click', downloadUpdatedDataJs);
    el.btnCopyDataJs.addEventListener('click', copyUpdatedDataJs);
    el.btnExportJson.addEventListener('click', exportJSON);
    el.btnImportJson.addEventListener('click', () => { el.inputImportJson.value = ''; el.inputImportJson.click(); });
    el.inputImportJson.addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) importJSONFile(f); });
    el.btnCopySummary.addEventListener('click', copyRoadmapSummary);
    el.btnResetDefaults.addEventListener('click', () => {
      if (!state.confirmResetArmed) {
        state.confirmResetArmed = true;
        el.btnResetDefaults.textContent = '⚠️ Clic de nuevo para restaurar';
        return;
      }
      state.hubTitle = DEFAULT_HUB_TITLE;
      state.projects = cloneDeep(DEFAULT_PROJECTS);
      el.hubTitle.textContent = state.hubTitle;
      saveState(true); closeDataModal(); renderAll(); UIAudio.save();
      showToast('Proyectos base restaurados desde js/data.js.');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (el.iconPickerModal && !el.iconPickerModal.classList.contains('hidden')) closeIconPickerModal();
        else if (!el.editorModal.classList.contains('hidden')) closeEditorModal();
        else if (!el.detailModal.classList.contains('hidden')) closeDetailModal();
        else if (!el.dataModal.classList.contains('hidden')) closeDataModal();
      }
    });
  }

    async function syncFromCloud() {
        if (!window.PMG_CLOUD || !window.PMG_CLOUD.isConfigured()) return;
        try {
        const resp = await window.PMG_CLOUD.fetchCloudState();
        if (resp && resp.ok && !resp.empty && Array.isArray(resp.projects) && resp.projects.length > 0) {
            if (resp.hubTitle) {
            state.hubTitle = resp.hubTitle;
            el.hubTitle.textContent = state.hubTitle;
            }
            state.projects = resp.projects;
            saveState(false);
            setUnsavedIndicator(false);
            renderAll();
        }
        } catch (err) {
        console.warn('No se pudo sincronizar con la nube (usando copia local):', err);
        }
    }

    function init() {
        loadState();
        el.hubTitle.textContent = state.hubTitle;
        updateSoundButtonUI();
        bindEvents();
        togglePortfolioMode(!isPmgAdmin(), true);
        if (window.RDEV_CLOUD && typeof window.RDEV_CLOUD.bindAdminTrigger === 'function') {
          window.RDEV_CLOUD.bindAdminTrigger(el.btnAuth, (isAdmin) => syncAdminAccessUI(isAdmin), { variant: 'header' });
        }
        syncFromCloud();
    }


  window.addEventListener('DOMContentLoaded', init);
})();