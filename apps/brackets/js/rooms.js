/**
 * =========================================================================
 * TORNEO & EQUIPOS v1.3 · CUENTAS DE ORGANIZADORES Y SALAS (window.BRACKETS_ROOMS)
 * - Cuentas públicas gratuitas aisladas del Hub Admin (Brackets_Users / Brackets_Rooms)
 * - Cada organizador publica y arbitra sus propias salas (Room_<CODIGO>)
 * - Enlace compartible: ./live.html?room=<CODIGO>
 * - El Admin Maestro de RDev Hub también puede crear/editar/arbitrar cualquier sala
 * =========================================================================
 */
window.BRACKETS_ROOMS = (function () {
  'use strict';

  const SESSION_KEY = 'rdev_brackets_org_v1';
  const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let modalOnChange = null;
  let keyBound = false;

  function getCloudUrl() {
    return (window.RDEV_CLOUD && window.RDEV_CLOUD.CLOUD_URL) ? window.RDEV_CLOUD.CLOUD_URL : '';
  }

  function isCloudConfigured() {
    const url = getCloudUrl();
    return Boolean(url && url.startsWith('https://script.google.com/'));
  }

  function isMasterAdmin() {
    return Boolean(window.RDEV_CLOUD && typeof window.RDEV_CLOUD.isAdmin === 'function' && window.RDEV_CLOUD.isAdmin());
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeRoomCode(raw) {
    const clean = String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean.length < 4 || clean.length > 12) return '';
    return clean;
  }

  function generateRoomCode() {
    let out = '';
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      const buf = new Uint8Array(6);
      window.crypto.getRandomValues(buf);
      for (let i = 0; i < 6; i++) out += CODE_ALPHABET[buf[i] % CODE_ALPHABET.length];
      return out;
    }
    for (let i = 0; i < 6; i++) {
      out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
    return out;
  }

  function readSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function writeSession(data) {
    try {
      if (data) localStorage.setItem(SESSION_KEY, JSON.stringify(data));
      else localStorage.removeItem(SESSION_KEY);
    } catch (_) {}
  }

  function getOrgUser() {
    const s = readSession();
    if (!s || !s.username || !s.token) return null;
    return {
      username: String(s.username),
      displayName: String(s.displayName || s.username),
      token: String(s.token),
      rooms: Array.isArray(s.rooms) ? s.rooms : [],
      activeRoom: sanitizeRoomCode(s.activeRoom || ''),
    };
  }

  function isOrgLoggedIn() {
    return Boolean(getOrgUser());
  }

  function hasEditorSession() {
    return isMasterAdmin() || isOrgLoggedIn();
  }

  function getActiveRoom() {
    const s = readSession();
    return s ? sanitizeRoomCode(s.activeRoom || '') : '';
  }

  function setActiveRoom(code) {
    const clean = sanitizeRoomCode(code);
    const s = readSession() || {};
    s.activeRoom = clean;
    writeSession(s);
    emitChange();
    return clean;
  }

  function canEditRoom(roomOwner) {
    if (isMasterAdmin()) return true;
    const org = getOrgUser();
    if (!org) return false;
    const cleanOwner = String(roomOwner || '').trim().toLowerCase();
    if (!cleanOwner) return true;
    return cleanOwner === org.username.trim().toLowerCase();
  }

  function emitChange() {
    try {
      window.dispatchEvent(new CustomEvent('brackets:org-changed', {
        detail: { org: getOrgUser(), isMaster: isMasterAdmin(), activeRoom: getActiveRoom() },
      }));
    } catch (_) {}
  }

  function notifyModalAuth(userObj) {
    const cb = modalOnChange;
    modalOnChange = null;
    if (typeof cb === 'function') {
      try { cb(userObj); } catch (_) {}
    }
  }

  function logoutOrg() {
    const s = readSession();
    const keepRoom = s ? sanitizeRoomCode(s.activeRoom || '') : '';
    writeSession(keepRoom ? { activeRoom: keepRoom } : null);
    emitChange();
  }

  function formatShortDate(isoStr) {
    if (!isoStr) return '';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' }) + ' ' +
        d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    } catch (_) {
      return '';
    }
  }

  async function postCloud(bodyObj) {
    const url = getCloudUrl();
    if (!url) throw new Error('Nube no configurada.');
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(bodyObj),
    });
    if (!res.ok) throw new Error('Error HTTP ' + res.status);
    return await res.json();
  }

  async function registerOrg(username, displayName, password) {
    if (!isCloudConfigured()) return { ok: false, error: 'Servicio en la nube no disponible.' };
    try {
      const json = await postCloud({
        action: 'org_register',
        username: String(username || '').trim(),
        displayName: String(displayName || '').trim(),
        password: String(password || ''),
      });
      if (json && json.ok && json.user) {
        const currentRoom = getActiveRoom();
        writeSession({
          username: json.user.username,
          displayName: json.user.displayName || json.user.username,
          token: json.user.token,
          rooms: [],
          activeRoom: currentRoom,
        });
        emitChange();
        return { ok: true, user: getOrgUser() };
      }
      return { ok: false, error: (json && json.error) || 'No se pudo crear la cuenta. Verifica que el backend esté actualizado.' };
    } catch (err) {
      return { ok: false, error: String((err && err.message) || 'Error de conexión') };
    }
  }

  async function loginOrg(username, password) {
    if (!isCloudConfigured()) return { ok: false, error: 'Servicio en la nube no disponible.' };
    try {
      const json = await postCloud({
        action: 'org_login',
        username: String(username || '').trim(),
        password: String(password || ''),
      });
      if (json && json.ok && json.user) {
        const currentRoom = getActiveRoom();
        writeSession({
          username: json.user.username,
          displayName: json.user.displayName || json.user.username,
          token: json.user.token,
          rooms: Array.isArray(json.user.rooms) ? json.user.rooms : [],
          activeRoom: currentRoom,
        });
        emitChange();
        return { ok: true, user: getOrgUser() };
      }
      return { ok: false, error: (json && json.error) || 'Usuario o contraseña incorrectos.' };
    } catch (err) {
      return { ok: false, error: String((err && err.message) || 'Error de conexión') };
    }
  }

  async function fetchRoom(roomCode) {
    const clean = sanitizeRoomCode(roomCode);
    if (!clean) return { ok: false, error: 'Código de sala inválido.' };
    if (!isCloudConfigured()) return { ok: false, error: 'Nube no configurada.' };
    try {
      const url = getCloudUrl() + '?action=room_get&room=' + encodeURIComponent(clean) + '&t=' + Date.now();
      const res = await fetch(url, { method: 'GET' });
      if (!res.ok) throw new Error('Error HTTP ' + res.status);
      return await res.json();
    } catch (err) {
      return { ok: false, error: String((err && err.message) || 'Error de conexión') };
    }
  }

  async function publishRoom(roomCode, activeState) {
    const clean = sanitizeRoomCode(roomCode) || generateRoomCode();
    if (!isCloudConfigured()) return { ok: false, error: 'Nube no configurada.' };
    const isMaster = isMasterAdmin();
    const org = getOrgUser();
    if (!isMaster && !org) {
      return { ok: false, authError: true, error: 'Inicia sesión como Organizador para publicar en vivo.' };
    }
    const bodyObj = {
      action: 'room_save',
      roomCode: clean,
      data: activeState,
    };
    if (isMaster) {
      bodyObj.user = window.RDEV_CLOUD.getAdminUser();
      bodyObj.password = window.RDEV_CLOUD.getSavedPassword();
    } else {
      bodyObj.token = org.token;
    }

    try {
      const json = await postCloud(bodyObj);
      if (json && json.ok) {
        const s = readSession() || {};
        s.activeRoom = json.roomCode || clean;
        if (!isMaster && Array.isArray(json.rooms)) {
          s.rooms = json.rooms;
        }
        writeSession(s);
        emitChange();
        return json;
      }
      if (json && json.authError && !isMaster && /inicia sesión/i.test(String(json.error || ''))) {
        logoutOrg();
      }
      return json || { ok: false, error: 'No se pudo publicar la sala.' };
    } catch (err) {
      return { ok: false, error: String((err && err.message) || 'Error de conexión') };
    }
  }

  // =========================================================================
  // MODAL DE ORGANIZADOR Y SALAS (REUTILIZA ESTILOS .rdev-auth-*)
  // =========================================================================

  function ensureStyles() {
    if (document.getElementById('br-org-styles')) return;
    const style = document.createElement('style');
    style.id = 'br-org-styles';
    style.textContent = [
      '.br-org-backdrop{position:fixed;inset:0;z-index:99998;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(2,6,23,.82);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font-family:Inter,system-ui,-apple-system,sans-serif;}',
      '.br-org-backdrop.is-hidden{display:none!important;}',
      '.br-org-card{position:relative;width:100%;max-width:420px;border-radius:24px;padding:24px 22px 20px;background:linear-gradient(165deg,rgba(15,23,42,.98),rgba(8,13,26,.98));border:1px solid rgba(99,102,241,.42);box-shadow:0 24px 64px rgba(0,0,0,.68);color:#f8fafc;overflow:hidden;max-height:92dvh;display:flex;flex-direction:column;animation:brOrgPop .22s cubic-bezier(.16,1,.3,1);}',
      '.br-org-bar{position:absolute;top:0;left:0;right:0;height:4px;background:linear-gradient(90deg,#818cf8,#22d3ee,#34d399);}',
      '@keyframes brOrgPop{from{opacity:0;transform:scale(.93) translateY(10px)}to{opacity:1;transform:scale(1) translateY(0)}}',
      '.br-org-close{position:absolute;top:14px;right:14px;width:32px;height:32px;border-radius:10px;border:1px solid rgba(148,163,184,.2);background:rgba(15,23,42,.8);color:#94a3b8;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .15s ease;}',
      '.br-org-close:hover{color:#fff;background:rgba(30,41,59,.95);border-color:rgba(148,163,184,.45);}',
      '.br-org-head{display:flex;align-items:center;gap:12px;margin-bottom:14px;padding-right:34px;}',
      '.br-org-logo{width:42px;height:42px;border-radius:13px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,rgba(99,102,241,.22),rgba(34,211,238,.22));border:1px solid rgba(99,102,241,.45);color:#a5f3fc;}',
      '.br-org-title{margin:0;font-size:1.05rem;font-weight:900;letter-spacing:-.02em;color:#fff;}',
      '.br-org-sub{margin:2px 0 0;font-size:.72rem;color:#94a3b8;}',
      '.br-org-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:4px;border-radius:13px;background:rgba(2,6,23,.85);border:1px solid rgba(71,85,105,.55);margin-bottom:14px;}',
      '.br-org-tab{padding:8px 10px;border-radius:9px;border:none;font-size:.76rem;font-weight:800;cursor:pointer;color:#94a3b8;background:transparent;transition:all .15s ease;}',
      '.br-org-tab.is-active{background:linear-gradient(90deg,rgba(99,102,241,.35),rgba(34,211,238,.3));color:#f8fafc;border:1px solid rgba(56,189,248,.4);}',
      '.br-org-field{margin-bottom:11px;}',
      '.br-org-label{display:block;font-size:.71rem;font-weight:700;color:#cbd5e1;margin-bottom:4px;}',
      '.br-org-input{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1px solid rgba(71,85,105,.85);background:rgba(2,6,23,.88);color:#fff;font-size:.86rem;font-weight:600;outline:none;transition:border-color .15s ease,box-shadow .15s ease;}',
      '.br-org-input:focus{border-color:#22d3ee;box-shadow:0 0 0 3px rgba(34,211,238,.18);}',
      '.br-org-error{margin:0 0 11px;padding:8px 11px;border-radius:10px;background:rgba(244,63,94,.14);border:1px solid rgba(251,113,133,.4);color:#fecdd3;font-size:.74rem;font-weight:600;}',
      '.br-org-error.is-hidden{display:none!important;}',
      '.br-org-btn{width:100%;padding:10px 15px;border-radius:12px;border:none;font-size:.84rem;font-weight:900;cursor:pointer;transition:transform .12s ease,opacity .15s ease,filter .15s ease;display:flex;align-items:center;justify-content:center;gap:7px;}',
      '.br-org-btn:active{transform:scale(.98);}',
      '.br-org-btn:disabled{opacity:.55;cursor:not-allowed;}',
      '.br-org-btn-primary{background:linear-gradient(90deg,#6366f1,#06b6d4,#10b981);color:#04101a;box-shadow:0 10px 24px rgba(6,182,212,.22);}',
      '.br-org-btn-primary:hover:not(:disabled){filter:brightness(1.07);}',
      '.br-org-btn-secondary{background:rgba(30,41,59,.9);color:#e2e8f0;border:1px solid rgba(71,85,105,.7);}',
      '.br-org-btn-secondary:hover:not(:disabled){background:rgba(51,65,85,.9);}',
      '.br-org-btn-danger{background:rgba(244,63,94,.14);color:#fecdd3;border:1px solid rgba(251,113,133,.4);}',
      '.br-org-btn-danger:hover{background:rgba(244,63,94,.24);}',
      '.br-org-profile{display:flex;align-items:center;gap:11px;padding:11px 12px;border-radius:15px;background:rgba(15,23,42,.88);border:1px solid rgba(52,211,153,.35);margin-bottom:13px;}',
      '.br-org-avatar{width:40px;height:40px;border-radius:12px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:1.05rem;color:#04101a;background:linear-gradient(135deg,#818cf8,#22d3ee);}',
      '.br-org-rooms{flex:1;overflow-y:auto;max-height:220px;display:flex;flex-direction:column;gap:7px;margin-bottom:12px;padding-right:2px;}',
      '.br-org-room-item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:12px;background:rgba(2,6,23,.72);border:1px solid rgba(71,85,105,.55);}',
      '.br-org-room-item.is-active{border-color:rgba(34,211,238,.65);background:rgba(6,182,212,.09);}',
      '.br-org-room-btn{padding:5px 9px;border-radius:8px;border:1px solid rgba(56,189,248,.35);background:rgba(14,165,233,.14);color:#bae6fd;font-size:.69rem;font-weight:800;cursor:pointer;white-space:nowrap;}',
      '.br-org-room-btn:hover{background:rgba(14,165,233,.26);color:#fff;}',
      '.br-org-note{margin:11px 0 0;font-size:.69rem;line-height:1.4;color:#94a3b8;text-align:center;}',
    ].join('\n');
    document.head.appendChild(style);
  }

  function closeOrgModal() {
    const modal = document.getElementById('br-org-modal');
    if (modal) {
      modal.classList.add('is-hidden');
      modal.innerHTML = '';
    }
  }

  function getOrCreateModal() {
    ensureStyles();
    let modal = document.getElementById('br-org-modal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'br-org-modal';
    modal.className = 'br-org-backdrop is-hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeOrgModal();
    });
    if (!keyBound) {
      keyBound = true;
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !modal.classList.contains('is-hidden')) closeOrgModal();
      });
    }
    document.body.appendChild(modal);
    return modal;
  }

  function copyLinkForRoom(code) {
    const url = new URL('./live.html?room=' + encodeURIComponent(code), window.location.href).href;
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(url).then(function () { return true; }).catch(function () { return false; });
    }
    return Promise.resolve(false);
  }

  function renderAuthView(modal, initialTab) {
    let tab = initialTab === 'register' ? 'register' : 'login';
    function draw() {
      const isReg = tab === 'register';
      modal.innerHTML =
        '<div class="br-org-card">' +
          '<div class="br-org-bar"></div>' +
          '<button type="button" class="br-org-close" data-org-close aria-label="Cerrar">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
          '</button>' +
          '<div class="br-org-head">' +
            '<div class="br-org-logo">' +
              '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>' +
            '</div>' +
            '<div>' +
              '<h2 class="br-org-title">Cuenta de Organizador</h2>' +
              '<p class="br-org-sub">Publica y arbitra tus propias salas en vivo</p>' +
            '</div>' +
          '</div>' +
          '<div class="br-org-tabs" role="tablist">' +
            '<button type="button" class="br-org-tab' + (!isReg ? ' is-active' : '') + '" data-org-tab="login">Iniciar sesión</button>' +
            '<button type="button" class="br-org-tab' + (isReg ? ' is-active' : '') + '" data-org-tab="register">Crear cuenta</button>' +
          '</div>' +
          '<form id="br-org-form">' +
            '<div class="br-org-field">' +
              '<label class="br-org-label" for="br-org-user">Usuario (3-24 letras o números)</label>' +
              '<input id="br-org-user" class="br-org-input" type="text" maxlength="24" placeholder="ej. carlos_gg" autocomplete="username" required />' +
            '</div>' +
            (isReg
              ? '<div class="br-org-field">' +
                  '<label class="br-org-label" for="br-org-display">Nombre visible (opcional)</label>' +
                  '<input id="br-org-display" class="br-org-input" type="text" maxlength="36" placeholder="ej. Carlos Gaming" autocomplete="name" />' +
                '</div>'
              : '') +
            '<div class="br-org-field">' +
              '<label class="br-org-label" for="br-org-pass">Contraseña ' + (isReg ? '(mín. 6 caracteres)' : '') + '</label>' +
              '<input id="br-org-pass" class="br-org-input" type="password" minlength="6" placeholder="••••••••" autocomplete="' + (isReg ? 'new-password' : 'current-password') + '" required />' +
            '</div>' +
            '<p id="br-org-err" class="br-org-error is-hidden"></p>' +
            '<button id="br-org-submit" type="submit" class="br-org-btn br-org-btn-primary">' +
              (isReg ? 'Crear cuenta y continuar' : 'Entrar a mis salas') +
            '</button>' +
          '</form>' +
          '<p class="br-org-note">Tu cuenta es independiente y gratuita. Solo puedes administrar las salas de torneo que tú crees.</p>' +
        '</div>';

      modal.querySelector('[data-org-close]').addEventListener('click', closeOrgModal);
      modal.querySelectorAll('[data-org-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          tab = btn.getAttribute('data-org-tab');
          draw();
        });
      });

      const form = modal.querySelector('#br-org-form');
      const errEl = modal.querySelector('#br-org-err');
      const submitBtn = modal.querySelector('#br-org-submit');
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        errEl.classList.add('is-hidden');
        const u = modal.querySelector('#br-org-user').value.trim();
        const p = modal.querySelector('#br-org-pass').value;
        const dEl = modal.querySelector('#br-org-display');
        const d = dEl ? dEl.value.trim() : '';

        submitBtn.disabled = true;
        submitBtn.textContent = isReg ? 'Creando cuenta...' : 'Verificando...';
        const res = isReg ? await registerOrg(u, d, p) : await loginOrg(u, p);
        if (res.ok) {
          closeOrgModal();
          notifyModalAuth(res.user);
          return;
        }
        errEl.textContent = res.error || 'Ocurrió un error.';
        errEl.classList.remove('is-hidden');
        submitBtn.disabled = false;
        submitBtn.textContent = isReg ? 'Crear cuenta y continuar' : 'Entrar a mis salas';
      });
    }
    draw();
  }

  function renderProfileView(modal, options) {
    const opts = options || {};
    const org = getOrgUser();
    if (!org) {
      renderAuthView(modal, 'login');
      return;
    }
    const activeCode = getActiveRoom();
    const initial = (org.displayName || org.username || 'O').charAt(0).toUpperCase();
    const roomsHtml = org.rooms.length
      ? org.rooms.map(function (r) {
          const isAct = r.roomCode === activeCode;
          return (
            '<div class="br-org-room-item' + (isAct ? ' is-active' : '') + '">' +
              '<div style="min-width:0;flex:1;">' +
                '<p style="margin:0;font-size:.82rem;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escapeHtml(r.title || 'Torneo') + '</p>' +
                '<p style="margin:2px 0 0;font-size:.68rem;color:#94a3b8;">Código: <strong style="color:#67e8f9;">' + escapeHtml(r.roomCode) + '</strong>' + (r.updatedAt ? ' · ' + escapeHtml(formatShortDate(r.updatedAt)) : '') + '</p>' +
              '</div>' +
              '<div style="display:flex;gap:5px;flex-shrink:0;">' +
                '<button type="button" class="br-org-room-btn" data-use-room="' + escapeHtml(r.roomCode) + '">' + (isAct ? 'Activa' : 'Usar') + '</button>' +
                '<button type="button" class="br-org-room-btn" data-open-room="' + escapeHtml(r.roomCode) + '">Ver</button>' +
              '</div>' +
            '</div>'
          );
        }).join('')
      : '<p style="margin:0;padding:18px 12px;text-align:center;font-size:.75rem;color:#94a3b8;border:1px dashed rgba(71,85,105,.65);border-radius:12px;">Aún no tienes salas publicadas. Pulsa <strong>+ Nueva sala</strong> o <strong>Vista en Vivo</strong>.</p>';

    modal.innerHTML =
      '<div class="br-org-card">' +
        '<div class="br-org-bar"></div>' +
        '<button type="button" class="br-org-close" data-org-close aria-label="Cerrar">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
        '</button>' +
        '<div class="br-org-head">' +
          '<div class="br-org-logo">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>' +
          '</div>' +
          '<div>' +
            '<h2 class="br-org-title">Mis Salas de Torneo</h2>' +
            '<p class="br-org-sub">Gestiona tus torneos en vivo</p>' +
          '</div>' +
        '</div>' +
        '<div class="br-org-profile">' +
          '<div class="br-org-avatar">' + escapeHtml(initial) + '</div>' +
          '<div style="min-width:0;flex:1;">' +
            '<p style="margin:0;font-size:.94rem;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escapeHtml(org.displayName) + '</p>' +
            '<p style="margin:2px 0 0;font-size:.72rem;color:#6ee7b7;font-weight:700;">@' + escapeHtml(org.username) + ' · Organizador</p>' +
          '</div>' +
        '</div>' +
        '<div class="br-org-rooms">' + roomsHtml + '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">' +
          '<button type="button" id="br-new-room-btn" class="br-org-btn br-org-btn-primary">+ Nueva sala</button>' +
          (activeCode
            ? '<button type="button" id="br-copy-room-btn" class="br-org-btn br-org-btn-secondary">Copiar link (' + escapeHtml(activeCode) + ')</button>'
            : '<button type="button" id="br-copy-room-btn" class="br-org-btn br-org-btn-secondary" disabled>Sin sala activa</button>') +
        '</div>' +
        '<button type="button" id="br-org-logout-btn" class="br-org-btn br-org-btn-danger">Cerrar sesión de Organizador</button>' +
      '</div>';

    modal.querySelector('[data-org-close]').addEventListener('click', closeOrgModal);
    modal.querySelectorAll('[data-use-room]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const code = btn.getAttribute('data-use-room');
        setActiveRoom(code);
        if (typeof opts.onSelectRoom === 'function') opts.onSelectRoom(code);
        closeOrgModal();
      });
    });
    modal.querySelectorAll('[data-open-room]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const code = btn.getAttribute('data-open-room');
        window.open('./live.html?room=' + encodeURIComponent(code), '_blank', 'noopener,noreferrer');
      });
    });
    modal.querySelector('#br-new-room-btn').addEventListener('click', function () {
      const code = generateRoomCode();
      setActiveRoom(code);
      if (typeof opts.onNewRoom === 'function') opts.onNewRoom(code);
      closeOrgModal();
    });
    modal.querySelector('#br-copy-room-btn').addEventListener('click', function () {
      if (!activeCode) return;
      copyLinkForRoom(activeCode);
      this.textContent = 'Link copiado';
    });
    modal.querySelector('#br-org-logout-btn').addEventListener('click', function () {
      logoutOrg();
      closeOrgModal();
    });
  }

  function openOrgModal(onChange, options) {
    if (typeof onChange === 'function') modalOnChange = onChange;
    const modal = getOrCreateModal();
    if (isOrgLoggedIn()) {
      renderProfileView(modal, options);
    } else {
      renderAuthView(modal, (options && options.tab) || 'login');
    }
    modal.classList.remove('is-hidden');
  }

  return {
    getOrgUser,
    isOrgLoggedIn,
    hasEditorSession,
    canEditRoom,
    getActiveRoom,
    setActiveRoom,
    generateRoomCode,
    publishRoom,
    fetchRoom,
    openOrgModal,
    closeOrgModal,
    logoutOrg,
    sanitizeRoomCode,
  };
})();
