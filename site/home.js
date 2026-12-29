(function () {
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var grid = $('#g'), cards = $$('.card'), q = $('#q'), sortSel = $('#sort'), count = $('#count'), empty = $('#empty'), active = $('#active');
  var DEF = { q: '', scope: '', cat: '', tag: '', sort: 'newest' }, st = Object.assign({}, DEF);
  var params = new URLSearchParams(location.search);
  Object.keys(st).forEach(function (k) { if (params.has(k)) st[k] = params.get(k); });
  q.value = st.q; sortSel.value = st.sort;

  function match(c) {
    return (!st.scope || c.dataset.scope === st.scope) && (!st.cat || c.dataset.cat === st.cat) &&
      (!st.tag || c.dataset.tags.indexOf('|' + st.tag + '|') > -1) && c.dataset.q.indexOf(st.q.toLowerCase()) > -1;
  }
  function render(push) {
    var shown = 0;
    cards.forEach(function (c) { var m = match(c); c.hidden = !m; if (m) shown++; });
    var order = cards.slice().sort(st.sort === 'az'
      ? function (a, b) { return a.dataset.name.localeCompare(b.dataset.name); }
      : function (a, b) { return Date.parse(b.dataset.added) - Date.parse(a.dataset.added) || a.dataset.name.localeCompare(b.dataset.name); });
    order.forEach(function (c) { grid.appendChild(c); });
    $$('[data-fk]').forEach(function (b) { b.setAttribute('aria-pressed', String(st[b.dataset.fk] === b.dataset.fv && (b.dataset.fv !== '' || st[b.dataset.fk] === ''))); });
    var L = window.lang(), U = window.UI[L];
    count.textContent = U.count.replace('{n}', shown);
    empty.hidden = shown > 0;
    active.innerHTML = '';
    if (st.tag) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.textContent = '#' + st.tag + ' ×';
      b.onclick = function () { st.tag = ''; render(true); }; active.appendChild(b);
    }
    var p = new URLSearchParams();
    Object.keys(st).forEach(function (k) { if (st[k] !== DEF[k]) p.set(k, st[k]); });
    var url = location.pathname + (p.toString() ? '?' + p : '') + location.hash;
    if (push) history.replaceState(null, '', url);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-fk]');
    if (!b || !grid.parentNode.contains(b)) return;
    var k = b.dataset.fk, v = b.dataset.fv;
    st[k] = (st[k] === v && v !== '') ? '' : v;
    render(true);
    if (b.closest('.card')) window.scrollTo({ top: $('.controls').offsetTop - 70, behavior: 'smooth' });
  });
  q.addEventListener('input', function () { st.q = q.value; render(true); });
  sortSel.addEventListener('change', function () { st.sort = sortSel.value; render(true); });
  $('#reset').onclick = function () { st = Object.assign({}, DEF); q.value = ''; sortSel.value = 'newest'; render(true); };
  document.addEventListener('langchange', function () { render(false); });

  // flip cards
  function flip(card, on) {
    var front = card.querySelector('.front'), back = card.querySelector('.back'), more = card.querySelector('.more');
    card.classList.toggle('flipped', on);
    back.inert = !on; back.setAttribute('aria-hidden', String(!on));
    front.inert = on; front.setAttribute('aria-hidden', String(on));
    more.setAttribute('aria-expanded', String(on));
    (on ? card.querySelector('.back-btn') : more).focus({ preventScroll: true });
  }
  grid.addEventListener('click', function (e) {
    var more = e.target.closest('.more'), back = e.target.closest('.back-btn');
    if (more) { e.preventDefault(); flip(more.closest('.card'), true); }
    if (back) flip(back.closest('.card'), false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') $$('.card.flipped').forEach(function (c) { flip(c, false); });
  });
  // deep link /#slug
  if (location.hash.length > 1) {
    var t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (t && t.classList.contains('card')) { t.classList.add('target'); t.scrollIntoView({ block: 'center' }); }
  }
  render(false);
})();
