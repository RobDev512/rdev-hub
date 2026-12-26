/**
 * =========================================================================
 * RDEV HUB · CONECTOR UNIFICADO EN LA NUBE Y SESIÓN ADMIN (window.RDEV_CLOUD)
 * - Conecta todos los proyectos del Hub (ProyectMapG, Ruleta, IAtlas y futuros)
 *   a la pseudo-BD multi-hoja en Google Sheets (cloud/rdev-sheets-db.gs).
 * - Modal unificado y autocontenido de Inicio de Sesión (Usuario + Contraseña),
 *   sin depender de Tailwind (funciona igual en Portal, ProyectMapG, Ruleta e IAtlas).
 * - Visitantes: ven ProyectMapG en solo lectura y usan Ruleta/IAtlas en localStorage.
 * - Admin: 1 solo inicio de sesión para todo el Hub con Auto-Sync en segundo plano.
 * =========================================================================
 */
window.RDEV_CLOUD = (function () {
  'use strict';

  const CLOUD_URL = 'https://script.google.com/macros/s/AKfycbyRCAmwR49PaqXD58TqHRqqjKkwOHlztnZn8BGbIDWP4ddVSReDEwa8jqvRzBxEbwoQ/exec';
  const USER_STORAGE_KEY = 'rdev_admin_user';
  const DISPLAY_NAME_STORAGE_KEY = 'rdev_admin_display_name';
  const DEFAULT_DISPLAY_NAME = 'RobDev - Admin';
  const PASS_STORAGE_KEY = 'rdev_admin_password';
  const LEGACY_PIN_KEY = 'proyectmapg_admin_pin';
  const DB_VERSION = 'rdev-db-v2';

  let cachedMultiSheetSupport = null;
  const autoSaveTimers = {};
  let globalShortcutBound = false;
  let authModalOnChange = null;
  let authKeyListenerBound = false;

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

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getSavedPassword() {
    try {
      return localStorage.getItem(PASS_STORAGE_KEY) || '';
    } catch (_) {
      return '';
    }
  }

  function setSavedPassword(pass) {
    try {
      localStorage.setItem(PASS_STORAGE_KEY, String(pass));
    } catch (_) {}
  }

  function clearSession() {
    try {
      localStorage.removeItem(PASS_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      localStorage.removeItem(DISPLAY_NAME_STORAGE_KEY);
      localStorage.removeItem(LEGACY_PIN_KEY);
    } catch (_) {}
  }

  function getAdminUser() {
    try {
      return (localStorage.getItem(USER_STORAGE_KEY) || '').trim();
    } catch (_) {
      return '';
    }
  }

  function getDisplayName() {
    try {
      return (localStorage.getItem(DISPLAY_NAME_STORAGE_KEY) || '').trim();
    } catch (_) {
      return '';
    }
  }

  function setDisplayName(name) {
    const clean = String(name || '').trim().slice(0, 36);
    try {
      if (clean) localStorage.setItem(DISPLAY_NAME_STORAGE_KEY, clean);
      else localStorage.removeItem(DISPLAY_NAME_STORAGE_KEY);
    } catch (_) {}
    return clean;
  }

  function ico(name, fallback) {
    if (window.RDEV_ICONS && typeof window.RDEV_ICONS.svg === 'function') {
      return window.RDEV_ICONS.svg(name);
    }
    return fallback || '';
  }

  function getDisplayUser() {
    return getDisplayName() || DEFAULT_DISPLAY_NAME;
  }

  function setAdminUser(name) {
    const clean = String(name || '').trim().slice(0, 48);
    try {
      if (clean) localStorage.setItem(USER_STORAGE_KEY, clean);
      else localStorage.removeItem(USER_STORAGE_KEY);
    } catch (_) {}
    return clean;
  }

  function isAdmin() {
    return Boolean(getAdminUser() && getSavedPassword());
  }

  function emitAdminChange() {
    try {
      window.dispatchEvent(new CustomEvent('rdev:admin-changed', {
        detail: { isAdmin: isAdmin(), user: getDisplayUser() },
      }));
    } catch (_) {}
  }

  /**
   * Valida usuario y contraseña directo contra Google Apps Script sin crear hojas ni sobrescribir datos.
   */
  async function verifyCredentials(user, password) {
    const cleanUser = String(user || '').trim();
    const cleanPass = String(password || '');
    if (!cleanUser) return { ok: false, error: 'Ingresa tu usuario de administrador.' };
    if (!cleanPass) return { ok: false, error: 'Ingresa tu contraseña de administrador.' };
    if (!isConfigured()) return { ok: false, error: 'Nube no configurada.' };

    try {
      const res = await fetch(CLOUD_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'login',
          user: cleanUser,
          password: cleanPass,
        }),
      });
      if (!res.ok) throw new Error('Error HTTP ' + res.status);
      const json = await res.json();
      if (json && json.ok) {
        setAdminUser(json.user || cleanUser);
        setSavedPassword(cleanPass);
        emitAdminChange();
        return { ok: true };
      }
      clearSession();
      emitAdminChange();
      return {
        ok: false,
        error: (json && json.error) || 'Usuario o contraseña incorrectos.',
      };
    } catch (err) {
      return { ok: false, error: String((err && err.message) || 'Error de conexión') };
    }
  }

  function logoutAdmin() {
    clearSession();
    Object.keys(autoSaveTimers).forEach(function (k) {
      clearTimeout(autoSaveTimers[k]);
      delete autoSaveTimers[k];
    });
    emitAdminChange();
  }

  // =========================================================================
  // MODAL UNIFICADO Y AUTOCONTENIDO DE INICIO DE SESIÓN ADMIN
  // =========================================================================

  function ensureAuthStyles() {
    if (document.getElementById('rdev-auth-styles')) return;
    const style = document.createElement('style');
    style.id = 'rdev-auth-styles';
    style.textContent = [
      '.rdev-auth-backdrop{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(2,6,23,.82);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font-family:Inter,system-ui,-apple-system,sans-serif;}',
      '.rdev-auth-backdrop.rdev-auth-hidden{display:none!important;}',
      '.rdev-auth-card{position:relative;width:100%;max-width:390px;border-radius:24px;padding:24px 22px 20px;background:linear-gradient(165deg,rgba(15,23,42,.98),rgba(8,13,26,.98));border:1px solid rgba(56,189,248,.35);box-shadow:0 24px 64px rgba(0,0,0,.65);color:#f8fafc;overflow:hidden;animation:rdevAuthPop .22s cubic-bezier(.16,1,.3,1);}',
      '.rdev-auth-bar{position:absolute;top:0;left:0;right:0;height:4px;background:linear-gradient(90deg,#6366f1,#22d3ee,#34d399);}',
      '@keyframes rdevAuthPop{from{opacity:0;transform:scale(.93) translateY(10px)}to{opacity:1;transform:scale(1) translateY(0)}}',
      '.rdev-auth-close{position:absolute;top:14px;right:14px;width:32px;height:32px;border-radius:10px;border:1px solid rgba(148,163,184,.2);background:rgba(15,23,42,.8);color:#94a3b8;font-size:15px;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .15s ease;}',
      '.rdev-auth-close:hover{color:#fff;background:rgba(30,41,59,.95);border-color:rgba(148,163,184,.45);}',
      '.rdev-auth-head{display:flex;align-items:center;gap:12px;margin-bottom:18px;padding-right:34px;}',
      '.rdev-auth-logo{width:44px;height:44px;border-radius:14px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,rgba(99,102,241,.22),rgba(34,211,238,.22));border:1px solid rgba(56,189,248,.38);}',
      '.rdev-auth-title{margin:0;font-size:1.08rem;font-weight:900;letter-spacing:-.02em;color:#fff;}',
      '.rdev-auth-sub{margin:2px 0 0;font-size:.74rem;color:#94a3b8;}',
      '.rdev-auth-field{margin-bottom:12px;}',
      '.rdev-auth-label{display:block;font-size:.72rem;font-weight:700;color:#cbd5e1;margin-bottom:5px;letter-spacing:.02em;}',
      '.rdev-auth-input-wrap{position:relative;display:flex;align-items:center;}',
      '.rdev-auth-input{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1px solid rgba(71,85,105,.85);background:rgba(2,6,23,.85);color:#fff;font-size:.88rem;font-weight:600;outline:none;transition:border-color .15s ease,box-shadow .15s ease;}',
      '.rdev-auth-input.has-eye{padding-right:42px;}',
      '.rdev-auth-input:focus{border-color:#22d3ee;box-shadow:0 0 0 3px rgba(34,211,238,.18);}',
      '.rdev-auth-eye{position:absolute;right:8px;width:28px;height:28px;border-radius:8px;border:none;background:transparent;color:#94a3b8;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:14px;}',
      '.rdev-auth-eye:hover{color:#e2e8f0;background:rgba(51,65,85,.5);}',
      '.rdev-auth-error{margin:0 0 12px;padding:8px 11px;border-radius:10px;background:rgba(244,63,94,.14);border:1px solid rgba(251,113,133,.4);color:#fecdd3;font-size:.75rem;font-weight:600;}',
      '.rdev-auth-error.rdev-auth-hidden{display:none!important;}',
      '.rdev-auth-btn{width:100%;padding:11px 16px;border-radius:13px;border:none;font-size:.86rem;font-weight:900;cursor:pointer;transition:transform .12s ease,opacity .15s ease,filter .15s ease;display:flex;align-items:center;justify-content:center;gap:8px;}',
      '.rdev-auth-btn:active{transform:scale(.98);}',
      '.rdev-auth-btn:disabled{opacity:.55;cursor:not-allowed;}',
      '.rdev-auth-btn-primary{background:linear-gradient(90deg,#6366f1,#06b6d4,#10b981);color:#04101a;box-shadow:0 10px 26px rgba(6,182,212,.25);}',
      '.rdev-auth-btn-primary:hover:not(:disabled){filter:brightness(1.08);}',
      '.rdev-auth-btn-danger{background:rgba(244,63,94,.14);color:#fecdd3;border:1px solid rgba(251,113,133,.4);}',
      '.rdev-auth-btn-danger:hover{background:rgba(244,63,94,.24);}',
      '.rdev-auth-note{margin:13px 0 0;font-size:.7rem;line-height:1.45;color:#94a3b8;text-align:center;}',
      '.rdev-auth-profile{display:flex;align-items:center;gap:12px;padding:12px;border-radius:16px;background:rgba(15,23,42,.85);border:1px solid rgba(52,211,153,.35);margin-bottom:14px;}',
      '.rdev-auth-avatar{width:46px;height:46px;border-radius:14px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:1.25rem;font-weight:900;color:#04101a;background:linear-gradient(135deg,#34d399,#22d3ee);}',
      '.rdev-auth-name{margin:0;font-size:.98rem;font-weight:900;color:#fff;}',
      '.rdev-auth-badge{display:inline-flex;align-items:center;gap:5px;margin-top:4px;padding:3px 9px;border-radius:999px;background:rgba(16,185,129,.15);border:1px solid rgba(52,211,153,.4);color:#6ee7b7;font-size:.68rem;font-weight:800;}',
      '.rdev-auth-modules{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px;}',
      '.rdev-auth-chip{padding:4px 10px;border-radius:999px;background:rgba(30,41,59,.85);border:1px solid rgba(71,85,105,.65);color:#cbd5e1;font-size:.7rem;font-weight:700;}',
      '.rdev-auth-inline-row{display:flex;gap:8px;align-items:center;}',
      '.rdev-auth-btn-sm{padding:9px 13px;border-radius:12px;border:1px solid rgba(56,189,248,.42);background:rgba(14,165,233,.16);color:#bae6fd;font-size:.76rem;font-weight:800;cursor:pointer;white-space:nowrap;transition:all .15s ease;}',
      '.rdev-auth-btn-sm:hover{background:rgba(14,165,233,.28);color:#fff;}',
      '.rdev-auth-pill{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:12px;background:rgba(15,23,42,.92);border:1px solid rgba(71,85,105,.82);color:#e2e8f0;font-family:Inter,system-ui,-apple-system,sans-serif;font-size:.78rem;font-weight:700;line-height:1.15;white-space:nowrap;cursor:pointer;flex-shrink:0;transition:background .15s ease,border-color .15s ease,color .15s ease,transform .12s ease;}',
      '.rdev-auth-pill:hover{background:rgba(30,41,59,.96);border-color:rgba(148,163,184,.65);color:#fff;}',
      '.rdev-auth-pill:active{transform:scale(.95);}',
      '.rdev-auth-pill.is-admin{background:rgba(16,185,129,.15);border-color:rgba(52,211,153,.48);color:#a7f3d0;}',
      '.rdev-auth-pill.is-admin:hover{background:rgba(16,185,129,.25);border-color:rgba(52,211,153,.78);color:#ecfdf5;}',
      '@media (max-width:639px){.rdev-auth-pill .rdev-auth-label-sm{display:none;}}',
    ].join('\n');
    document.head.appendChild(style);
  }

  function closeAuthModal() {
    const modal = document.getElementById('rdev-auth-modal');
    if (modal) {
      modal.classList.add('rdev-auth-hidden');
      modal.innerHTML = '';
    }
  }

  function getOrCreateAuthModal() {
    ensureAuthStyles();
    let modal = document.getElementById('rdev-auth-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'rdev-auth-modal';
    modal.className = 'rdev-auth-backdrop rdev-auth-hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Sesión de administrador RDev Hub');
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeAuthModal();
    });
    document.body.appendChild(modal);

    if (!authKeyListenerBound) {
      authKeyListenerBound = true;
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          const m = document.getElementById('rdev-auth-modal');
          if (m && !m.classList.contains('rdev-auth-hidden')) {
            closeAuthModal();
          }
        }
      });
    }

    return modal;
  }

  function renderAuthModalContent(modal) {
    const admin = isAdmin();
    const displayUser = getDisplayUser();
    const initial = (displayUser.charAt(0) || 'A').toUpperCase();

    if (admin) {
      modal.innerHTML = [
        '<div class="rdev-auth-card">',
        '  <div class="rdev-auth-bar"></div>',
        '  <button type="button" class="rdev-auth-close" data-rdev-auth-close aria-label="Cerrar">✕</button>',
        '  <div class="rdev-auth-head">',
        '    <div class="rdev-auth-logo">',
        '      <svg width="24" height="24" viewBox="0 0 28 28" fill="none"><path d="M14 1.5C14 8.6 19.4 14 26.5 14C19.4 14 14 19.4 14 26.5C14 19.4 8.6 14 1.5 14C8.6 14 14 8.6 14 1.5Z" fill="#34d399"/></svg>',
        '    </div>',
        '    <div>',
        '      <h3 class="rdev-auth-title">Sesión activa · RDev Hub</h3>',
        '      <p class="rdev-auth-sub">Una sola sesión para todo el ecosistema</p>',
        '    </div>',
        '  </div>',
        '  <div class="rdev-auth-profile">',
        '    <div class="rdev-auth-avatar">' + escapeHtml(initial) + '</div>',
        '    <div style="min-width:0;flex:1;">',
        '      <p class="rdev-auth-name">' + escapeHtml(displayUser) + '</p>',
        '      <span class="rdev-auth-badge">' + ico('dot-green') + ' Sesión Admin · Auto-Sync Google Sheets</span>',
        '    </div>',
        '  </div>',
        '  <form id="rdev-auth-display-form" class="rdev-auth-field">',
        '    <label class="rdev-auth-label" for="rdev-auth-edit-display">Nombre visible (opcional)</label>',
        '    <div class="rdev-auth-inline-row">',
        '      <input id="rdev-auth-edit-display" type="text" class="rdev-auth-input" maxlength="36" value="' + escapeHtml(getDisplayName() || DEFAULT_DISPLAY_NAME) + '" placeholder="Ej. RobDev - Admin" />',
        '      <button type="submit" class="rdev-auth-btn-sm">Guardar</button>',
        '    </div>',
        '  </form>',
        '  <div class="rdev-auth-modules">',
        '    <span class="rdev-auth-chip">' + ico('map') + ' ProyectMapG</span>',
        '    <span class="rdev-auth-chip">' + ico('wheel') + ' Ruleta Universal</span>',
        '    <span class="rdev-auth-chip">' + ico('globe') + ' IAtlas</span>',
        '    <span class="rdev-auth-chip">' + ico('trophy') + ' Torneo &amp; Equipos</span>',
        '  </div>',
        '  <button type="button" class="rdev-auth-btn rdev-auth-btn-danger" data-rdev-auth-logout>' + ico('unlock') + ' Cerrar sesión en este navegador</button>',
        '  <p class="rdev-auth-note">Al cerrar sesión, ProyectMapG volverá a modo solo lectura y tus cambios ya guardados permanecerán intactos en Google Sheets.</p>',
        '</div>',
      ].join('\n');

      const closeBtn = modal.querySelector('[data-rdev-auth-close]');
      const displayForm = modal.querySelector('#rdev-auth-display-form');
      const displayInput = modal.querySelector('#rdev-auth-edit-display');
      const logoutBtn = modal.querySelector('[data-rdev-auth-logout]');
      if (closeBtn) closeBtn.addEventListener('click', closeAuthModal);
      if (displayForm && displayInput) {
        displayForm.addEventListener('submit', function (e) {
          e.preventDefault();
          setDisplayName(displayInput.value);
          emitAdminChange();
          renderAuthModalContent(modal);
        });
      }
      if (logoutBtn) {
        logoutBtn.addEventListener('click', function () {
          logoutAdmin();
          if (typeof authModalOnChange === 'function') authModalOnChange(false);
          closeAuthModal();
        });
      }
      return;
    }

    modal.innerHTML = [
      '<div class="rdev-auth-card">',
      '  <div class="rdev-auth-bar"></div>',
      '  <button type="button" class="rdev-auth-close" data-rdev-auth-close aria-label="Cerrar">✕</button>',
      '  <div class="rdev-auth-head">',
      '    <div class="rdev-auth-logo">',
      '      <svg width="24" height="24" viewBox="0 0 28 28" fill="none"><path d="M14 1.5C14 8.6 19.4 14 26.5 14C19.4 14 14 19.4 14 26.5C14 19.4 8.6 14 1.5 14C8.6 14 14 8.6 14 1.5Z" fill="#38bdf8"/></svg>',
      '    </div>',
      '    <div>',
      '      <h3 class="rdev-auth-title">Iniciar sesión · RDev Hub</h3>',
      '      <p class="rdev-auth-sub">Acceso de administrador y Auto-Sync en Sheets</p>',
      '    </div>',
      '  </div>',
      '  <form id="rdev-auth-form">',
      '    <div class="rdev-auth-field">',
      '      <label class="rdev-auth-label" for="rdev-auth-user">Usuario o correo</label>',
      '      <input id="rdev-auth-user" type="text" class="rdev-auth-input" maxlength="48" value="" placeholder="Tu usuario o correo de administrador" autocomplete="username" />',
      '    </div>',
      '    <div class="rdev-auth-field">',
      '      <label class="rdev-auth-label" for="rdev-auth-password">Contraseña</label>',
      '      <div class="rdev-auth-input-wrap">',
      '        <input id="rdev-auth-password" type="password" class="rdev-auth-input has-eye" placeholder="Tu contraseña..." autocomplete="current-password" />',
      '        <button type="button" class="rdev-auth-eye" data-rdev-auth-eye title="Mostrar u ocultar contraseña">' + ico('eye') + '</button>',
      '      </div>',
      '    </div>',
      '    <div class="rdev-auth-field">',
      '      <label class="rdev-auth-label" for="rdev-auth-display-name">Nombre visible (opcional)</label>',
      '      <input id="rdev-auth-display-name" type="text" class="rdev-auth-input" maxlength="36" value="" placeholder="Ej. RobDev - Admin" autocomplete="nickname" />',
      '    </div>',
      '    <p id="rdev-auth-error" class="rdev-auth-error rdev-auth-hidden"></p>',
      '    <button type="submit" id="rdev-auth-submit" class="rdev-auth-btn rdev-auth-btn-primary">' + ico('key') + ' Iniciar sesión</button>',
      '  </form>',
      '  <p class="rdev-auth-note">Los visitantes no necesitan iniciar sesión: sus datos en Ruleta e IAtlas se guardan en su propio navegador.</p>',
      '</div>',
    ].join('\n');

    const closeBtn = modal.querySelector('[data-rdev-auth-close]');
    const form = modal.querySelector('#rdev-auth-form');
    const userInput = modal.querySelector('#rdev-auth-user');
    const passInput = modal.querySelector('#rdev-auth-password');
    const displayNameInput = modal.querySelector('#rdev-auth-display-name');
    const eyeBtn = modal.querySelector('[data-rdev-auth-eye]');
    const errEl = modal.querySelector('#rdev-auth-error');
    const submitBtn = modal.querySelector('#rdev-auth-submit');

    if (closeBtn) closeBtn.addEventListener('click', closeAuthModal);
    if (eyeBtn && passInput) {
      eyeBtn.addEventListener('click', function () {
        const show = passInput.type === 'password';
        passInput.type = show ? 'text' : 'password';
        eyeBtn.innerHTML = show ? ico('eye-off') : ico('eye');
      });
    }

    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        const enteredUser = userInput ? userInput.value.trim() : '';
        const enteredPass = passInput ? passInput.value : '';
        const enteredDisplayName = displayNameInput ? displayNameInput.value.trim() : '';

        errEl.classList.add('rdev-auth-hidden');
        errEl.textContent = '';

        if (!enteredUser) {
          errEl.textContent = 'Ingresa tu usuario de administrador.';
          errEl.classList.remove('rdev-auth-hidden');
          if (userInput) userInput.focus();
          return;
        }

        if (!enteredPass) {
          errEl.textContent = 'Ingresa tu contraseña de administrador.';
          errEl.classList.remove('rdev-auth-hidden');
          if (passInput) passInput.focus();
          return;
        }

        submitBtn.disabled = true;
        submitBtn.innerHTML = ico('loader') + ' Verificando...';

        const result = await verifyCredentials(enteredUser, enteredPass);
        if (result.ok) {
          if (enteredDisplayName) {
            setDisplayName(enteredDisplayName);
            emitAdminChange();
          }
          if (typeof authModalOnChange === 'function') authModalOnChange(true);
          closeAuthModal();
        } else {
          errEl.textContent = result.error || 'No se pudo verificar tus credenciales.';
          errEl.classList.remove('rdev-auth-hidden');
          submitBtn.disabled = false;
          submitBtn.innerHTML = ico('key') + ' Iniciar sesión';
          if (passInput) passInput.select();
        }
      });
    }

    setTimeout(function () {
      if (userInput) userInput.focus();
    }, 60);
  }

  function openAuthModal(onChange) {
    authModalOnChange = typeof onChange === 'function' ? onChange : null;
    const modal = getOrCreateAuthModal();
    renderAuthModalContent(modal);
    modal.classList.remove('rdev-auth-hidden');
  }

  function promptToggleAdmin(onChange) {
    openAuthModal(onChange);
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
        const resp = await saveApp(cleanId, payload);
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
   * Vincula cualquier botón de sesión ('header' o 'footer') y registra el atajo Ctrl+Shift+A / Alt+Shift+A una sola vez.
   */
  function bindAdminTrigger(buttonEl, onChange, options) {
    ensureAuthStyles();
    const opts = options || {};
    const variant = opts.variant === 'header' ? 'header' : 'footer';

    function syncBtn() {
      if (!buttonEl) return;
      const admin = isAdmin();
      const user = getDisplayUser();
      buttonEl.setAttribute('data-admin-active', admin ? 'true' : 'false');

      if (variant === 'header') {
        if (admin) {
          buttonEl.innerHTML = '<span>' + ico('user') + '</span><span>' + escapeHtml(user) + '</span>';
          buttonEl.title = 'Sesión Admin activa · Auto-Sync Google Sheets (clic para ver o cerrar sesión)';
          buttonEl.className = 'rdev-auth-pill is-admin';
        } else {
          buttonEl.innerHTML = '<span>' + ico('key') + '</span><span class="rdev-auth-label-sm">Acceder</span>';
          buttonEl.title = 'Iniciar sesión de administrador (RDev Hub)';
          buttonEl.className = 'rdev-auth-pill';
        }
      } else {
        if (admin) {
          buttonEl.innerHTML = ico('unlock') + ' ' + escapeHtml(user) + ' · Auto-Sync';
          buttonEl.title = 'Modo Admin activo · Clic para gestionar o cerrar sesión';
          buttonEl.style.opacity = '0.88';
        } else {
          buttonEl.innerHTML = ico('lock');
          buttonEl.title = 'Acceso Admin';
          buttonEl.style.opacity = '';
        }
      }
    }

    if (buttonEl) {
      buttonEl.addEventListener('click', function () {
        openAuthModal(function (next) {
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
          openAuthModal();
        }
      });
    }
  }

  /**
   * Mantenido por retrocompatibilidad: devuelve la contraseña guardada si hay sesión activa.
   */
  function ensurePin() {
    return getSavedPassword();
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

  async function saveApp(appId, data, creds) {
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

    const user = (creds && typeof creds === 'object' && creds.user !== undefined)
      ? String(creds.user || '').trim()
      : getAdminUser();
    const password = (creds && typeof creds === 'object' && creds.password !== undefined)
      ? String(creds.password || '')
      : ((typeof creds === 'string' && creds) ? creds : getSavedPassword());

    const bodyObj = {
      user: user,
      password: password,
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
      if (user && password) {
        const wasAdmin = isAdmin();
        setAdminUser(user);
        setSavedPassword(password);
        if (!wasAdmin) emitAdminChange();
      }
    } else if (json && (json.authError || /usuario|contraseña|pin/i.test(String(json.error || '')))) {
      clearSession();
      emitAdminChange();
    }

    return json;
  }

  return {
    CLOUD_URL,
    DB_VERSION,
    isConfigured,
    getSavedPin: getSavedPassword,
    setSavedPin: setSavedPassword,
    clearSavedPin: clearSession,
    getSavedPassword,
    setSavedPassword,
    clearSession,
    getAdminUser,
    getDisplayName,
    setDisplayName,
    getDisplayUser,
    setAdminUser,
    isAdmin,
    verifyPin: verifyCredentials,
    verifyCredentials,
    logoutAdmin,
    openAuthModal,
    promptToggleAdmin,
    scheduleAutoSave,
    bindAdminTrigger,
    ensurePin,
    checkMultiSheetSupport,
    fetchApp,
    saveApp,
  };
})();
