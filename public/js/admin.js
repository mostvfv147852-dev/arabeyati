(function () {
  'use strict';
  // معاينة الصور المرفوعة قبل الحفظ
  document.querySelectorAll('input[type="file"]').forEach(function (input) {
    input.addEventListener('change', function () {
      var wrap = input.closest('fieldset');
      if (!wrap) return;
      var preview = wrap.querySelector('.thumb-row');
      if (!preview) {
        preview = document.createElement('div');
        preview.className = 'thumb-row';
        wrap.appendChild(preview);
      }
      preview.innerHTML = '';
      Array.prototype.slice.call(input.files).forEach(function (file) {
        if (!file.type.startsWith('image/')) return;
        var img = document.createElement('img');
        img.src = URL.createObjectURL(file);
        img.alt = file.name;
        preview.appendChild(img);
      });
    });
  });

  // تأكيد الحذف
  document.querySelectorAll('form[data-confirm]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      if (!window.confirm(form.getAttribute('data-confirm'))) e.preventDefault();
    });
  });
})();
