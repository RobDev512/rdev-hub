/**
 * =========================================================================
 * RDEV HUB · PSEUDO-BD MULTI-HOJA EN GOOGLE SHEETS (rdev-db-v2)
 * Archivo: cloud/rdev-sheets-db.gs
 * -------------------------------------------------------------------------
 * INSTRUCCIONES:
 * 1. Abre tu proyecto de Google Apps Script vinculado a la hoja de ProyectMapG.
 * 2. Reemplaza el contenido de Code.gs con este archivo completo.
 * 3. Cambia DEFAULT_ADMIN_USER y DEFAULT_ADMIN_PASSWORD abajo por tu usuario
 *    y contraseña seguros (o define ADMIN_USER y ADMIN_PASSWORD en
 *    Configuración del proyecto -> Propiedades del script).
 * 4. Ve a "Implementar" -> "Administrar implementaciones" -> icono de lápiz
 *    -> Versión: "Nueva versión" -> "Implementar" (así conservas la misma URL /exec).
 *
 * HOJAS QUE ADMINISTRA AUTOMÁTICAMENTE:
 *  - proyectmapg -> hoja "ProyectMapG" (con migración automática desde v1)
 *  - ruleta      -> hoja "Ruleta"
 *  - iatlas      -> hoja "IAtlas"
 *  - cualquier app futura (ej. app=brackets) -> crea hoja "App_brackets"
 *  - organizadores públicos de Torneo -> "Brackets_Users", "Brackets_Rooms" y "Room_<CODIGO>"
 *    (100% aislados del Hub Admin: nunca pueden leer ni escribir ProyectMapG/IAtlas/Ruleta)
 *
 * PARTICIONADO ANTI-LÍMITE:
 *  Google Sheets limita cada celda a 50,000 caracteres. Este script divide
 *  automáticamente el JSON en bloques de 40,000 caracteres (chunk_0, chunk_1...).
 * =========================================================================
 */

const DB_VERSION = 'rdev-db-v2';
const DEFAULT_ADMIN_USER = 'CAMBIA_ESTE_USUARIO';
const DEFAULT_ADMIN_PASSWORD = 'CAMBIA_ESTA_CONTRASENA_SEGURA';
const CHUNK_SIZE = 40000;

const APP_SHEETS = {
  proyectmapg: 'ProyectMapG',
  ruleta: 'Ruleta',
  iatlas: 'IAtlas',
};

function getAdminUser() {
  try {
    const prop = PropertiesService.getScriptProperties().getProperty('ADMIN_USER');
    if (prop && String(prop).trim()) return String(prop).trim();
  } catch (_) {}
  return String(DEFAULT_ADMIN_USER);
}

function getAdminPassword() {
  try {
    const prop = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
    if (prop && String(prop).trim()) return String(prop).trim();
  } catch (_) {}
  return String(DEFAULT_ADMIN_PASSWORD);
}

function isMasterAdminBody(body) {
  const expectedUser = getAdminUser();
  const expectedPass = getAdminPassword();
  const incomingUser = String((body && body.user) || '').trim().toLowerCase();
  const incomingPass = String((body && body.password !== undefined) ? body.password : ((body && body.pin) || ''));
  return Boolean(
    expectedUser &&
    expectedPass &&
    incomingUser === expectedUser.trim().toLowerCase() &&
    incomingPass === expectedPass
  );
}

function sha256Hex(str) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(str || ''), Utilities.Charset.UTF_8);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    const v = (bytes[i] < 0 ? bytes[i] + 256 : bytes[i]).toString(16);
    out += (v.length === 1 ? '0' : '') + v;
  }
  return out;
}

function randomHex(len) {
  let out = '';
  while (out.length < len) {
    out += Utilities.getUuid().replace(/-/g, '');
  }
  return out.slice(0, len);
}

function sanitizeUsername(raw) {
  const clean = String(raw || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  if (clean.length < 3 || clean.length > 24) return '';
  return clean;
}

function sanitizeRoomCode(raw) {
  const clean = String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length < 4 || clean.length > 12) return '';
  return clean;
}

