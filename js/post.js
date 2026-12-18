/*
  Runs on every post page:
  - builds the table of contents (sidebar on wide screens, inline box on narrow screens)
  - highlights the section you are reading in the sidebar
  - fills category + tags from js/posts.json
  - adds previous / next post links (by date)
  - hides images that fail to load
*/
(function () {
  var base = document.body.getAttribute('data-base') || '';
  var body = document.querySelector('.post-body');

  // Broken images: hide instead of leaving a gap
  document.querySelectorAll('.post-body img').forEach(function (img) {
    img.addEventListener('error', function () { img.classList.add('broken-img'); });
  });

  // Code blocks: wrap each one and add a Copy button
  if (body) {
    body.querySelectorAll('pre').forEach(function (pre) {
      // one post has <code><pre> instead of <pre><code>; wrap the outer element in that case
      var block = pre.parentElement.tagName === 'CODE' ? pre.parentElement : pre;
      var wrap = document.createElement('div');
      wrap.className = 'code-block';
      block.parentNode.insertBefore(wrap, block);
      wrap.appendChild(block);

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy-btn';
      btn.textContent = 'Copy';
      btn.setAttribute('aria-label', 'Copy code to clipboard');
      wrap.appendChild(btn);

      btn.addEventListener('click', function () {
        var text = pre.innerText.replace(/\n$/, '');
        var done = function (ok) {
          btn.textContent = ok ? 'Copied' : 'Failed';
          btn.classList.add('done');
          setTimeout(function () { btn.textContent = 'Copy'; btn.classList.remove('done'); }, 1500);
        };
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
        } else {
          // fallback for http:// pages
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          var ok = false;
          try { ok = document.execCommand('copy'); } catch (e) {}
          document.body.removeChild(ta);
          done(ok);
        }
      });
    });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function slugify(s) {
    return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
  }

  // ---- Table of contents ----
  var heads = body ? Array.prototype.filter.call(body.querySelectorAll('h1, h2, h3'), function (h) {
    return !h.closest('nav'); // skip headings inside an in-post contents box
  }) : [];

  if (heads.length >= 2) {
    var top = Math.min.apply(null, heads.map(function (h) { return +h.tagName.charAt(1); }));
    var used = {};
    var html = '<ol>', open = false;
    heads.forEach(function (h) {
      if (!h.id) {
        var id = slugify(h.textContent), n = 2, base0 = id;
        while (used[id] || document.getElementById(id)) id = base0 + '-' + n++;
        h.id = id;
      }
      used[h.id] = true;
      var link = '<a href="#' + h.id + '" data-id="' + h.id + '">' + esc(h.textContent.trim()) + '</a>';
      if (+h.tagName.charAt(1) === top) {
        if (open) { html += '</ol></li>'; }
        html += '<li>' + link + '<ol>'; open = true;
      } else {
        if (!open) { html += '<li><ol>'; open = true; }
        html += '<li>' + link + '</li>';
      }
    });
    if (open) html += '</ol></li>';
    html = (html + '</ol>').replace(/<ol><\/ol>/g, '');

    // Sidebar (wide screens)
    var side = document.getElementById('side-toc');
    if (side) {
      side.insertAdjacentHTML('beforeend', html);
      side.hidden = false;
    }

    // Inline box (narrow screens), unless the post already has its own contents box
    var toc = document.getElementById('toc');
    if (toc && heads.length >= 3 && !body.querySelector('nav[aria-label="Article contents"]')) {
      toc.innerHTML = '<details' + (heads.length <= 10 ? ' open' : '') + '><summary class="toc-title">Contents (' +
        heads.length + ' sections)</summary>' + html + '</details>';
      toc.hidden = false;
    }

    // Highlight the current section in the sidebar
    if (side) {
      var sidebar = side.closest('.sidebar');
      var links = {};
      side.querySelectorAll('a[data-id]').forEach(function (a) { links[a.getAttribute('data-id')] = a; });
      var current = null, ticking = false;

      var spy = function () {
        ticking = false;
        var active = heads[0];
        for (var i = 0; i < heads.length; i++) {
          if (heads[i].getBoundingClientRect().top <= 120) active = heads[i]; else break;
        }
        // At the very bottom, short final sections can never reach the top: highlight the last one
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) active = heads[heads.length - 1];
        var a = links[active.id];
        if (a === current) return;
        if (current) current.classList.remove('current');
        a.classList.add('current');
        current = a;
        // keep the highlighted link visible inside the sidebar without moving the page
        if (sidebar && sidebar.scrollHeight > sidebar.clientHeight) {
          var aTop = a.offsetTop - sidebar.offsetTop, aBottom = aTop + a.offsetHeight;
          if (aTop < sidebar.scrollTop + 40) sidebar.scrollTop = aTop - 40;
          else if (aBottom > sidebar.scrollTop + sidebar.clientHeight - 40) sidebar.scrollTop = aBottom - sidebar.clientHeight + 40;
        }
      };
      // Throttled to one update per 50ms; checking ~100 headings is cheap
      window.addEventListener('scroll', function () {
        if (!ticking) { ticking = true; setTimeout(spy, 50); }
      }, { passive: true });
      spy();
    }
  }

  // ---- Metadata + prev/next from posts.json ----
  var file = decodeURIComponent(location.pathname.split('/').pop() || '');
  var slug = file.replace(/\.html$/, '');

  fetch(base + 'js/posts.json', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (posts) {
      var sorted = posts.slice().sort(function (a, b) { return a.date.localeCompare(b.date); });
      var i = -1;
      sorted.forEach(function (p, idx) { if (p.slug === slug) i = idx; });
      if (i === -1) return;
      var post = sorted[i];

      var catEl = document.getElementById('post-category');
      if (catEl && post.category) {
        catEl.innerHTML = '<span class="sep">/</span><a href="' + base + 'index.html?cat=' +
          encodeURIComponent(post.category) + '">' + esc(post.category) + '</a>';
      }

      var tagsEl = document.getElementById('post-tags');
      if (tagsEl && post.tags && post.tags.length) {
        tagsEl.innerHTML = post.tags.map(function (t) {
          return '<li><a href="' + base + 'index.html?tag=' + encodeURIComponent(t) + '">#' + esc(t) + '</a></li>';
        }).join('');
      }

      var nav = document.getElementById('post-nav');
      if (nav) {
        var prev = sorted[i - 1], next = sorted[i + 1], html = '';
        if (prev) html += '<a class="prev" href="' + encodeURIComponent(prev.slug) + '.html"><span class="l">&larr; Older</span><span class="t">' + esc(prev.title) + '</span></a>';
        if (next) html += '<a class="next" href="' + encodeURIComponent(next.slug) + '.html"><span class="l">Newer &rarr;</span><span class="t">' + esc(next.title) + '</span></a>';
        nav.innerHTML = html;
      }
    })
    .catch(function () { /* page still works without metadata */ });
})();
