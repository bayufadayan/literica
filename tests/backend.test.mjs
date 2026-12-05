import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function backend() {
  const sheets = new Map(); let nextId = 0;
  const spreadsheet = { getSheetByName: name => sheets.get(name), insertSheet(name) { const sheet = { rows: [], getLastRow() { return this.rows.length; }, clearContents() { this.rows = []; }, getRange(row, col, count = 1) { return { getValues: () => sheet.rows.slice(row - 1, row - 1 + count), setValue: value => { sheet.rows[row - 1] = [value]; }, clearContent: () => { sheet.rows.length = row - 1; }, setValues: values => { values.forEach((value, i) => { sheet.rows[row - 1 + i] = value; }); } }; } }; sheets.set(name, sheet); return sheet; } };
  const lock = { held: false, waitLock() { this.held = true; }, hasLock() { return this.held; }, releaseLock() { this.held = false; } };
  const context = { ContentService: { MimeType: { JSON: 'json' }, createTextOutput: text => ({ text, setMimeType() { return this; } }) }, PropertiesService: { getScriptProperties: () => ({ getProperty: key => ({ WRITE_PIN: '4321', SPREADSHEET_ID: 'sheet' })[key] }) }, SpreadsheetApp: { openById: () => spreadsheet }, Utilities: { getUuid: () => `id${++nextId}` }, LockService: { getScriptLock: () => lock } };
  vm.createContext(context); vm.runInContext(readFileSync('google-script/Code.gs', 'utf8'), context);
  const post = (action, value, pin = '4321') => JSON.parse(context.doPost({ postData: { contents: JSON.stringify({ action, value, pin }) } }).text);
  const get = () => JSON.parse(context.doGet().text).data;
  return { post, get };
}

test('incorrect PIN cannot write; rereading preserves earlier sessions', () => {
  const { post, get } = backend();
  assert.equal(post('saveBook', { title: 'Dune', status: 'ingin' }, 'bad').code, 'INVALID_PIN');
  assert.equal(get().books.length, 0);
  const book = post('saveBook', { title: 'Dune', author: 'Frank Herbert', status: 'ingin' }).data.books[0];
  let data = post('saveSession', { bookId: book.id, chapter: '12', completed: true, rating: 5 }).data;
  assert.equal(data.books[0].status, 'selesai');
  data = post('saveSession', { bookId: book.id, chapter: '', completed: false }).data;
  assert.equal(data.sessions.length, 2);
  assert.equal(data.sessions[0].chapter, '12');
  assert.equal(data.books[0].status, 'sedang');
  assert.equal(post('saveSession', { bookId: book.id, completed: false }).ok, false);
});

test('category order is independent and deletion removes membership', () => {
  const { post } = backend();
  let data = post('saveBook', { title: 'One', status: 'ingin' }).data; const a = data.books[0].id;
  data = post('saveBook', { title: 'Two', status: 'ingin' }).data; const b = data.books.find(x => x.id !== a).id;
  data = post('saveCategory', { name: 'Series' }).data; const first = data.categories[0].id;
  data = post('saveCategory', { name: 'Author' }).data; const second = data.categories.find(x => x.id !== first).id;
  post('setCategoryBooks', { categoryId: first, bookIds: [a, b] });
  data = post('setCategoryBooks', { categoryId: second, bookIds: [b, a] }).data;
  assert.deepEqual(data.memberships.filter(x => x.categoryId === second).map(x => x.bookId), [b, a]);
  data = post('deleteBook', { id: a }).data;
  assert.equal(data.memberships.filter(x => x.bookId === a).length, 0);
});
