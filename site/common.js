(function () {
  var d = document.documentElement, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  // theme
  var tb = document.getElementById('theme');
  function ti() { if (tb) tb.textContent = d.dataset.theme === 'dark' ? '☀️' : '🌙'; }
  ti();
  if (tb) tb.onclick = function () { d.dataset.theme = d.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('theme', d.dataset.theme); ti(); };
  // language
  window.lang = function () { return d.lang === 'nl' ? 'nl' : 'en'; };
  var so = document.getElementById('sort');
  if (so) $$('option', so).forEach(function (o) { o.dataset.both = o.textContent; });
  function apply() {
    var l = window.lang();
    $$('[data-i18n-attrs]').forEach(function (el) {
      var m = JSON.parse(el.getAttribute('data-i18n-attrs'))[l] || {};
      Object.keys(m).forEach(function (k) { el.setAttribute(k, m[k]); });
    });
    $$('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.lang === l); });
    if (so) $$('option', so).forEach(function (o) { var p = o.dataset.both.split(' / '); o.textContent = l === 'nl' ? (p[1] || p[0]) : p[0]; });
    document.dispatchEvent(new CustomEvent('langchange'));
  }
  window.setLang = function (l) { d.lang = l; localStorage.setItem('lang', l); apply(); };
  $$('[data-lang]').forEach(function (b) { b.onclick = function () { window.setLang(b.dataset.lang); }; });
  apply();
  // outbound click tracking (anonymous: only the app slug)
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-slug][target=_blank]');
    if (a && navigator.sendBeacon) navigator.sendBeacon('/api/click', JSON.stringify({ slug: a.dataset.slug }));
  });
  // share
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-share]');
    if (!b) return;
    var url = b.dataset.url, title = b.dataset.title;
    if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () {
      b.classList.add('done'); setTimeout(function () { b.classList.remove('done'); }, 2000);
    }, function () { window.prompt('Copy link', url); });
  });
})();
