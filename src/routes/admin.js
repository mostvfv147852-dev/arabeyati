const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');

const db = require('../db');
const util = require('../util');
const auth = require('../auth');

const router = express.Router();

const UPLOAD_DIR = process.env.VERCEL ? '/tmp/uploads' : path.join(__dirname, '..', '..', 'public', 'uploads');
try { if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true }); } catch (e) {}
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = (path.extname(file.originalname) || '.jpg').toLowerCase().slice(0, 6);
    const name = Date.now().toString(36) + '-' + crypto.randomBytes(4).toString('hex') + ext;
    cb(null, name);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 4 * 1024 * 1024, files: 4 },
  fileFilter: (req, file, cb) => {
    const ok = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'].includes(file.mimetype);
    cb(ok ? null : new Error('نوع الصورة غير مدعوم. استخدم JPG أو PNG أو WebP.'), ok);
  }
});

function filesToUrls(files) {
  return (files || []).map((f) => '/uploads/' + f.filename);
}

/* ---------------- الدخول ---------------- */

router.get('/login', (req, res) => {
  if (req.session.admin) return res.redirect('/admin');
  res.render('admin/login', { pageTitle: 'دخول لوحة التحكم', layoutAdmin: true, error: null, email: '' });
});

router.post('/login', auth.checkCsrf, (req, res) => {
  const ip = req.ip || 'unknown';
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (auth.tooManyAttempts(ip)) {
    return res.status(429).render('admin/login', {
      pageTitle: 'دخول لوحة التحكم', layoutAdmin: true, email: email,
      error: 'محاولات كتير غلط. استنى 10 دقايق وجرّب تاني.'
    });
  }

  const data = db.get();
  const ok = email === data.admin.email && auth.verifyPassword(password, data.admin.salt, data.admin.hash);

  if (!ok) {
    auth.noteFailedAttempt(ip);
    return res.status(401).render('admin/login', {
      pageTitle: 'دخول لوحة التحكم', layoutAdmin: true, email: email,
      error: 'الإيميل أو كلمة السر غلط.'
    });
  }

  auth.clearAttempts(ip);
  req.session.admin = { email: data.admin.email, name: data.admin.name, at: Date.now() };
  const next = typeof req.query.next === 'string' && req.query.next.startsWith('/admin') ? req.query.next : '/admin';
  res.redirect(next);
});

router.post('/logout', auth.checkCsrf, (req, res) => {
  req.session.destroy(() => res.redirect('/admin/login'));
});

/* ---------------- لوحة التحكم ---------------- */

router.use(auth.requireAdmin);

router.get('/', (req, res) => {
  const data = db.get();
  const unread = data.messages.filter((m) => !m.read).length;
  const newOrders = data.orders.filter((o) => o.status === 'new').length;
  const stockValue = data.parts.reduce((sum, p) => sum + p.price * (p.stock || 0), 0);
  res.render('admin/dashboard', {
    pageTitle: 'لوحة التحكم',
    stats: {
      cars: data.cars.length,
      sold: data.cars.filter((c) => c.sold).length,
      parts: data.parts.length,
      unread: unread,
      newOrders: newOrders,
      orders: data.orders.length,
      stockValue: stockValue
    },
    recentMessages: data.messages.slice(0, 4),
    recentCars: data.cars.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5),
    recentOrders: data.orders.slice(0, 4)
  });
});

/* ---------------- العربيات ---------------- */

router.get('/cars', (req, res) => {
  const data = db.get();
  const q = String(req.query.q || '').trim().toLowerCase();
  let cars = data.cars.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  if (q) cars = cars.filter((c) => (c.title + ' ' + c.brand + ' ' + c.city).toLowerCase().includes(q));
  res.render('admin/cars', { pageTitle: 'إدارة العربيات', cars: cars, q: q });
});

