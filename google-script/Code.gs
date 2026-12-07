// Set SPREADSHEET_ID and WRITE_PIN in Project Settings > Script properties.
const TABLES = ['books', 'sessions', 'categories', 'memberships'];

function response(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  const lock = LockService.getScriptLock();
  try { lock.waitLock(20000); return response({ ok: true, data: readAll() }); }
  catch (error) { return response({ ok: false, error: String(error.message || error) }); }
  finally { if (lock.hasLock()) lock.releaseLock(); }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const request = JSON.parse(e.postData.contents);
    const props = PropertiesService.getScriptProperties();
    const expected = props.getProperty('WRITE_PIN');
    if (!expected || typeof request.pin !== 'string' || request.pin !== expected) return response({ ok: false, error: 'PIN salah.', code: 'INVALID_PIN' });
    lock.waitLock(20000);
    const data = readAll();
    const value = request.value || {};
    const action = request.action;
    const now = new Date().toISOString();
    if (action === 'saveBook') {
      if (!String(value.title || '').trim()) throw new Error('Judul wajib diisi.');
      const existing = data.books.find(x => x.id === value.id);
      const book = { ...existing, ...value, id: existing ? existing.id : Utilities.getUuid(), title: String(value.title).trim(), createdAt: existing ? existing.createdAt : now };
      data.books = data.books.filter(x => x.id !== book.id).concat(book);
    } else if (action === 'deleteBook') {
      data.books = data.books.filter(x => x.id !== value.id);
      data.sessions = data.sessions.filter(x => x.bookId !== value.id);
      data.memberships = data.memberships.filter(x => x.bookId !== value.id);
    } else if (action === 'saveSession') {
      if (!data.books.some(x => x.id === value.bookId)) throw new Error('Buku tidak ditemukan.');
      const old = data.sessions.find(x => x.id === value.id);
      if (!value.completed && data.sessions.some(x => x.bookId === value.bookId && !x.completed && x.id !== value.id)) throw new Error('Buku ini sudah memiliki sesi aktif.');
      const session = { ...old, ...value, id: old ? old.id : Utilities.getUuid(), createdAt: old ? old.createdAt : now };
      data.sessions = data.sessions.filter(x => x.id !== session.id).concat(session);
      const book = data.books.find(x => x.id === value.bookId);
      book.status = data.sessions.some(x => x.bookId === value.bookId && !x.completed) ? 'sedang' : 'selesai';
    } else if (action === 'deleteSession') {
      const session = data.sessions.find(x => x.id === value.id);
      data.sessions = data.sessions.filter(x => x.id !== value.id);
      if (session) { const book = data.books.find(x => x.id === session.bookId); const remaining = data.sessions.filter(x => x.bookId === session.bookId); if (book) book.status = remaining.some(x => !x.completed) ? 'sedang' : remaining.length ? 'selesai' : 'ingin'; }
    } else if (action === 'saveCategory') {
      if (!String(value.name || '').trim()) throw new Error('Nama kategori wajib diisi.');
      const old = data.categories.find(x => x.id === value.id);
      const category = { ...old, ...value, id: old ? old.id : Utilities.getUuid(), name: String(value.name).trim(), createdAt: old ? old.createdAt : now };
      data.categories = data.categories.filter(x => x.id !== category.id).concat(category);
    } else if (action === 'deleteCategory') {
      data.categories = data.categories.filter(x => x.id !== value.id);
      data.memberships = data.memberships.filter(x => x.categoryId !== value.id);
    } else if (action === 'saveTimeline') {
      const category = data.categories.find(x => x.id === value.categoryId);
      const name = String(value.name || '').trim();
      if (!category || !name) throw new Error('Kategori dan nama timeline wajib diisi.');
      if (value.id === '__legacy__') {
        if (!data.memberships.some(x => x.categoryId === category.id && !x.timelineId) && !(category.timelines || []).some(x => x.id === '__legacy__')) throw new Error('Timeline tidak ditemukan.');
        category.legacyTimelineName = name;
      } else {
        const timelines = Array.isArray(category.timelines) ? category.timelines : [];
        if (value.id && !timelines.some(x => x.id === value.id)) throw new Error('Timeline tidak ditemukan.');
        const id = value.id || Utilities.getUuid();
        category.timelines = value.id ? timelines.map(x => x.id === id ? { ...x, name } : x) : timelines.concat({ id, name });
      }
    } else if (action === 'deleteTimeline') {
      const category = data.categories.find(x => x.id === value.categoryId);
      if (!category || typeof value.timelineId !== 'string') throw new Error('Timeline tidak ditemukan.');
      if (value.timelineId === '__legacy__') {
        data.memberships = data.memberships.filter(x => x.categoryId !== category.id || x.timelineId);
        category.timelines = (category.timelines || []).filter(x => x.id !== '__legacy__');
        delete category.legacyTimelineName;
      } else {
        const timelines = Array.isArray(category.timelines) ? category.timelines : [];
        if (!timelines.some(x => x.id === value.timelineId)) throw new Error('Timeline tidak ditemukan.');
        category.timelines = timelines.filter(x => x.id !== value.timelineId);
        data.memberships = data.memberships.filter(x => x.categoryId !== category.id || x.timelineId !== value.timelineId);
      }
    } else if (action === 'setTimelineBooks') {
      const category = data.categories.find(x => x.id === value.categoryId);
      const legacy = value.timelineId === '__legacy__';
      if (!category || !Array.isArray(value.bookIds) || (!legacy && !(category.timelines || []).some(x => x.id === value.timelineId))) throw new Error('Timeline tidak ditemukan.');
      if (legacy && !data.memberships.some(x => x.categoryId === category.id && !x.timelineId) && !(category.timelines || []).some(x => x.id === '__legacy__')) throw new Error('Timeline tidak ditemukan.');
      if (legacy && !(category.timelines || []).some(x => x.id === '__legacy__')) category.timelines = (category.timelines || []).concat({ id: '__legacy__', name: category.legacyTimelineName || 'Timeline utama' });
      const ids = value.bookIds.filter((id, index, all) => all.indexOf(id) === index && data.books.some(book => book.id === id));
      data.memberships = data.memberships.filter(x => x.categoryId !== category.id || (legacy ? !!x.timelineId : x.timelineId !== value.timelineId)).concat(ids.map((bookId, order) => ({ id: Utilities.getUuid(), categoryId: category.id, ...(legacy ? {} : { timelineId: value.timelineId }), bookId, order })));
    } else if (action === 'setCategoryBooks') {
      if (!data.categories.some(x => x.id === value.categoryId) || !Array.isArray(value.bookIds)) throw new Error('Kategori tidak ditemukan.');
      const ids = value.bookIds.filter((id, index, all) => all.indexOf(id) === index && data.books.some(book => book.id === id));
      data.memberships = data.memberships.filter(x => x.categoryId !== value.categoryId || !!x.timelineId).concat(ids.map((bookId, order) => ({ id: Utilities.getUuid(), categoryId: value.categoryId, bookId, order })));
    } else throw new Error('Aksi tidak dikenal.');
    writeAll(data);
    return response({ ok: true, data: data });
  } catch (error) { return response({ ok: false, error: String(error.message || error) }); }
  finally { if (lock.hasLock()) lock.releaseLock(); }
}

