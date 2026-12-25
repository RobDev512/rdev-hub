/**
 * =========================================================================
 * RULETA UNIVERSAL v3.1 · PERSISTENCIA, PRESETS JSON Y EXPORTACIÓN (window.RULETA_STORAGE)
 * - Conserva intactas las claves:
 *   • ruleta_universal_v3
 *   • ruleta_universal_v2 (migración automática)
 *   • ruleta_universal_presets_v3
 * - Exportación/Importación JSON, formato WhatsApp y Excel (.xlsx SheetJS / CSV UTF-8 BOM)
 * =========================================================================
 */
(function () {
  'use strict';

  const APP_VERSION = 'v3.1';
  const APP_CODENAME = 'Edición Estudio';
  const STORAGE_KEY = 'ruleta_universal_v3';
  const LEGACY_STORAGE_KEY = 'ruleta_universal_v2';
  const PRESETS_STORAGE_KEY = 'ruleta_universal_presets_v3';

  function loadStateInto(state, validSoundThemes) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);

        if (typeof saved.appTitle === 'string' && saved.appTitle.trim()) state.appTitle = saved.appTitle.trim();
        if (saved.mode === 1 || saved.mode === 2) state.mode = saved.mode;
        if (typeof saved.gameFinished === 'boolean') state.gameFinished = saved.gameFinished;

        if (saved.r1 && typeof saved.r1 === 'object') {
          if (typeof saved.r1.name === 'string' && saved.r1.name.trim()) state.r1.name = saved.r1.name.trim();
          if (Array.isArray(saved.r1.items)) state.r1.items = saved.r1.items.filter((x) => typeof x === 'string' && x.trim());
          if (Array.isArray(saved.r1.removed)) state.r1.removed = saved.r1.removed.filter((x) => typeof x === 'string' && x.trim());
          if (typeof saved.r1.autoRemove === 'boolean') state.r1.autoRemove = saved.r1.autoRemove;
        }
        if (saved.r2 && typeof saved.r2 === 'object') {
          if (typeof saved.r2.name === 'string' && saved.r2.name.trim()) state.r2.name = saved.r2.name.trim();
          if (Array.isArray(saved.r2.items)) state.r2.items = saved.r2.items.filter((x) => typeof x === 'string' && x.trim());
          if (Array.isArray(saved.r2.removed)) state.r2.removed = saved.r2.removed.filter((x) => typeof x === 'string' && x.trim());
          if (typeof saved.r2.autoRemove === 'boolean') state.r2.autoRemove = saved.r2.autoRemove;
        }

        if (Array.isArray(saved.results)) state.results = saved.results;
        if (saved.groupBy === 'r1' || saved.groupBy === 'r2') state.groupBy = saved.groupBy;
        if (typeof saved.soundEnabled === 'boolean') state.soundEnabled = saved.soundEnabled;
        if (typeof saved.volume === 'number' && saved.volume >= 0 && saved.volume <= 1) state.volume = saved.volume;
        if (Array.isArray(validSoundThemes) && validSoundThemes.includes(saved.soundTheme)) {
          state.soundTheme = saved.soundTheme;
        }
      }

      const rawPresets = localStorage.getItem(PRESETS_STORAGE_KEY);
      if (rawPresets) {
        const parsedPresets = JSON.parse(rawPresets);
        if (Array.isArray(parsedPresets)) {
          state.presets = parsedPresets.filter((p) => p && typeof p.id === 'string' && typeof p.presetName === 'string');
        }
      }
    } catch (err) {
      console.warn('Error leyendo localStorage:', err);
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          appTitle: state.appTitle,
          mode: state.mode,
          gameFinished: state.gameFinished,
          r1: state.r1,
          r2: state.r2,
          results: state.results,
          groupBy: state.groupBy,
          soundEnabled: state.soundEnabled,
          volume: state.volume,
          soundTheme: state.soundTheme,
        })
      );
    } catch (_) { /* Silenciar si cuota excedida */ }
  }

  function savePresets(presets) {
    try {
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(presets));
    } catch (_) { /* Silenciar si cuota excedida */ }
  }

  function buildConfigSnapshot(state, presetName, r1Name, r2Name) {
    return {
      id: 'preset_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
      presetName: String(presetName || '').trim().slice(0, 40),
      version: APP_VERSION,
      savedAt: new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }),
      appTitle: state.appTitle,
      mode: state.mode,
      r1: {
        name: r1Name,
        items: [...state.r1.items, ...state.r1.removed],
        autoRemove: state.r1.autoRemove,
      },
      r2: {
        name: r2Name,
        items: [...state.r2.items, ...state.r2.removed],
        autoRemove: state.r2.autoRemove,
      },
      soundTheme: state.soundTheme,
    };
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function sanitizeFilename(name) {
    return (
      String(name || 'ruleta_universal')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 40) || 'ruleta_universal'
    );
  }

  function exportConfigJSON(state, r1Name, r2Name) {
    const snapshot = buildConfigSnapshot(state, state.appTitle || 'Ruleta Universal', r1Name, r2Name);
    const payload = {
      app: 'Ruleta Universal',
      version: APP_VERSION,
      codename: APP_CODENAME,
      exportedAt: new Date().toISOString(),
      config: snapshot,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const filename = `${sanitizeFilename(state.appTitle)}_${APP_VERSION}.json`;
    triggerBlobDownload(blob, filename);
    return filename;
  }

  function parseImportedConfig(rawText) {
    const parsed = JSON.parse(String(rawText || ''));
    const cfg = parsed && parsed.config ? parsed.config : parsed;
    if (!cfg || typeof cfg !== 'object' || (!cfg.r1 && !cfg.r2)) return null;
    return cfg;
  }

  function buildGroupedResults(results, by = 'r1') {
    const map = new Map();
    const ordered = [...results].reverse();
    const groupByR2 = by === 'r2';
    ordered.forEach((entry) => {
      if (entry.r1Val && entry.r2Val) {
        const key = groupByR2 ? entry.r2Val : entry.r1Val;
        const color = groupByR2 ? entry.r2Color : entry.r1Color;
        const val = groupByR2 ? entry.r1Val : entry.r2Val;
        if (!map.has(key)) {
          map.set(key, { key, color, values: [] });
        }
        map.get(key).values.push({ val, auto: Boolean(entry.autoAssigned) });
      }
    });
    return Array.from(map.values());
  }

  function formatWhatsAppText(state) {
    const lines = [`🎡 *${state.appTitle}*`, '📋 *Resultados del sorteo*', ''];

    if (state.mode === 2) {
      const grouped = buildGroupedResults(state.results, state.groupBy);
      if (grouped.length > 0) {
        grouped.forEach((g) => {
          if (g.values.length === 1) {
            const sfx = g.values[0].auto ? ' _(auto)_' : '';
            lines.push(`• *${g.key}* → ${g.values[0].val}${sfx}`);
          } else {
            lines.push(`• *${g.key}* (${g.values.length}):`);
            g.values.forEach((v) => {
              const sfx = v.auto ? ' _(auto)_' : '';
              lines.push(`   - ${v.val}${sfx}`);
            });
          }
        });
      } else {
        [...state.results].reverse().forEach((r, i) => {
          const sfx = r.autoAssigned ? ' _(auto)_' : '';
          lines.push(`${i + 1}. ${r.r1Val || r.r2Val}${sfx}`);
        });
      }
    } else {
      [...state.results].reverse().forEach((r, i) => {
        const sfx = r.autoAssigned ? ' _(auto)_' : '';
        lines.push(`${i + 1}. ${r.r1Val}${sfx}`);
      });
    }

    return lines.join('\n').trim();
  }

  function copyFallbackExecCommand(text) {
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
    } catch (err) {
      console.warn('Error al copiar:', err);
      return false;
    }
  }

  async function copyTextReliable(text) {
    if (navigator.clipboard && window.isSecureContext && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // Usar respaldo clásico si el navegador deniega Clipboard API
      }
    }
    return copyFallbackExecCommand(text);
  }

  function exportResultsExcel(state, n1, n2) {
    if (!Array.isArray(state.results) || state.results.length === 0) {
      return { ok: false, reason: 'empty' };
    }

    const ordered = [...state.results].reverse();
    const isDual = state.mode === 2;
    const dateStamp = new Date().toISOString().slice(0, 10);
    const baseFile = `${sanitizeFilename(state.appTitle)}_resultados_${dateStamp}`;
    const header = isDual ? ['#', n1, n2, 'Tipo', 'Hora'] : ['#', n1, 'Tipo', 'Hora'];
    const rows = ordered.map((r, i) => {
      const tipo = r.autoAssigned ? 'Automática (descarte)' : 'Giro';
      return isDual
        ? [i + 1, r.r1Val || '', r.r2Val || '', tipo, r.time || '']
        : [i + 1, r.r1Val || '', tipo, r.time || ''];
    });

    const grouped = isDual ? buildGroupedResults(state.results, state.groupBy) : [];
    const groupKeyName = state.groupBy === 'r2' ? n2 : n1;
    const groupValName = state.groupBy === 'r2' ? n1 : n2;
    const groupedRows = grouped.map((g) => [
      g.key,
      g.values.length,
      g.values.map((v) => v.val + (v.auto ? ' (auto)' : '')).join(', '),
    ]);

    if (window.XLSX && window.XLSX.utils) {
      try {
        const XLSX = window.XLSX;
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet([
          [state.appTitle],
          [`Exportado: ${new Date().toLocaleString('es-MX')}`],
          [],
          header,
          ...rows,
        ]);
        ws['!cols'] = isDual
          ? [{ wch: 5 }, { wch: 28 }, { wch: 28 }, { wch: 22 }, { wch: 10 }]
          : [{ wch: 5 }, { wch: 32 }, { wch: 22 }, { wch: 10 }];
        XLSX.utils.book_append_sheet(wb, ws, 'Resultados');

        if (groupedRows.length > 0) {
          const ws2 = XLSX.utils.aoa_to_sheet([[groupKeyName, 'Cantidad', groupValName], ...groupedRows]);
          ws2['!cols'] = [{ wch: 28 }, { wch: 10 }, { wch: 50 }];
          XLSX.utils.book_append_sheet(wb, ws2, 'Agrupado');
        }

        const filename = `${baseFile}.xlsx`;
        XLSX.writeFile(wb, filename);
        return { ok: true, format: 'xlsx', filename };
      } catch (err) {
        console.warn('Error con SheetJS, usando respaldo CSV:', err);
      }
    }

    const csvCell = (v) => {
      const s = String(v == null ? '' : v);
      return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csvLines = [header, ...rows].map((r) => r.map(csvCell).join(','));
    if (groupedRows.length > 0) {
      csvLines.push('', [groupKeyName, 'Cantidad', groupValName].map(csvCell).join(','));
      groupedRows.forEach((r) => csvLines.push(r.map(csvCell).join(',')));
    }
    const filename = `${baseFile}.csv`;
    const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    triggerBlobDownload(blob, filename);
    return { ok: true, format: 'csv', filename };
  }

  window.RULETA_STORAGE = {
    APP_VERSION,
    APP_CODENAME,
    STORAGE_KEY,
    LEGACY_STORAGE_KEY,
    PRESETS_STORAGE_KEY,
    loadStateInto,
    saveState,
    savePresets,
    buildConfigSnapshot,
    parseImportedConfig,
    exportConfigJSON,
    buildGroupedResults,
    formatWhatsAppText,
    copyTextReliable,
    exportResultsExcel,
    sanitizeFilename,
    triggerBlobDownload,
  };
})();
