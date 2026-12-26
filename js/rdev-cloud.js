/**
 * =========================================================================
 * RDEV HUB · CONECTOR UNIFICADO EN LA NUBE (window.RDEV_CLOUD)
 * - Conecta todos los proyectos del Hub (ProyectMapG, Ruleta, IAtlas y futuros)
 *   a la pseudo-BD multi-hoja en Google Sheets (cloud/rdev-sheets-db.gs).
 * - Modo Admin silencioso: los visitantes NO ven botones de Sheets y todo
 *   lo suyo se guarda 100% en localStorage sin afectar tus datos en la nube.
 * - Cuando eres Admin (PIN verificado), todos tus cambios se guardan
 *   automáticamente en segundo plano (debounce) en la hoja de cada app.
 * =========================================================================
 */
window.RDEV_CLOUD = (function () {
  'use strict';

  const CLOUD_URL = 'https://script.google.com/macros/s/AKfycbyRCAmwR49PaqXD58TqHRqqjKkwOHlztnZn8BGbIDWP4ddVSReDEwa8jqvRzBxEbwoQ/exec';
  const PIN_STORAGE_KEY = 'proyectmapg_admin_pin';
  const DB_VERSION = 'rdev-db-v2';

  let cachedMultiSheetSupport = null;
  const autoSaveTimers = {};
  let globalShortcutBound = false;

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

  function isAdmin() {
    return Boolean(getSavedPin());
  }

  function emitAdminChange() {
    try {
      window.dispatchEvent(new CustomEvent('rdev:admin-changed', {
        detail: { isAdmin: isAdmin() },
      }));
    } catch (_) {}
  }

  /**
   * Valida el PIN directo contra Google Apps Script sin crear hojas ni sobrescribir datos.
   */
  async function verifyPin(pin) {
    const cleanPin = String(pin || '').trim();
    if (!cleanPin) return { ok: false, error: 'PIN vacío' };
    if (!isConfigured()) return { ok: false, error: 'Nube no configurada' };

    try {
      const res = await fetch(CLOUD_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          pin: cleanPin,
          app: 'ruleta',
          data: null,
        }),
      });
      if (!res.ok) throw new Error('Error HTTP ' + res.status);
      const json = await res.json();
      const errMsg = String((json && json.error) || '').toLowerCase();
      if (errMsg.includes('pin')) {
        clearSavedPin();
        return { ok: false, error: 'PIN incorrecto' };
      }
      setSavedPin(cleanPin);
      emitAdminChange();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: String((err && err.message) || 'Error de conexión') };
    }
  }

  function logoutAdmin() {
    clearSavedPin();
    Object.keys(autoSaveTimers).forEach(function (k) {
      clearTimeout(autoSaveTimers[k]);
      delete autoSaveTimers[k];
    });
    emitAdminChange();
  }

  async function promptToggleAdmin(onChange) {
    if (!isAdmin()) {
      const pin = window.prompt('🔐 Modo Admin RDev · Ingresa tu PIN para activar Auto-Sync con Sheets:');
      if (!pin || !String(pin).trim()) return false;
      const result = await verifyPin(pin);
      if (result.ok) {
        if (typeof onChange === 'function') onChange(true);
        return true;
      }
      window.alert('❌ ' + (result.error || 'No se pudo verificar el PIN.'));
      return false;
    }

    const ok = window.confirm('🔓 Modo Admin activo (Auto-Sync con Google Sheets).\n\n¿Cerrar sesión Admin en este navegador?');
    if (ok) {
      logoutAdmin();
      if (typeof onChange === 'function') onChange(false);
    }
    return false;
  }

  /**
   * Programa un guardado automático en segundo plano (debounce) solo si eres Admin.
   */
  function scheduleAutoSave(appId, getPayloadFn, callbacks, delayMs) {
    if (!isConfigured() || !isAdmin()) return;
    const cleanId = sanitizeAppId(appId);
    const delay = typeof delayMs === 'number' ? delayMs : 2200;
    const cb = callbacks || {};

    if (autoSaveTimers[cleanId]) {
      clearTimeout(autoSaveTimers[cleanId]);
    }

    autoSaveTimers[cleanId] = setTimeout(async function () {
      delete autoSaveTimers[cleanId];
      if (!isAdmin()) return;
      try {
        const payload = typeof getPayloadFn === 'function' ? getPayloadFn() : getPayloadFn;
        if (payload == null) return;
        if (typeof cb.onStart === 'function') cb.onStart();
        const resp = await saveApp(cleanId, payload, getSavedPin());
        if (resp && resp.ok) {
          if (typeof cb.onSuccess === 'function') cb.onSuccess(resp);
        } else {
          if (typeof cb.onError === 'function') cb.onError((resp && resp.error) || 'Error al guardar en Sheets');
        }
      } catch (err) {
        if (typeof cb.onError === 'function') cb.onError(String((err && err.message) || err));
      }
    }, delay);
  }

  /**
   * Vincula un botón discreto de acceso Admin (🔒 en el pie de página) y el atajo Ctrl+Shift+A / Alt+Shift+A.
   */
  function bindAdminTrigger(buttonEl, onChange) {
    function syncBtn() {
      if (!buttonEl) return;
      if (isAdmin()) {
        buttonEl.textContent = '🔓 Admin · Auto-Sync';
        buttonEl.title = 'Modo Admin activo · Clic para cerrar sesión';
        buttonEl.setAttribute('data-admin-active', 'true');
        buttonEl.style.opacity = '0.88';
      } else {
        buttonEl.textContent = '🔒';
        buttonEl.title = 'Acceso Admin';
        buttonEl.setAttribute('data-admin-active', 'false');
        buttonEl.style.opacity = '';
      }
    }

    if (buttonEl) {
      buttonEl.addEventListener('click', function () {
        promptToggleAdmin(function (next) {
          syncBtn();
          if (typeof onChange === 'function') onChange(next);
        });
      });
      syncBtn();
    }

    window.addEventListener('rdev:admin-changed', function (ev) {
      syncBtn();
      if (typeof onChange === 'function') {
        onChange(Boolean(ev && ev.detail && ev.detail.isAdmin));
      }
    });

    if (!globalShortcutBound) {
      globalShortcutBound = true;
      document.addEventListener('keydown', function (e) {
        const tag = document.activeElement ? document.activeElement.tagName : '';
        const editing =
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          (document.activeElement && document.activeElement.isContentEditable);
        if (editing) return;
        const isCombo = (e.ctrlKey || e.altKey) && e.shiftKey && (e.key === 'A' || e.key === 'a');
        if (isCombo) {
          e.preventDefault();
          promptToggleAdmin();
        }
      });
    }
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
      if (pin) {
        const wasAdmin = isAdmin();
        setSavedPin(pin);
        if (!wasAdmin) emitAdminChange();
      }
    } else if (json && String(json.error || '').toLowerCase().includes('pin')) {
      clearSavedPin();
      emitAdminChange();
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
    isAdmin,
    verifyPin,
    logoutAdmin,
    promptToggleAdmin,
    scheduleAutoSave,
    bindAdminTrigger,
    ensurePin,
    checkMultiSheetSupport,
    fetchApp,
    saveApp,
  };
})();
