const express = require('express');
const db = require('../db');
const { checkCsrf } = require('../auth');

const router = express.Router();

// إنشاء طلب من السلة
router.post('/orders', checkCsrf, (req, res) => {
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  const name = String(req.body.name || '').trim();
  const phone = String(req.body.phone || '').trim();
  const note = String(req.body.note || '').trim();

  if (!items.length) return res.status(400).json({ ok: false, error: 'السلة فاضية.' });
  if (name.length < 2) return res.status(400).json({ ok: false, error: 'اكتب اسمك.' });
  if (phone.replace(/\D/g, '').length < 7) return res.status(400).json({ ok: false, error: 'اكتب رقم تليفون صحيح.' });

  const data = db.get();
  const lines = [];
  let total = 0;

  for (const raw of items.slice(0, 30)) {
    const part = data.parts.find((p) => String(p.id) === String(raw.id));
    if (!part) continue;
    const qty = Math.min(Math.max(1, Number(raw.qty) || 1), 20);
    const lineTotal = part.price * qty;
    total += lineTotal;
    lines.push({ partId: part.id, name: part.name, brand: part.brand, price: part.price, qty: qty, total: lineTotal });
  }

  if (!lines.length) return res.status(400).json({ ok: false, error: 'القطع اللي في السلة مش موجودة.' });

  let created = null;
  db.update((store) => {
    const id = db.nextId(store.orders);
    created = {
      id: id,
      number: 'ARB-' + String(100000 + id),
      customer: { name: name, phone: phone },
      note: note,
      items: lines,
      total: total,
      status: 'new',
      createdAt: new Date().toISOString()
    };
    store.orders.unshift(created);
  });

  res.json({ ok: true, order: { number: created.number, total: created.total, items: created.items.length } });
});

// بحث سريع في القطع (يستخدمه البحث في الهيدر)
router.get('/parts/search', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  if (q.length < 2) return res.json({ ok: true, results: [] });
  const data = db.get();
  const results = data.parts
    .filter((p) => (p.name + ' ' + p.brand + ' ' + p.categoryName).toLowerCase().includes(q))
    .slice(0, 6)
    .map((p) => ({ id: p.id, name: p.name, price: p.price, image: p.image, category: p.categoryName }));
  res.json({ ok: true, results: results });
});

module.exports = router;
