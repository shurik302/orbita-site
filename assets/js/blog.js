/* ============================================================
   ORBITA — blog page: search, tag filter, pagination.
   ============================================================ */
(function () {
  'use strict';

  var listEl = document.getElementById('posts-list');
  var chipsEl = document.getElementById('tag-chips');
  var searchEl = document.getElementById('post-search');
  var pagerEl = document.getElementById('pagination');
  var countEl = document.getElementById('posts-count');
  var emptyEl = document.getElementById('posts-empty');
  if (!listEl || !window.DATA) return;

  var PER_PAGE = 4;
  var state = { q: '', tag: 'all', page: 1 };

  function formatDate(iso) {
    var d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function plural(n, forms) {
    var mod10 = n % 10;
    var mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return forms[0];
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1];
    return forms[2];
  }

  function filtered() {
    return window.DATA.posts.filter(function (post) {
      if (state.tag !== 'all' && post.tags.indexOf(state.tag) === -1) return false;
      if (state.q) {
        var q = state.q.toLowerCase();
        var haystack = (post.title + ' ' + post.excerpt + ' ' + post.tags.join(' ')).toLowerCase();
        if (haystack.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function renderChips() {
    chipsEl.innerHTML = '';
    var tags = [{ id: 'all', label: 'Все темы' }];
    var seen = {};
    window.DATA.posts.forEach(function (p) {
      p.tags.forEach(function (t) {
        if (!seen[t]) {
          seen[t] = true;
          tags.push({ id: t, label: window.DATA.tagLabels[t] || t });
        }
      });
    });
    tags.forEach(function (tag) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip' + (state.tag === tag.id ? ' active' : '');
      chip.textContent = tag.label;
      chip.addEventListener('click', function () {
        state.tag = tag.id;
        state.page = 1;
        render();
      });
      chipsEl.appendChild(chip);
    });
  }

  function renderPosts(items) {
    listEl.innerHTML = '';
    var start = (state.page - 1) * PER_PAGE;
    var pageItems = items.slice(start, start + PER_PAGE);

    pageItems.forEach(function (post, i) {
      var a = document.createElement('a');
      a.href = 'article.html?id=' + encodeURIComponent(post.id);
      a.className =
        'group block rounded-2xl border border-line bg-surface/70 overflow-hidden hover:border-primary/50 hover:shadow-glow transition-all duration-300 reveal';
      a.setAttribute('data-delay', String(i * 80));
      a.innerHTML =
        '<div class="flex flex-col sm:flex-row">' +
        '<div class="sm:w-44 h-32 sm:h-auto shrink-0 relative overflow-hidden" style="background:' + post.cover + '">' +
        '<div class="absolute inset-0 noise"></div>' +
        '<div class="absolute -left-6 -bottom-6 w-24 h-24 rounded-full border-4 border-white/20"></div>' +
        '</div>' +
        '<div class="p-5 sm:p-6 flex-1 min-w-0">' +
        '<div class="flex flex-wrap items-center gap-2 text-xs text-content-faint">' +
        '<time></time><span>·</span><span data-rt></span>' +
        '</div>' +
        '<h3 class="mt-2 font-display text-base sm:text-lg font-semibold text-content group-hover:text-primary-soft transition-colors leading-snug"></h3>' +
        '<p class="mt-2 text-sm text-content-muted leading-relaxed line-clamp-2"></p>' +
        '<div class="mt-4 flex flex-wrap gap-1.5" data-tags></div>' +
        '</div></div>';
      a.querySelector('time').textContent = formatDate(post.date);
      a.querySelector('[data-rt]').textContent = post.readingTime + ' ' + plural(post.readingTime, ['минута', 'минуты', 'минут']) + ' чтения';
      a.querySelector('h3').textContent = post.title;
      a.querySelector('p').textContent = post.excerpt;
      var tagsHost = a.querySelector('[data-tags]');
      post.tags.forEach(function (t) {
        var span = document.createElement('span');
        span.className = 'text-[11px] font-medium px-2 py-0.5 rounded-full bg-elevated text-content-faint';
        span.textContent = '#' + (window.DATA.tagLabels[t] || t);
        tagsHost.appendChild(span);
      });
      listEl.appendChild(a);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          a.classList.add('revealed');
        });
      });
    });
  }

  function renderPager(items) {
    pagerEl.innerHTML = '';
    var pages = Math.ceil(items.length / PER_PAGE);
    if (pages <= 1) return;
    for (var p = 1; p <= pages; p++) {
      (function (page) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = String(page);
        btn.className =
          'w-10 h-10 rounded-lg text-sm font-semibold border transition-colors ' +
          (page === state.page
            ? 'bg-gradient-to-r from-primary to-accent text-white border-transparent shadow-glow'
            : 'border-line text-content-muted hover:text-content hover:border-primary/50');
        btn.addEventListener('click', function () {
          state.page = page;
          render();
          listEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        pagerEl.appendChild(btn);
      })(p);
    }
  }

  function render() {
    renderChips();
    var items = filtered();
    var maxPage = Math.max(1, Math.ceil(items.length / PER_PAGE));
    if (state.page > maxPage) state.page = maxPage;
    if (countEl) {
      countEl.textContent =
        items.length + ' ' + plural(items.length, ['статья', 'статьи', 'статей']);
    }
    emptyEl.classList.toggle('hidden', items.length > 0);
    listEl.classList.toggle('hidden', items.length === 0);
    renderPosts(items);
    renderPager(items);
  }

  // Search with debounce.
  var debounce = null;
  searchEl.addEventListener('input', function () {
    clearTimeout(debounce);
    debounce = setTimeout(function () {
      state.q = searchEl.value.trim();
      state.page = 1;
      render();
    }, 250);
  });

  render();
})();