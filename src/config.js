const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

// قارئ بسيط لملف .env بدون أي مكتبات خارجية
function loadEnv() {
  const file = path.join(ROOT, '.env');
  if (!fs.existsSync(file)) return;
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    const key = m[1];
    if (process.env[key] !== undefined) continue;
    let value = m[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}
loadEnv();

module.exports = {
  root: ROOT,
  port: Number(process.env.PORT || 3000),
  sessionSecret: process.env.SESSION_SECRET || 'arabeyati-dev-secret-change-me',
  adminEmail: String(process.env.ADMIN_EMAIL || 'admin@arabeyati.demo').toLowerCase(),
  adminPassword: String(process.env.ADMIN_PASSWORD || 'arabeyati123456'),
  isProd: process.env.NODE_ENV === 'production'
};
