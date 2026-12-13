const crypto = require('crypto');

const SCRYPT_KEYLEN = 64;

function hashPassword(password, salt) {
  const useSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), useSalt, SCRYPT_KEYLEN).toString('hex');
  return { salt: useSalt, hash };
}

function verifyPassword(password, salt, hash) {
  try {
    const candidate = crypto.scryptSync(String(password), salt, SCRYPT_KEYLEN);
    const known = Buffer.from(hash, 'hex');
    if (candidate.length !== known.length) return false;
    return crypto.timingSafeEqual(candidate, known);
  } catch (err) {
    return false;
  }
}

// حماية بسيطة ضد تخمين كلمة السر: 6 محاولات كل 10 دقايق لكل IP
const attempts = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 6;

function tooManyAttempts(ip) {
  const rec = attempts.get(ip);
  if (!rec) return false;
  if (Date.now() - rec.first > WINDOW_MS) {
    attempts.delete(ip);
    return false;
  }
  return rec.count >= MAX_ATTEMPTS;
}

function noteFailedAttempt(ip) {
  const rec = attempts.get(ip);
  if (!rec || Date.now() - rec.first > WINDOW_MS) {
    attempts.set(ip, { count: 1, first: Date.now() });
  } else {
    rec.count += 1;
  }
}

function clearAttempts(ip) {
  attempts.delete(ip);
}

function requireAdmin(req, res, next) {
  if (req.session && req.session.admin) return next();
  const target = req.originalUrl && req.method === 'GET' ? req.originalUrl : '/admin';
  return res.redirect('/admin/login?next=' + encodeURIComponent(target));
}

// رمز CSRF لكل جلسة
function csrfToken(req) {
  if (!req.session) return '';
  if (!req.session.csrf) {
    req.session.csrf = crypto.randomBytes(24).toString('hex');
  }
  return req.session.csrf;
}

function checkCsrf(req, res, next) {
  const token = (req.body && req.body._csrf) || req.get('x-csrf-token') || '';
  if (!req.session || !req.session.csrf || token !== req.session.csrf) {
    return res.status(403).send('طلب غير صالح (رمز الحماية غير مطابق). ارجع للصفحة وحاول تاني.');
  }
  return next();
}

module.exports = {
  hashPassword,
  verifyPassword,
  requireAdmin,
  csrfToken,
  checkCsrf,
  tooManyAttempts,
  noteFailedAttempt,
  clearAttempts
};
