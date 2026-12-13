const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function money(value) {
  const n = Number(value) || 0;
  return n.toLocaleString('en-US') + ' ج.م';
}

function shortMoney(value) {
  const n = Number(value) || 0;
  if (n >= 1000000) {
    const m = n / 1000000;
    return (m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)) + ' مليون';
  }
  if (n >= 1000) return Math.round(n / 1000) + ' ألف';
  return String(n);
}

function formatDate(value) {
  const d = value ? new Date(value) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  return d.getDate() + ' ' + AR_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
}

function formatDateTime(value) {
  const d = value ? new Date(value) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return formatDate(d) + ' - ' + hh + ':' + mm;
}

function slugify(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[^\u0621-\u064Aa-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 70) || 'item';
}

function whatsappLink(phone, text) {
  const digits = String(phone || '').replace(/[^\d]/g, '');
  const base = 'https://wa.me/' + digits;
  return text ? base + '?text=' + encodeURIComponent(text) : base;
}

function trim(text, max) {
  const s = String(text || '');
  return s.length > max ? s.slice(0, max - 1).trim() + '…' : s;
}

function toArray(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (value === undefined || value === null) return [];
  return String(value)
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function paginate(items, page, perPage) {
  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(Math.max(1, Number(page) || 1), pages);
  const start = (current - 1) * perPage;
  return {
    items: items.slice(start, start + perPage),
    page: current,
    pages,
    total,
    from: total === 0 ? 0 : start + 1,
    to: Math.min(start + perPage, total)
  };
}


const FUEL = { petrol: 'بنزين', diesel: 'ديزل', hybrid: 'هايبرد', electric: 'كهرباء' };
const TRANSMISSION = { automatic: 'أوتوماتيك', manual: 'مانيوال' };
const CONDITION = { new: 'زيرو', used: 'مستعمل' };

function fuelName(value) { return FUEL[value] || 'بنزين'; }
function transmissionName(value) { return TRANSMISSION[value] || 'أوتوماتيك'; }
function conditionName(value) { return CONDITION[value] || 'مستعمل'; }

module.exports = { fuelName, transmissionName, conditionName, money, shortMoney, formatDate, formatDateTime, slugify, whatsappLink, trim, toArray, paginate };