function getUsersSheet(ss) {
  let sheet = ss.getSheetByName('Brackets_Users');
  if (!sheet) {
    sheet = ss.insertSheet('Brackets_Users');
    sheet.getRange(1, 1, 1, 6).setValues([['Username', 'DisplayName', 'Salt', 'PassHash', 'Token', 'CreatedAt']]);
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 150);
    sheet.setColumnWidth(2, 170);
    sheet.setColumnWidth(3, 140);
    sheet.setColumnWidth(4, 240);
    sheet.setColumnWidth(5, 220);
    sheet.setColumnWidth(6, 185);
  }
  return sheet;
}

function getRoomsIndexSheet(ss) {
  let sheet = ss.getSheetByName('Brackets_Rooms');
  if (!sheet) {
    sheet = ss.insertSheet('Brackets_Rooms');
    sheet.getRange(1, 1, 1, 4).setValues([['RoomCode', 'Owner', 'Title', 'UpdatedAt']]);
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 120);
    sheet.setColumnWidth(2, 150);
    sheet.setColumnWidth(3, 240);
    sheet.setColumnWidth(4, 195);
  }
  return sheet;
}

function findUserByUsername(ss, username) {
  const sheet = ss.getSheetByName('Brackets_Users');
  if (!sheet || sheet.getLastRow() < 2) return null;
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getValues();
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][0] || '').trim().toLowerCase() === username) {
      return {
        row: i + 2,
        username: String(values[i][0] || '').trim().toLowerCase(),
        displayName: String(values[i][1] || '').trim() || String(values[i][0] || '').trim(),
        salt: String(values[i][2] || ''),
        passHash: String(values[i][3] || ''),
        token: String(values[i][4] || ''),
        createdAt: String(values[i][5] || ''),
      };
    }
  }
  return null;
}

function findUserByToken(ss, token) {
  const cleanToken = String(token || '').trim();
  if (!cleanToken || cleanToken.length < 16) return null;
  const sheet = ss.getSheetByName('Brackets_Users');
  if (!sheet || sheet.getLastRow() < 2) return null;
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getValues();
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][4] || '').trim() === cleanToken) {
      return {
        row: i + 2,
        username: String(values[i][0] || '').trim().toLowerCase(),
        displayName: String(values[i][1] || '').trim() || String(values[i][0] || '').trim(),
        token: cleanToken,
      };
    }
  }
  return null;
}

function listRoomsForOwner(ss, ownerUsername) {
  const sheet = ss.getSheetByName('Brackets_Rooms');
  if (!sheet || sheet.getLastRow() < 2) return [];
  const target = String(ownerUsername || '').trim().toLowerCase();
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues();
  const rooms = [];
  for (let i = 0; i < values.length; i++) {
    const code = sanitizeRoomCode(values[i][0]);
    const owner = String(values[i][1] || '').trim().toLowerCase();
    if (code && owner === target) {
      rooms.push({
        roomCode: code,
        owner: owner,
        title: String(values[i][2] || 'Torneo en Vivo'),
        updatedAt: String(values[i][3] || ''),
      });
    }
  }
  rooms.sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); });
  return rooms;
}

function findRoomEntry(ss, roomCode) {
  const sheet = ss.getSheetByName('Brackets_Rooms');
  if (!sheet || sheet.getLastRow() < 2) return null;
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues();
  for (let i = 0; i < values.length; i++) {
    if (sanitizeRoomCode(values[i][0]) === roomCode) {
      return {
        row: i + 2,
        roomCode: roomCode,
        owner: String(values[i][1] || '').trim().toLowerCase(),
        title: String(values[i][2] || 'Torneo en Vivo'),
        updatedAt: String(values[i][3] || ''),
      };
    }
  }
  return null;
}

function upsertRoomIndex(ss, roomCode, owner, title, updatedAt) {
  const sheet = getRoomsIndexSheet(ss);
  const existing = findRoomEntry(ss, roomCode);
  const cleanTitle = String(title || 'Torneo en Vivo').trim().slice(0, 60) || 'Torneo en Vivo';
  if (existing) {
    sheet.getRange(existing.row, 1, 1, 4).setValues([[roomCode, existing.owner || owner, cleanTitle, updatedAt]]);
    return existing.owner || owner;
  }
  sheet.appendRow([roomCode, owner, cleanTitle, updatedAt]);
  return owner;
}

