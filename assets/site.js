// Paper & Pantry Co. — small client script: menu drawer, filters/sort, gallery, search.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var BASE = window.SITE_BASE || '/';

  // ── mobile drawer ──
  var drawer = $('#drawer');
  function openDrawer() { drawer.hidden = false; document.body.style.overflow = 'hidden'; }
  function closeDrawer() { drawer.hidden = true; document.body.style.overflow = ''; }
  $$('[data-open-drawer]').forEach(function (b) { b.addEventListener('click', openDrawer); });
  $$('[data-close-drawer]').forEach(function (b) { b.addEventListener('click', closeDrawer); });
  if (drawer) drawer.addEventListener('click', function (e) { if (e.target === drawer) closeDrawer(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (drawer && !drawer.hidden) closeDrawer();
      var f = $('.filters.open'); if (f) f.classList.remove('open');
      $$('.nav-item.open').forEach(function (n) { n.classList.remove('open'); });
    }
  });
  // mega menu: close on Escape / let touch devices open with a tap
  $$('.nav-item').forEach(function (item) {
    var link = $('.nav-link', item);
    if (!$('.mega', item)) return;
    link.addEventListener('click', function (e) {
      if (window.matchMedia('(hover: none)').matches && !item.classList.contains('open')) {
        e.preventDefault();
        $$('.nav-item.open').forEach(function (n) { n.classList.remove('open'); });
        item.classList.add('open');
      }
    });
  });

  // ── category grids: filter, sort, show more ──
  var page = $('[data-grid-page]');
  if (page) {
    var grid = $('[data-grid]', page);
    var cards = $$('.card', grid);
    var sortSel = $('[data-sort]', page);
    var countEl = $('[data-count]', page);
    var emptyEl = $('[data-empty]', page);
    var moreBtn = $('[data-more]', page);
    var filters = $('#filters');
    var PAGE = 36, shown = PAGE;
    var original = cards.slice();

    function readState() {
      var state = {};
      $$('.facet[data-facet]', page).forEach(function (fs) {
        var vals = $$('input:checked', fs).map(function (i) { return i.value; });
        if (vals.length) state[fs.getAttribute('data-facet')] = vals;
      });
      var pers = $('[data-pers-filter]', page);
      return { facets: state, pers: pers && pers.checked };
    }
    function apply(resetPaging) {
      if (resetPaging) shown = PAGE;
      var st = readState();
      var list = original.slice();
      var s = sortSel.value;
      var num = function (el, k) { return parseFloat(el.getAttribute('data-' + k)) || 0; };
      if (s === 'new') list.sort(function (a, b) { return num(b, 'new') - num(a, 'new'); });
      else if (s === 'price-asc') list.sort(function (a, b) { return num(a, 'price') - num(b, 'price'); });
      else if (s === 'price-desc') list.sort(function (a, b) { return num(b, 'price') - num(a, 'price'); });
      var matching = list.filter(function (el) {
        if (st.pers && el.getAttribute('data-pers') !== '1') return false;
        for (var k in st.facets) {
          var have = (el.getAttribute('data-f-' + k) || '').split('|');
          if (!st.facets[k].some(function (v) { return have.indexOf(v) > -1; })) return false;
        }
        return true;
      });
      list.forEach(function (el) { grid.appendChild(el); el.hidden = true; });
      matching.forEach(function (el, i) { el.hidden = i >= shown; });
      countEl.textContent = matching.length;
      emptyEl.hidden = matching.length > 0;
      moreBtn.hidden = matching.length <= shown;
      try {
        var q = new URLSearchParams();
        if (s !== 'featured') q.set('sort', s);
        for (var k in st.facets) q.set(k, st.facets[k].join(','));
        if (st.pers) q.set('personalized', '1');
        var qs = q.toString();
        history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
      } catch (e) {}
    }
    // restore from URL
    try {
      var params = new URLSearchParams(location.search);
      if (params.get('sort')) sortSel.value = params.get('sort');
      $$('.facet[data-facet]', page).forEach(function (fs) {
        var v = params.get(fs.getAttribute('data-facet'));
        if (v) v.split(',').forEach(function (x) { $$('input', fs).forEach(function (i) { if (i.value === x) i.checked = true; }); });
      });
      if (params.get('personalized') && $('[data-pers-filter]', page)) $('[data-pers-filter]', page).checked = true;
    } catch (e) {}
    sortSel.addEventListener('change', function () { apply(true); });
    $$('.facet input', page).forEach(function (i) { i.addEventListener('change', function () { apply(true); }); });
    $$('[data-clear-filters]', page).forEach(function (b) {
      b.addEventListener('click', function () { $$('.facet input', page).forEach(function (i) { i.checked = false; }); apply(true); });
    });
    moreBtn.addEventListener('click', function () { shown += PAGE; apply(false); });
    $$('[data-open-filters]', page).forEach(function (b) { b.addEventListener('click', function () { filters.classList.add('open'); }); });
    $$('[data-close-filters]', page).forEach(function (b) { b.addEventListener('click', function () { filters.classList.remove('open'); }); });
    apply(false);
  }

  // ── product gallery ──
  var gal = $('[data-gallery]');
  if (gal) {
    var main = $('.gallery-main', gal);
    var thumbs = $$('.thumb', gal);
    thumbs.forEach(function (t) {
      t.addEventListener('click', function () {
        var i = +t.getAttribute('data-slide');
        main.scrollTo({ left: main.clientWidth * i, behavior: 'smooth' });
      });
    });
    var tick;
    main.addEventListener('scroll', function () {
      clearTimeout(tick);
      tick = setTimeout(function () {
        var i = Math.round(main.scrollLeft / main.clientWidth);
        thumbs.forEach(function (t, j) { t.classList.toggle('active', i === j); });
        var a = thumbs[i]; if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }, 60);
    });
  }

  // ── search ──
  var form = $('[data-search-form]');
  if (form) {
    var input = form.querySelector('input');
    var out = $('[data-search-results]');
    var status = $('[data-search-status]');
    var index = null;
    var esc = function (s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    function run() {
      var q = input.value.trim().toLowerCase();
      if (!q) { out.innerHTML = ''; status.textContent = ''; return; }
      var words = q.split(/\s+/).map(function (w) { return w.replace(/s$/, ''); });
      var hits = index.map(function (it) {
        var title = (it.t + ' ' + it.s).toLowerCase();
        var score = 0;
        for (var i = 0; i < words.length; i++) {
          if (it.k.indexOf(words[i]) < 0 && title.indexOf(words[i]) < 0) return null;
          score += title.indexOf(words[i]) > -1 ? 3 : 1;
        }
        return { it: it, score: score + Math.min(it.f, 200) / 400 };
      }).filter(Boolean).sort(function (a, b) { return b.score - a.score; }).slice(0, 120);
      status.textContent = hits.length ? hits.length + (hits.length === 120 ? '+' : '') + ' results for “' + input.value.trim() + '”' : 'No results for “' + input.value.trim() + '”. Try a simpler word, like “card” or “label”.';
      out.innerHTML = hits.map(function (h) {
        var it = h.it;
        return '<article class="card"><a class="card-link" href="' + BASE + it.u + '"><div class="card-img"><img src="' + esc(it.i) + '" alt="' + esc(it.t) + '" loading="lazy">' +
          (it.n ? '<span class="badge">Personalized</span>' : '') + '</div><h3 class="card-title">' + esc(it.t) + '</h3>' +
          (it.s ? '<p class="card-sub">' + esc(it.s) + '</p>' : '') + '<p class="card-price">' + esc(it.p) + '</p></a></article>';
      }).join('');
    }
    var params = new URLSearchParams(location.search);
    input.value = params.get('q') || '';
    fetch(BASE + 'search-index.json').then(function (r) { return r.json(); }).then(function (d) { index = d; run(); });
    var t;
    input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { if (index) { run(); history.replaceState(null, '', '?q=' + encodeURIComponent(input.value)); } }, 150); });
    form.addEventListener('submit', function (e) { e.preventDefault(); if (index) run(); });
  }

  // ── carousels (home page): arrows scroll one view at a time and hide at either end (Dec 1 2026) ──
  $$('[data-carousel]').forEach(function (c) {
    var sc = $('.scroller', c), prev = $('.car-btn.prev', c), next = $('.car-btn.next', c);
    if (!sc || !prev || !next) return;
    function upd() { prev.disabled = sc.scrollLeft < 8; next.disabled = sc.scrollLeft + sc.clientWidth >= sc.scrollWidth - 8; }
    [prev, next].forEach(function (b) { b.addEventListener('click', function () { sc.scrollBy({ left: Number(b.getAttribute('data-car')) * sc.clientWidth * 0.9, behavior: 'smooth' }); }); });
    sc.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();
  });
})();
