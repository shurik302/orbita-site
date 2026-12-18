/* ============================================================
   ORBITA — article page: renders a post by ?id= query param.
   ============================================================ */
(function () {
  'use strict';

  var root = document.getElementById('article-root');
  var notFound = document.getElementById('article-notfound');
  if (!root || !window.DATA) return;

  var id = new URLSearchParams(location.search).get('id');
  var posts = window.DATA.posts;
  var idx = posts.findIndex(function (p) {
    return p.id === id;
  });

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

  if (idx === -1) {
    root.classList.add('hidden');
    notFound.classList.remove('hidden');
    return;
  }

  root.classList.remove('hidden');
  var post = posts[idx];

  /* ---------- Fill content ---------- */
  document.title = post.title + ' — ORBITA Блог';
  root.querySelector('[data-a-cover]').style.background = post.cover;
  root.querySelector('[data-a-title]').textContent = post.title;
  root.querySelector('[data-a-excerpt]').textContent = post.excerpt;
  root.querySelector('[data-a-date]').textContent = formatDate(post.date);
  root.querySelector('[data-a-rt]').textContent =
    post.readingTime + ' ' + plural(post.readingTime, ['минута', 'минуты', 'минут']) + ' чтения';

  var tagsHost = root.querySelector('[data-a-tags]');
  post.tags.forEach(function (t) {
    var a = document.createElement('a');
    a.href = 'blog.html';
    a.className =
      'text-xs font-medium px-2.5 py-1 rounded-full border border-line text-content-faint hover:text-primary-soft hover:border-primary/50 transition-colors';
    a.textContent = '#' + (window.DATA.tagLabels[t] || t);
    tagsHost.appendChild(a);
  });

  var body = root.querySelector('[data-a-body]');
  post.content.forEach(function (block) {
    var el;
    if (block.h) {
      el = document.createElement('h2');
      el.textContent = block.h;
    } else if (block.quote) {
      el = document.createElement('blockquote');
      el.textContent = block.quote;
    } else {
      el = document.createElement('p');
      el.textContent = block.p;
    }
    body.appendChild(el);
  });

  /* ---------- Prev / next ---------- */
  var prev = posts[idx - 1];
  var next = posts[idx + 1];
  var navHost = root.querySelector('[data-a-nav]');
  function navBtn(p, label) {
    var a = document.createElement('a');
    a.href = 'article.html?id=' + encodeURIComponent(p.id);
    a.className =
      'group flex-1 rounded-xl border border-line bg-surface/60 p-4 hover:border-primary/50 transition-colors min-w-0';
    a.innerHTML =
      '<div class="text-[11px] uppercase tracking-wider text-content-faint">' + label + '</div>' +
      '<div class="mt-1 text-sm font-medium text-content-muted group-hover:text-content transition-colors line-clamp-2"></div>';
    a.querySelector('div:last-child').textContent = p.title;
    return a;
  }
  if (prev) navHost.appendChild(navBtn(prev, '← Предыдущая'));
  if (next) navHost.appendChild(navBtn(next, 'Следующая →'));
  if (!prev && !next) {
    navHost.innerHTML =
      '<div class="flex-1 rounded-xl border border-dashed border-line p-4 text-center text-sm text-content-faint">Это крайняя статья в архиве</div>';
  }

  /* ---------- Reading progress ---------- */
  var bar = document.getElementById('article-progress');
  if (bar) {
    var update = function () {
      var rect = body.getBoundingClientRect();
      var total = rect.height - window.innerHeight * 0.5;
      var passed = Math.min(Math.max(-rect.top + window.innerHeight * 0.35, 0), Math.max(total, 1));
      bar.style.width = (total > 0 ? (passed / total) * 100 : 100) + '%';
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
  }
})();