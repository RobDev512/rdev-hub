(function () {
  'use strict';

  const STORAGE_KEY = 'proyectmapg_robdev_v1';

  const el = {
    cloudBadge: document.getElementById('cloud-badge'),
    cloudDot: document.getElementById('cloud-dot'),
    cloudText: document.getElementById('cloud-text'),
    statPublished: document.getElementById('hub-stat-published'),
    statProgress: document.getElementById('hub-stat-progress'),
    statPending: document.getElementById('hub-stat-pending'),
    statTotal: document.getElementById('hub-stat-total'),
    roadmapCountLabel: document.getElementById('roadmap-count-label'),
    searchInput: document.getElementById('hub-search'),
    publishedGrid: document.getElementById('published-grid'),
    upcomingGrid: document.getElementById('upcoming-grid'),
  };

  let allProjects = [];
  let searchQuery = '';

  function renderProjIconHtml(val, cls = 'w-5 h-5') {
    if (window.RDEV_ICONS && typeof window.RDEV_ICONS.renderIcon === 'function') {
      return window.RDEV_ICONS.renderIcon(val, cls);
    }
    return escapeHtml(val || '');
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function getProgress(proj) {
    if (Array.isArray(proj.tasks) && proj.tasks.length > 0) {
      const done = proj.tasks.filter((t) => t.done).length;
      return Math.round((done / proj.tasks.length) * 100);
    }
    if (proj.status === 'published') return 100;
    const p = Number(proj.progress);
    return Number.isFinite(p) ? Math.max(0, Math.min(100, Math.round(p))) : 0;
  }

  function resolveProjectUrl(proj) {
    if (proj.id === 'proj_proyectmapg') {
      return './apps/proyectmapg/';
    }
    const raw = (proj.url || '').trim();
    if (proj.id === 'proj_iatlas' && (!raw || /sites\.google\.com/i.test(raw) || raw === '../iatlas/' || raw === './iatlas/')) {
      return './apps/iatlas/';
    }
    if (proj.id === 'proj_ruleta' && (!raw || /sites\.google\.com/i.test(raw) || raw === '../ruleta/' || raw === './ruleta/')) {
      return './apps/ruleta/';
    }
    if (proj.id === 'proj_brackets' && (!raw || raw === '../brackets/' || raw === './brackets/')) {
      return './apps/brackets/';
    }
    if (raw.startsWith('../')) {
      return './apps/' + raw.slice(3);
    }
    return raw;
  }

  function syncBuiltInMetadata(projects) {
    if (!Array.isArray(projects) || !window.PMG_DATA || !Array.isArray(window.PMG_DATA.DEFAULT_PROJECTS)) {
      return projects;
    }
    const defaultsById = new Map(window.PMG_DATA.DEFAULT_PROJECTS.map((p) => [p.id, p]));
    return projects.map((p) => {
      const def = defaultsById.get(p.id);
      if (!def) return p;
      if (p.id === 'proj_iatlas' && (!p.version || p.version === 'v1.1')) {
        return { ...p, version: def.version, url: def.url, description: def.description, tags: def.tags, tasks: def.tasks };
      }
      if (p.id === 'proj_ruleta' && (!p.version || p.version === 'v3.1')) {
        return { ...p, version: def.version, url: def.url, description: def.description, tags: def.tags, tasks: def.tasks };
      }
      if (p.id === 'proj_brackets' && (!p.version || p.version === 'v0.1' || p.version === 'v1.0' || p.version === 'v1.1' || p.version === 'v1.2' || p.status === 'pending')) {
        return { ...p, emoji: def.emoji, title: def.title, version: def.version, status: def.status, progress: def.progress, url: def.url, description: def.description, tags: def.tags, tasks: def.tasks };
      }
      return p;
    });
  }

  function isExternalUrl(url) {
    return /^https?:\/\//i.test(url);
  }

  function setCloudStatus(mode, text) {
    if (!el.cloudDot || !el.cloudText) return;
    const colors = {
      syncing: 'bg-cyan-400 animate-ping',
      online: 'bg-emerald-400',
      local: 'bg-amber-400',
    };
    el.cloudDot.className = 'w-2 h-2 rounded-full ' + (colors[mode] || 'bg-slate-500');
    el.cloudText.textContent = text;
  }

  function loadInitialProjects() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.projects) && parsed.projects.length > 0) {
          return syncBuiltInMetadata(parsed.projects);
        }
      }
    } catch (_) {}

    if (window.PMG_DATA && Array.isArray(window.PMG_DATA.DEFAULT_PROJECTS)) {
      return window.PMG_DATA.DEFAULT_PROJECTS;
    }
    return [];
  }

  function renderTags(tags, limit = 4) {
    if (!Array.isArray(tags) || !tags.length) return '';
    return tags
      .slice(0, limit)
      .map((t) => `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-800/90 text-slate-300 border border-slate-700/60">${escapeHtml(t)}</span>`)
      .join('');
  }

  function matchesSearch(proj) {
    if (!searchQuery) return true;
    const hay = [proj.title, proj.description, proj.category, ...(Array.isArray(proj.tags) ? proj.tags : [])]
      .join(' ')
      .toLowerCase();
    return hay.includes(searchQuery);
  }

  function renderStats() {
    const counts = { published: 0, in_progress: 0, pending: 0, ideas: 0 };
    allProjects.forEach((p) => {
      if (counts[p.status] !== undefined) counts[p.status]++;
    });
    el.statPublished.textContent = counts.published;
    el.statProgress.textContent = counts.in_progress;
    el.statPending.textContent = counts.pending;
    el.statTotal.textContent = allProjects.length;
    el.roadmapCountLabel.textContent = allProjects.length;
  }

  function renderPublished() {
    const list = allProjects.filter((p) => {
      const isLive = p.status === 'published' || p.id === 'proj_proyectmapg';
      return isLive && matchesSearch(p);
    });

    if (!list.length) {
      el.publishedGrid.innerHTML = `
        <div class="col-span-full py-10 text-center glass-card rounded-3xl border border-slate-800">
          <p class="text-sm text-slate-400">No se encontraron aplicaciones publicadas con "${escapeHtml(searchQuery)}".</p>
        </div>
      `;
      return;
    }

    el.publishedGrid.innerHTML = list
      .map((proj) => {
        const url = resolveProjectUrl(proj);
        const external = isExternalUrl(url);
        const isMap = proj.id === 'proj_proyectmapg';
        const badgeHtml = isMap
          ? '<span class="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-200 border border-cyan-400/35">🗺️ Gestor</span>'
          : '<span class="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/35">🚀 En Vivo</span>';

        const actionBtn = url
          ? `<a
               href="${escapeHtml(url)}"
               ${external ? 'target="_blank" rel="noopener noreferrer"' : ''}
               class="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r ${isMap ? 'from-indigo-500 via-cyan-500 to-emerald-500 text-slate-950 font-black' : 'from-emerald-500/20 to-cyan-500/20 hover:from-emerald-500/30 hover:to-cyan-500/30 border border-emerald-400/40 text-emerald-200 font-extrabold'} text-xs sm:text-sm transition flex items-center justify-center gap-2"
             >
               <span>${isMap ? 'Abrir ProyectMapG' : 'Abrir aplicación'}</span>
               <span>${external ? '↗' : '→'}</span>
             </a>`
          : `<a
               href="./apps/proyectmapg/"
               class="w-full py-2.5 px-4 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2"
             >
               <span>Configurar enlace en ProyectMapG</span>
             </a>`;

        return `
          <article class="portal-card glass-card rounded-3xl p-5 border ${isMap ? 'border-cyan-500/40' : 'border-slate-800/90 hover:border-emerald-400/45'} flex flex-col justify-between gap-4 relative overflow-hidden">
            <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${isMap ? 'from-indigo-500 via-cyan-400 to-emerald-400' : 'from-emerald-400 to-cyan-400'}"></div>

            <div class="space-y-3">
              <div class="flex items-start justify-between gap-2">
                <span class="w-12 h-12 rounded-2xl bg-slate-950/90 border border-slate-800 flex items-center justify-center text-cyan-300 shrink-0">${renderProjIconHtml(proj.emoji, 'w-6 h-6')}</span>
                ${badgeHtml}
              </div>

              <div>
                <h3 class="text-base sm:text-lg font-black text-white leading-snug">${escapeHtml(proj.title)}</h3>
                <p class="text-[11px] font-semibold text-cyan-300 mt-0.5">${escapeHtml(proj.version || 'v1.0')} · ${escapeHtml(proj.category || 'Web App')}</p>
              </div>

              <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">${escapeHtml(proj.description || '')}</p>
              <div class="flex flex-wrap gap-1.5">${renderTags(proj.tags, 4)}</div>
            </div>

            <div class="pt-2">${actionBtn}</div>
          </article>
        `;
      })
      .join('');
  }

  function renderUpcoming() {
    const list = allProjects
      .filter((p) => (p.status === 'in_progress' || p.status === 'pending') && p.id !== 'proj_proyectmapg' && matchesSearch(p))
      .slice(0, 6);

    if (!list.length) {
      el.upcomingGrid.innerHTML = `
        <div class="col-span-full py-8 text-center glass-card rounded-3xl border border-slate-800">
          <p class="text-xs sm:text-sm text-slate-400">No hay proyectos pendientes que coincidan con tu búsqueda.</p>
        </div>
      `;
      return;
    }

    el.upcomingGrid.innerHTML = list
      .map((proj) => {
        const pct = getProgress(proj);
        const isInProgress = proj.status === 'in_progress';
        const pill = isInProgress
          ? '<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/35">⚡ En Desarrollo</span>'
          : '<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-400/35">📌 Próximo</span>';

        return `
          <a href="./apps/proyectmapg/" class="portal-card glass-card rounded-2xl p-4 border border-slate-800/90 hover:border-indigo-400/45 flex flex-col justify-between gap-3">
            <div class="space-y-2.5">
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="w-10 h-10 rounded-xl bg-slate-950/90 border border-slate-800 flex items-center justify-center text-indigo-300 shrink-0">${renderProjIconHtml(proj.emoji, 'w-5 h-5')}</span>
                  <div class="min-w-0">
                    <h3 class="text-sm font-extrabold text-white truncate">${escapeHtml(proj.title)}</h3>
                    <p class="text-[11px] text-slate-400">${escapeHtml(proj.category || '')} · Meta: ${escapeHtml(proj.targetDate || 'Pronto')}</p>
                  </div>
                </div>
                ${pill}
              </div>
              <p class="text-xs text-slate-400 leading-relaxed line-clamp-2">${escapeHtml(proj.description || '')}</p>
            </div>

            <div class="space-y-1 pt-1">
              <div class="flex items-center justify-between text-[10px] text-slate-400 font-bold">
                <span>Avance</span>
                <span class="text-cyan-300 tabular-nums">${pct}%</span>
              </div>
              <div class="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div class="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400" style="width:${pct}%"></div>
              </div>
            </div>
          </a>
        `;
      })
      .join('');
  }

  function renderAll() {
    renderStats();
    renderPublished();
    renderUpcoming();
  }

  async function syncCloud() {
    if (!window.PMG_CLOUD || !window.PMG_CLOUD.isConfigured()) {
      setCloudStatus('local', 'Modo local');
      return;
    }
    setCloudStatus('syncing', 'Sincronizando...');
    try {
      const resp = await window.PMG_CLOUD.fetchCloudState();
      if (resp && resp.ok && !resp.empty && Array.isArray(resp.projects) && resp.projects.length > 0) {
        allProjects = syncBuiltInMetadata(resp.projects);
        renderAll();
        setCloudStatus('online', 'En vivo · Google Sheets');
      } else {
        setCloudStatus('local', 'Datos base');
      }
    } catch (err) {
      console.warn('Error sincronizando portal con Sheets:', err);
      setCloudStatus('local', 'Copia local');
    }
  }

  function init() {
    allProjects = loadInitialProjects();
    renderAll();
    syncCloud();

    if (window.RDEV_CLOUD && typeof window.RDEV_CLOUD.bindAdminTrigger === 'function') {
      window.RDEV_CLOUD.bindAdminTrigger(document.getElementById('rdev-auth-btn'), null, { variant: 'header' });
    }

    if (el.searchInput) {
      el.searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.trim().toLowerCase();
        renderPublished();
        renderUpcoming();
      });
    }
  }

  window.addEventListener('DOMContentLoaded', init);
})();
