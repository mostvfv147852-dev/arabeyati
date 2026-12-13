(function () {
  'use strict';

  var KEY = 'arabeyati.cart.v1';

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      var items = raw ? JSON.parse(raw) : [];
      return Array.isArray(items) ? items : [];
    } catch (err) {
      return [];
    }
  }

  function write(items) {
    localStorage.setItem(KEY, JSON.stringify(items));
    paintCount();
    document.dispatchEvent(new CustomEvent('cart:change'));
  }

  function paintCount() {
    var items = read();
    var total = items.reduce(function (sum, it) { return sum + (Number(it.qty) || 0); }, 0);
    document.querySelectorAll('[data-cart-count]').forEach(function (el) {
      el.textContent = String(total);
      if (total > 0) el.removeAttribute('hidden');
      else el.setAttribute('hidden', '');
    });
  }

  function add(item) {
    var items = read();
    var found = items.find(function (it) { return String(it.id) === String(item.id); });
    if (found) found.qty = Math.min(Number(found.qty) + 1, 20);
    else items.push({ id: item.id, name: item.name, price: Number(item.price), image: item.image, brand: item.brand, qty: 1 });
    write(items);
  }

  function money(n) {
    return Number(n).toLocaleString('en-US') + ' ج.م';
  }

  function toast(message) {
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('in'); });
    setTimeout(function () {
      el.classList.remove('in');
      setTimeout(function () { el.remove(); }, 300);
    }, 2200);
  }

  // أزرار الإضافة
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.add-to-cart');
    if (!btn) return;
    e.preventDefault();
    add({
      id: btn.getAttribute('data-id'),
      name: btn.getAttribute('data-name'),
      price: btn.getAttribute('data-price'),
      image: btn.getAttribute('data-image'),
      brand: btn.getAttribute('data-brand')
    });
    toast('اتضافت للسلة');
  });

  // صفحة السلة
  var wrap = document.getElementById('cartWrap');
  if (wrap) {
    var emptyEl = document.getElementById('cartEmpty');
    var listEl = document.getElementById('cartItems');
    var totalEl = document.getElementById('cartTotal');
    var countEl = document.getElementById('cartCountLabel');
    var form = document.getElementById('orderForm');
    var doneEl = document.getElementById('orderDone');
    var waLink = document.getElementById('waOrder');

    var render = function () {
      var items = read();
      if (!items.length) {
        if (emptyEl) emptyEl.removeAttribute('hidden');
        wrap.setAttribute('hidden', '');
        if (doneEl) doneEl.setAttribute('hidden', '');
        return;
      }
      if (emptyEl) emptyEl.setAttribute('hidden', '');
      wrap.removeAttribute('hidden');

      listEl.innerHTML = items.map(function (it) {
        return '' +
          '<div class="cart-item" data-id="' + it.id + '">' +
            '<img src="' + it.image + '" alt="">' +
            '<div><h3>' + it.name + '</h3><small>' + (it.brand || '') + ' • ' + money(it.price) + '</small></div>' +
            '<div class="cart-item__controls">' +
              '<div class="qty">' +
                '<button type="button" data-act="dec">−</button>' +
                '<span>' + it.qty + '</span>' +
                '<button type="button" data-act="inc">+</button>' +
              '</div>' +
              '<strong class="cart-item__price">' + money(it.price * it.qty) + '</strong>' +
              '<button type="button" class="icon-btn" data-act="del" aria-label="حذف">✕</button>' +
            '</div>' +
          '</div>';
      }).join('');

      var total = items.reduce(function (sum, it) { return sum + it.price * it.qty; }, 0);
      var count = items.reduce(function (sum, it) { return sum + it.qty; }, 0);
      if (totalEl) totalEl.textContent = money(total);
      if (countEl) countEl.textContent = String(count);

      if (waLink) {
        var text = 'السلام عليكم، عايز أطلب:\n' + items.map(function (it) {
          return '• ' + it.name + ' × ' + it.qty + ' = ' + money(it.price * it.qty);
        }).join('\n') + '\nالإجمالي: ' + money(total);
        var phone = document.body.getAttribute('data-whatsapp') || '';
        waLink.href = 'https://wa.me/' + phone.replace(/\D/g, '') + '?text=' + encodeURIComponent(text);
      }
    };

    listEl.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      var row = btn.closest('.cart-item');
      var id = row.getAttribute('data-id');
      var items = read();
      var item = items.find(function (it) { return String(it.id) === String(id); });
      if (!item) return;
      var act = btn.getAttribute('data-act');
      if (act === 'inc') item.qty = Math.min(item.qty + 1, 20);
      if (act === 'dec') item.qty = Math.max(item.qty - 1, 1);
      if (act === 'del') items = items.filter(function (it) { return String(it.id) !== String(id); });
      write(items);
      render();
    });

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var items = read();
        if (!items.length) return;
        var btn = document.getElementById('orderBtn');
        var name = form.querySelector('#o-name').value.trim();
        var phone = form.querySelector('#o-phone').value.trim();
        var note = form.querySelector('#o-note').value.trim();
        if (!name || phone.replace(/\D/g, '').length < 7) {
          toast('اكتب اسمك ورقم تليفونك');
          return;
        }
        btn.disabled = true;
        btn.textContent = 'بيتبعت...';
        var token = document.querySelector('meta[name="csrf-token"]');
        fetch('/api/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-csrf-token': token ? token.getAttribute('content') : ''
          },
          body: JSON.stringify({
            items: items.map(function (it) { return { id: it.id, qty: it.qty }; }),
            name: name,
            phone: phone,
            note: note
          })
        })
          .then(function (r) { return r.json(); })
          .then(function (data) {
            if (!data.ok) throw new Error(data.error || 'حصلت مشكلة');
            write([]);
            wrap.setAttribute('hidden', '');
            if (emptyEl) emptyEl.setAttribute('hidden', '');
            if (doneEl) {
              doneEl.removeAttribute('hidden');
              var num = document.getElementById('orderNumber');
              if (num) num.textContent = data.order.number;
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
          })
          .catch(function (err) {
            toast(err.message || 'مش قادرين نبعت الطلب');
          })
          .finally(function () {
            btn.disabled = false;
            btn.textContent = 'ابعت الطلب';
          });
      });
    }

    render();
    document.addEventListener('cart:change', render);
  }

  paintCount();
})();