router.get('/cars/new', (req, res) => {
  res.render('admin/car-form', {
    pageTitle: 'إضافة عربية',
    car: { images: [], features: [], condition: 'used', transmission: 'automatic', fuel: 'petrol', seats: 5, year: new Date().getFullYear() },
    isNew: true,
    error: null
  });
});

router.get('/cars/:id/edit', (req, res, next) => {
  const data = db.get();
  const car = data.cars.find((c) => String(c.id) === String(req.params.id));
  if (!car) return next();
  res.render('admin/car-form', { pageTitle: 'تعديل: ' + car.title, car: car, isNew: false, error: null });
});

function carFromBody(body, existing) {
  const images = util.toArray([body.image1, body.image2, body.image3, body.image4]).filter((u) => /^(https?:\/\/|\/uploads\/)/.test(u));
  return {
    title: String(body.title || '').trim(),
    brand: String(body.brand || '').trim(),
    model: String(body.model || '').trim(),
    year: Number(body.year) || new Date().getFullYear(),
    price: Number(body.price) || 0,
    oldPrice: Number(body.oldPrice) || null,
    condition: body.condition === 'new' ? 'new' : 'used',
    mileage: Number(body.mileage) || 0,
    transmission: body.transmission === 'manual' ? 'manual' : 'automatic',
    fuel: ['petrol', 'diesel', 'hybrid', 'electric'].includes(body.fuel) ? body.fuel : 'petrol',
    bodyType: String(body.bodyType || 'سيدان').trim(),
    engine: String(body.engine || '').trim(),
    power: String(body.power || '').trim(),
    seats: Number(body.seats) || 5,
    color: String(body.color || '').trim(),
    city: String(body.city || '').trim(),
    description: String(body.description || '').trim(),
    features: util.toArray(body.features),
    images: images,
    featured: body.featured === 'on',
    sold: body.sold === 'on',
    updatedAt: new Date().toISOString(),
    _existing: existing
  };
}

router.post('/cars', upload.array('photos', 4), (req, res) => {
  const payload = carFromBody(req.body);
  const images = payload.images.concat(filesToUrls(req.files));
  delete payload._existing;
  if (!payload.title || !payload.brand || !payload.price) {
    return res.status(400).render('admin/car-form', {
      pageTitle: 'إضافة عربية',
      car: Object.assign({}, payload, { images: images }),
      isNew: true,
      error: 'اكتب على الأقل العنوان والماركة والسعر.'
    });
  }
  db.update((data) => {
    const car = Object.assign(payload, {
      id: db.nextId(data.cars),
      slug: util.slugify(payload.brand + ' ' + payload.model + ' ' + payload.year),
      images: images.length ? images : ['/img/car-placeholder.svg'],
      views: 0,
      createdAt: new Date().toISOString()
    });
    data.cars.push(car);
  });
  req.session.flash = { type: 'success', text: 'تمت إضافة العربية.' };
  res.redirect('/admin/cars');
});

router.post('/cars/:id', upload.array('photos', 4), (req, res, next) => {
  const data = db.get();
  const car = data.cars.find((c) => String(c.id) === String(req.params.id));
  if (!car) return next();
  const payload = carFromBody(req.body, car);
  const images = payload.images.concat(filesToUrls(req.files));
  delete payload._existing;
  if (!payload.title || !payload.brand || !payload.price) {
    return res.status(400).render('admin/car-form', {
      pageTitle: 'تعديل: ' + car.title,
      car: Object.assign({}, car, payload, { images: images }),
      isNew: false,
      error: 'اكتب على الأقل العنوان والماركة والسعر.'
    });
  }
  db.update(() => {
    Object.assign(car, payload, {
      images: images.length ? images : car.images,
      slug: util.slugify(payload.brand + ' ' + payload.model + ' ' + payload.year)
    });
  });
  req.session.flash = { type: 'success', text: 'تم حفظ التعديلات.' };
  res.redirect('/admin/cars');
});

