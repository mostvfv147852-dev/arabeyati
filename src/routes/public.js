const express = require('express');
const db = require('../db');
const util = require('../util');
const { checkCsrf } = require('../auth');

const router = express.Router();

function sortCars(list, sort) {
  const items = list.slice();
  switch (sort) {
    case 'price-asc': return items.sort((a, b) => a.price - b.price);
    case 'price-desc': return items.sort((a, b) => b.price - a.price);
    case 'year-desc': return items.sort((a, b) => b.year - a.year);
    case 'km-asc': return items.sort((a, b) => a.mileage - b.mileage);
    default: return items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
}

// الصفحة الرئيسية
router.get('/', (req, res) => {
  const data = db.get();
  const cars = data.cars.filter((c) => !c.sold);
  const featured = cars.filter((c) => c.featured).slice(0, 6);
  const latest = sortCars(cars, 'newest').slice(0, 3);
  const featuredParts = data.parts.filter((p) => p.featured).slice(0, 8);
  const brands = Array.from(new Set(data.cars.map((c) => c.brand)));
  res.render('home', {
    pageTitle: data.settings.siteName + ' - ' + data.settings.tagline,
    featuredCars: featured.length ? featured : latest,
    latestCars: latest,
    featuredParts: featuredParts,
    articles: data.articles.slice(0, 3),
    stats: {
      cars: cars.length,
      parts: data.parts.length,
      brands: brands.length,
      categories: data.categories.length
    },
    brands: brands
  });
});

// العربيات
router.get('/cars', (req, res) => {
  const data = db.get();
  const q = String(req.query.q || '').trim();
  const brand = String(req.query.brand || '');
  const condition = String(req.query.condition || '');
  const fuel = String(req.query.fuel || '');
  const transmission = String(req.query.transmission || '');
  const minPrice = Number(req.query.minPrice) || 0;
  const maxPrice = Number(req.query.maxPrice) || 0;

  let list = data.cars.slice();
  if (q) {
    const needle = q.toLowerCase();
    list = list.filter((c) =>
      (c.title + ' ' + c.brand + ' ' + c.model + ' ' + c.city + ' ' + c.bodyType).toLowerCase().includes(needle)
    );
  }
  if (brand) list = list.filter((c) => c.brand === brand);
  if (condition) list = list.filter((c) => c.condition === condition);
  if (fuel) list = list.filter((c) => c.fuel === fuel);
  if (transmission) list = list.filter((c) => c.transmission === transmission);
  if (minPrice) list = list.filter((c) => c.price >= minPrice);
  if (maxPrice) list = list.filter((c) => c.price <= maxPrice);

  list = sortCars(list, req.query.sort);
  const paged = util.paginate(list, req.query.page, 12);
  const brands = Array.from(new Set(data.cars.map((c) => c.brand))).sort();

  res.render('cars', {
    pageTitle: 'العربيات المتاحة',
    result: paged,
    brands: brands,
    filters: { q, brand, condition, fuel, transmission, minPrice, maxPrice, sort: req.query.sort || 'newest' }
  });
});

// تفاصيل عربية
router.get('/cars/:id', (req, res, next) => {
  const data = db.get();
  const car = data.cars.find((c) => String(c.id) === String(req.params.id));
  if (!car) return next();
  db.update(() => { car.views = (car.views || 0) + 1; });
  const similar = data.cars
    .filter((c) => c.id !== car.id && !c.sold && (c.brand === car.brand || c.bodyType === car.bodyType))
    .slice(0, 3);
  res.render('car', {
    pageTitle: car.title,
    car: car,
    similar: similar,
    waText: 'السلام عليكم، مهتم بالعربية: ' + car.title + ' (' + util.money(car.price) + ')'
  });
});

// قطع الغيار
router.get('/parts', (req, res) => {
  const data = db.get();
  const q = String(req.query.q || '').trim();
  const category = String(req.query.category || '');
  const brand = String(req.query.brand || '');
  const maxPrice = Number(req.query.maxPrice) || 0;

  let list = data.parts.slice();
  if (q) {
    const needle = q.toLowerCase();
    list = list.filter((p) =>
      (p.name + ' ' + p.brand + ' ' + p.categoryName + ' ' + (p.fits || []).join(' ')).toLowerCase().includes(needle)
    );
  }
  if (category) list = list.filter((p) => p.category === category);
  if (brand) list = list.filter((p) => p.brand === brand);
  if (maxPrice) list = list.filter((p) => p.price <= maxPrice);

  if (req.query.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  else if (req.query.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  else list.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));

  const paged = util.paginate(list, req.query.page, 12);
  const brands = Array.from(new Set(data.parts.map((p) => p.brand))).sort();
  const activeCat = data.categories.find((c) => c.slug === category) || null;

  res.render('parts', {
    pageTitle: activeCat ? activeCat.name : 'قطع الغيار',
    result: paged,
    brands: brands,
    activeCat: activeCat,
    filters: { q, category, brand, maxPrice, sort: req.query.sort || '' }
  });
});

// تفاصيل قطعة
router.get('/parts/:id', (req, res, next) => {
  const data = db.get();
  const part = data.parts.find((p) => String(p.id) === String(req.params.id));
  if (!part) return next();
  const related = data.parts.filter((p) => p.id !== part.id && p.category === part.category).slice(0, 4);
  res.render('part', {
    pageTitle: part.name,
    part: part,
    related: related,
    waText: 'السلام عليكم، عايز أستفسر عن: ' + part.name + ' (' + util.money(part.price) + ')'
  });
});

// المقالات
router.get('/guides', (req, res) => {
  const data = db.get();
  res.render('guides', { pageTitle: 'نصائح ومقالات', articles: data.articles });
});

router.get('/guides/:slug', (req, res, next) => {
  const data = db.get();
  const article = data.articles.find((a) => a.slug === req.params.slug);
  if (!article) return next();
  const others = data.articles.filter((a) => a.id !== article.id).slice(0, 3);
  res.render('guide', { pageTitle: article.title, article: article, others: others });
});

// عننا
router.get('/about', (req, res) => {
  const data = db.get();
  res.render('about', {
    pageTitle: 'عن ' + data.settings.siteName,
    stats: {
      cars: data.cars.filter((c) => !c.sold).length,
      parts: data.parts.length,
      brands: Array.from(new Set(data.cars.map((c) => c.brand))).length
    }
  });
});

// تواصل
router.get('/contact', (req, res) => {
  res.render('contact', {
    pageTitle: 'تواصل معانا',
    sent: req.query.sent === '1',
    topic: String(req.query.topic || ''),
    form: {}
  });
});

router.post('/contact', checkCsrf, (req, res) => {
  const name = String(req.body.name || '').trim();
  const phone = String(req.body.phone || '').trim();
  const email = String(req.body.email || '').trim();
  const topic = String(req.body.topic || 'استفسار عام').trim();
  const body = String(req.body.message || '').trim();

  if (name.length < 2 || phone.length < 7 || body.length < 5) {
    return res.status(400).render('contact', {
      pageTitle: 'تواصل معانا',
      sent: false,
      topic: topic,
      form: { name, phone, email, topic, message: body },
      error: 'اكتب اسمك ورقم تليفونك ورسالتك بشكل صحيح.'
    });
  }

  db.update((data) => {
    data.messages.unshift({
      id: db.nextId(data.messages),
      name: name,
      phone: phone,
      email: email,
      topic: topic,
      body: body,
      read: false,
      createdAt: new Date().toISOString()
    });
  });

  res.redirect('/contact?sent=1');
});

// سلة المشتريات (البيانات محفوظة في المتصفح)
router.get('/cart', (req, res) => {
  res.render('cart', { pageTitle: 'سلة الطلب' });
});

module.exports = router;
