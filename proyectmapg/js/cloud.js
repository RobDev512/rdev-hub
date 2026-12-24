/**
 * =========================================================================
 * PROYECTMAPG · CONECTOR EN LA NUBE (GOOGLE SHEETS + APPS SCRIPT)
 * =========================================================================
 */
window.PMG_CLOUD = (function () {
  'use strict';

  // Pega aquí tu URL de Google Apps Script (la que termina en /exec)
  const CLOUD_URL = 'https://script.google.com/macros/s/AKfycbyRCAmwR49PaqXD58TqHRqqjKkwOHlztnZn8BGbIDWP4ddVSReDEwa8jqvRzBxEbwoQ/exec';
  const PIN_STORAGE_KEY = 'proyectmapg_admin_pin';

  function isConfigured() {
    return Boolean(CLOUD_URL && CLOUD_URL.startsWith('https://script.google.com/'));
  }

  function getSavedPin() {
    try { return localStorage.getItem(PIN_STORAGE_KEY) || ''; } catch (_) { return ''; }
  }

  function setSavedPin(pin) {
    try { localStorage.setItem(PIN_STORAGE_KEY, String(pin)); } catch (_) {}
  }

  function clearSavedPin() {
    try { localStorage.removeItem(PIN_STORAGE_KEY); } catch (_) {}
  }

  async function fetchCloudState() {
    if (!isConfigured()) return null;
    const res = await fetch(CLOUD_URL + '?t=' + Date.now(), {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) throw new Error('Error HTTP ' + res.status);
    return await res.json();
  }

  async function saveCloudState(payload, pin) {
    if (!isConfigured()) throw new Error('Nube no configurada');
    // Se usa text/plain para evitar bloqueos CORS de preflight en Apps Script
    const res = await fetch(CLOUD_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        pin: String(pin || ''),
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