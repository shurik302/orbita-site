/* ============================================================
   ORBITA — work page: filterable portfolio grid + lightbox.
   ============================================================ */
(function () {
  'use strict';

  var grid = document.getElementById('projects-grid');
  var chipsHost = document.getElementById('filter-chips');
  var counterEl = document.getElementById('projects-counter');
  if (!grid || !window.DATA) return;

  var state = { category: 'all' };

  function filtered() {
    if (state.category === 'all') return window.DATA.projects.slice();
    return window.DATA.projects.filter(function (p) {
      return p.category === state.category;
    });
  }

  /* ---------- Chips ---------- */
  function renderChips() {
    chipsHost.innerHTML = '';
    window.DATA.categories.forEach(function (cat) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip' + (state.category === cat.id ? ' active' : '');
      chip.textContent = cat.label;
      chip.addEventListener('click', function () {
        if (state.category === cat.id) return;
        state.category = cat.id;
        renderChips();
        renderGrid();
      });
      chipsHost.appendChild(chip);
    });
  }

  /* ---------- Grid ---------- */
  function renderGrid() {
    var items = filtered();
    grid.innerHTML = '';
    if (counterEl) {
      counterEl.textContent = items.length + ' ' + plural(items.length, ['проект', 'проекта', 'проектов']);
    }

    items.forEach(function (project, idx) {
      var card = document.createElement('article');
      card.className = 'group relative rounded-2xl overflow-hidden border border-line bg-surface cursor-pointer reveal';
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', 'Открыть кейс: ' + project.title);
      card.innerHTML =
        '<div class="relative h-52 overflow-hidden" style="background:' + project.art + '">' +
        '<div class="absolute inset-0 noise"></div>' +
        '<div class="absolute -right-8 -top-8 w-32 h-32 rounded-full border-4 border-white/20 group-hover:scale-110 transition-transform duration-500"></div>' +
        '<div class="absolute right-6 bottom-5 w-16 h-16 rounded-full border-2 border-white/30 animate-spin-slow" style="border-style:dashed"></div>' +
        '<div class="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-colors duration-300 flex items-center justify-center">' +
        '<span class="opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-white text-sm font-semibold px-4 py-2 rounded-full bg-black/40 border border-white/30 backdrop-blur-sm">Смотреть кейс →</span>' +
        '</div>' +
        '<span class="absolute top-4 left-4 text-[11px] font-semibold uppercase tracking-wider text-white/90 bg-black/35 backdrop-blur-sm px-2.5 py-1 rounded-full border border-white/20">' + project.year + '</span>' +
        '</div>' +
        '<div class="p-5">' +
        '<h3 class="font-display text-base font-semibold text-content group-hover:text-primary-soft transition-colors"></h3>' +
        '<p class="mt-1 text-sm text-content-faint"></p>' +
        '</div>';
      card.querySelector('h3').textContent = project.title;
      card.querySelector('p').textContent = project.categoryLabel + ' · ' + project.client;

      var open = function () {
        openLightbox(items, idx);
      };
      card.addEventListener('click', open);
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
      grid.appendChild(card);

      // Re-trigger reveal for freshly inserted cards.
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          card.classList.add('revealed');
        });
      });
    });
  }

  function plural(n, forms) {
    var mod10 = n % 10;
    var mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return forms[0];
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1];
    return forms[2];
  }

  /* ---------- Lightbox ---------- */
  var lightbox = null;

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.remove();
    lightbox = null;
    document.body.classList.remove('modal-open');
    document.removeEventListener('keydown', lightboxKey);
  }

  function lightboxKey(e) {
    if (!lightbox) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  }

  function step(dir) {
    if (!lightbox) return;
    var list = JSON.parse(lightbox.getAttribute('data-list'));
    var idx = (parseInt(lightbox.getAttribute('data-idx'), 10) + dir + list.length) % list.length;
    fillLightbox(list, idx);
  }

  function fillLightbox(list, idx) {
    var p = list[idx];
    lightbox.setAttribute('data-idx', String(idx));
    var cover = lightbox.querySelector('[data-lb-cover]');
    cover.style.background = p.art;
    lightbox.querySelector('[data-lb-title]').textContent = p.title;
    lightbox.querySelector('[data-lb-meta]').textContent =
      p.categoryLabel + ' · ' + p.year + ' · ' + p.client;
    lightbox.querySelector('[data-lb-desc]').textContent = p.description;
    lightbox.querySelector('[data-lb-duration]').textContent = p.duration;
    var techHost = lightbox.querySelector('[data-lb-tech]');
    techHost.innerHTML = '';
    p.tech.forEach(function (t) {
      var span = document.createElement('span');
      span.className =
        'text-xs font-medium px-2.5 py-1 rounded-full border border-primary/40 bg-primary/10 text-primary-soft';
      span.textContent = t;
      techHost.appendChild(span);
    });
    lightbox.querySelector('[data-lb-position]').textContent = (idx + 1) + ' / ' + list.length;
  }

  function openLightbox(list, idx) {
    closeLightbox();
    lightbox = document.createElement('div');
    lightbox.className = 'fixed inset-0 z-[125] flex items-center justify-center p-4';
    lightbox.innerHTML =
      '<div class="absolute inset-0 bg-black/75 backdrop-blur-sm" data-lb-close></div>' +
      '<div class="modal-panel relative w-full max-w-3xl rounded-2xl overflow-hidden border border-line bg-surface shadow-glow-lg" role="dialog" aria-modal="true">' +
      '<div class="relative h-56 sm:h-64" data-lb-cover>' +
      '<div class="absolute inset-0 noise"></div>' +
      '<button class="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/40 border border-white/25 text-white flex items-center justify-center hover:bg-black/60 transition-colors" data-lb-close aria-label="Закрыть">' +
      '<svg viewBox="0 0 20 20" fill="currentColor" class="w-4 h-4"><path d="M6.3 6.3a1 1 0 011.4 0L10 8.6l2.3-2.3a1 1 0 111.4 1.4L11.4 10l2.3 2.3a1 1 0 01-1.4 1.4L10 11.4l-2.3 2.3a1 1 0 01-1.4-1.4L8.6 10 6.3 7.7a1 1 0 010-1.4z"/></svg>' +
      '</button>' +
      '<div class="absolute bottom-4 left-5 text-xs font-medium text-white/85 bg-black/35 backdrop-blur-sm px-2.5 py-1 rounded-full" data-lb-position></div>' +
      '</div>' +
      '<div class="p-6 sm:p-8">' +
      '<h2 class="font-display text-xl sm:text-2xl font-bold text-content" data-lb-title></h2>' +
      '<p class="mt-1.5 text-sm text-content-faint" data-lb-meta></p>' +
      '<p class="mt-5 text-sm leading-relaxed text-content-muted" data-lb-desc></p>' +
      '<div class="mt-5 flex flex-wrap gap-2" data-lb-tech></div>' +
      '<div class="mt-7 pt-5 border-t border-line flex items-center justify-between gap-4">' +
      '<div class="text-xs text-content-faint">Длительность: <span class="text-content-muted font-medium" data-lb-duration></span></div>' +
      '<div class="flex gap-2">' +
      '<button class="px-3.5 py-2 rounded-lg border border-line text-sm text-content-muted hover:text-content hover:border-primary/60 transition-colors" data-lb-prev aria-label="Предыдущий проект">←</button>' +
      '<button class="px-3.5 py-2 rounded-lg border border-line text-sm text-content-muted hover:text-content hover:border-primary/60 transition-colors" data-lb-next aria-label="Следующий проект">→</button>' +
      '<a href="contact.html" class="px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-primary to-accent text-white hover:shadow-glow transition-shadow">Хочу такой же</a>' +
      '</div></div></div></div>';
    document.body.appendChild(lightbox);
    document.body.classList.add('modal-open');
    lightbox.setAttribute('data-list', JSON.stringify(list.map(function (x) { return x; })));
    fillLightbox(list, idx);
    lightbox.querySelectorAll('[data-lb-close]').forEach(function (el) {
      el.addEventListener('click', closeLightbox);
    });
    lightbox.querySelector('[data-lb-prev]').addEventListener('click', function () {
      step(-1);
    });
    lightbox.querySelector('[data-lb-next]').addEventListener('click', function () {
      step(1);
    });
    document.addEventListener('keydown', lightboxKey);
  }

  renderChips();
  renderGrid();
})();