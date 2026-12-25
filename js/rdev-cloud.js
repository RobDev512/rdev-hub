/**
 * =========================================================================
 * RDEV HUB · CONECTOR UNIFICADO EN LA NUBE (window.RDEV_CLOUD)
 * - Conecta todos los proyectos del Hub (ProyectMapG, Ruleta, IAtlas y futuros)
 *   a la pseudo-BD multi-hoja en Google Sheets (cloud/rdev-sheets-db.gs).
 * - Comparte el mismo PIN de administrador entre todas las apps del Hub.
 * - Incluye guardas anti-v1 para no mezclar ni sobrescribir ProyectMapG si
 *   aún no se actualiza Code.gs en Google Apps Script.
 * =========================================================================
 */
window.RDEV_CLOUD = (function () {
  'use strict';

  const CLOUD_URL = 'https://script.google.com/macros/s/AKfycbyRCAmwR49PaqXD58TqHRqqjKkwOHlztnZn8BGbIDWP4ddVSReDEwa8jqvRzBxEbwoQ/exec';
  const PIN_STORAGE_KEY = 'proyectmapg_admin_pin';
  const DB_VERSION = 'rdev-db-v2';

  let cachedMultiSheetSupport = null;

  function isConfigured() {
    return Boolean(CLOUD_URL && CLOUD_URL.startsWith('https://script.google.com/'));
  }

  function sanitizeAppId(appId) {
    return String(appId || 'proyectmapg')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '')
      .slice(0, 32) || 'proyectmapg';
  }

  function getSavedPin() {
    try {
      return localStorage.getItem(PIN_STORAGE_KEY) || '';
    } catch (_) {
      return '';
    }
  }

  function setSavedPin(pin) {
    try {
      localStorage.setItem(PIN_STORAGE_KEY, String(pin));
    } catch (_) {}
  }

  function clearSavedPin() {
    try {
      localStorage.removeItem(PIN_STORAGE_KEY);
    } catch (_) {}
  }

  /**
   * Devuelve el PIN guardado en localStorage o solicita uno al usuario.
   * No guarda el PIN hasta que el servidor confirme ok: true.
   */
  function ensurePin(promptMsg) {
    const saved = getSavedPin();
    if (saved) return saved;
    const input = window.prompt(promptMsg || '🔐 Ingresa tu PIN de administrador de RDev Hub:');
    if (!input || !String(input).trim()) return '';
    return String(input).trim();
  }

  /**
   * Comprueba si el Apps Script desplegado ya corre rdev-db-v2 (multi-hoja).
   */
  async function checkMultiSheetSupport(force) {
    if (!isConfigured()) return false;
    if (!force && cachedMultiSheetSupport !== null) return cachedMultiSheetSupport;
    try {
      const res = await fetch(CLOUD_URL + '?action=ping&t=' + Date.now(), {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) return false;
      const json = await res.json();
      const supported = Boolean(json && json.ok && json.version === DB_VERSION);
      cachedMultiSheetSupport = supported;
      return supported;
    } catch (_) {
      return false;
    }
  }

  async function fetchApp(appId) {
    if (!isConfigured()) {
      return { ok: false, error: 'Nube no configurada' };
    }
    const cleanId = sanitizeAppId(appId);
    const res = await fetch(CLOUD_URL + '?app=' + encodeURIComponent(cleanId) + '&t=' + Date.now(), {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) throw new Error('Error HTTP ' + res.status);
    const json = await res.json();

    if (cleanId !== 'proyectmapg') {
      const isV2 = Boolean(json && json.version === DB_VERSION && json.app === cleanId);
      if (!isV2) {
        cachedMultiSheetSupport = false;
        return {
          ok: false,
          legacyBackend: true,
          error: 'Actualiza Code.gs en Google Apps Script con cloud/rdev-sheets-db.gs para activar hojas independientes.',
        };
      }
      cachedMultiSheetSupport = true;
      return {
        ok: Boolean(json && json.ok),
        version: json.version,
        app: cleanId,
        sheetName: json.sheetName || '',
        empty: Boolean(json.empty),
        data: json.data || null,
        updatedAt: json.updatedAt || '',
        error: json.error || '',
      };
    }

    // ProyectMapG: acepta tanto v1 legado como v2 multi-hoja
    if (json && json.version === DB_VERSION) {
      cachedMultiSheetSupport = true;
    }
    const normalizedData = (json && json.data && typeof json.data === 'object')
      ? json.data
      : {
          hubTitle: (json && json.hubTitle) ? json.hubTitle : 'ProyectMapG',
          projects: (json && Array.isArray(json.projects)) ? json.projects : [],
        };

    return {
      ok: Boolean(json && json.ok),
      version: (json && json.version) ? json.version : 'v1',
      app: 'proyectmapg',
      sheetName: (json && json.sheetName) ? json.sheetName : 'ProyectMapG',
      empty: Boolean(json && json.empty),
      hubTitle: normalizedData.hubTitle || 'ProyectMapG',
      projects: Array.isArray(normalizedData.projects) ? normalizedData.projects : [],
      data: normalizedData,
      updatedAt: (json && json.updatedAt) ? json.updatedAt : '',
      error: (json && json.error) ? json.error : '',
    };
  }

  async function saveApp(appId, data, pin) {
    if (!isConfigured()) {
      return { ok: false, error: 'Nube no configurada' };
    }
    const cleanId = sanitizeAppId(appId);

    // Guarda anti-sobrescritura: nunca mandar POST de otra app a un backend v1
    if (cleanId !== 'proyectmapg') {
      const supportsV2 = await checkMultiSheetSupport(false);
      if (!supportsV2) {
        return {
          ok: false,
          legacyBackend: true,
          error: 'Primero pega cloud/rdev-sheets-db.gs en tu Apps Script y despliega una nueva versión.',
        };
      }
    }

    const bodyObj = {
      pin: String(pin || ''),
      app: cleanId,
      data: data,
    };

    // Espejo en la raíz para total retrocompatibilidad con backend v1 en ProyectMapG
    if (cleanId === 'proyectmapg' && data && typeof data === 'object') {
      bodyObj.hubTitle = data.hubTitle;
      bodyObj.projects = data.projects;
    }

    // Se usa text/plain para evitar preflight CORS en Google Apps Script
    const res = await fetch(CLOUD_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(bodyObj),
    });
    if (!res.ok) throw new Error('Error HTTP ' + res.status);
    const json = await res.json();

    if (json && json.ok) {
      if (pin) setSavedPin(pin);
    } else if (json && String(json.error || '').toLowerCase().includes('pin')) {
      clearSavedPin();
    }

    return json;
  }

  return {
    CLOUD_URL,
    DB_VERSION,
    isConfigured,
    getSavedPin,
    setSavedPin,
    clearSavedPin,
    ensurePin,
    checkMultiSheetSupport,
    fetchApp,
    saveApp,
  };
})();