router.post('/cars/:id/delete', (req, res, next) => {
  const data = db.get();
  const idx = data.cars.findIndex((c) => String(c.id) === String(req.params.id));
  if (idx === -1) return next();
  db.update(() => { data.cars.splice(idx, 1); });
  req.session.flash = { type: 'success', text: 'تم حذف العربية.' };
  res.redirect('/admin/cars');
});

/* ---------------- قطع الغيار ---------------- */

router.get('/parts', (req, res) => {
  const data = db.get();
  const q = String(req.query.q || '').trim().toLowerCase();
  const category = String(req.query.category || '');
  let parts = data.parts.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  if (q) parts = parts.filter((p) => (p.name + ' ' + p.brand).toLowerCase().includes(q));
  if (category) parts = parts.filter((p) => p.category === category);
  res.render('admin/parts', { pageTitle: 'إدارة قطع الغيار', parts: parts, q: q, category: category });
});

router.get('/parts/new', (req, res) => {
  res.render('admin/part-form', {
    pageTitle: 'إضافة قطعة',
    part: { stock: 10, unit: 'قطعة', category: 'engine', condition: 'new', fits: [] },
    isNew: true,
    error: null
  });
});

router.get('/parts/:id/edit', (req, res, next) => {
  const data = db.get();
  const part = data.parts.find((p) => String(p.id) === String(req.params.id));
  if (!part) return next();
  res.render('admin/part-form', { pageTitle: 'تعديل: ' + part.name, part: part, isNew: false, error: null });
});

function partFromBody(body) {
  return {
    name: String(body.name || '').trim(),
    category: String(body.category || 'engine'),
    brand: String(body.brand || '').trim(),
    sku: String(body.sku || '').trim(),
    price: Number(body.price) || 0,
    oldPrice: Number(body.oldPrice) || null,
    stock: Number(body.stock) || 0,
    unit: String(body.unit || 'قطعة').trim(),
    condition: body.condition === 'used' ? 'used' : 'new',
    fits: util.toArray(body.fits),
    description: String(body.description || '').trim(),
    image: String(body.imageUrl || '').trim(),
    featured: body.featured === 'on',
    updatedAt: new Date().toISOString()
  };
}

router.post('/parts', upload.array('photos', 2), (req, res) => {
  const payload = partFromBody(req.body);
  const uploaded = filesToUrls(req.files);
  if (uploaded.length) payload.image = uploaded[0];
  if (!payload.name || !payload.price) {
    return res.status(400).render('admin/part-form', {
      pageTitle: 'إضافة قطعة', part: payload, isNew: true, error: 'اكتب اسم القطعة والسعر.'
    });
  }
  db.update((data) => {
    const cat = data.categories.find((c) => c.slug === payload.category) || data.categories[0];
    data.parts.push(Object.assign(payload, {
      id: db.nextId(data.parts),
      slug: util.slugify(payload.name + ' ' + db.nextId(data.parts)),
      categoryName: cat.name,
      image: payload.image || cat.image,
      createdAt: new Date().toISOString()
    }));
  });
  req.session.flash = { type: 'success', text: 'تمت إضافة القطعة.' };
  res.redirect('/admin/parts');
});

router.post('/parts/:id', upload.array('photos', 2), (req, res, next) => {
  const data = db.get();
  const part = data.parts.find((p) => String(p.id) === String(req.params.id));
  if (!part) return next();
  const payload = partFromBody(req.body);
  const uploaded = filesToUrls(req.files);
  if (uploaded.length) payload.image = uploaded[0];
  if (!payload.name || !payload.price) {
    return res.status(400).render('admin/part-form', {
      pageTitle: 'تعديل: ' + part.name, part: Object.assign({}, part, payload), isNew: false, error: 'اكتب اسم القطعة والسعر.'
    });
  }
  db.update(() => {
    const cat = data.categories.find((c) => c.slug === payload.category) || data.categories[0];
    Object.assign(part, payload, {
      categoryName: cat.name,
      image: payload.image || cat.image,
      slug: util.slugify(payload.name + ' ' + part.id)
    });
  });
  req.session.flash = { type: 'success', text: 'تم حفظ التعديلات.' };
  res.redirect('/admin/parts');
});

