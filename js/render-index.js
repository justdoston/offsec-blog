/*
  Homepage: post list + category sidebar, search and sort.
  State lives in the URL (?q=&cat=&tag=&date=&sort=) so any filtered view can be linked or bookmarked.
  tag and date have no sidebar controls but still work from links (e.g. tags on post pages).
  Sidebar order and each category's default sort come from js/categories.json (see README).
  date is "2026" (a year) or "2026-10" (a month).
*/
(function () {
  var list = document.getElementById('list');
  var search = document.getElementById('q');
  var sortSel = document.getElementById('sort');
  var countEl = document.getElementById('count');
  var sideCats = document.getElementById('side-cats');
  if (!list) return;

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var SORTS = ['newest', 'oldest', 'az', 'za'];
  var posts = [];
  var catList = [];          // category names in the order given by categories.json
  var catSort = {};          // category name -> its default sort
  var baseSort = 'newest';   // sort for "All posts" and for categories without their own

  var params = new URLSearchParams(location.search);
  var state = {
    q: params.get('q') || '',
    cat: params.get('cat') || '',
    tag: params.get('tag') || '',
    date: /^\d{4}(-\d{2})?$/.test(params.get('date') || '') ? params.get('date') : '',
    sort: SORTS.indexOf(params.get('sort')) !== -1 ? params.get('sort') : '' // filled in once categories.json loads
  };
  search.value = state.q;

  function defaultSort(cat) { return (cat && catSort[cat]) || baseSort; }
  function setSort(s) { state.sort = s; sortSel.value = s; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // Parse YYYY-MM-DD as plain numbers (new Date('YYYY-MM-DD') is UTC and can shift a day).
  function parts(d) {
    var p = String(d).split('-');
    return { y: +p[0], m: +p[1] - 1, d: +p[2] };
  }
  function category(p) { return p.category || 'Uncategorized'; }
  function countBy(arr, keyFn) {
    var c = {};
    arr.forEach(function (p) { [].concat(keyFn(p)).forEach(function (k) { c[k] = (c[k] || 0) + 1; }); });
    return c;
  }
  function dateLabel(v) {
    if (v.length === 4) return v;
    return MONTHS_LONG[+v.slice(5) - 1] + ' ' + v.slice(0, 4);
  }

  function syncUrl() {
    var u = new URLSearchParams();
    if (state.q) u.set('q', state.q);
    if (state.cat) u.set('cat', state.cat);
    if (state.tag) u.set('tag', state.tag);
    if (state.date) u.set('date', state.date);
    if (state.sort !== defaultSort(state.cat)) u.set('sort', state.sort); // only when it differs from the default
    var qs = u.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
  }

  // ---------- Sidebar ----------
  function item(filter, value, label, n, active, extraClass) {
    return '<button class="side-item' + (active ? ' active' : '') + (extraClass ? ' ' + extraClass : '') +
      '" data-filter="' + filter + '" data-value="' + esc(value) + '" aria-pressed="' + active + '">' +
      '<span>' + esc(label) + '</span><span class="n">' + n + '</span></button>';
  }

  function renderSidebar() {
    // Categories
    // Order: categories.json first (in its order, even with 0 posts), then any others alphabetically
    var cats = countBy(posts, category);
    var names = catList.slice();
    Object.keys(cats).sort().forEach(function (c) { if (names.indexOf(c) === -1) names.push(c); });
    var html = '<li>' + item('cat', '', 'All posts', posts.length, !state.cat) + '</li>';
    names.forEach(function (c) {
      html += '<li>' + item('cat', c, c, cats[c] || 0, state.cat === c) + '</li>';
    });
    sideCats.innerHTML = html;
  }

  // ---------- List ----------
  function matches(p) {
    if (state.cat && category(p) !== state.cat) return false;
    if (state.tag && (p.tags || []).indexOf(state.tag) === -1) return false;
    if (state.date && p.date.indexOf(state.date) !== 0) return false;
    if (!state.q) return true;
    var hay = [p.title, p.excerpt, category(p)].concat(p.tags || []).join(' ').toLowerCase();
    return state.q.toLowerCase().split(/\s+/).every(function (w) { return hay.indexOf(w) !== -1; });
  }

  function sorted(arr) {
    var a = arr.slice();
    if (state.sort === 'newest') a.sort(function (x, y) { return y.date.localeCompare(x.date); });
    if (state.sort === 'oldest') a.sort(function (x, y) { return x.date.localeCompare(y.date); });
    if (state.sort === 'az') a.sort(function (x, y) { return x.title.localeCompare(y.title, undefined, { sensitivity: 'base' }); });
    if (state.sort === 'za') a.sort(function (x, y) { return y.title.localeCompare(x.title, undefined, { sensitivity: 'base' }); });
    return a;
  }

  function alpha() { return state.sort === 'az' || state.sort === 'za'; }

  // Date sorts group by year; alphabetical sorts group by first letter.
  function groupKey(p) {
    if (alpha()) {
      var c = p.title.trim().charAt(0).toUpperCase();
      return /[A-Z]/.test(c) ? c : '#';
    }
    return String(parts(p.date).y);
  }

  function row(p) {
    var d = parts(p.date);
    var label = MONTHS[d.m] + ' ' + d.d + ', ' + d.y;
    return '<li class="card">' +
      '<div class="card-top">' +
        '<time datetime="' + esc(p.date) + '">' + label + '</time>' +
        '<button class="row-cat" data-filter="cat" data-value="' + esc(category(p)) + '" title="Show only ' + esc(category(p)) + '">' + esc(category(p)) + '</button>' +
      '</div>' +
      '<a class="card-title" href="posts/' + encodeURIComponent(p.slug) + '.html">' + esc(p.title) + '</a>' +
      (p.excerpt ? '<p class="card-excerpt">' + esc(p.excerpt) + '</p>' : '') +
      '</li>';
  }

  function renderList() {
    var visible = sorted(posts.filter(matches));
    var active = [];
    if (state.cat) active.push(state.cat);
    if (state.date) active.push(dateLabel(state.date));
    if (state.tag) active.push('#' + state.tag);
    if (state.q) active.push('“' + state.q + '”');

    countEl.innerHTML = active.length
      ? 'Showing ' + visible.length + ' of ' + posts.length + ' posts' +
        '<span class="active-filters">' + active.map(function (a) { return '<span>' + esc(a) + '</span>'; }).join('') + '</span>' +
        '<button type="button" id="clear">Clear filters</button>'
      : posts.length + ' posts';

    if (!visible.length) {
      list.innerHTML = '<div class="empty">No posts match.</div>';
      return;
    }

    var groups = [], byKey = {};
    visible.forEach(function (p) {
      var k = groupKey(p);
      if (!byKey[k]) { byKey[k] = []; groups.push(k); }
      byKey[k].push(p);
    });

    list.innerHTML = groups.map(function (k) {
      return '<section class="group"><h2 class="group-title">' + esc(k) +
        '<span class="n">' + byKey[k].length + (byKey[k].length === 1 ? ' post' : ' posts') + '</span></h2>' +
        '<ul class="post-list">' + byKey[k].map(row).join('') + '</ul></section>';
    }).join('');
  }

  function update() { renderSidebar(); renderList(); syncUrl(); }

  // ---------- Events ----------
  search.addEventListener('input', function () { state.q = search.value.trim(); renderList(); syncUrl(); });
  sortSel.addEventListener('change', function () { state.sort = sortSel.value; renderList(); syncUrl(); });

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-filter]');
    if (t) {
      var f = t.getAttribute('data-filter'), v = t.getAttribute('data-value');
      // Clicking the active filter again turns it off
      state[f] = state[f] === v ? '' : v;
      if (f === 'cat') setSort(defaultSort(state.cat)); // each category opens with its own default sort
      update();
      if (window.innerWidth <= 960) list.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (e.target.id === 'clear') {
      state.q = state.cat = state.tag = state.date = '';
      search.value = '';
      setSort(defaultSort(''));
      update();
    }
  });

  // Press "/" anywhere to jump to search, Esc to clear it.
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== search) { e.preventDefault(); search.focus(); }
    else if (e.key === 'Escape' && document.activeElement === search && search.value) {
      search.value = ''; state.q = ''; renderList(); syncUrl();
    }
  });

  // categories.json is optional: if it is missing or broken, the site still works with defaults
  var loadCats = fetch('js/categories.json', { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : {}; })
    .catch(function () { return {}; })
    .then(function (cfg) {
      if (SORTS.indexOf(cfg.defaultSort) !== -1) baseSort = cfg.defaultSort;
      (cfg.categories || []).forEach(function (c) {
        if (!c || !c.name) return;
        catList.push(c.name);
        if (SORTS.indexOf(c.sort) !== -1) catSort[c.name] = c.sort;
      });
    });

  Promise.all([fetch('js/posts.json', { cache: 'no-store' }).then(function (r) { return r.json(); }), loadCats])
    .then(function (res) {
      posts = res[0];
      setSort(state.sort || defaultSort(state.cat));
      update();
    })
    .catch(function () {
      list.innerHTML = '<div class="empty">Could not load posts. If you opened the file directly, run <code>python3 -m http.server</code>.</div>';
    });
})();