function readAll() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('SPREADSHEET_ID belum diatur.');
  const spreadsheet = SpreadsheetApp.openById(id);
  const result = {};
  TABLES.forEach(name => {
    const sheet = spreadsheet.getSheetByName(name);
    result[name] = !sheet || sheet.getLastRow() < 2 ? [] : sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues().filter(row => row[0]).map(row => JSON.parse(row[0]));
  });
  return result;
}

function writeAll(data) {
  const spreadsheet = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'));
  // Backup first so a failed multi-sheet update can be rolled back.
  const backups = {};
  TABLES.forEach(name => { const sheet = spreadsheet.getSheetByName(name); backups[name] = sheet && sheet.getLastRow() ? sheet.getRange(1, 1, sheet.getLastRow(), 1).getValues() : []; });
  try { TABLES.forEach(name => writeRows(spreadsheet, name, [['json']].concat(data[name].map(item => [JSON.stringify(item)])))); }
  catch (error) {
    try { TABLES.forEach(name => writeRows(spreadsheet, name, backups[name])); }
    catch (_) { throw new Error('Penyimpanan gagal dan pemulihan otomatis gagal. Periksa riwayat versi Google Sheet.'); }
    throw error;
  }
}

function writeRows(spreadsheet, name, rows) {
  const sheet = spreadsheet.getSheetByName(name) || spreadsheet.insertSheet(name);
  const oldLength = sheet.getLastRow();
  if (rows.length) sheet.getRange(1, 1, rows.length, 1).setValues(rows);
  if (oldLength > rows.length) sheet.getRange(rows.length + 1, 1, oldLength - rows.length, 1).clearContent();
}
