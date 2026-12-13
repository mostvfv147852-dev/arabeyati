(function () {
  'use strict';

  var header = document.getElementById('siteHeader');
  var menuBtn = document.getElementById('menuToggle');
  var mobileNav = document.getElementById('mobileNav');
  var searchToggle = document.getElementById('searchToggle');
  var searchPanel = document.getElementById('searchPanel');
  var searchClose = document.getElementById('searchClose');
  var searchInput = document.getElementById('searchInput');
  var searchResults = document.getElementById('searchResults');

  // ظل الهيدر عند التمرير
  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 20);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // قائمة الموبايل
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', function () {
      var open = mobileNav.hasAttribute('hidden');
      if (open) mobileNav.removeAttribute('hidden');
      else mobileNav.setAttribute('hidden', '');
      menuBtn.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    });
    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mobileNav.setAttribute('hidden', '');
        menuBtn.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  // لوحة البحث
  function openSearch() {
    if (!searchPanel) return;
    searchPanel.removeAttribute('hidden');
    if (searchInput) searchInput.focus();
  }
  function closeSearch() {
    if (!searchPanel) return;
    searchPanel.setAttribute('hidden', '');
  }
  if (searchToggle) searchToggle.addEventListener('click', openSearch);
  if (searchClose) searchClose.addEventListener('click', closeSearch);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeSearch();
      if (mobileNav && !mobileNav.hasAttribute('hidden')) {
        mobileNav.setAttribute('hidden', '');
        if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
    }
  });

  // بحث سريع في القطع
  if (searchInput && searchResults) {
    var timer = null;
    searchInput.addEventListener('input', function () {
      var q = searchInput.value.trim();
      clearTimeout(timer);
      if (q.length < 2) {
        searchResults.innerHTML = '';
        return;
      }
      timer = setTimeout(function () {
        fetch('/api/parts/search?q=' + encodeURIComponent(q))
          .then(function (r) { return r.json(); })
          .then(function (data) {
            if (!data.ok || !data.results.length) {
              searchResults.innerHTML = '<p style="color:#6b7a90;font-size:13px;padding:8px 4px">مفيش قطع مطابقة. جرّب كلمة تانية.</p>';
              return;
            }
            searchResults.innerHTML = data.results.map(function (p) {
              return '<a href="/parts/' + p.id + '"><img src="' + p.image + '" alt=""><div><strong>' +
                escapeHtml(p.name) + '</strong><br><small style="color:#6b7a90">' + escapeHtml(p.category) +
                '</small></div><small>' + Number(p.price).toLocaleString('en-US') + ' ج.م</small></a>';
            }).join('');
          })
          .catch(function () { searchResults.innerHTML = ''; });
      }, 260);
    });
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // ظهور تدريجي
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  // عدادات الهيرو
  var counters = document.querySelectorAll('[data-count]');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (counters.length && reduceMotion) {
    counters.forEach(function (el) { el.textContent = Number(el.getAttribute('data-count')).toLocaleString('en-US'); });
  } else if (counters.length) {
    var animate = function (el) {
      var target = Number(el.getAttribute('data-count')) || 0;
      var start = null;
      var step = function (ts) {
        if (!start) start = ts;
        var progress = Math.min((ts - start) / 1200, 1);
        el.textContent = Math.round(target * progress).toLocaleString('en-US');
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if ('IntersectionObserver' in window) {
      var cio = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animate(entry.target);
            cio.unobserve(entry.target);
          }
        });
      }, { threshold: 0.5 });
      counters.forEach(function (el) { cio.observe(el); });
    } else {
      counters.forEach(function (el) { el.textContent = el.getAttribute('data-count'); });
    }
  }

  // معرض صور العربية
  var galleryMain = document.getElementById('galleryMain');
  if (galleryMain) {
    document.querySelectorAll('.gallery__thumb').forEach(function (thumb) {
      thumb.addEventListener('click', function () {
        var src = thumb.getAttribute('data-src');
        if (!src) return;
        galleryMain.src = src;
        document.querySelectorAll('.gallery__thumb').forEach(function (t) { t.classList.remove('is-active'); });
        thumb.classList.add('is-active');
      });
    });
  }

  // تأكيد قبل الحذف
  document.querySelectorAll('form[data-confirm]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      if (!window.confirm(form.getAttribute('data-confirm'))) e.preventDefault();
    });
  });
  // صوت فيديو الدخول: بنحاول نشغّله على طول، ولو المتصفح منعه بنعرض زرار الصوت
  (function () {
    var v = document.getElementById('heroVideo');
    var btn = document.getElementById('heroSound');
    if (!v || !btn) return;
    var icon = btn.querySelector('.hero__sound-icon');
    var label = btn.querySelector('.hero__sound-text');
    var userToggled = false;

    function paint(on) {
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (icon) icon.textContent = on ? '🔊' : '🔇';
      if (label) label.textContent = on ? 'الصوت شغال' : 'شغّل الصوت';
    }
    function fallbackMuted() {
      v.muted = true;
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
      paint(false);
    }
    function withSound() {
      v.muted = false;
      v.volume = 1;
      var p = v.play();
      if (p && p.then) {
        p.then(function () { paint(!v.muted); }).catch(function () { fallbackMuted(); });
      } else {
        paint(!v.muted);
      }
    }

    // محاولة أولى بالصوت
    withSound();

    btn.addEventListener('click', function () {
      userToggled = true;
      if (v.muted) { withSound(); } else { v.muted = true; paint(false); }
    });

    // أول تفاعل من الزائر (لمسة، كليك، سكرول) يشغّل الصوت لو المتصفح كان مانعه
    function onFirstGesture(e) {
      if (e && e.target && e.target.closest && e.target.closest('#heroSound')) return;
      if (!v.muted) { cleanup(); return; }
      withSound();
      cleanup();
    }
    function cleanup() {
      ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(function (ev) {
        window.removeEventListener(ev, onFirstGesture);
      });
    }
    ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(function (ev) {
      window.addEventListener(ev, onFirstGesture, { passive: true });
    });
    v.addEventListener('volumechange', function () { if (!userToggled) paint(!v.muted); });
  })();

})();