function sanitizeAppId(raw) {
  const clean = String(raw || 'proyectmapg')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
  return clean.slice(0, 32) || 'proyectmapg';
}

function getSheetNameForApp(appId) {
  if (Object.prototype.hasOwnProperty.call(APP_SHEETS, appId)) {
    return APP_SHEETS[appId];
  }
  return 'App_' + appId;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet(ss, sheetName, createIfMissing) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet && createIfMissing) {
    sheet = ss.insertSheet(sheetName);
    sheet.getRange(1, 1, 1, 3).setValues([['Key', 'Value', 'UpdatedAt']]);
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 140);
    sheet.setColumnWidth(2, 460);
    sheet.setColumnWidth(3, 210);
  }
  return sheet;
}

/**
 * Busca datos legados v1 de ProyectMapG:
 * 1) Primero en la hoja 'DB' (A2 = hubTitle, B2 = JSON array de projects, C2 = updatedAt).
 * 2) Como respaldo, escanea las primeras celdas (A1:D5) de las demás hojas.
 */
function readLegacyProyectMapG(ss) {
  const dbSheet = ss.getSheetByName('DB');
  if (dbSheet && dbSheet.getLastRow() >= 2) {
    const hubTitle = dbSheet.getRange('A2').getValue();
    const projectsJson = dbSheet.getRange('B2').getValue();
    const updatedAt = dbSheet.getRange('C2').getValue();
    if (typeof projectsJson === 'string' && projectsJson.trim().length >= 2) {
      try {
        const parsed = JSON.parse(projectsJson);
        if (Array.isArray(parsed)) {
          return {
            data: {
              hubTitle: String(hubTitle || 'ProyectMapG'),
              projects: parsed,
            },
            updatedAt: String(updatedAt || ''),
          };
        }
        if (parsed && Array.isArray(parsed.projects)) {
          return {
            data: {
              hubTitle: String(parsed.hubTitle || hubTitle || 'ProyectMapG'),
              projects: parsed.projects,
            },
            updatedAt: String(parsed.updatedAt || updatedAt || ''),
          };
        }
      } catch (_) {}
    }
  }

  const sheets = ss.getSheets();
  for (let s = 0; s < sheets.length; s++) {
    const sh = sheets[s];
    const lastRow = Math.min(sh.getLastRow(), 5);
    const lastCol = Math.min(sh.getLastColumn(), 4);
    if (lastRow < 1 || lastCol < 1) continue;
    const values = sh.getRange(1, 1, lastRow, lastCol).getValues();
    for (let r = 0; r < values.length; r++) {
      for (let c = 0; c < values[r].length; c++) {
        const cell = values[r][c];
        if (typeof cell !== 'string' || cell.length < 10 || cell.trim()[0] !== '{') continue;
        try {
          const parsed = JSON.parse(cell);
          if (parsed && Array.isArray(parsed.projects)) {
            return {
              data: {
                hubTitle: parsed.hubTitle || 'ProyectMapG',
                projects: parsed.projects,
              },
              updatedAt: parsed.updatedAt || '',
            };
          }
        } catch (_) {}
      }
    }
  }
  return null;
}

function readAppPayload(sheet) {
  if (!sheet) return null;
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;

  const metaKey = String(sheet.getRange(2, 1).getValue() || '').trim();
  if (metaKey !== 'meta') {
    // Fallback por si el usuario pegó JSON directo en A2 o B2
    const lastCol = Math.min(sheet.getLastColumn(), 4);
    const rows = sheet.getRange(1, 1, Math.min(lastRow, 5), Math.max(1, lastCol)).getValues();
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < rows[r].length; c++) {
        const cell = rows[r][c];
        if (typeof cell === 'string' && cell.trim().startsWith('{')) {
          try {
            return { data: JSON.parse(cell), updatedAt: '' };
          } catch (_) {}
        }
      }
    }
    return null;
  }

  let meta;
  try {
    meta = JSON.parse(String(sheet.getRange(2, 2).getValue() || '{}'));
  } catch (_) {
    return null;
  }

  const chunkCount = Math.max(0, parseInt(meta.chunks, 10) || 0);
  if (chunkCount === 0 || lastRow < 2 + chunkCount) return null;

  const chunkRows = sheet.getRange(3, 1, chunkCount, 2).getValues();
  let rawJson = '';
  for (let i = 0; i < chunkRows.length; i++) {
    rawJson += String(chunkRows[i][1] || '');
  }
  if (!rawJson) return null;

  try {
    return {
      data: JSON.parse(rawJson),
      updatedAt: meta.updatedAt || String(sheet.getRange(2, 3).getValue() || ''),
    };
  } catch (_) {
    return null;
  }
}

