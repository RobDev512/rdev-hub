/**
 * =========================================================================
 * IATLAS v1.2 · LÓGICA PRINCIPAL Y MOTOR DE AUTO-ACTUALIZACIÓN EN VIVO
 * - Lee las 25 plataformas desde window.IATLAS_DATA y herramientas desde window.IATLAS_TOOLS
 * - Auto-hidrata nombres de modelos, alineaciones, fechas, ventanas de contexto,
 *   textos, podio, recomendador y flujos directo desde OpenRouter (sin editar código)
 * - Conserva checklist (atlas_ia_owned_v5), logos SVG, comparador y Fuentes/JSON
 * =========================================================================
 */
(function () {
  'use strict';

  const DATA = window.IATLAS_DATA;
  const TOOLS_DATA = window.IATLAS_TOOLS || { TOOL_CATEGORIES: [], AI_TOOLS: [], WORKFLOWS: [] };
  if (!DATA) {
    console.error('IAtlas: No se encontró window.IATLAS_DATA.');
    return;
  }

  const {
    APP_VERSION,
    APP_RELEASE_NAME,
    DATA_SNAPSHOT_LABEL,
    DEFAULT_PLATFORMS,
    RECOMMENDATIONS,
    CATEGORIES,
    PRICE_FILTERS,
    CAT_CLASS_MAP,
    ACCESS_CLASS_MAP,
    OPENROUTER_LABS
  } = DATA;

  const { TOOL_CATEGORIES, AI_TOOLS, WORKFLOWS } = TOOLS_DATA;

  // =========================================================================
  // 1. CONSTANTES DE ALMACENAMIENTO LOCAL
  // =========================================================================
  const OWNED_KEY = 'atlas_ia_owned_v5';
  const LEGACY_OWNED_KEYS = ['atlas_ia_owned_v4', 'atlas_ia_owned_v3', 'atlas_ia_owned_v2'];
  const DEFAULT_OWNED = ['chatgpt', 'claude', 'gemini', 'muse'];

  const LIVE_CACHE_KEY = 'atlas_ia_live_cache_v3';
  const SOURCES_CONFIG_KEY = 'atlas_ia_sources_cfg_v1';
  const CUSTOM_CATALOG_KEY = 'atlas_ia_custom_catalog_v1';
  const AUTO_SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 horas

  // =========================================================================
  // 2. UTILIDADES SEGURAS Y PLANTILLAS AUTO-ACTUALIZABLES
  // =========================================================================
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function deepClone(val) {
    if (val === null || typeof val !== 'object') return val;
    if (val instanceof RegExp) return new RegExp(val.source, val.flags);
    if (Array.isArray(val)) return val.map(deepClone);
    const copy = {};
    Object.keys(val).forEach(function (k) {
      copy[k] = deepClone(val[k]);
    });
    return copy;
  }

  function safeReadJson(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function safeWriteJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      // Ignorar si el navegador restringe almacenamiento local
    }
  }

  function cleanModelName(rawName, id) {
    let name = String(rawName || id || '').trim();
    name = name.replace(/^[^:]{2,28}:\s*/i, '');
    name = name.replace(/\s*\(free\)\s*$/i, '').trim();
    return name;
  }

  function formatContextLength(tokens) {
    if (!tokens || typeof tokens !== 'number') return 'N/D';
    if (tokens >= 1000000) {
      const m = tokens / 1000000;
      return (Number.isInteger(m) ? m : m.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')) + 'M tokens';
    }
    if (tokens >= 1000) {
      return Math.round(tokens / 1000) + 'K tokens';
    }
    return tokens + ' tokens';
  }

  function formatApiPricing(pricing) {
    if (!pricing || typeof pricing !== 'object') return null;
    const pIn = parseFloat(pricing.prompt);
    const pOut = parseFloat(pricing.completion);
    if (isNaN(pIn) || isNaN(pOut) || pIn < 0 || pOut < 0) return null;
    if (pIn === 0 && pOut === 0) return 'Gratis (API)';
    const fmt = function (v) { return v < 1 ? v.toFixed(2) : v < 10 ? v.toFixed(1) : String(Math.round(v)); };
    return '$' + fmt(pIn * 1000000) + ' / $' + fmt(pOut * 1000000) + ' por 1M tok';
  }

  function formatEpochDate(sec) {
    if (!sec || typeof sec !== 'number') return 'Reciente';
    try {
      const d = new Date(sec * 1000);
      const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      return d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
    } catch (_) {
      return 'Reciente';
    }
  }

  function formatTimeStamp(ms) {
    if (!ms) return '';
    try {
      const d = new Date(ms);
      return d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    } catch (_) {
      return '';
    }
  }

  /**
   * Resuelve plantillas dinámicas {{model}}, {{lineup}}, {{context}} y {{releaseDate}}
   * para que todas las descripciones se refresquen solas al sincronizar con OpenRouter.
   */
  function resolvePlatformTemplates(tool) {
    const lineupStr = Array.isArray(tool.lineup) && tool.lineup.length
      ? tool.lineup.slice(0, 3).join(', ')
      : tool.model;
    const ctxStr = tool.contextText || 'contexto amplio';
    const relStr = tool.releaseDate || DATA_SNAPSHOT_LABEL;

    function applyTokens(tpl) {
      return String(tpl)
        .replace(/\{\{model\}\}/g, tool.model || '')
        .replace(/\{\{lineup\}\}/g, lineupStr)
        .replace(/\{\{context\}\}/g, ctxStr)
        .replace(/\{\{releaseDate\}\}/g, relStr);
    }

    if (tool.summaryTemplate) {
      tool.summary = applyTokens(tool.summaryTemplate);
    }
    if (tool.subModelsTemplate) {
      tool.subModels = applyTokens(tool.subModelsTemplate);
    }
  }

  /**
   * Resuelve referencias {{id}} en textos globales (Recomendador, Nota de Transparencia, etc.)
   */
  function resolveGlobalText(template) {
    return String(template || '').replace(/\{\{([a-z0-9_-]+)\}\}/gi, function (_, id) {
      const found = platforms.find(function (p) { return p.id === id; });
      if (!found) return id;
      return found.name + ' (' + found.model + ')';
    });
  }

  function mergePlatformOverrides(baseList, incomingList) {
    const map = new Map();
    baseList.forEach(function (item) {
      map.set(item.id, item);
    });
    incomingList.forEach(function (inc) {
      if (!inc || typeof inc !== 'object' || !inc.id) return;
      const existing = map.get(inc.id);
      if (existing) {
        const merged = Object.assign({}, existing, inc);
        if (!Array.isArray(merged.pros)) merged.pros = existing.pros;
        if (!Array.isArray(merged.cons)) merged.cons = existing.cons;
        if (!Array.isArray(merged.priceTags)) merged.priceTags = existing.priceTags;
        map.set(inc.id, merged);
      } else if (inc.name && inc.category) {
        map.set(inc.id, Object.assign({
          rank: null,
          rank3d: null,
          isMultiModel: false,
          company: inc.company || 'Independiente',
          domain: inc.domain || '',
          monogram: (inc.name || 'IA').slice(0, 2).toUpperCase(),
          brandColor: '#38bdf8',
          logoType: 'favicon',
          desktopApp: Boolean(inc.desktopApp),
          desktopNote: inc.desktopNote || 'Plataforma Web',
          openRouterPrefixes: [],
          model: inc.model || 'Modelo actual',
          lineup: [inc.model || 'Modelo actual'],
          subModels: inc.subModels || '',
          contextText: inc.contextText || '',
          aaIndex: typeof inc.aaIndex === 'number' ? inc.aaIndex : null,
          aaExact: typeof inc.aaExact === 'number' ? inc.aaExact : (typeof inc.aaIndex === 'number' ? inc.aaIndex : null),
          aaDetail: inc.aaDetail || '',
          lmArena: typeof inc.lmArena === 'number' ? inc.lmArena : null,
          lmArenaNote: inc.lmArenaNote || '',
          rankBadge: inc.rankBadge || inc.category,
          releaseDate: inc.releaseDate || DATA_SNAPSHOT_LABEL,
          pricingType: inc.pricingType || 'Freemium',
          priceTags: Array.isArray(inc.priceTags) ? inc.priceTags : [inc.pricingType || 'Freemium'],
          priceText: inc.priceText || 'Consultar sitio',
          summary: inc.summary || '',
          pros: Array.isArray(inc.pros) ? inc.pros : [],
          cons: Array.isArray(inc.cons) ? inc.cons : [],
          url: inc.url || '#'
        }, inc));
      }
    });
    return Array.from(map.values());
  }

  function loadCatalog() {
    const saved = safeReadJson(CUSTOM_CATALOG_KEY);
    const list = (Array.isArray(saved) && saved.length > 0)
      ? mergePlatformOverrides(deepClone(DEFAULT_PLATFORMS), saved)
      : deepClone(DEFAULT_PLATFORMS);
    list.forEach(resolvePlatformTemplates);
    return list;
  }

  let platforms = loadCatalog();

  function sanitizeOwnedIds(ids) {
    const validSet = new Set(platforms.map(function (t) { return t.id; }));
    const seen = new Set();
    const out = [];
    ids.forEach(function (rawId) {
      const id = rawId === 'mistral' ? 'lechat' : rawId;
      if (validSet.has(id) && !seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    });
    return out;
  }

  function loadOwnedIds() {
    const v5 = safeReadJson(OWNED_KEY);
    if (Array.isArray(v5)) {
      return sanitizeOwnedIds(v5);
    }
    for (let i = 0; i < LEGACY_OWNED_KEYS.length; i++) {
      const legacy = safeReadJson(LEGACY_OWNED_KEYS[i]);
      if (Array.isArray(legacy)) {
        const migrated = sanitizeOwnedIds(legacy);
        safeWriteJson(OWNED_KEY, migrated);
        return migrated;
      }
    }
    safeWriteJson(OWNED_KEY, DEFAULT_OWNED);
    return DEFAULT_OWNED.slice();
  }

  function loadSourcesConfig() {
    const cfg = safeReadJson(SOURCES_CONFIG_KEY);
    return {
      feedUrl: cfg && typeof cfg.feedUrl === 'string' ? cfg.feedUrl : '',
      aaApiKey: cfg && typeof cfg.aaApiKey === 'string' ? cfg.aaApiKey : ''
    };
  }

  function loadLiveCache() {
    const cache = safeReadJson(LIVE_CACHE_KEY);
    if (!cache || typeof cache !== 'object') return null;
    return cache;
  }

  // =========================================================================
  // 3. ESTADO GLOBAL Y REFERENCIAS AL DOM
  // =========================================================================
  const state = {
    search: '',
    category: 'Todas',
    status: 'all',
    price: 'Todos',
    onlyDesktop: false,
    sort: 'aa-desc',
    podiumTab: 'llm',
    activeRecId: null,
    toolCategory: 'all',
    ownedIds: loadOwnedIds(),
    compareIds: [],
    sourcesCfg: loadSourcesConfig(),
    liveCache: loadLiveCache(),
    syncStatus: 'local',
    syncNotes: [],
    hydratedCount: 0,
    latestSyncDateLabel: DATA_SNAPSHOT_LABEL,
    radarOpen: false,
    isSyncing: false
  };

  const el = {
    appVersionText: document.getElementById('app-version-text'),
    headerOwnedPill: document.getElementById('header-owned-pill'),
    syncStatusBadge: document.getElementById('sync-status-badge'),
    syncStatusMeta: document.getElementById('sync-status-meta'),
    radarToggleBtn: document.getElementById('radar-toggle-btn'),
    radarDrawer: document.getElementById('radar-drawer'),
    radarTimestamp: document.getElementById('radar-timestamp'),
    radarGrid: document.getElementById('radar-grid'),
    syncNowBtn: document.getElementById('sync-now-btn'),
    sourcesOpenBtn: document.getElementById('sources-open-btn'),
    transparencyToggle: document.getElementById('transparency-toggle'),
    transparencyLabel: document.getElementById('transparency-label'),
    transparencyBody: document.getElementById('transparency-body'),
    transparencyMuseText: document.getElementById('transparency-muse-text'),
    progressPercent: document.getElementById('progress-percent'),
    progressHeadline: document.getElementById('progress-headline'),
    progressBarFill: document.getElementById('progress-bar-fill'),
    statusFilterChips: document.getElementById('status-filter-chips'),
    podiumTitle: document.getElementById('podium-title'),
    podiumDataBadge: document.getElementById('podium-data-badge'),
    podiumSubtitle: document.getElementById('podium-subtitle'),
    tabPodiumLlm: document.getElementById('tab-podium-llm'),
    tabPodium3d: document.getElementById('tab-podium-3d'),
    podiumList: document.getElementById('podium-list'),
    podiumBlenderTip: document.getElementById('podium-blender-tip'),
    recommenderButtons: document.getElementById('recommender-buttons'),
    recommenderBanner: document.getElementById('recommender-banner'),
    clearRecBtn: document.getElementById('clear-rec-btn'),
    searchInput: document.getElementById('search-input'),
    sortSelect: document.getElementById('sort-select'),
    categoryChips: document.getElementById('category-chips'),
    priceChips: document.getElementById('price-chips'),
    desktopFilterBtn: document.getElementById('desktop-filter-btn'),
    resultsCounter: document.getElementById('results-counter'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    cardsGrid: document.getElementById('cards-grid'),
    emptyState: document.getElementById('empty-state'),
    emptyResetBtn: document.getElementById('empty-reset-btn'),
    toolsCategoryChips: document.getElementById('tools-category-chips'),
    toolsGrid: document.getElementById('tools-grid'),
    workflowsGrid: document.getElementById('workflows-grid'),
    appFooter: document.getElementById('app-footer'),
    compareBar: document.getElementById('compare-bar'),
    compareChips: document.getElementById('compare-chips'),
    compareClearBtn: document.getElementById('compare-clear-btn'),
    compareOpenBtn: document.getElementById('compare-open-btn'),
    detailModal: document.getElementById('detail-modal'),
    detailModalContent: document.getElementById('detail-modal-content'),
    compareModal: document.getElementById('compare-modal'),
    compareModalClose: document.getElementById('compare-modal-close'),
    compareModalBody: document.getElementById('compare-modal-body'),
    sourcesModal: document.getElementById('sources-modal'),
    sourcesModalClose: document.getElementById('sources-modal-close'),
    feedUrlInput: document.getElementById('feed-url-input'),
    aaKeyInput: document.getElementById('aa-key-input'),
    saveSourcesBtn: document.getElementById('save-sources-btn'),
    clearSourcesBtn: document.getElementById('clear-sources-btn'),
    exportJsonBtn: document.getElementById('export-json-btn'),
    importJsonBtn: document.getElementById('import-json-btn'),
    importJsonFile: document.getElementById('import-json-file'),
    restoreSnapshotBtn: document.getElementById('restore-snapshot-btn'),
    iatlasCloudSaveBtn: document.getElementById('iatlas-cloud-save-btn'),
    iatlasCloudBox: document.getElementById('iatlas-cloud-box'),
    iatlasCloudStatus: document.getElementById('iatlas-cloud-status'),
    iatlasModalCloudSave: document.getElementById('iatlas-modal-cloud-save'),
    iatlasModalCloudLoad: document.getElementById('iatlas-modal-cloud-load'),
    rdevAuthBtn: document.getElementById('rdev-auth-btn'),
    toast: document.getElementById('toast')
  };

  let toastTimer = null;
  function showToast(msg) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.classList.add('hidden');
    }, 2600);
  }

  function applyBrandingLabels() {
    const versionBadgeLabel = APP_VERSION + ' · ' + APP_RELEASE_NAME;
    const isLive = state.syncStatus === 'live' && state.hydratedCount > 0;
    const refLabel = isLive
      ? '🟢 En vivo · ' + state.latestSyncDateLabel
      : '📊 Base ' + DATA_SNAPSHOT_LABEL;

    if (el.appVersionText) el.appVersionText.textContent = versionBadgeLabel;
    if (el.podiumDataBadge) el.podiumDataBadge.textContent = refLabel;

    if (el.transparencyMuseText) {
      const museObj = platforms.find(function (p) { return p.id === 'muse'; }) || {};
      const metaObj = platforms.find(function (p) { return p.id === 'meta-ai'; }) || {};
      el.transparencyMuseText.innerHTML =
        '<strong>Muse</strong> es la app agente autónoma de Meta (' +
        escapeHtml(museObj.model || 'Muse Wonder Full') +
        '). Por separado, <strong>Meta AI</strong> (' +
        escapeHtml(metaObj.model || 'Meta AI Chat') +
        ') es el chat rápido gratuito en WhatsApp, Instagram y Web. Ambos se mantienen separados en IAtlas.';
    }

    if (el.appFooter) {
      el.appFooter.innerHTML =
        '<strong>IAtlas ' + escapeHtml(versionBadgeLabel) + '</strong> · RDev × Gemini • Hub · ' +
        platforms.length + ' IAs + ' + AI_TOOLS.length + ' Herramientas · ' +
        (isLive
          ? 'Auto-actualizado en vivo (' + escapeHtml(state.latestSyncDateLabel) + ')'
          : 'Base verificada: ' + escapeHtml(DATA_SNAPSHOT_LABEL));
    }
  }

  // =========================================================================
  // 4. AUTO-SYNC EN VIVO + AUTO-HIDRATACIÓN DE MODELOS Y TEXTOS
  // =========================================================================
  function fetchWithTimeout(url, options, timeoutMs) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(function () { controller.abort(); }, timeoutMs) : null;
    const opts = Object.assign({}, options || {});
    if (controller) opts.signal = controller.signal;
    return fetch(url, opts).finally(function () {
      if (timer) clearTimeout(timer);
    });
  }

  function processOpenRouterModels(rawModels) {
    const byToolId = {};
    const radarItems = [];
    const hydrationById = {};

    const validModels = rawModels
      .filter(function (m) {
        if (!m || typeof m.id !== 'string') return false;
        return !/(:free|:beta|:extended|embedding|moderation|guard)/i.test(m.id);
      })
      .sort(function (a, b) {
        const ca = typeof a.created === 'number' ? a.created : 0;
        const cb = typeof b.created === 'number' ? b.created : 0;
        return cb - ca;
      });

    // 1. Radar de Lanzamientos por laboratorio (Muse y Meta AI separados)
    OPENROUTER_LABS.forEach(function (lab) {
      const matches = validModels.filter(function (m) {
        const lower = m.id.toLowerCase();
        return lab.prefixes.some(function (pref) { return lower.indexOf(pref) === 0; });
      });
      if (matches.length === 0) return;

      const newest = matches[0];
      const entry = {
        labLabel: lab.label,
        modelId: newest.id,
        modelName: cleanModelName(newest.name, newest.id),
        created: typeof newest.created === 'number' ? newest.created : null,
        contextLength: typeof newest.context_length === 'number' ? newest.context_length : null,
        pricingText: formatApiPricing(newest.pricing),
        primaryToolId: lab.toolIds[0]
      };

      radarItems.push(entry);
      lab.toolIds.forEach(function (tid) {
        byToolId[tid] = entry;
      });
    });

    radarItems.sort(function (a, b) {
      return (b.created || 0) - (a.created || 0);
    });

    // 2. Auto-hidratación para cada plataforma con syncRule
    const baseRuleById = {};
    DEFAULT_PLATFORMS.forEach(function (dp) {
      if (dp && dp.id && dp.syncRule) baseRuleById[dp.id] = dp.syncRule;
    });

    platforms.forEach(function (tool) {
      const candidateRule = tool.syncRule;
      const hasValidRule = candidateRule &&
        Array.isArray(candidateRule.prefixes) &&
        (!candidateRule.flagshipRx || typeof candidateRule.flagshipRx.test === 'function') &&
        (!candidateRule.excludeRx || typeof candidateRule.excludeRx.test === 'function');
      const rule = hasValidRule ? candidateRule : baseRuleById[tool.id];
      if (!rule || !Array.isArray(rule.prefixes) || !rule.prefixes.length) return;

      const providerModels = validModels.filter(function (m) {
        const lower = m.id.toLowerCase();
        const matchPref = rule.prefixes.some(function (p) { return lower.indexOf(p) === 0; });
        if (!matchPref) return false;
        if (rule.excludeRx && typeof rule.excludeRx.test === 'function' && rule.excludeRx.test(lower)) return false;
        return true;
      });

      if (!providerModels.length) return;

      const flagships = (rule.flagshipRx && typeof rule.flagshipRx.test === 'function')
        ? providerModels.filter(function (m) {
            return rule.flagshipRx.test(m.id) || rule.flagshipRx.test(m.name || '');
          })
        : providerModels;

      const chosenPool = flagships.length ? flagships : providerModels;
      const newest = chosenPool[0];

      const uniqueLineup = [];
      for (let i = 0; i < chosenPool.length; i++) {
        const cname = cleanModelName(chosenPool[i].name, chosenPool[i].id);
        if (uniqueLineup.indexOf(cname) === -1) uniqueLineup.push(cname);
        if (uniqueLineup.length >= 3) break;
      }

      hydrationById[tool.id] = {
        model: cleanModelName(newest.name, newest.id),
        lineup: uniqueLineup,
        contextText: newest.context_length ? formatContextLength(newest.context_length) : null,
        releaseDate: newest.created ? formatEpochDate(newest.created) : null,
        liveModelId: newest.id,
        livePricing: formatApiPricing(newest.pricing)
      };
    });

    return {
      syncedAt: Date.now(),
      totalScanned: rawModels.length,
      latestDateLabel: radarItems[0] && radarItems[0].created
        ? formatEpochDate(radarItems[0].created)
        : DATA_SNAPSHOT_LABEL,
      byToolId: byToolId,
      radarItems: radarItems,
      hydrationById: hydrationById
    };
  }

  function applyHydrationFromCache(cache) {
    if (!cache || !cache.hydrationById) return 0;
    let count = 0;
    platforms.forEach(function (tool) {
      const h = cache.hydrationById[tool.id];
      if (!h) return;
      if (h.model) tool.model = h.model;
      if (Array.isArray(h.lineup) && h.lineup.length) tool.lineup = h.lineup;
      if (h.contextText) tool.contextText = h.contextText;
      if (h.releaseDate) tool.releaseDate = h.releaseDate;
      tool.liveSynced = true;
      tool.liveModelId = h.liveModelId || '';
      if (h.livePricing) tool.livePricing = h.livePricing;
      resolvePlatformTemplates(tool);
      count++;
    });

    state.hydratedCount = count;
    if (cache.latestDateLabel) {
      state.latestSyncDateLabel = cache.latestDateLabel;
    }
    try {
      window.dispatchEvent(new CustomEvent('iatlas:updated', { detail: { count: count } }));
    } catch (_) {}
    return count;
  }

  function applyArtificialAnalysisModels(aaData) {
    if (!Array.isArray(aaData) || aaData.length === 0) return 0;
    const matcherMap = {
      claude: ['claude', 'anthropic'],
      chatgpt: ['gpt-', 'openai'],
      gemini: ['gemini', 'google'],
      muse: ['muse'],
      kimi: ['kimi', 'moonshot'],
      qwen: ['qwen'],
      grok: ['grok'],
      deepseek: ['deepseek'],
      lechat: ['mistral']
    };

    let updatedCount = 0;
    Object.keys(matcherMap).forEach(function (toolId) {
      const keywords = matcherMap[toolId];
      const candidates = aaData.filter(function (m) {
        const name = String((m && (m.name || m.slug || '')) || '').toLowerCase();
        const creator = String((m && m.model_creator && m.model_creator.name) || '').toLowerCase();
        const score = m && m.evaluations && typeof m.evaluations.artificial_analysis_intelligence_index === 'number'
          ? m.evaluations.artificial_analysis_intelligence_index
          : null;
        if (score === null) return false;
        return keywords.some(function (k) { return name.indexOf(k) !== -1 || creator.indexOf(k) !== -1; });
      });

      if (candidates.length === 0) return;

      candidates.sort(function (a, b) {
        return b.evaluations.artificial_analysis_intelligence_index - a.evaluations.artificial_analysis_intelligence_index;
      });

      const best = candidates[0];
      const tool = platforms.find(function (t) { return t.id === toolId; });
      if (tool) {
        const rawScore = best.evaluations.artificial_analysis_intelligence_index;
        tool.model = best.name || tool.model;
        tool.aaExact = Number(rawScore.toFixed(1));
        tool.aaIndex = Math.round(rawScore);
        tool.aaDetail = rawScore.toFixed(1) + '% (API AA)';
        resolvePlatformTemplates(tool);
        updatedCount++;
      }
    });

    return updatedCount;
  }

  async function runLiveSync(force) {
    if (state.isSyncing) return;

    const now = Date.now();
    const cached = state.liveCache;
    const hasFreshCache = cached && cached.syncedAt && (now - cached.syncedAt) < AUTO_SYNC_INTERVAL_MS && cached.hydrationById;

    if (!force && hasFreshCache && !state.sourcesCfg.feedUrl && !state.sourcesCfg.aaApiKey) {
      applyHydrationFromCache(cached);
      state.syncStatus = 'live';
      state.syncNotes = ['Auto-hidratado (' + state.hydratedCount + ' IAs)'];
      renderAll();
      return;
    }

    state.isSyncing = true;
    state.syncStatus = 'loading';
    state.syncNotes = [];
    renderSyncBar();

    let openRouterOk = false;
    let feedOk = false;
    let aaOk = false;

    try {
      const res = await fetchWithTimeout('https://openrouter.ai/api/v1/models', {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
      }, 9000);

      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.data) && json.data.length > 0) {
          const processed = processOpenRouterModels(json.data);
          state.liveCache = processed;
          safeWriteJson(LIVE_CACHE_KEY, processed);
          const count = applyHydrationFromCache(processed);
          openRouterOk = true;
          state.syncNotes.push(count + ' IAs auto-actualizadas');
        }
      }
    } catch (_) {
      // Respaldo silencioso si no hay conexión o CORS bloqueado
    }

    if (state.sourcesCfg.feedUrl) {
      try {
        const feedRes = await fetchWithTimeout(state.sourcesCfg.feedUrl, {
          method: 'GET',
          headers: { 'Accept': 'application/json' }
        }, 8000);
        if (feedRes.ok) {
          const feedJson = await feedRes.json();
          const incoming = Array.isArray(feedJson)
            ? feedJson
            : (feedJson && Array.isArray(feedJson.platforms) ? feedJson.platforms : null);
          if (incoming && incoming.length > 0) {
            platforms = mergePlatformOverrides(deepClone(DEFAULT_PLATFORMS), incoming);
            platforms.forEach(resolvePlatformTemplates);
            safeWriteJson(CUSTOM_CATALOG_KEY, platforms);
            feedOk = true;
            state.syncNotes.push('Feed JSON aplicado');
          }
        }
      } catch (_) {
        state.syncNotes.push('Feed JSON inaccesible');
      }
    }

    if (state.sourcesCfg.aaApiKey) {
      try {
        const aaRes = await fetchWithTimeout('https://artificialanalysis.ai/api/v2/language/models', {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
            'x-api-key': state.sourcesCfg.aaApiKey
          }
        }, 8000);
        if (aaRes.ok) {
          const aaJson = await aaRes.json();
          const list = Array.isArray(aaJson) ? aaJson : (aaJson && Array.isArray(aaJson.data) ? aaJson.data : []);
          const changed = applyArtificialAnalysisModels(list);
          if (changed > 0) {
            aaOk = true;
            state.syncNotes.push('AA API (' + changed + ' modelos)');
          }
        }
      } catch (_) {
        state.syncNotes.push('AA API bloqueada por CORS/clave');
      }
    }

    state.isSyncing = false;

    if (openRouterOk || feedOk || aaOk) {
      state.syncStatus = 'live';
      if (feedOk || aaOk) {
        try { window.dispatchEvent(new CustomEvent('iatlas:updated', { detail: { count: state.hydratedCount } })); } catch (_) {}
      }
      if (force) {
        showToast('Auto-Sync listo: textos y modelos actualizados en vivo.');
      }
    } else {
      if (cached && cached.hydrationById) {
        applyHydrationFromCache(cached);
      }
      state.syncStatus = 'local';
      if (force) {
        showToast('Modo local activo · Base: ' + DATA_SNAPSHOT_LABEL);
      }
    }

    renderAll();
  }

  function renderSyncBar() {
    if (!el.syncNowBtn) return;
    el.syncNowBtn.disabled = state.isSyncing;
    el.syncNowBtn.textContent = state.isSyncing ? '⏳ Sincronizando...' : '🔄 Sincronizar';

    const cache = state.liveCache;
    const radarCount = cache && Array.isArray(cache.radarItems) ? cache.radarItems.length : 0;

    if (state.syncStatus === 'loading') {
      el.syncStatusBadge.className = 'sync-badge loading';
      el.syncStatusBadge.textContent = '📡 Auto-Sync · Actualizando modelos y textos...';
      el.syncStatusMeta.textContent = 'Consultando OpenRouter API en tiempo real';
    } else if (state.syncStatus === 'live' && cache && cache.syncedAt) {
      el.syncStatusBadge.className = 'sync-badge live';
      el.syncStatusBadge.textContent = '📡 Auto-Sync · En vivo · ' + formatTimeStamp(cache.syncedAt);
      const extra = state.syncNotes.length > 0 ? ' · ' + state.syncNotes.join(' · ') : '';
      el.syncStatusMeta.textContent = (cache.totalScanned || 0) + ' modelos rastreados' + extra;
    } else {
      el.syncStatusBadge.className = 'sync-badge local';
      el.syncStatusBadge.textContent = '📡 Snapshot local · ' + DATA_SNAPSHOT_LABEL;
      el.syncStatusMeta.textContent = cache && cache.syncedAt
        ? 'Último radar guardado: ' + formatTimeStamp(cache.syncedAt)
        : 'Catálogo verificado · ' + DATA_SNAPSHOT_LABEL;
    }

    if (radarCount > 0) {
      el.radarToggleBtn.classList.remove('hidden');
      el.radarToggleBtn.setAttribute('aria-expanded', String(state.radarOpen));
      el.radarToggleBtn.textContent = '🆕 Radar de Lanzamientos (' + radarCount + ') ' + (state.radarOpen ? '▴' : '▾');
      el.radarTimestamp.textContent = 'Actualizado a las ' + formatTimeStamp(cache.syncedAt);

      el.radarGrid.innerHTML = cache.radarItems.map(function (item) {
        return (
          '<button type="button" class="radar-item" data-open-detail="' + escapeHtml(item.primaryToolId) + '">' +
            '<div class="radar-item-top">' +
              '<span class="radar-lab">' + escapeHtml(item.labLabel) + '</span>' +
              '<span class="radar-date">' + escapeHtml(formatEpochDate(item.created)) + '</span>' +
            '</div>' +
            '<div class="radar-model">' + escapeHtml(item.modelName) + '</div>' +
            '<div class="radar-ctx">Contexto: ' + escapeHtml(formatContextLength(item.contextLength)) + (item.pricingText ? ' · ' + escapeHtml(item.pricingText) : '') + '</div>' +
          '</button>'
        );
      }).join('');
    } else {
      el.radarToggleBtn.classList.add('hidden');
      state.radarOpen = false;
    }

    el.radarDrawer.classList.toggle('hidden', !state.radarOpen || radarCount === 0);
  }

  // =========================================================================
  // 5. LOGOS OFICIALES (MUSE SVG, GITHUB COPILOT, MS COPILOT + FALLBACK JS)
  // =========================================================================
  function getMedalLabel(rank) {
    if (rank === 1) return '🥇 #1';
    if (rank === 2) return '🥈 #2';
    if (rank === 3) return '🥉 #3';
    return '#' + rank;
  }

  function getRankBadgeClass(rank) {
    if (rank === 1) return 'badge-rank-gold';
    if (rank === 2) return 'badge-rank-silver';
    if (rank === 3) return 'badge-rank-bronze';
    return 'badge-rank';
  }

  function getMuseSvg() {
    return (
      '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-label="Logo oficial de Muse">' +
        '<path d="M 15 47 C 22 33, 30 21, 34 21 C 38 21, 29 75, 34 75 C 39 75, 52 24, 57 24 C 61 24, 53 75, 57 75 C 62 75, 71 31, 75 31 C 79 31, 72 75, 76 75 C 80 75, 86 60, 90 52" ' +
        'fill="none" stroke="url(#museGradGlobal)" stroke-width="11.5" stroke-linecap="round" stroke-linejoin="round" />' +
      '</svg>'
    );
  }

  function getGithubCopilotSvg() {
    return (
      '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="#1f2328" aria-label="Logo oficial de GitHub Copilot">' +
        '<path d="M9.75 14a.75.75 0 0 1 .75.75v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 .75-.75Z"/>' +
        '<path d="M14.25 14a.75.75 0 0 1 .75.75v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 .75-.75Z"/>' +
        '<path d="M23.922 16.992c-.861 1.495-5.859 5.023-11.922 5.023-6.063 0-11.061-3.528-11.922-5.023A.641.641 0 0 1 0 16.736v-2.869a.841.841 0 0 1 .053-.22c.372-.935 1.347-2.292 2.605-2.656.167-.429.414-1.055.644-1.517a10.195 10.195 0 0 1-.052-1.086c0-1.331.282-2.499 1.132-3.368.397-.406.89-.717 1.474-.952 1.399-1.136 3.392-2.093 6.122-2.093 2.731 0 4.767.957 6.166 2.093.584.235 1.077.546 1.474.952.85.869 1.132 2.037 1.132 3.368 0 .368-.014.733-.052 1.086.23.462.477 1.088.644 1.517 1.258.364 2.233 1.721 2.605 2.656a.832.832 0 0 1 .053.22v2.869a.641.641 0 0 1-.078.256ZM12.172 11h-.344a4.323 4.323 0 0 1-.355.508C10.703 12.455 9.555 13 7.965 13c-1.725 0-2.989-.359-3.782-1.259a2.005 2.005 0 0 1-.085-.104L4 11.741v6.585c1.435.779 4.514 2.179 8 2.179 3.486 0 6.565-1.4 8-2.179v-6.585l-.098-.104s-.033.045-.085.104c-.793.9-2.057 1.259-3.782 1.259-1.59 0-2.738-.545-3.508-1.492a4.323 4.323 0 0 1-.355-.508h-.016.016Zm.641-2.935c.136 1.057.403 1.913.878 2.497.442.544 1.134.938 2.344.938 1.573 0 2.292-.337 2.657-.751.384-.435.558-1.15.558-2.361 0-1.14-.243-1.847-.705-2.319-.477-.488-1.319-.862-2.824-1.025-1.487-.161-2.192.138-2.533.529-.269.307-.437.808-.438 1.578v.021c0 .265.021.562.063.893Zm-1.626 0c.042-.331.063-.628.063-.894v-.02c-.001-.77-.169-1.271-.438-1.578-.341-.391-1.046-.69-2.533-.529-1.505.163-2.347.537-2.824 1.025-.462.472-.705 1.179-.705 2.319 0 1.211.175 1.926.558 2.361.365.414 1.084.751 2.657.751 1.21 0 1.902-.394 2.344-.938.475-.584.742-1.44.878-2.497Z"/>' +
      '</svg>'
    );
  }

  function getMsCopilotFallbackSvg() {
    return (
      '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-label="Logo de Microsoft Copilot">' +
        '<path d="M 24 68 C 14 50, 22 24, 46 22 C 62 20, 68 34, 56 46 C 46 56, 36 74, 24 68 Z" fill="url(#msCopGrad1)" />' +
        '<path d="M 76 32 C 86 50, 78 76, 54 78 C 38 80, 32 66, 44 54 C 54 44, 64 26, 76 32 Z" fill="url(#msCopGrad2)" />' +
        '<path d="M 38 28 C 52 18, 72 22, 76 36 C 64 38, 52 44, 44 52 C 34 44, 30 34, 38 28 Z" fill="url(#msCopGrad3)" opacity="0.92" />' +
      '</svg>'
    );
  }

  function getMonogramSvg(monogram, color) {
    return (
      '<svg class="mono-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<rect width="64" height="64" rx="14" fill="' + escapeHtml(color || '#334155') + '" />' +
        '<text x="32" y="34" text-anchor="middle" dominant-baseline="central" fill="#ffffff" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif" font-size="25" font-weight="800">' +
          escapeHtml(monogram || 'IA') +
        '</text>' +
      '</svg>'
    );
  }

  function getLogoHtml(tool, sizeClass) {
    const cls = 'logo-box' + (sizeClass ? ' ' + sizeClass : '');
    if (tool.logoType === 'muse-svg' || tool.id === 'muse') {
      return '<div class="' + cls + '">' + getMuseSvg() + '</div>';
    }
    if (tool.logoType === 'github-copilot-svg' || tool.id === 'github-copilot') {
      return '<div class="' + cls + '">' + getGithubCopilotSvg() + '</div>';
    }
    const faviconUrl = 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(tool.domain || '') + '&sz=128';
    const fallbackAttr = (tool.logoType === 'ms-copilot' || tool.id === 'ms-copilot') ? ' data-fallback-svg="ms-copilot"' : '';
    return (
      '<div class="' + cls + '">' +
        '<img class="js-favicon" src="' + faviconUrl + '" alt="Logo de ' + escapeHtml(tool.name) + '" ' +
        'data-monogram="' + escapeHtml(tool.monogram || 'IA') + '" data-color="' + escapeHtml(tool.brandColor || '#334155') + '"' + fallbackAttr + ' loading="lazy" />' +
      '</div>'
    );
  }

  function attachFaviconFallbacks(container) {
    if (!container) return;
    const imgs = container.querySelectorAll('img.js-favicon');
    imgs.forEach(function (img) {
      function applyFallback() {
        const parent = img.parentElement;
        if (!parent) return;
        if (img.dataset.fallbackSvg === 'ms-copilot') {
          parent.innerHTML = getMsCopilotFallbackSvg();
          return;
        }
        parent.innerHTML = getMonogramSvg(img.dataset.monogram, img.dataset.color);
      }

      img.addEventListener('error', applyFallback);
      img.addEventListener('load', function () {
        if (img.naturalWidth <= 16 || img.naturalHeight <= 16) applyFallback();
      });

      if (img.complete && (img.naturalWidth <= 16 || img.naturalHeight <= 16)) {
        applyFallback();
      }
    });
  }

  // =========================================================================
  // 6. RENDERIZADO DE COLECCIÓN, PODIO, RECOMENDADOR, FILTROS Y TARJETAS
  // =========================================================================
  function renderCollection() {
    const total = platforms.length;
    const ownedCount = state.ownedIds.length;
    const pct = total > 0 ? Math.round((ownedCount / total) * 100) : 0;

    el.headerOwnedPill.textContent = ownedCount + ' / ' + total + ' en tu lista';
    el.progressPercent.textContent = pct + '%';
    el.progressHeadline.textContent = 'Tienes ' + ownedCount + ' de ' + total + ' IAs';
    el.progressBarFill.style.width = pct + '%';

    const statusOptions = [
      { id: 'all', label: 'Todas (' + total + ')' },
      { id: 'owned', label: '✓ Las que tengo (' + ownedCount + ')' },
      { id: 'discover', label: '○ Por descubrir (' + (total - ownedCount) + ')' }
    ];

    el.statusFilterChips.innerHTML = statusOptions.map(function (opt) {
      const activeCls = state.status === opt.id ? ' active-emerald' : '';
      return '<button type="button" class="chip' + activeCls + '" data-status="' + opt.id + '">' + escapeHtml(opt.label) + '</button>';
    }).join('');
  }

  function getTop6DistinctLLMs() {
    const seenIds = new Set();
    return platforms
      .filter(function (item) {
        return item.category === 'Asistentes' && typeof item.aaIndex === 'number' && !item.isMultiModel;
      })
      .sort(function (a, b) {
        const aScore = typeof a.aaExact === 'number' ? a.aaExact : a.aaIndex;
        const bScore = typeof b.aaExact === 'number' ? b.aaExact : b.aaIndex;
        return bScore - aScore;
      })
      .filter(function (item) {
        if (seenIds.has(item.id)) return false;
        seenIds.add(item.id);
        return true;
      })
      .slice(0, 6);
  }

  function renderPodium() {
    const is3d = state.podiumTab === '3d';
    el.tabPodiumLlm.className = 'podium-tab' + (is3d ? '' : ' active-llm');
    el.tabPodium3d.className = 'podium-tab' + (is3d ? ' active-3d' : '');
    el.podiumBlenderTip.classList.toggle('hidden', !is3d);
    el.podiumList.className = 'podium-list ' + (is3d ? 'grid-4' : 'grid-6');

    if (!is3d) {
      el.podiumTitle.textContent = '🏆 Podio Top 6 LLMs';
      el.podiumSubtitle.textContent = '1 modelo flagship por plataforma · Auto-actualizado en vivo · Clic para abrir ficha';

      const top6 = getTop6DistinctLLMs();

      el.podiumList.innerHTML = top6.map(function (tool, idx) {
        const rank = idx + 1;
        const widthPct = Math.min(100, Math.round((tool.aaIndex / 70) * 100));
        const isOwned = state.ownedIds.includes(tool.id);
        const medalCardCls = rank <= 3 ? ' medal-' + rank : '';
        const rankColorCls = rank === 1 ? ' gold' : rank === 2 ? ' silver' : rank === 3 ? ' bronze' : ' regular';
        const barCls = rank === 1 ? ' gold' : rank === 2 ? ' silver' : rank === 3 ? ' bronze' : '';

        return (
          '<button type="button" class="podium-card' + medalCardCls + '" data-open-detail="' + escapeHtml(tool.id) + '">' +
            '<div class="podium-card-top">' +
              '<span class="podium-rank' + rankColorCls + '">' + getMedalLabel(rank) + '</span>' +
              '<span class="podium-score">' + tool.aaIndex + ' pts</span>' +
            '</div>' +
            '<div class="podium-card-mid">' +
              getLogoHtml(tool, 'sm') +
              '<div class="podium-info">' +
                '<div class="podium-name-wrap">' +
                  '<span class="podium-name">' + escapeHtml(tool.name) + '</span>' +
                  (isOwned ? '<span class="badge badge-tuya">✓</span>' : '') +
                '</div>' +
                '<div class="podium-model">' + (tool.liveSynced ? '🟢 ' : '') + escapeHtml(tool.model) + '</div>' +
                '<div class="podium-subnote">' + escapeHtml(tool.releaseDate || tool.aaDetail || '') + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="mini-bar-track"><div class="mini-bar-fill' + barCls + '" style="width:' + widthPct + '%;"></div></div>' +
          '</button>'
        );
      }).join('');
    } else {
      el.podiumTitle.textContent = '🧊 Podio 3D & Blender';
      el.podiumSubtitle.textContent = 'Top 4 plataformas independientes para modelado 3D y exportación a Blender';

      const seen3d = new Set();
      const top3d = platforms
        .filter(function (item) {
          if (item.rank3d === null || seen3d.has(item.id)) return false;
          seen3d.add(item.id);
          return true;
        })
        .sort(function (a, b) { return a.rank3d - b.rank3d; });

      el.podiumList.innerHTML = top3d.map(function (tool) {
        const isOwned = state.ownedIds.includes(tool.id);
        const rankColorCls = tool.rank3d === 1 ? ' gold' : tool.rank3d === 2 ? ' silver' : tool.rank3d === 3 ? ' bronze' : ' regular';
        return (
          '<button type="button" class="podium-card is-3d" data-open-detail="' + escapeHtml(tool.id) + '">' +
            '<span class="podium-rank' + rankColorCls + '">' + getMedalLabel(tool.rank3d) + '</span>' +
            getLogoHtml(tool, 'sm') +
            '<div class="podium-info">' +
              '<div class="podium-3d-row">' +
                '<div class="podium-name-wrap">' +
                  '<span class="podium-name">' + escapeHtml(tool.name) + '</span>' +
                  (isOwned ? '<span class="badge badge-tuya">✓</span>' : '') +
                '</div>' +
              '</div>' +
              '<div class="podium-3d-model">' + escapeHtml(tool.model) + '</div>' +
              '<div class="podium-3d-desc">' + escapeHtml(tool.summary) + '</div>' +
            '</div>' +
          '</button>'
        );
      }).join('');
    }

    attachFaviconFallbacks(el.podiumList);
  }

  function renderRecommender() {
    el.recommenderButtons.innerHTML = RECOMMENDATIONS.map(function (rec) {
      const isActive = state.activeRecId === rec.id;
      let activeCls = '';
      if (isActive) {
        if (rec.id === '3d-blender') activeCls = ' active-orange';
        else if (rec.id === 'coding') activeCls = ' active-emerald';
        else if (rec.id === 'research') activeCls = ' active-violet';
        else if (rec.id === 'images') activeCls = ' active-pink';
        else if (rec.id === 'video-audio') activeCls = ' active-amber';
        else activeCls = ' active-cyan';
      }
      return '<button type="button" class="chip' + activeCls + '" data-rec="' + rec.id + '">' + escapeHtml(rec.label) + '</button>';
    }).join('');

    const activeRec = RECOMMENDATIONS.find(function (r) { return r.id === state.activeRecId; });
    if (activeRec) {
      const text = resolveGlobalText(activeRec.explanationTemplate || activeRec.explanation || '');
      el.recommenderBanner.innerHTML = '<strong>Recomendación:</strong> ' + escapeHtml(text);
      el.recommenderBanner.classList.remove('hidden');
      el.clearRecBtn.classList.remove('hidden');
    } else {
      el.recommenderBanner.classList.add('hidden');
      el.clearRecBtn.classList.add('hidden');
    }
  }

  function renderFilterChips() {
    el.categoryChips.innerHTML = CATEGORIES.map(function (cat) {
      const cls = state.category === cat.id ? ' ' + cat.activeCls : '';
      return '<button type="button" class="chip' + cls + '" data-category="' + escapeHtml(cat.id) + '">' + cat.icon + ' ' + escapeHtml(cat.label) + '</button>';
    }).join('');

    el.priceChips.innerHTML = PRICE_FILTERS.map(function (price) {
      const cls = state.price === price ? ' active-cyan' : '';
      return '<button type="button" class="chip' + cls + '" data-price="' + escapeHtml(price) + '">' + escapeHtml(price) + '</button>';
    }).join('');

    if (el.desktopFilterBtn) {
      el.desktopFilterBtn.className = 'chip' + (state.onlyDesktop ? ' active-violet' : '');
      el.desktopFilterBtn.setAttribute('aria-pressed', String(state.onlyDesktop));
    }
  }

  function getFilteredPlatforms() {
    const q = state.search.trim().toLowerCase();
    const activeRec = RECOMMENDATIONS.find(function (r) { return r.id === state.activeRecId; });

    const list = platforms.filter(function (tool) {
      if (state.status === 'owned' && !state.ownedIds.includes(tool.id)) return false;
      if (state.status === 'discover' && state.ownedIds.includes(tool.id)) return false;
      if (state.category !== 'Todas' && tool.category !== state.category) return false;
      if (state.onlyDesktop && !tool.desktopApp) return false;
      if (state.price !== 'Todos') {
        const tags = Array.isArray(tool.priceTags) ? tool.priceTags : [tool.pricingType];
        if (!tags.includes(state.price)) return false;
      }
      if (activeRec && !activeRec.ids.includes(tool.id)) return false;

      if (q) {
        const haystack = [
          tool.name,
          tool.company,
          tool.model,
          (tool.lineup || []).join(' '),
          tool.subModels || '',
          tool.formats3d || '',
          tool.category,
          tool.summary,
          tool.desktopNote || '',
          (tool.pros || []).join(' '),
          tool.rankBadge || '',
          tool.extraBadge || '',
          tool.pricingType,
          tool.priceText
        ].join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    list.sort(function (a, b) {
      if (state.sort === 'aa-desc') {
        const aVal = typeof a.aaExact === 'number' ? a.aaExact : (typeof a.aaIndex === 'number' ? a.aaIndex : -1);
        const bVal = typeof b.aaExact === 'number' ? b.aaExact : (typeof b.aaIndex === 'number' ? b.aaIndex : -1);
        if (bVal !== aVal) return bVal - aVal;
        if (a.isMultiModel !== b.isMultiModel) return a.isMultiModel ? -1 : 1;
        if (a.rank3d !== null && b.rank3d !== null) return a.rank3d - b.rank3d;
        if (a.rank3d !== null) return -1;
        if (b.rank3d !== null) return 1;
        return a.name.localeCompare(b.name);
      }
      if (state.sort === 'elo-desc') {
        const aVal = typeof a.lmArena === 'number' ? a.lmArena : -1;
        const bVal = typeof b.lmArena === 'number' ? b.lmArena : -1;
        if (bVal !== aVal) return bVal - aVal;
        return a.name.localeCompare(b.name);
      }
      if (state.sort === 'owned-first') {
        const aOwned = state.ownedIds.includes(a.id) ? 1 : 0;
        const bOwned = state.ownedIds.includes(b.id) ? 1 : 0;
        if (bOwned !== aOwned) return bOwned - aOwned;
        const aVal = typeof a.aaExact === 'number' ? a.aaExact : -1;
        const bVal = typeof b.aaExact === 'number' ? b.aaExact : -1;
        if (bVal !== aVal) return bVal - aVal;
        return a.name.localeCompare(b.name);
      }
      return a.name.localeCompare(b.name);
    });

    return list;
  }

  function renderCards() {
    const list = getFilteredPlatforms();
    const hasFilters = Boolean(
      state.search.trim() ||
      state.category !== 'Todas' ||
      state.status !== 'all' ||
      state.price !== 'Todos' ||
      state.onlyDesktop ||
      state.activeRecId
    );

    el.resultsCounter.textContent = list.length + (list.length === 1 ? ' plataforma' : ' plataformas');
    el.resetFiltersBtn.classList.toggle('hidden', !hasFilters);

    if (list.length === 0) {
      el.cardsGrid.innerHTML = '';
      el.emptyState.classList.remove('hidden');
      return;
    }

    el.emptyState.classList.add('hidden');
    const liveByTool = (state.liveCache && state.liveCache.byToolId) ? state.liveCache.byToolId : {};

    el.cardsGrid.innerHTML = list.map(function (tool) {
      const isOwned = state.ownedIds.includes(tool.id);
      const isCompared = state.compareIds.includes(tool.id);
      const catStyles = CAT_CLASS_MAP[tool.category] || { card: 'cat-asistentes', badge: 'badge-cat-asistentes', accent: 'cyan' };
      const accessCls = ACCESS_CLASS_MAP[tool.pricingType] || 'badge-access-freemium';
      const liveInfo = liveByTool[tool.id];

      let primaryBadge = '';
      if (tool.rank !== null) {
        primaryBadge = '<span class="badge ' + getRankBadgeClass(tool.rank) + '">' + escapeHtml(tool.rankBadge || (getMedalLabel(tool.rank) + ' LLM')) + '</span>';
      } else if (tool.rank3d !== null) {
        primaryBadge = '<span class="badge badge-rank-3d">' + escapeHtml(tool.rankBadge || (getMedalLabel(tool.rank3d) + ' 3D')) + '</span>';
      } else if (tool.isMultiModel) {
        primaryBadge = '<span class="badge badge-multi">Multi-modelo</span>';
      } else if (tool.rankBadge) {
        primaryBadge = '<span class="badge ' + catStyles.badge + '">' + escapeHtml(tool.rankBadge) + '</span>';
      }

      let metricsHtml = '';
      if (typeof tool.aaIndex === 'number') {
        metricsHtml =
          '<div class="metrics-box">' +
            '<div class="metric-cell"><div class="metric-label">AA Index / Fecha</div><div class="metric-val cyan">' + tool.aaIndex + ' pts <span style="font-size:0.71rem;color:#94a3b8;font-weight:600;">(' + escapeHtml(tool.releaseDate || tool.aaDetail) + ')</span></div></div>' +
            '<div class="metric-cell"><div class="metric-label">Contexto / Elo</div><div class="metric-val">' + escapeHtml(tool.contextText || (tool.lmArena ? String(tool.lmArena) : 'N/A')) + '</div></div>' +
          '</div>';
      } else {
        metricsHtml =
          '<div class="metrics-box">' +
            '<div class="metric-cell"><div class="metric-label">Especialidad</div><div class="metric-val ' + catStyles.accent + '" style="font-size:0.78rem;">' + escapeHtml(tool.aaDetail || tool.category) + '</div></div>' +
            '<div class="metric-cell"><div class="metric-label">' + (tool.formats3d ? 'Formatos 3D' : 'Precio') + '</div><div class="metric-val" style="font-size:0.78rem;">' + escapeHtml(tool.formats3d || tool.priceText) + '</div></div>' +
          '</div>';
      }

      return (
        '<article class="ai-card ' + catStyles.card + (isOwned ? ' is-owned' : '') + (state.activeRecId ? ' is-highlighted' : '') + '" data-card-id="' + escapeHtml(tool.id) + '">' +
          '<div>' +
            '<div class="card-head">' +
              getLogoHtml(tool, '') +
              '<div class="card-title-block">' +
                '<div class="card-name-row">' +
                  '<h3 class="card-name">' + escapeHtml(tool.name) + '</h3>' +
                  primaryBadge +
                '</div>' +
                '<div class="card-company">' + escapeHtml(tool.company) + ' · <strong style="color:#e2e8f0;">' + escapeHtml(tool.model) + '</strong></div>' +
              '</div>' +
            '</div>' +

            '<div class="card-badges-row">' +
              '<span class="badge ' + catStyles.badge + '">' + escapeHtml(tool.category) + '</span>' +
              '<span class="badge ' + accessCls + '">' + escapeHtml(tool.pricingType) + '</span>' +
              (tool.desktopApp ? '<span class="badge badge-desktop">💻 App Escritorio</span>' : '') +
              (tool.extraBadge ? '<span class="badge badge-special">' + escapeHtml(tool.extraBadge) + '</span>' : '') +
              ((tool.liveSynced || liveInfo) ? '<span class="badge badge-live-tag">🟢 Auto-Sync</span>' : '') +
            '</div>' +

            '<p class="card-desc">' + escapeHtml(tool.summary) + '</p>' +
            metricsHtml +
          '</div>' +

          '<div class="card-actions">' +
            '<button type="button" class="btn-card' + (isOwned ? ' owned-active' : '') + '" data-toggle-owned="' + escapeHtml(tool.id) + '">' +
              (isOwned ? 'Ya la tengo ✓' : 'Marcar') +
            '</button>' +
            '<button type="button" class="btn-card' + (isCompared ? ' compare-active' : '') + '" data-toggle-compare="' + escapeHtml(tool.id) + '">' +
              (isCompared ? '✓ Comparando' : '+ Comparar') +
            '</button>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    attachFaviconFallbacks(el.cardsGrid);
  }

  // =========================================================================
  // 7. SUBSECCIÓN INDEPENDIENTE: HERRAMIENTAS POTENCIADAS POR IA + WORKFLOWS
  // =========================================================================
  function jumpToToolCard(toolId) {
    if (el.detailModal) el.detailModal.classList.add('hidden');
    state.toolCategory = 'all';
    renderToolsSubsection();
    const target = document.getElementById(toolId);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function renderToolsSubsection() {
    if (!el.toolsGrid) return;

    if (el.toolsCategoryChips) {
      el.toolsCategoryChips.innerHTML = TOOL_CATEGORIES.map(function (tc) {
        const cls = state.toolCategory === tc.id ? ' active-amber' : '';
        return '<button type="button" class="chip' + cls + '" data-tool-cat="' + escapeHtml(tc.id) + '">' + tc.icon + ' ' + escapeHtml(tc.label) + '</button>';
      }).join('');
    }

    const list = state.toolCategory === 'all'
      ? AI_TOOLS
      : AI_TOOLS.filter(function (t) { return t.category === state.toolCategory; });

    el.toolsGrid.innerHTML = list.map(function (tool) {
      const chipsHtml = (tool.aiLinks || []).map(function (aiId) {
        const ai = platforms.find(function (p) { return p.id === aiId; });
        if (!ai) return '';
        return (
          '<button type="button" class="tool-ai-chip" data-open-detail="' + escapeHtml(ai.id) + '" title="Abrir ficha de ' + escapeHtml(ai.name) + ' (' + escapeHtml(ai.model) + ')">' +
            escapeHtml(ai.name) +
          '</button>'
        );
      }).join('');

      return (
        '<article class="tool-card" id="' + escapeHtml(tool.id) + '">' +
          '<div style="display:flex;flex-direction:column;gap:10px;">' +
            '<div class="tool-card-top">' +
              '<div class="tool-id-row">' +
                '<div class="tool-emoji-box">' + escapeHtml(tool.emoji || '🧰') + '</div>' +
                '<div style="min-width:0;">' +
                  '<h3 class="card-name" style="font-size:0.98rem;">' + escapeHtml(tool.name) + '</h3>' +
                  '<div class="card-company">' + escapeHtml(tool.category) + '</div>' +
                '</div>' +
              '</div>' +
              '<span class="tool-type-pill">' + escapeHtml(tool.typeLabel) + '</span>' +
            '</div>' +

            '<p class="card-desc" style="margin-top:0;">' + escapeHtml(tool.desc) + '</p>' +

            '<div class="tool-conn-box"><strong>🔌 Conexión:</strong> ' + escapeHtml(tool.connection) + '</div>' +

            '<div>' +
              '<span class="filter-label" style="margin-bottom:5px;">IAs compatibles (clic para abrir ficha):</span>' +
              '<div class="tool-ai-links">' + chipsHtml + '</div>' +
            '</div>' +
          '</div>' +

          '<a href="' + escapeHtml(tool.url) + '" target="_blank" rel="noopener noreferrer" class="btn-tool-visit">Abrir sitio oficial ↗</a>' +
        '</article>'
      );
    }).join('');

    if (el.workflowsGrid) {
      el.workflowsGrid.innerHTML = WORKFLOWS.map(function (wf) {
        const stepsHtml = wf.steps.map(function (step, idx) {
          let label = step.role || '';
          let attrs = '';
          let cls = 'wf-pill';
          if (step.refType === 'ai') {
            const ai = platforms.find(function (p) { return p.id === step.refId; });
            if (ai) {
              label = ai.name + ' (' + ai.model + ')';
              attrs = 'data-open-detail="' + escapeHtml(ai.id) + '"';
            }
          } else {
            const tool = AI_TOOLS.find(function (t) { return t.id === step.refId; });
            cls += ' is-tool';
            if (tool) {
              label = tool.emoji + ' ' + tool.name;
              attrs = 'data-jump-tool="' + escapeHtml(tool.id) + '"';
            }
          }
          return '<button type="button" class="' + cls + '" ' + attrs + '>' + escapeHtml(label) + '</button>' +
            (idx < wf.steps.length - 1 ? '<span class="wf-arrow">→</span>' : '');
        }).join('');

        return (
          '<article class="workflow-card">' +
            '<div>' +
              '<h4 style="font-size:0.9rem;font-weight:800;color:#ffffff;">' + escapeHtml(wf.title) + '</h4>' +
              '<p style="font-size:0.77rem;color:var(--text-muted);margin-top:2px;">' + escapeHtml(wf.desc) + '</p>' +
            '</div>' +
            '<div class="workflow-steps">' + stepsHtml + '</div>' +
          '</article>'
        );
      }).join('');
    }
  }

  function renderCompareBar() {
    if (state.compareIds.length === 0) {
      el.compareBar.classList.add('hidden');
      return;
    }
    el.compareBar.classList.remove('hidden');

    el.compareChips.innerHTML = state.compareIds.map(function (id) {
      const tool = platforms.find(function (t) { return t.id === id; });
      if (!tool) return '';
      return (
        '<span class="compare-chip">' +
          escapeHtml(tool.name) +
          ' <button type="button" data-toggle-compare="' + escapeHtml(tool.id) + '" aria-label="Quitar">✕</button>' +
        '</span>'
      );
    }).join('');

    el.compareOpenBtn.textContent = 'Comparar (' + state.compareIds.length + '/3)';
  }

  // =========================================================================
  // 8. MODALES (FICHA DETALLADA, COMPARADOR Y FUENTES / JSON)
  // =========================================================================
  function openDetailModal(toolId) {
    const tool = platforms.find(function (t) { return t.id === toolId; });
    if (!tool) return;

    const isOwned = state.ownedIds.includes(tool.id);
    const isCompared = state.compareIds.includes(tool.id);
    const catStyles = CAT_CLASS_MAP[tool.category] || { badge: 'badge-cat-asistentes', accent: 'cyan' };
    const accessCls = ACCESS_CLASS_MAP[tool.pricingType] || 'badge-access-freemium';
    const liveInfo = (state.liveCache && state.liveCache.byToolId) ? state.liveCache.byToolId[tool.id] : null;
    const compatTools = AI_TOOLS.filter(function (t) { return Array.isArray(t.aiLinks) && t.aiLinks.indexOf(tool.id) !== -1; });

    el.detailModalContent.innerHTML =
      '<div class="modal-header">' +
        '<div class="card-head">' +
          getLogoHtml(tool, 'lg') +
          '<div>' +
            '<div class="card-name-row">' +
              '<h2 class="modal-title">' + escapeHtml(tool.name) + '</h2>' +
              (tool.rank !== null ? '<span class="badge ' + getRankBadgeClass(tool.rank) + '">' + escapeHtml(tool.rankBadge || (getMedalLabel(tool.rank) + ' LLM')) + '</span>' : '') +
              (tool.rank3d !== null ? '<span class="badge badge-rank-3d">' + escapeHtml(tool.rankBadge || (getMedalLabel(tool.rank3d) + ' 3D')) + '</span>' : '') +
              (tool.isMultiModel ? '<span class="badge badge-multi">Multi-modelo</span>' : '') +
            '</div>' +
            '<p class="brand-subtitle">' + escapeHtml(tool.company) + ' · Modelo actual: <strong style="color:#fff;">' + escapeHtml(tool.model) + '</strong></p>' +
            '<div class="card-badges-row">' +
              '<span class="badge ' + catStyles.badge + '">' + escapeHtml(tool.category) + '</span>' +
              '<span class="badge ' + accessCls + '">' + escapeHtml(tool.pricingType) + '</span>' +
              '<span class="badge badge-rank">📅 ' + escapeHtml(tool.releaseDate) + '</span>' +
              (tool.desktopApp ? '<span class="badge badge-desktop">💻 App Escritorio</span>' : '') +
              (tool.extraBadge ? '<span class="badge badge-special">' + escapeHtml(tool.extraBadge) + '</span>' : '') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="modal-close" data-close-detail="1" aria-label="Cerrar">✕</button>' +
      '</div>' +

      '<div class="modal-body">' +
        '<p style="font-size:0.89rem;color:#e2e8f0;">' + escapeHtml(tool.summary) + '</p>' +

        (tool.subModels
          ? '<div class="note-box"><h4>Modelos y capacidades clave</h4><p style="font-size:0.82rem;color:var(--text-secondary);">' + escapeHtml(tool.subModels) + '</p></div>'
          : ''
        ) +

        '<div class="note-box"><strong>💻 Disponibilidad:</strong> ' + (tool.desktopApp ? 'App de escritorio — ' : '') + escapeHtml(tool.desktopNote || 'Web') + '</div>' +

        (tool.formats3d
          ? '<div class="formats-3d-box"><strong>🧊 Formatos 3D compatibles:</strong> ' + escapeHtml(tool.formats3d) + '</div>'
          : ''
        ) +

        (liveInfo
          ? '<div class="live-api-box">' +
              '<strong>🟢 Telemetría en vivo · OpenRouter API:</strong> último modelo detectado: <strong>' + escapeHtml(liveInfo.modelName) + '</strong> (<code>' + escapeHtml(liveInfo.modelId) + '</code>) · Contexto: <strong>' + escapeHtml(formatContextLength(liveInfo.contextLength)) + '</strong>' +
              (liveInfo.pricingText ? ' · Precio API: <strong>' + escapeHtml(liveInfo.pricingText) + '</strong>' : '') +
              ' · Detectado: ' + escapeHtml(formatEpochDate(liveInfo.created)) +
            '</div>'
          : ''
        ) +

        '<div class="metrics-box">' +
          (typeof tool.aaIndex === 'number'
            ? '<div class="metric-cell"><div class="metric-label">AA Index</div><div class="metric-val cyan">' + tool.aaIndex + ' pts (' + escapeHtml(tool.aaDetail || (tool.aaExact + '%')) + ')</div></div>' +
              '<div class="metric-cell"><div class="metric-label">LMArena Elo / Contexto</div><div class="metric-val">' + (tool.lmArena ? tool.lmArena + ' · ' : '') + escapeHtml(tool.contextText || '') + '</div></div>'
            : '<div class="metric-cell"><div class="metric-label">Destacado</div><div class="metric-val ' + catStyles.accent + '" style="font-size:0.82rem;">' + escapeHtml(tool.lmArenaNote || tool.rankBadge || tool.category) + '</div></div>' +
              '<div class="metric-cell"><div class="metric-label">Referencia</div><div class="metric-val" style="font-size:0.82rem;">' + escapeHtml(tool.releaseDate) + '</div></div>'
          ) +
        '</div>' +

        '<div class="note-box"><strong>Precio / Acceso:</strong> ' + escapeHtml(tool.pricingType) + ' — ' + escapeHtml(tool.priceText) + '</div>' +

        (compatTools.length
          ? '<div class="note-box"><h4>🧰 Herramientas compatibles con ' + escapeHtml(tool.name) + '</h4>' +
              '<div class="tool-ai-links" style="margin-top:6px;">' +
                compatTools.map(function (ct) {
                  return '<button type="button" class="wf-pill is-tool" data-jump-tool="' + escapeHtml(ct.id) + '">' + escapeHtml(ct.emoji + ' ' + ct.name) + '</button>';
                }).join('') +
              '</div></div>'
          : ''
        ) +

        '<div class="detail-grid">' +
          '<div class="list-box"><h4 class="pros-title">✓ Puntos fuertes</h4><ul>' +
            tool.pros.map(function (p) { return '<li>' + escapeHtml(p) + '</li>'; }).join('') +
          '</ul></div>' +
          '<div class="list-box"><h4 class="cons-title">✕ A considerar</h4><ul>' +
            tool.cons.map(function (c) { return '<li>' + escapeHtml(c) + '</li>'; }).join('') +
          '</ul></div>' +
        '</div>' +

        '<div class="modal-footer">' +
          '<div class="modal-footer-left">' +
            '<button type="button" class="btn-card' + (isOwned ? ' owned-active' : '') + '" data-toggle-owned="' + escapeHtml(tool.id) + '" data-refresh-detail="' + escapeHtml(tool.id) + '">' +
              (isOwned ? 'Ya la tengo ✓' : 'Marcar') +
            '</button>' +
            '<button type="button" class="btn-card' + (isCompared ? ' compare-active' : '') + '" data-toggle-compare="' + escapeHtml(tool.id) + '" data-refresh-detail="' + escapeHtml(tool.id) + '">' +
              (isCompared ? '✓ En comparador' : '+ Comparar') +
            '</button>' +
          '</div>' +
          '<a href="' + escapeHtml(tool.url) + '" target="_blank" rel="noopener noreferrer" class="btn-primary">Abrir sitio oficial ↗</a>' +
        '</div>' +
      '</div>';

    attachFaviconFallbacks(el.detailModalContent);
    el.detailModal.classList.remove('hidden');
  }

  function openCompareModal() {
    if (state.compareIds.length < 2) {
      showToast('Selecciona al menos 2 plataformas para comparar.');
      return;
    }

    const tools = state.compareIds.map(function (id) {
      return platforms.find(function (t) { return t.id === id; });
    }).filter(Boolean);

    const headerCols = tools.map(function (t) {
      return (
        '<td>' +
          '<div style="display:flex;align-items:center;gap:8px;">' +
            getLogoHtml(t, 'sm') +
            '<div><strong>' + escapeHtml(t.name) + '</strong><div style="font-size:0.73rem;color:#94a3b8;">' + escapeHtml(t.company) + '</div></div>' +
          '</div>' +
        '</td>'
      );
    }).join('');

    function row(label, fn) {
      return '<tr><th>' + escapeHtml(label) + '</th>' + tools.map(function (t) { return '<td>' + fn(t) + '</td>'; }).join('') + '</tr>';
    }

    el.compareModalBody.innerHTML =
      '<div class="compare-table-wrap">' +
        '<table class="compare-table">' +
          '<tbody>' +
            '<tr><th>Plataforma</th>' + headerCols + '</tr>' +
            row('Categoría', function (t) { return escapeHtml(t.category); }) +
            row('Modelo vigente', function (t) { return '<strong>' + (t.liveSynced ? '🟢 ' : '') + escapeHtml(t.model) + '</strong>'; }) +
            row('AA Index', function (t) {
              if (typeof t.aaIndex === 'number') return '<strong style="color:#7dd3fc;">' + t.aaIndex + ' pts</strong> (' + escapeHtml(t.aaDetail || (t.aaExact + '%')) + ')';
              if (t.isMultiModel) return '<strong>Multi-modelo</strong>';
              return escapeHtml(t.aaDetail || 'Especializada');
            }) +
            row('Contexto / Elo', function (t) { return escapeHtml(t.contextText || (t.lmArena ? String(t.lmArena) : 'N/A')); }) +
            row('App Escritorio', function (t) { return t.desktopApp ? '💻 Sí · ' + escapeHtml(t.desktopNote || '') : '🌐 Solo Web'; }) +
            row('Acceso / Precio', function (t) { return escapeHtml(t.pricingType + ' · ' + t.priceText); }) +
            row('Fecha / Formatos', function (t) { return escapeHtml(t.formats3d || t.releaseDate); }) +
            row('En tu lista', function (t) { return state.ownedIds.includes(t.id) ? '<span style="color:#6ee7b7;font-weight:700;">✓ Sí</span>' : 'No'; }) +
          '</tbody>' +
        '</table>' +
      '</div>';

    attachFaviconFallbacks(el.compareModalBody);
    el.compareModal.classList.remove('hidden');
  }

  function openSourcesModal() {
    el.feedUrlInput.value = state.sourcesCfg.feedUrl || '';
    el.aaKeyInput.value = state.sourcesCfg.aaApiKey || '';
    el.sourcesModal.classList.remove('hidden');
  }

  function exportCatalogJson() {
    try {
      const payload = {
        app: 'IAtlas',
        version: APP_VERSION + ' · ' + APP_RELEASE_NAME,
        dataSnapshot: state.latestSyncDateLabel,
        exportedAt: new Date().toISOString(),
        platforms: platforms
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'iatlas_catalogo.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showToast('Catálogo JSON exportado (' + platforms.length + ' plataformas).');
    } catch (_) {
      showToast('No se pudo descargar el archivo JSON en este visor.');
    }
  }

  function renderAll() {
    applyBrandingLabels();
    renderSyncBar();
    renderCollection();
    renderPodium();
    renderRecommender();
    renderFilterChips();
    renderCards();
    renderToolsSubsection();
    renderCompareBar();
  }

  function resetAllFilters() {
    state.search = '';
    state.category = 'Todas';
    state.status = 'all';
    state.price = 'Todos';
    state.onlyDesktop = false;
    state.activeRecId = null;
    if (el.searchInput) el.searchInput.value = '';
    renderAll();
  }

  // Puente limpio para que el Mapa 2D/3D pueda abrir fichas o saltar a herramientas
  window.IATLAS_API = {
    openDetail: openDetailModal,
    jumpToTool: jumpToToolCard,
    getPlatforms: function () { return platforms; }
  };

  // =========================================================================
  // 9. EVENTOS (100% JS PURO)
  // =========================================================================
  function bindEvents() {
    if (el.transparencyToggle) {
      el.transparencyToggle.addEventListener('click', function () {
        const isHidden = el.transparencyBody.classList.toggle('hidden');
        el.transparencyToggle.setAttribute('aria-expanded', String(!isHidden));
        el.transparencyLabel.textContent = isHidden ? 'Ver detalle ▾' : 'Ocultar ▴';
      });
    }

    if (el.radarToggleBtn) {
      el.radarToggleBtn.addEventListener('click', function () {
        state.radarOpen = !state.radarOpen;
        renderSyncBar();
      });
    }

    if (el.syncNowBtn) {
      el.syncNowBtn.addEventListener('click', function () {
        runLiveSync(true);
      });
    }

    if (el.sourcesOpenBtn) el.sourcesOpenBtn.addEventListener('click', openSourcesModal);
    if (el.sourcesModalClose) {
      el.sourcesModalClose.addEventListener('click', function () { el.sourcesModal.classList.add('hidden'); });
    }
    if (el.sourcesModal) {
      el.sourcesModal.addEventListener('click', function (e) {
        if (e.target === el.sourcesModal) el.sourcesModal.classList.add('hidden');
      });
    }

    if (el.saveSourcesBtn) {
      el.saveSourcesBtn.addEventListener('click', function () {
        state.sourcesCfg = {
          feedUrl: el.feedUrlInput.value.trim(),
          aaApiKey: el.aaKeyInput.value.trim()
        };
        safeWriteJson(SOURCES_CONFIG_KEY, state.sourcesCfg);
        triggerIAtlasCloudAutoSave();
        el.sourcesModal.classList.add('hidden');
        runLiveSync(true);
      });
    }

    if (el.clearSourcesBtn) {
      el.clearSourcesBtn.addEventListener('click', function () {
        state.sourcesCfg = { feedUrl: '', aaApiKey: '' };
        el.feedUrlInput.value = '';
        el.aaKeyInput.value = '';
        safeWriteJson(SOURCES_CONFIG_KEY, state.sourcesCfg);
        showToast('Configuración de Feed y API key limpiada.');
      });
    }

    if (el.exportJsonBtn) el.exportJsonBtn.addEventListener('click', exportCatalogJson);
    if (el.importJsonBtn) {
      el.importJsonBtn.addEventListener('click', function () {
        el.importJsonFile.value = '';
        el.importJsonFile.click();
      });
    }

    if (el.importJsonFile) {
      el.importJsonFile.addEventListener('change', function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function () {
          try {
            const parsed = JSON.parse(String(reader.result || ''));
            const incoming = Array.isArray(parsed)
              ? parsed
              : (parsed && Array.isArray(parsed.platforms) ? parsed.platforms : null);
            if (!incoming || incoming.length === 0) {
              showToast('JSON inválido: debe ser un arreglo o contener "platforms".');
              return;
            }
            platforms = mergePlatformOverrides(deepClone(DEFAULT_PLATFORMS), incoming);
            platforms.forEach(resolvePlatformTemplates);
            safeWriteJson(CUSTOM_CATALOG_KEY, platforms);
            state.ownedIds = sanitizeOwnedIds(state.ownedIds);
            safeWriteJson(OWNED_KEY, state.ownedIds);
            renderAll();
            triggerIAtlasCloudAutoSave();
            try { window.dispatchEvent(new CustomEvent('iatlas:updated', { detail: { count: platforms.length } })); } catch (_) {}
            el.sourcesModal.classList.add('hidden');
            showToast('Catálogo importado (' + platforms.length + ' plataformas).');
          } catch (_) {
            showToast('Error al leer el archivo JSON.');
          }
        };
        reader.readAsText(file);
      });
    }

    if (el.restoreSnapshotBtn) {
      el.restoreSnapshotBtn.addEventListener('click', function () {
        try { localStorage.removeItem(CUSTOM_CATALOG_KEY); } catch (_) {}
        try { localStorage.removeItem(LIVE_CACHE_KEY); } catch (_) {}
        platforms = deepClone(DEFAULT_PLATFORMS);
        platforms.forEach(resolvePlatformTemplates);
        state.liveCache = null;
        state.hydratedCount = 0;
        state.latestSyncDateLabel = DATA_SNAPSHOT_LABEL;
        state.ownedIds = sanitizeOwnedIds(state.ownedIds);
        safeWriteJson(OWNED_KEY, state.ownedIds);
        renderAll();
        triggerIAtlasCloudAutoSave();
        try { window.dispatchEvent(new CustomEvent('iatlas:updated', { detail: { count: 0 } })); } catch (_) {}
        el.sourcesModal.classList.add('hidden');
        showToast('Snapshot base (' + DATA_SNAPSHOT_LABEL + ') restaurado.');
      });
    }

    if (el.iatlasCloudSaveBtn) el.iatlasCloudSaveBtn.addEventListener('click', saveIAtlasToCloud);
    if (el.iatlasModalCloudSave) el.iatlasModalCloudSave.addEventListener('click', saveIAtlasToCloud);
    if (el.iatlasModalCloudLoad) {
      el.iatlasModalCloudLoad.addEventListener('click', function () {
        syncIAtlasFromCloud(true);
      });
    }

    if (el.searchInput) {
      el.searchInput.addEventListener('input', function (e) {
        state.search = e.target.value;
        renderCards();
      });
    }

    if (el.sortSelect) {
      el.sortSelect.addEventListener('change', function (e) {
        state.sort = e.target.value;
        renderCards();
      });
    }

    if (el.desktopFilterBtn) {
      el.desktopFilterBtn.addEventListener('click', function () {
        state.onlyDesktop = !state.onlyDesktop;
        renderFilterChips();
        renderCards();
      });
    }

    if (el.clearRecBtn) {
      el.clearRecBtn.addEventListener('click', function () {
        state.activeRecId = null;
        renderRecommender();
        renderCards();
      });
    }

    if (el.resetFiltersBtn) el.resetFiltersBtn.addEventListener('click', resetAllFilters);
    if (el.emptyResetBtn) el.emptyResetBtn.addEventListener('click', resetAllFilters);

    if (el.compareClearBtn) {
      el.compareClearBtn.addEventListener('click', function () {
        state.compareIds = [];
        renderCards();
        renderCompareBar();
      });
    }

    if (el.compareOpenBtn) el.compareOpenBtn.addEventListener('click', openCompareModal);
    if (el.compareModalClose) {
      el.compareModalClose.addEventListener('click', function () { el.compareModal.classList.add('hidden'); });
    }

    if (el.detailModal) {
      el.detailModal.addEventListener('click', function (e) {
        if (e.target === el.detailModal || e.target.closest('[data-close-detail]')) {
          el.detailModal.classList.add('hidden');
        }
      });
    }

    if (el.compareModal) {
      el.compareModal.addEventListener('click', function (e) {
        if (e.target === el.compareModal) el.compareModal.classList.add('hidden');
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (el.detailModal) el.detailModal.classList.add('hidden');
        if (el.compareModal) el.compareModal.classList.add('hidden');
        if (el.sourcesModal) el.sourcesModal.classList.add('hidden');
      }
    });

    document.addEventListener('click', function (e) {
      const podiumTab = e.target.closest('[data-podium-tab]');
      if (podiumTab) {
        state.podiumTab = podiumTab.dataset.podiumTab;
        renderPodium();
        return;
      }

      const statusBtn = e.target.closest('[data-status]');
      if (statusBtn) {
        state.status = statusBtn.dataset.status;
        renderCollection();
        renderCards();
        return;
      }

      const recBtn = e.target.closest('[data-rec]');
      if (recBtn) {
        const id = recBtn.dataset.rec;
        state.activeRecId = state.activeRecId === id ? null : id;
        renderRecommender();
        renderCards();
        return;
      }

      const catBtn = e.target.closest('[data-category]');
      if (catBtn) {
        state.category = catBtn.dataset.category;
        renderFilterChips();
        renderCards();
        return;
      }

      const priceBtn = e.target.closest('[data-price]');
      if (priceBtn) {
        state.price = priceBtn.dataset.price;
        renderFilterChips();
        renderCards();
        return;
      }

      const toolCatBtn = e.target.closest('[data-tool-cat]');
      if (toolCatBtn) {
        state.toolCategory = toolCatBtn.dataset.toolCat;
        renderToolsSubsection();
        return;
      }

      const jumpTool = e.target.closest('[data-jump-tool]');
      if (jumpTool) {
        jumpToToolCard(jumpTool.dataset.jumpTool);
        return;
      }

      const ownedBtn = e.target.closest('[data-toggle-owned]');
      if (ownedBtn) {
        e.stopPropagation();
        const id = ownedBtn.dataset.toggleOwned;
        const idx = state.ownedIds.indexOf(id);
        if (idx >= 0) state.ownedIds.splice(idx, 1);
        else state.ownedIds.push(id);
        safeWriteJson(OWNED_KEY, state.ownedIds);
        renderAll();
        triggerIAtlasCloudAutoSave();
        if (ownedBtn.dataset.refreshDetail) openDetailModal(ownedBtn.dataset.refreshDetail);
        return;
      }

      const compareBtn = e.target.closest('[data-toggle-compare]');
      if (compareBtn) {
        e.stopPropagation();
        const id = compareBtn.dataset.toggleCompare;
        const idx = state.compareIds.indexOf(id);
        if (idx >= 0) {
          state.compareIds.splice(idx, 1);
        } else {
          if (state.compareIds.length >= 3) {
            showToast('Máximo 3 IAs al mismo tiempo en el comparador.');
            return;
          }
          state.compareIds.push(id);
        }
        renderCards();
        renderCompareBar();
        if (compareBtn.dataset.refreshDetail) openDetailModal(compareBtn.dataset.refreshDetail);
        return;
      }

      const detailTrigger = e.target.closest('[data-open-detail]');
      if (detailTrigger) {
        openDetailModal(detailTrigger.dataset.openDetail);
        return;
      }

      const cardEl = e.target.closest('[data-card-id]');
      if (cardEl) {
        openDetailModal(cardEl.dataset.cardId);
      }
    });
  }

  function isIAtlasAdmin() {
    return Boolean(window.RDEV_CLOUD && typeof window.RDEV_CLOUD.isAdmin === 'function' && window.RDEV_CLOUD.isAdmin());
  }

  function updateIAtlasAdminUI() {
    const admin = isIAtlasAdmin();
    if (el.iatlasCloudSaveBtn) el.iatlasCloudSaveBtn.classList.toggle('hidden', !admin);
    if (el.iatlasCloudBox) el.iatlasCloudBox.classList.toggle('hidden', !admin);
  }

  function buildIAtlasCloudPayload() {
    // Nunca enviar state.sourcesCfg.aaApiKey a Google Sheets
    const customCatalog = safeReadJson(CUSTOM_CATALOG_KEY);
    return {
      ownedIds: state.ownedIds.slice(),
      feedUrl: state.sourcesCfg.feedUrl || '',
      customCatalog: Array.isArray(customCatalog) && customCatalog.length > 0 ? customCatalog : null
    };
  }

  function triggerIAtlasCloudAutoSave() {
    if (!isIAtlasAdmin() || !window.RDEV_CLOUD || typeof window.RDEV_CLOUD.scheduleAutoSave !== 'function') return;
    window.RDEV_CLOUD.scheduleAutoSave(
      'iatlas',
      buildIAtlasCloudPayload,
      {
        onStart: function () { setIAtlasCloudStatus('loading', '☁️ Auto-Sync...'); },
        onSuccess: function () { setIAtlasCloudStatus('live', '☁️ Auto-Sync ✓'); },
        onError: function () { setIAtlasCloudStatus('local', '⚠️ Error de Sync'); }
      },
      2200
    );
  }

  function setIAtlasCloudStatus(kind, text) {
    if (!el.iatlasCloudStatus) return;
    const cls = kind === 'live' ? 'sync-badge live' : (kind === 'loading' ? 'sync-badge loading' : 'sync-badge local');
    el.iatlasCloudStatus.className = cls;
    el.iatlasCloudStatus.textContent = text;
  }

  async function syncIAtlasFromCloud(manual) {
    const cloud = window.RDEV_CLOUD;
    if (!cloud || !cloud.isConfigured()) {
      setIAtlasCloudStatus('local', '💾 Solo local');
      return;
    }

    setIAtlasCloudStatus('loading', '🔄 Sincronizando...');
    if (el.iatlasModalCloudLoad && manual) el.iatlasModalCloudLoad.disabled = true;

    try {
      const resp = await cloud.fetchApp('iatlas');
      if (resp && resp.legacyBackend) {
        setIAtlasCloudStatus('local', '⚠️ Actualiza Code.gs');
        if (manual) showToast(resp.error);
        return;
      }

      if (resp && resp.ok) {
        if (resp.empty || !resp.data) {
          setIAtlasCloudStatus('live', '☁️ Hoja IAtlas vacía');
          if (manual) showToast('La hoja "IAtlas" en Sheets aún no tiene datos guardados.');
          return;
        }

        const data = resp.data;
        let changed = false;

        if (Array.isArray(data.customCatalog) && data.customCatalog.length > 0) {
          platforms = mergePlatformOverrides(deepClone(DEFAULT_PLATFORMS), data.customCatalog);
          platforms.forEach(resolvePlatformTemplates);
          safeWriteJson(CUSTOM_CATALOG_KEY, platforms);
          changed = true;
        }

        if (Array.isArray(data.ownedIds)) {
          state.ownedIds = sanitizeOwnedIds(data.ownedIds);
          safeWriteJson(OWNED_KEY, state.ownedIds);
          changed = true;
        }

        if (typeof data.feedUrl === 'string' && data.feedUrl !== state.sourcesCfg.feedUrl && (manual || !state.sourcesCfg.feedUrl)) {
          state.sourcesCfg = Object.assign({}, state.sourcesCfg, { feedUrl: data.feedUrl });
          safeWriteJson(SOURCES_CONFIG_KEY, state.sourcesCfg);
          if (el.feedUrlInput) el.feedUrlInput.value = data.feedUrl;
          changed = true;
        }

        if (changed) {
          renderAll();
          try { window.dispatchEvent(new CustomEvent('iatlas:updated', { detail: { source: 'cloud' } })); } catch (_) {}
        }

        setIAtlasCloudStatus('live', '☁️ En línea · ' + state.ownedIds.length + ' / ' + platforms.length);
        if (manual) showToast('☁️ Colección de IAtlas cargada desde Google Sheets.');
      } else {
        setIAtlasCloudStatus('local', '⚠️ Sin respuesta');
        if (manual) showToast((resp && resp.error) || 'No se pudo leer la hoja IAtlas.');
      }
    } catch (err) {
      console.warn('Error sincronizando IAtlas con Sheets:', err);
      setIAtlasCloudStatus('local', '💾 Copia local');
      if (manual) showToast('Error de conexión con Google Sheets.');
    } finally {
      if (el.iatlasModalCloudLoad) el.iatlasModalCloudLoad.disabled = false;
    }
  }

  async function saveIAtlasToCloud() {
    const cloud = window.RDEV_CLOUD;
    if (!cloud || !cloud.isConfigured()) {
      showToast('Nube RDev no configurada.');
      return;
    }

    if (!isIAtlasAdmin()) {
      if (typeof cloud.openAuthModal === 'function') {
        cloud.openAuthModal(function (isAdmin) {
          updateIAtlasAdminUI();
          if (isAdmin) saveIAtlasToCloud();
        });
      }
      return;
    }

    setIAtlasCloudStatus('loading', '☁️ Guardando...');
    if (el.iatlasCloudSaveBtn) el.iatlasCloudSaveBtn.disabled = true;
    if (el.iatlasModalCloudSave) el.iatlasModalCloudSave.disabled = true;

    try {
      const payload = buildIAtlasCloudPayload();
      const resp = await cloud.saveApp('iatlas', payload);

      if (resp && resp.legacyBackend) {
        setIAtlasCloudStatus('local', '⚠️ Actualiza Code.gs');
        showToast(resp.error);
        return;
      }

      if (resp && resp.ok) {
        setIAtlasCloudStatus('live', '☁️ Guardado en Sheets ✓');
        showToast('☁️ Guardado en la hoja "IAtlas" de Google Sheets.');
      } else {
        setIAtlasCloudStatus('local', '⚠️ Error al guardar');
        showToast('❌ ' + ((resp && resp.error) || 'No se pudo guardar en Sheets.'));
      }
    } catch (err) {
      console.warn('Error guardando IAtlas en Sheets:', err);
      setIAtlasCloudStatus('local', '⚠️ Error de red');
      showToast('❌ Error de conexión con Google Sheets.');
    } finally {
      if (el.iatlasCloudSaveBtn) el.iatlasCloudSaveBtn.disabled = false;
      if (el.iatlasModalCloudSave) el.iatlasModalCloudSave.disabled = false;
    }
  }

  function initApp() {
    bindEvents();
    renderAll();
    updateIAtlasAdminUI();
    runLiveSync(false);
    if (isIAtlasAdmin()) {
      syncIAtlasFromCloud(false);
    }
    if (window.RDEV_CLOUD && typeof window.RDEV_CLOUD.bindAdminTrigger === 'function') {
      window.RDEV_CLOUD.bindAdminTrigger(el.rdevAuthBtn, function (isAdmin) {
        updateIAtlasAdminUI();
        if (isAdmin) syncIAtlasFromCloud(false);
      }, { variant: 'header' });
    }
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();
