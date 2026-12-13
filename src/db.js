const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

let state = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function load() {
  ensureDir();
  if (fs.existsSync(DB_FILE)) {
    try {
      state = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    } catch (err) {
      throw new Error('ملف البيانات data/db.json تالف. امسحه وأعد تشغيل السيرفر لعمل بيانات جديدة. (' + err.message + ')');
    }
  } else {
    state = require('./seed')();
    save();
  }
  return state;
}

function save() {
  ensureDir();
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}

function get() {
  if (!state) load();
  return state;
}

function update(fn) {
  const db = get();
  const result = fn(db);
  save();
  return result;
}

function uid() {
  return crypto.randomBytes(8).toString('hex');
}

function nextId(list) {
  return list.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
}

module.exports = { get, update, save, load, uid, nextId, DB_FILE };