function writeAppPayload(sheet, payloadObj) {
  const nowIso = new Date().toISOString();
  const serialized = JSON.stringify(payloadObj == null ? {} : payloadObj);
  const chunks = [];

  for (let i = 0; i < serialized.length; i += CHUNK_SIZE) {
    chunks.push(serialized.slice(i, i + CHUNK_SIZE));
  }
  if (chunks.length === 0) chunks.push('{}');

  const meta = {
    version: DB_VERSION,
    chunks: chunks.length,
    bytes: serialized.length,
    updatedAt: nowIso,
  };

  const rows = [
    ['Key', 'Value', 'UpdatedAt'],
    ['meta', JSON.stringify(meta), nowIso],
  ];
  for (let i = 0; i < chunks.length; i++) {
    rows.push(['chunk_' + i, chunks[i], nowIso]);
  }

  sheet.clearContents();
  sheet.getRange(1, 1, rows.length, 3).setValues(rows);
  sheet.setFrozenRows(1);
  return nowIso;
}

function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (params.action === 'ping') {
      return jsonResponse({
        ok: true,
        version: DB_VERSION,
        auth: 'user+password',
        rooms: true,
        sheets: ss.getSheets().map(function (s) { return s.getName(); }),
      });
    }

    if (params.action === 'room_get') {
      const roomCode = sanitizeRoomCode(params.room || '');
      if (!roomCode) {
        return jsonResponse({ ok: false, version: DB_VERSION, error: 'Código de sala inválido.' });
      }
      const roomSheet = ss.getSheetByName('Room_' + roomCode);
      const record = readAppPayload(roomSheet);
      const meta = findRoomEntry(ss, roomCode);
      if (!record || record.data == null) {
        return jsonResponse({
          ok: true,
          version: DB_VERSION,
          roomCode: roomCode,
          owner: meta ? meta.owner : '',
          title: meta ? meta.title : '',
          empty: true,
          data: null,
        });
      }
      return jsonResponse({
        ok: true,
        version: DB_VERSION,
        roomCode: roomCode,
        owner: meta ? meta.owner : '',
        title: (record.data && record.data.title) || (meta ? meta.title : 'Torneo en Vivo'),
        empty: false,
        data: record.data,
        updatedAt: record.updatedAt || (meta ? meta.updatedAt : ''),
      });
    }

    const appId = sanitizeAppId(params.app || 'proyectmapg');
    const sheetName = getSheetNameForApp(appId);
    const sheet = getOrCreateSheet(ss, sheetName, false);
    let record = readAppPayload(sheet);

    // Migración transparente desde v1 para ProyectMapG si la hoja dedicada aún no existe
    if (!record && appId === 'proyectmapg') {
      record = readLegacyProyectMapG(ss);
    }

    if (!record || record.data == null) {
      return jsonResponse({
        ok: true,
        version: DB_VERSION,
        app: appId,
        sheetName: sheetName,
        empty: true,
        data: null,
      });
    }

    if (appId === 'proyectmapg') {
      const pmgData = record.data || {};
      return jsonResponse({
        ok: true,
        version: DB_VERSION,
        app: appId,
        sheetName: sheetName,
        empty: false,
        hubTitle: pmgData.hubTitle || 'ProyectMapG',
        projects: Array.isArray(pmgData.projects) ? pmgData.projects : [],
        data: pmgData,
        updatedAt: record.updatedAt || '',
      });
    }

    return jsonResponse({
      ok: true,
      version: DB_VERSION,
      app: appId,
      sheetName: sheetName,
      empty: false,
      data: record.data,
      updatedAt: record.updatedAt || '',
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      version: DB_VERSION,
      error: String(err && err.message ? err.message : err),
    });
  }
}