router.post('/parts/:id/delete', (req, res, next) => {
  const data = db.get();
  const idx = data.parts.findIndex((p) => String(p.id) === String(req.params.id));
  if (idx === -1) return next();
  db.update(() => { data.parts.splice(idx, 1); });
  req.session.flash = { type: 'success', text: 'تم حذف القطعة.' };
  res.redirect('/admin/parts');
});

/* ---------------- الرسائل ---------------- */

router.get('/messages', (req, res) => {
  const data = db.get();
  res.render('admin/messages', { pageTitle: 'الرسائل', messages: data.messages });
});

router.post('/messages/:id/read', (req, res, next) => {
  const data = db.get();
  const msg = data.messages.find((m) => String(m.id) === String(req.params.id));
  if (!msg) return next();
  db.update(() => { msg.read = !msg.read; });
  res.redirect('/admin/messages');
});

router.post('/messages/:id/delete', (req, res, next) => {
  const data = db.get();
  const idx = data.messages.findIndex((m) => String(m.id) === String(req.params.id));
  if (idx === -1) return next();
  db.update(() => { data.messages.splice(idx, 1); });
  res.redirect('/admin/messages');
});

/* ---------------- الطلبات ---------------- */

router.get('/orders', (req, res) => {
  const data = db.get();
  res.render('admin/orders', { pageTitle: 'الطلبات', orders: data.orders });
});

router.post('/orders/:id/status', (req, res, next) => {
  const data = db.get();
  const order = data.orders.find((o) => String(o.id) === String(req.params.id));
  if (!order) return next();
  const status = ['new', 'confirmed', 'delivered', 'canceled'].includes(req.body.status) ? req.body.status : 'new';
  db.update(() => { order.status = status; });
  res.redirect('/admin/orders');
});

/* ---------------- الإعدادات ---------------- */

router.get('/settings', (req, res) => {
  const data = db.get();
  res.render('admin/settings', { pageTitle: 'إعدادات الموقع', settings: data.settings, admin: data.admin, error: null, pwError: null });
});

router.post('/settings', (req, res) => {
  const data = db.get();
  const keys = ['siteName', 'tagline', 'heroTitle', 'heroSubtitle', 'heroVideo', 'heroPoster', 'phone', 'whatsapp',
    'email', 'address', 'workingHours', 'instagram', 'facebook', 'aboutText', 'deliveryNote'];
  db.update(() => {
    keys.forEach((key) => {
      if (req.body[key] !== undefined) data.settings[key] = String(req.body[key]).trim();
    });
  });
  req.session.flash = { type: 'success', text: 'تم حفظ الإعدادات.' };
  res.redirect('/admin/settings');
});

router.post('/settings/password', (req, res) => {
  const data = db.get();
  const current = String(req.body.current || '');
  const next = String(req.body.next || '');
  const confirm = String(req.body.confirm || '');

  const fail = (msg) => res.status(400).render('admin/settings', {
    pageTitle: 'إعدادات الموقع', settings: data.settings, admin: data.admin, error: null, pwError: msg
  });

  if (!auth.verifyPassword(current, data.admin.salt, data.admin.hash)) return fail('كلمة السر الحالية غلط.');
  if (next.length < 8) return fail('كلمة السر الجديدة لازم تكون 8 حروف أو أكتر.');
  if (next !== confirm) return fail('كلمة السر الجديدة والتأكيد مش متطابقين.');

  const { salt, hash } = auth.hashPassword(next);
  db.update(() => {
    data.admin.salt = salt;
    data.admin.hash = hash;
    data.admin.updatedAt = new Date().toISOString();
  });
  req.session.flash = { type: 'success', text: 'تم تغيير كلمة السر.' };
  res.redirect('/admin/settings');
});

module.exports = router;
