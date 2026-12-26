/**
 * =========================================================================
 * RULETA UNIVERSAL v3.2 · PERSISTENCIA, PRESETS JSON, LINK #RDEV Y EXPORTACIÓN
 * (window.RULETA_STORAGE)
 * - Conserva intactas y retrocompatibles las claves:
 *   • ruleta_universal_v3
 *   • ruleta_universal_v2 (migración automática)
 *   • ruleta_universal_presets_v3
 * - Soporte de 1 a 6 ruletas, pesos por opción (×1..×20), velocidades y link #rdev=...
 * - Exportación JSON, formato WhatsApp y Excel (.xlsx SheetJS / CSV UTF-8 BOM)
 * =========================================================================
 */
(function () {
  'use strict';

  const APP_VERSION = 'v3.2';
  const APP_CODENAME = 'Edición Estudio';
  const STORAGE_KEY = 'ruleta_universal_v3';
  const LEGACY_STORAGE_KEY = 'ruleta_universal_v2';
  const PRESETS_STORAGE_KEY = 'ruleta_universal_presets_v3';
  const MAX_WHEELS = 6;
  const MAX_WEIGHT = 20;
  const VALID_SPEEDS = ['fast', 'normal', 'suspense'];
  const SHARE_HASH_PREFIX = '#rdev=';

  function clampWeight(w) {
    const n = Math.round(Number(w));
    if (!Number.isFinite(n) || n < 1) return 1;
    return Math.min(MAX_WEIGHT, n);
  }

  /**
   * Normaliza un ítem desde string ("Pizza" o "Pizza *3"), tupla ["Pizza", 3] u objeto { text, weight }.
   */
  function normalizeItem(raw, parseShorthand = false) {
    if (raw == null) return null;
    if (Array.isArray(raw)) {
      const txt = String(raw[0] == null ? '' : raw[0]).trim().slice(0, 44);
      if (!txt) return null;
      return { text: txt, weight: clampWeight(raw[1]) };
    }
    if (typeof raw === 'object') {
      const txt = String(raw.text == null ? '' : raw.text).trim().slice(0, 44);
      if (!txt) return null;
      return { text: txt, weight: clampWeight(raw.weight) };
    }
    let str = String(raw).trim();
    if (!str) return null;
    let weight = 1;
    if (parseShorthand) {
      const m = str.match(/^(.*?)\s*(?:\*|[xX×])\s*(\d{1,2})$/);
      if (m && m[1].trim()) {
        str = m[1].trim();
        weight = clampWeight(parseInt(m[2], 10));
      }
    }
    return { text: str.slice(0, 44), weight };
  }

  function normalizeItemList(arr, parseShorthand = false) {
    if (!Array.isArray(arr)) return [];
    const out = [];
    for (let i = 0; i < arr.length; i++) {
      const norm = normalizeItem(arr[i], parseShorthand);
      if (norm) out.push(norm);
    }
    return out;
  }

  function createDefaultWheel(index) {
    return {
      name: `Ruleta ${index + 1}`,
      items: [],
      removed: [],
      autoRemove: true,
    };
  }

  function normalizeWheelObj(raw, index) {
    const def = createDefaultWheel(index);
    if (!raw || typeof raw !== 'object') return def;
    return {
      name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 24) : def.name,
      items: normalizeItemList(raw.items, false),
      removed: normalizeItemList(raw.removed, false),
      autoRemove: typeof raw.autoRemove === 'boolean' ? raw.autoRemove : true,
    };
  }

  /**
   * Normaliza resultados antiguos ({ r1Val, r2Val }) o nuevos ({ picks: [...] }).
   */
  function normalizeResultEntry(entry, wheels) {
    if (!entry || typeof entry !== 'object') return null;
    if (Array.isArray(entry.picks) && entry.picks.length > 0) {
      return {
        id: entry.id || Date.now() + Math.floor(Math.random() * 1000),
        picks: entry.picks
          .filter((p) => p && typeof p.val === 'string' && p.val.trim())
          .map((p, idx) => ({
            wheelIdx: typeof p.wheelIdx === 'number' ? p.wheelIdx : idx,
            wheelName: p.wheelName || (wheels[p.wheelIdx] && wheels[p.wheelIdx].name) || `Ruleta ${(p.wheelIdx || idx) + 1}`,
            val: p.val,
            color: p.color || '#6366f1',
          })),
        autoAssigned: Boolean(entry.autoAssigned),
        time: entry.time || '',
      };
    }
    // Migración transparente de entradas v3.1 / v2
    const picks = [];
    if (entry.r1Val) {
      picks.push({
        wheelIdx: 0,
        wheelName: (wheels[0] && wheels[0].name) || 'Ruleta 1',
        val: entry.r1Val,
        color: entry.r1Color || '#6366f1',
      });
    }
    if (entry.r2Val) {
      picks.push({
        wheelIdx: 1,
        wheelName: (wheels[1] && wheels[1].name) || 'Ruleta 2',
        val: entry.r2Val,
        color: entry.r2Color || '#06b6d4',
      });
    }
    if (picks.length === 0) return null;
    return {
      id: entry.id || Date.now() + Math.floor(Math.random() * 1000),
      picks,
      autoAssigned: Boolean(entry.autoAssigned),
      time: entry.time || '',
    };
  }

  function extractWheelsFromSaved(saved) {
    const wheels = Array.from({ length: MAX_WHEELS }, (_, i) => createDefaultWheel(i));
    if (Array.isArray(saved.wheels) && saved.wheels.length > 0) {
      for (let i = 0; i < Math.min(MAX_WHEELS, saved.wheels.length); i++) {
        wheels[i] = normalizeWheelObj(saved.wheels[i], i);
      }
    } else {
      if (saved.r1) wheels[0] = normalizeWheelObj(saved.r1, 0);
      if (saved.r2) wheels[1] = normalizeWheelObj(saved.r2, 1);
    }
    return wheels;
  }

  function loadStateInto(state, validSoundThemes) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);

        if (typeof saved.appTitle === 'string' && saved.appTitle.trim()) {
          state.appTitle = saved.appTitle.trim().slice(0, 48);
        }

        const rawCount = typeof saved.wheelCount === 'number' ? saved.wheelCount : saved.mode;
        if (typeof rawCount === 'number' && rawCount >= 1 && rawCount <= MAX_WHEELS) {
          state.wheelCount = Math.round(rawCount);
        }

        if (typeof saved.gameFinished === 'boolean') state.gameFinished = saved.gameFinished;
        if (VALID_SPEEDS.includes(saved.spinSpeed)) state.spinSpeed = saved.spinSpeed;

        state.wheels = extractWheelsFromSaved(saved);

        if (Array.isArray(saved.results)) {
          state.results = saved.results
            .map((r) => normalizeResultEntry(r, state.wheels))
            .filter(Boolean);
        }

        if (typeof saved.groupByIdx === 'number' && saved.groupByIdx >= 0 && saved.groupByIdx < MAX_WHEELS) {
          state.groupByIdx = saved.groupByIdx;
        } else if (saved.groupBy === 'r2') {
          state.groupByIdx = 1;
        } else {
          state.groupByIdx = 0;
        }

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

  function toLegacyWheelMirror(w, index) {
    if (!w) return { name: `Ruleta ${index + 1}`, items: [], removed: [], autoRemove: true };
    return {
      name: w.name || `Ruleta ${index + 1}`,
      items: (w.items || []).map((it) => it.text),
      removed: (w.removed || []).map((it) => it.text),
      autoRemove: Boolean(w.autoRemove),
    };
  }

  function saveState(state) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          appTitle: state.appTitle,
          wheelCount: state.wheelCount,
          mode: state.wheelCount <= 2 ? state.wheelCount : 2, // espejo retrocompatible
          spinSpeed: state.spinSpeed,
          gameFinished: state.gameFinished,
          wheels: state.wheels,
          r1: toLegacyWheelMirror(state.wheels[0], 0),
          r2: toLegacyWheelMirror(state.wheels[1], 1),
          results: state.results,
          groupByIdx: state.groupByIdx,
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

  function buildConfigSnapshot(state, presetName) {
    const activeWheels = state.wheels.slice(0, state.wheelCount).map((w, idx) => ({
      name: (w.name || '').trim() || `Ruleta ${idx + 1}`,
      items: [...w.items, ...w.removed].map((it) => ({ text: it.text, weight: clampWeight(it.weight) })),
      autoRemove: Boolean(w.autoRemove),
    }));

    return {
      id: 'preset_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
      presetName: String(presetName || '').trim().slice(0, 40),
      version: APP_VERSION,
      savedAt: new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }),
      appTitle: state.appTitle,
      wheelCount: state.wheelCount,
      mode: state.wheelCount,
      spinSpeed: state.spinSpeed,
      wheels: activeWheels,
      r1: toLegacyWheelMirror({ ...activeWheels[0], removed: [] }, 0),
      r2: activeWheels[1] ? toLegacyWheelMirror({ ...activeWheels[1], removed: [] }, 1) : createDefaultWheel(1),
      soundTheme: state.soundTheme,
    };
  }

  function normalizeConfigSnapshot(cfg) {
    if (!cfg || typeof cfg !== 'object') return null;
    if (!Array.isArray(cfg.wheels) && !cfg.r1 && !cfg.r2) return null;

    const rawCount = typeof cfg.wheelCount === 'number'
      ? cfg.wheelCount
      : Array.isArray(cfg.wheels) && cfg.wheels.length > 0
      ? cfg.wheels.length
      : cfg.mode === 2
      ? 2
      : 1;
    const wheelCount = Math.max(1, Math.min(MAX_WHEELS, Math.round(rawCount)));
    const wheels = extractWheelsFromSaved(cfg);
    // Unir eliminadas si vinieran en algún respaldo
    wheels.forEach((w) => {
      if (w.removed.length > 0) {
        w.items.push(...w.removed);
        w.removed = [];
      }
    });

    return {
      appTitle: typeof cfg.appTitle === 'string' && cfg.appTitle.trim() ? cfg.appTitle.trim().slice(0, 48) : 'Ruleta Universal',
      wheelCount,
      spinSpeed: VALID_SPEEDS.includes(cfg.spinSpeed) ? cfg.spinSpeed : null,
      soundTheme: cfg.soundTheme || null,
      wheels,
    };
  }

  // =========================================================================
  // COMPARTIR RULETA POR ENLACE DIRECTO (#rdev=...)
  // =========================================================================

  function encodeBase64UrlUtf8(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeBase64UrlUtf8(b64url) {
    let b64 = String(b64url).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8').decode(bytes);
  }

  function buildShareUrl(state) {
    const compact = {
      t: state.appTitle,
      n: state.wheelCount,
      s: state.spinSpeed,
      th: state.soundTheme,
      w: state.wheels.slice(0, state.wheelCount).map((w, idx) => ({
        nm: (w.name || '').trim() || `Ruleta ${idx + 1}`,
        ar: w.autoRemove ? 1 : 0,
        i: [...w.items, ...w.removed].map((it) => (it.weight > 1 ? [it.text, it.weight] : it.text)),
      })),
    };
    const encoded = encodeBase64UrlUtf8(JSON.stringify(compact));
    const base = window.location.href.split('#')[0];
    return `${base}${SHARE_HASH_PREFIX}${encoded}`;
  }

  function readShareHash() {
    try {
      const hash = window.location.hash || '';
      if (!hash.startsWith(SHARE_HASH_PREFIX)) return null;
      const token = hash.slice(SHARE_HASH_PREFIX.length).trim();
      if (!token) return null;
      const decoded = JSON.parse(decodeBase64UrlUtf8(token));
      if (!decoded || !Array.isArray(decoded.w) || decoded.w.length === 0) return null;

      const wheels = Array.from({ length: MAX_WHEELS }, (_, i) => createDefaultWheel(i));
      const count = Math.max(1, Math.min(MAX_WHEELS, Number(decoded.n) || decoded.w.length));
      for (let i = 0; i < Math.min(MAX_WHEELS, decoded.w.length); i++) {
        const src = decoded.w[i] || {};
        wheels[i] = {
          name: typeof src.nm === 'string' && src.nm.trim() ? src.nm.trim().slice(0, 24) : `Ruleta ${i + 1}`,
          items: normalizeItemList(src.i, false),
          removed: [],
          autoRemove: src.ar !== 0,
        };
      }

      if (window.history && typeof window.history.replaceState === 'function') {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }

      return {
        appTitle: typeof decoded.t === 'string' && decoded.t.trim() ? decoded.t.trim().slice(0, 48) : 'Ruleta Universal',
        wheelCount: count,
        spinSpeed: VALID_SPEEDS.includes(decoded.s) ? decoded.s : null,
        soundTheme: decoded.th || null,
        wheels,
      };
    } catch (err) {
      console.warn('No se pudo decodificar el enlace compartido:', err);
      return null;
    }
  }

  // =========================================================================
  // ARCHIVOS JSON, WHATSAPP Y EXCEL (.XLSX / .CSV)
  // =========================================================================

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

  function exportConfigJSON(state) {
    const snapshot = buildConfigSnapshot(state, state.appTitle || 'Ruleta Universal');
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
    return normalizeConfigSnapshot(cfg);
  }

  /**
   * Agrupa resultados multi-ruleta usando la ruleta `groupByIdx` como clave.
   */
  function buildGroupedResults(results, groupByIdx = 0) {
    const map = new Map();
    const ordered = [...results].reverse();
    ordered.forEach((entry) => {
      if (!Array.isArray(entry.picks) || entry.picks.length < 2) return;
      const keyPick = entry.picks.find((p) => p.wheelIdx === groupByIdx);
      if (!keyPick) return;
      const otherPicks = entry.picks.filter((p) => p.wheelIdx !== groupByIdx);
      if (otherPicks.length === 0) return;

      const key = keyPick.val;
      const combinedVal = otherPicks.map((p) => p.val).join(' · ');
      if (!map.has(key)) {
        map.set(key, { key, color: keyPick.color, values: [] });
      }
      map.get(key).values.push({ val: combinedVal, auto: Boolean(entry.autoAssigned) });
    });
    return Array.from(map.values());
  }

  function formatWhatsAppText(state) {
    const lines = [`🎡 *${state.appTitle}*`, '📋 *Resultados del sorteo*', ''];

    if (state.wheelCount >= 2) {
      const grouped = buildGroupedResults(state.results, state.groupByIdx);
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
        return lines.join('\n').trim();
      }
    }

    [...state.results].reverse().forEach((r, i) => {
      const sfx = r.autoAssigned ? ' _(auto)_' : '';
      const chain = (r.picks || []).map((p) => p.val).join(' → ');
      lines.push(`${i + 1}. ${chain}${sfx}`);
    });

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
      } catch (_) {}
    }
    return copyFallbackExecCommand(text);
  }

  function exportResultsExcel(state, wheelNames) {
    if (!Array.isArray(state.results) || state.results.length === 0) {
      return { ok: false, reason: 'empty' };
    }

    const ordered = [...state.results].reverse();
    const count = state.wheelCount;
    const names = Array.from({ length: count }, (_, i) => wheelNames[i] || `Ruleta ${i + 1}`);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const baseFile = `${sanitizeFilename(state.appTitle)}_resultados_${dateStamp}`;

    const header = ['#', ...names, 'Tipo', 'Hora'];
    const rows = ordered.map((r, i) => {
      const tipo = r.autoAssigned ? 'Automática (descarte)' : 'Giro';
      const cols = Array.from({ length: count }, (_, wIdx) => {
        const found = (r.picks || []).find((p) => p.wheelIdx === wIdx);
        return found ? found.val : '';
      });
      return [i + 1, ...cols, tipo, r.time || ''];
    });

    const grouped = count >= 2 ? buildGroupedResults(state.results, state.groupByIdx) : [];
    const groupKeyName = names[state.groupByIdx] || names[0];
    const otherNames = names.filter((_, idx) => idx !== state.groupByIdx).join(' · ') || 'Asignaciones';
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
        ws['!cols'] = [
          { wch: 5 },
          ...names.map(() => ({ wch: 26 })),
          { wch: 22 },
          { wch: 10 },
        ];
        XLSX.utils.book_append_sheet(wb, ws, 'Resultados');

        if (groupedRows.length > 0) {
          const ws2 = XLSX.utils.aoa_to_sheet([[groupKeyName, 'Cantidad', otherNames], ...groupedRows]);
          ws2['!cols'] = [{ wch: 28 }, { wch: 10 }, { wch: 54 }];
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
      csvLines.push('', [groupKeyName, 'Cantidad', otherNames].map(csvCell).join(','));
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
    MAX_WHEELS,
    MAX_WEIGHT,
    VALID_SPEEDS,
    clampWeight,
    normalizeItem,
    normalizeItemList,
    createDefaultWheel,
    normalizeConfigSnapshot,
    loadStateInto,
    saveState,
    savePresets,
    buildConfigSnapshot,
    parseImportedConfig,
    exportConfigJSON,
    buildShareUrl,
    readShareHash,
    buildGroupedResults,
    formatWhatsAppText,
    copyTextReliable,
    exportResultsExcel,
    sanitizeFilename,
    triggerBlobDownload,
  };
})();