/**
 * Regenera la hoja legible tipo Excel 'Proyectos' con el resumen ordenado de ProyectMapG.
 */
function updateProyectosViewSheet(ss, projects) {
  let viewSheet = ss.getSheetByName('Proyectos');
  if (!viewSheet) {
    viewSheet = ss.insertSheet('Proyectos');
  }
  viewSheet.clearContents();

  const headers = [['Ícono', 'Proyecto', 'Fase', 'Versión', 'Categoría', 'Prioridad', 'Avance %', 'Meta', 'URL']];
  const statusLabels = {
    published: 'Publicados',
    in_progress: 'En Desarrollo',
    pending: 'Pendientes',
    ideas: 'Banco de Ideas',
  };

  const rows = (Array.isArray(projects) ? projects : []).map(function (p) {
    let pct = Number(p.progress) || 0;
    if (Array.isArray(p.tasks) && p.tasks.length > 0) {
      const done = p.tasks.filter(function (t) { return t.done; }).length;
      pct = Math.round((done / p.tasks.length) * 100);
    } else if (p.status === 'published') {
      pct = 100;
    }
    return [
      p.emoji || '',
      p.title || '',
      statusLabels[p.status] || p.status || '',
      p.version || '',
      p.category || '',
      p.priority || '',
      pct + '%',
      p.targetDate || '',
      p.url || '',
    ];
  });

  const allRows = headers.concat(rows);
  viewSheet.getRange(1, 1, allRows.length, headers[0].length).setValues(allRows);
  viewSheet.getRange(1, 1, 1, headers[0].length).setFontWeight('bold');
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const body = JSON.parse(rawBody);
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    // =====================================================================
    // CUENTAS PÚBLICAS DE ORGANIZADORES Y SALAS DE TORNEO (AISLADAS DEL HUB)
    // =====================================================================
    if (body.action === 'org_register') {
      const username = sanitizeUsername(body.username || body.user);
      const password = String(body.password || '');
      const displayName = String(body.displayName || '').trim().slice(0, 36) || username;
      if (!username) {
        return jsonResponse({ ok: false, version: DB_VERSION, error: 'El usuario debe tener entre 3 y 24 caracteres (letras, números, . _ -).' });
      }
      if (password.length < 6) {
        return jsonResponse({ ok: false, version: DB_VERSION, error: 'La contraseña debe tener al menos 6 caracteres.' });
      }
      if (username === getAdminUser().trim().toLowerCase()) {
        return jsonResponse({ ok: false, version: DB_VERSION, error: 'Ese nombre de usuario está reservado.' });
      }
      if (findUserByUsername(ss, username)) {
        return jsonResponse({ ok: false, version: DB_VERSION, error: 'Ese usuario ya existe. Inicia sesión o elige otro.' });
      }
      const salt = randomHex(24);
      const passHash = sha256Hex(salt + ':' + password);
      const token = randomHex(40);
      const nowIso = new Date().toISOString();
      const usersSheet = getUsersSheet(ss);
      usersSheet.appendRow([username, displayName, salt, passHash, token, nowIso]);
      return jsonResponse({
        ok: true,
        version: DB_VERSION,
        user: {
          username: username,
          displayName: displayName,
          token: token,
          rooms: [],
        },
      });
    }

    if (body.action === 'org_login') {
      const username = sanitizeUsername(body.username || body.user);
      const password = String(body.password || '');
      if (!username || !password) {
        return jsonResponse({ ok: false, version: DB_VERSION, error: 'Ingresa tu usuario y contraseña.' });
      }
      const found = findUserByUsername(ss, username);
      if (!found || sha256Hex(found.salt + ':' + password) !== found.passHash) {
        return jsonResponse({ ok: false, version: DB_VERSION, authError: true, error: 'Usuario o contraseña incorrectos.' });
      }
      let token = found.token;
      if (!token || token.length < 16) {
        token = randomHex(40);
        getUsersSheet(ss).getRange(found.row, 5).setValue(token);
      }
      return jsonResponse({
        ok: true,
        version: DB_VERSION,
        user: {
          username: found.username,
          displayName: found.displayName,
          token: token,
          rooms: listRoomsForOwner(ss, found.username),
        },
      });
    }

    if (body.action === 'room_save') {
      const isMaster = isMasterAdminBody(body);
      const orgUser = isMaster ? null : findUserByToken(ss, body.token);
      if (!isMaster && !orgUser) {
        return jsonResponse({ ok: false, version: DB_VERSION, authError: true, error: 'Inicia sesión como Organizador para guardar esta sala.' });
      }
      const roomCode = sanitizeRoomCode(body.roomCode || body.room);
      if (!roomCode) {
        return jsonResponse({ ok: false, version: DB_VERSION, error: 'Código de sala inválido (usa 4-12 letras o números).' });
      }
      if (body.data === undefined || body.data === null || typeof body.data !== 'object') {
        return jsonResponse({ ok: false, version: DB_VERSION, error: 'Los datos de la sala son inválidos.' });
      }
      const callerOwner = isMaster ? '__master__' : orgUser.username;
      const existing = findRoomEntry(ss, roomCode);
      if (existing && !isMaster && existing.owner && existing.owner !== callerOwner) {
        return jsonResponse({ ok: false, version: DB_VERSION, authError: true, error: 'Esta sala pertenece a otro organizador.' });
      }
      const roomSheet = getOrCreateSheet(ss, 'Room_' + roomCode, true);
      const updatedAt = writeAppPayload(roomSheet, body.data);
      const ownerFinal = upsertRoomIndex(ss, roomCode, callerOwner, body.data.title || 'Torneo en Vivo', updatedAt);
      return jsonResponse({
        ok: true,
        version: DB_VERSION,
        roomCode: roomCode,
        owner: ownerFinal,
        title: String(body.data.title || 'Torneo en Vivo').trim().slice(0, 60),
        updatedAt: updatedAt,
        rooms: isMaster ? [] : listRoomsForOwner(ss, orgUser.username),
      });
    }

    // =====================================================================
    // PUERTA EXCLUSIVA DEL ADMIN MAESTRO DEL HUB (ProyectMapG / IAtlas / Ruleta)
    // =====================================================================
    if (!isMasterAdminBody(body)) {
      return jsonResponse({
        ok: false,
        version: DB_VERSION,
        authError: true,
        error: 'Usuario o contraseña incorrectos',
      });
    }

    if (body.action === 'login') {
      return jsonResponse({
        ok: true,
        version: DB_VERSION,
        user: getAdminUser(),
      });
    }

    const appId = sanitizeAppId(body.app || 'proyectmapg');
    const sheetName = getSheetNameForApp(appId);
    const sheet = getOrCreateSheet(ss, sheetName, true);

    let dataToSave = null;
    if (appId === 'proyectmapg') {
      const src = (body.data && typeof body.data === 'object') ? body.data : body;
      dataToSave = {
        hubTitle: String(src.hubTitle || 'ProyectMapG'),
        projects: Array.isArray(src.projects) ? src.projects : [],
      };
    } else {
      if (body.data === undefined || body.data === null || (typeof body.data !== 'object')) {
        return jsonResponse({
          ok: false,
          version: DB_VERSION,
          error: 'El campo data debe ser un objeto o arreglo JSON válido.',
        });
      }
      dataToSave = body.data;
    }

    const updatedAt = writeAppPayload(sheet, dataToSave);
    const response = {
      ok: true,
      version: DB_VERSION,
      app: appId,
      sheetName: sheetName,
      updatedAt: updatedAt,
    };

    if (appId === 'proyectmapg') {
      updateProyectosViewSheet(ss, dataToSave.projects);
      response.count = dataToSave.projects.length;
    }

    return jsonResponse(response);
  } catch (err) {
    return jsonResponse({
      ok: false,
      version: DB_VERSION,
      error: String(err && err.message ? err.message : err),
    });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}
