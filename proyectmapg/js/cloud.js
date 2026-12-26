/**
 * =========================================================================
 * PROYECTMAPG · CONECTOR EN LA NUBE (GOOGLE SHEETS + APPS SCRIPT)
 * Delega en window.RDEV_CLOUD (app: 'proyectmapg') con respaldo directo.
 * =========================================================================
 */
window.PMG_CLOUD = (function () {
  'use strict';

  const FALLBACK_URL = 'https://script.google.com/macros/s/AKfycbyRCAmwR49PaqXD58TqHRqqjKkwOHlztnZn8BGbIDWP4ddVSReDEwa8jqvRzBxEbwoQ/exec';
  const PIN_STORAGE_KEY = 'proyectmapg_admin_pin';

  function core() {
    return window.RDEV_CLOUD || null;
  }

  function isConfigured() {
    const c = core();
    if (c) return c.isConfigured();
    return Boolean(FALLBACK_URL && FALLBACK_URL.startsWith('https://script.google.com/'));
  }

  function getSavedPin() {
    const c = core();
    if (c) return c.getSavedPin();
    try { return localStorage.getItem(PIN_STORAGE_KEY) || ''; } catch (_) { return ''; }
  }

  function setSavedPin(pin) {
    const c = core();
    if (c) return c.setSavedPin(pin);
    try { localStorage.setItem(PIN_STORAGE_KEY, String(pin)); } catch (_) {}
  }

  function clearSavedPin() {
    const c = core();
    if (c) return c.clearSavedPin();
    try { localStorage.removeItem(PIN_STORAGE_KEY); } catch (_) {}
  }

  async function fetchCloudState() {
    const c = core();
    if (c) return c.fetchApp('proyectmapg');
    if (!isConfigured()) return null;
    const res = await fetch(FALLBACK_URL + '?app=proyectmapg&t=' + Date.now(), {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) throw new Error('Error HTTP ' + res.status);
    return await res.json();
  }

  async function saveCloudState(payload, creds) {
    const c = core();
    if (c) {
      return c.saveApp('proyectmapg', {
        hubTitle: payload.hubTitle,
        projects: payload.projects,
      }, creds);
    }
    if (!isConfigured()) throw new Error('Nube no configurada');
    const user = (creds && typeof creds === 'object' && creds.user !== undefined)
      ? String(creds.user || '').trim()
      : '';
    const password = (creds && typeof creds === 'object' && creds.password !== undefined)
      ? String(creds.password || '')
      : String(creds || '');
    const res = await fetch(FALLBACK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        user: user,
        password: password,
        app: 'proyectmapg',
        hubTitle: payload.hubTitle,
        projects: payload.projects,
      }),
    });
    if (!res.ok) throw new Error('Error HTTP ' + res.status);
    return await res.json();
  }

  return {
    isConfigured,
    getSavedPin,
    setSavedPin,
    clearSavedPin,
    fetchCloudState,
    saveCloudState,
  };
})();
