const path = require('path');
const express = require('express');
const session = require('express-session');

const config = require('./src/config');
const db = require('./src/db');
const { csrfToken } = require('./src/auth');
const util = require('./src/util');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('trust proxy', 1);

app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: config.isProd ? '7d' : 0 }));

app.use(session({
  name: 'arabeyati.sid',
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProd,
    maxAge: 1000 * 60 * 60 * 8
  }
}));

// بيانات مشتركة لكل الصفحات
app.use((req, res, next) => {
  const data = db.get();
  res.locals.site = data.settings;
  res.locals.categories = data.categories;
  res.locals.admin = req.session.admin || null;
  res.locals.csrf = csrfToken(req);
  res.locals.currentPath = req.path;
  res.locals.query = req.query;
  res.locals.year = new Date().getFullYear();
  res.locals.helpers = util;
  res.locals.flash = null;
  if (req.session.flash) {
    res.locals.flash = req.session.flash;
    delete req.session.flash;
  }
  next();
});

app.use('/', require('./src/routes/public'));
app.use('/admin', require('./src/routes/admin'));
app.use('/api', require('./src/routes/api'));

// 404
app.use((req, res) => {
  res.status(404).render('404', { pageTitle: 'الصفحة مش موجودة' });
});

// الأخطاء
app.use((err, req, res, next) => {
  console.error('[error]', err && err.stack ? err.stack : err);
  const message = err && err.code === 'LIMIT_FILE_SIZE'
    ? 'حجم الصورة كبير. الحد الأقصى 4 ميجابايت.'
    : 'حصلت مشكلة غير متوقعة. جرّب تاني.';
  if (req.path.startsWith('/api')) return res.status(500).json({ ok: false, error: message });
  res.status(500).render('error', { pageTitle: 'خطأ', message: message });
});

db.load();

app.listen(config.port, () => {
  console.log('');
  console.log('  Car Agency شغال على: http://localhost:' + config.port);
  console.log('  لوحة التحكم:      http://localhost:' + config.port + '/admin');
  console.log('  الإيميل:          ' + config.adminEmail);
  console.log('');
});
