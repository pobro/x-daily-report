window.REPORT_DATA = null;
(function () {
  var meta = document.getElementById('reportMeta');
  fetch('report.json?v=20261220-3')
    .then(function (r) {
      if (!r.ok) throw new Error('report.json ' + r.status);
      return r.json();
    })
    .then(function (d) {
      window.REPORT_DATA = d;
      var s = document.createElement('script');
      s.src = 'app.js?v=20261220-3';
      s.onerror = function () {
        if (meta) meta.textContent = 'app.js 載入失敗';
      };
      document.body.appendChild(s);
    })
    .catch(function (e) {
      console.error(e);
      if (meta) meta.textContent = '資料載入失敗';
      var box = document.getElementById('errorBox');
      if (box) {
        box.style.display = 'block';
        box.textContent = '⚠️ 無法載入 report.json，請強制重新整理。';
      }
    });
})();
