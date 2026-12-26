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
        sheets: ss.getSheets().map(function (s) { return s.getName(); }),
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

    const expectedUser = getAdminUser();
    const expectedPass = getAdminPassword();
    const incomingUser = String(body.user || '').trim().toLowerCase();
    const incomingPass = String(body.password !== undefined ? body.password : (body.pin || ''));
    if (
      !expectedUser ||
      !expectedPass ||
      incomingUser !== expectedUser.trim().toLowerCase() ||
      incomingPass !== expectedPass
    ) {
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
        user: expectedUser,
      });
    }

    const appId = sanitizeAppId(body.app || 'proyectmapg');
    const sheetName = getSheetNameForApp(appId);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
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
