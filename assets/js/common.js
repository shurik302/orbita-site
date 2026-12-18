/* ============================================================
   ORBITA — shared UI logic, loaded on every page.
   Handles: theme, nav, starfield, reveals, counters, toasts,
   command palette (Ctrl+K), tilt cards, accordions, forms.
   ============================================================ */
(function () {
  'use strict';

  var NAV = [
    { id: 'index', href: 'index.html', label: 'Главная' },
    { id: 'services', href: 'services.html', label: 'Услуги' },
    { id: 'work', href: 'work.html', label: 'Работы' },
    { id: 'blog', href: 'blog.html', label: 'Блог' },
    { id: 'about', href: 'about.html', label: 'О студии' },
    { id: 'contact', href: 'contact.html', label: 'Контакты' },
  ];

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarsePointer = window.matchMedia('(pointer: coarse)').matches;

  /* ================= Theme ================= */

  function getTheme() {
    try {
      return localStorage.getItem('orbita-theme') || 'dark';
    } catch (e) {
      return 'dark';
    }
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('orbita-theme', theme);
    } catch (e) {
      /* private mode — ignore */
    }
    document.dispatchEvent(new CustomEvent('orbita:themechange', { detail: { theme: theme } }));
    updateThemeIcons(theme);
  }

  function updateThemeIcons(theme) {
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      var sun = btn.querySelector('[data-icon-sun]');
      var moon = btn.querySelector('[data-icon-moon]');
      if (sun && moon) {
        sun.classList.toggle('hidden', theme !== 'dark');
        moon.classList.toggle('hidden', theme !== 'light');
      }
      btn.setAttribute('aria-label', theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
    });
  }

  function toggleTheme() {
    applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
  }

  /* ================= Toasts ================= */

  var toastHost = null;

  function ensureToastHost() {
    if (toastHost) return toastHost;
    toastHost = document.createElement('div');
    toastHost.id = 'toast-host';
    toastHost.className =
      'fixed bottom-5 right-5 z-[120] flex flex-col gap-2 w-[calc(100vw-2.5rem)] max-w-sm pointer-events-none';
    document.body.appendChild(toastHost);
    return toastHost;
  }

  var TOAST_ICONS = {
    success:
      '<svg viewBox="0 0 20 20" fill="currentColor" class="w-5 h-5"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.7-9.3a1 1 0 00-1.4-1.4L9 10.6 7.7 9.3a1 1 0 00-1.4 1.4l2 2a1 1 0 001.4 0l4-4z" clip-rule="evenodd"/></svg>',
    error:
      '<svg viewBox="0 0 20 20" fill="currentColor" class="w-5 h-5"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.7 7.3a1 1 0 00-1.4 1.4L8.6 10l-1.3 1.3a1 1 0 101.4 1.4L10 11.4l1.3 1.3a1 1 0 001.4-1.4L11.4 10l1.3-1.3a1 1 0 00-1.4-1.4L10 8.6 8.7 7.3z" clip-rule="evenodd"/></svg>',
    info: '<svg viewBox="0 0 20 20" fill="currentColor" class="w-5 h-5"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"/></svg>',
  };

  function showToast(message, type, duration) {
    type = type || 'info';
    duration = duration || 4000;
    var host = ensureToastHost();
    var colors = {
      success: 'text-emerald-400 border-emerald-500/40',
      error: 'text-red-400 border-red-500/40',
      info: 'text-accent border-accent/40',
    };
    var el = document.createElement('div');
    el.className =
      'toast-item pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-2xl glass ' +
      (colors[type] || colors.info);
    el.setAttribute('role', 'status');
    el.innerHTML =
      '<span class="shrink-0 mt-0.5">' + (TOAST_ICONS[type] || TOAST_ICONS.info) + '</span>' +
      '<span class="text-content leading-snug"></span>' +
      '<button class="ml-auto shrink-0 text-content-faint hover:text-content transition-colors" aria-label="Закрыть">' +
      '<svg viewBox="0 0 20 20" fill="currentColor" class="w-4 h-4"><path d="M6.3 6.3a1 1 0 011.4 0L10 8.6l2.3-2.3a1 1 0 111.4 1.4L11.4 10l2.3 2.3a1 1 0 01-1.4 1.4L10 11.4l-2.3 2.3a1 1 0 01-1.4-1.4L8.6 10 6.3 7.7a1 1 0 010-1.4z"/></svg>' +
      '</button>';
    el.querySelector('.text-content').textContent = message;
    el.querySelector('button').addEventListener('click', function () {
      dismiss(el);
    });
    host.appendChild(el);
    var timer = setTimeout(function () {
      dismiss(el);
    }, duration);
    function dismiss(node) {
      clearTimeout(timer);
      node.classList.add('leaving');
      setTimeout(function () {
        node.remove();
      }, 300);
    }
  }

  /* ================= Starfield ================= */

  function initStarfield() {
    var canvas = document.getElementById('starfield');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var stars = [];
    var mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rafId = null;

    function resize() {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      build();
    }

    function build() {
      var count = Math.min(240, Math.floor((window.innerWidth * window.innerHeight) / 6500));
      stars = [];
      for (var i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          r: Math.random() * 1.4 * dpr + 0.3 * dpr,
          depth: Math.random() * 0.8 + 0.2, // parallax factor
          phase: Math.random() * Math.PI * 2,
          speed: Math.random() * 0.015 + 0.004,
        });
      }
    }

    function starColor(alpha) {
      // Read the --star-color variable so stars adapt to the theme.
      var v = getComputedStyle(document.documentElement).getPropertyValue('--star-color').trim() || '255 255 255';
      return 'rgba(' + v + ', ' + alpha + ')';
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      mouse.x += (mouse.tx - mouse.x) * 0.04;
      mouse.y += (mouse.ty - mouse.y) * 0.04;
      var t = performance.now();
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var twinkle = reduceMotion ? 0.7 : 0.45 + 0.55 * Math.abs(Math.sin(t * 0.001 * s.speed * 10 + s.phase));
        var px = s.x + mouse.x * s.depth * 26 * dpr;
        var py = s.y + mouse.y * s.depth * 26 * dpr;
        // wrap-around parallax
        if (px < 0) px += canvas.width;
        if (px > canvas.width) px -= canvas.width;
        if (py < 0) py += canvas.height;
        if (py > canvas.height) py -= canvas.height;
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fillStyle = starColor(twinkle * (0.35 + s.depth * 0.65));
        ctx.fill();
      }
    }

    function frame() {
      draw();
      rafId = requestAnimationFrame(frame);
    }

    window.addEventListener('resize', function () {
      cancelAnimationFrame(rafId);
      resize();
      if (reduceMotion) draw();
      else rafId = requestAnimationFrame(frame);
    });

    if (!coarsePointer) {
      window.addEventListener('mousemove', function (e) {
        mouse.tx = e.clientX / window.innerWidth - 0.5;
        mouse.ty = e.clientY / window.innerHeight - 0.5;
      });
    }

    resize();
    if (reduceMotion) {
      draw(); // one static frame, no animation loop
    } else {
      rafId = requestAnimationFrame(frame);
    }
  }

  /* ================= Navigation ================= */

  function currentPageId() {
    var path = location.pathname.split('/').pop();
    if (!path || path === '' || path === '/') return 'index';
    return path.replace('.html', '') || 'index';
  }

  function initNav() {
    var page = currentPageId();

    // Mark active links in any nav (desktop + mobile).
    document.querySelectorAll('[data-nav-link]').forEach(function (link) {
      if (link.getAttribute('data-nav-link') === page) {
        link.setAttribute('aria-current', 'page');
      }
    });

    // Header background on scroll.
    var header = document.getElementById('site-header');
    if (header) {
      var onScroll = function () {
        header.classList.toggle('scrolled', window.scrollY > 12);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    // Mobile menu.
    var menuBtn = document.getElementById('mobile-menu-btn');
    var mobileMenu = document.getElementById('mobile-menu');
    if (menuBtn && mobileMenu) {
      var open = false;
      var render = function () {
        mobileMenu.innerHTML = '';
        NAV.forEach(function (item) {
          var a = document.createElement('a');
          a.href = item.href;
          a.textContent = item.label;
          a.className =
            'block px-4 py-3 rounded-lg text-sm font-medium transition-colors ' +
            (item.id === page
              ? 'bg-primary/15 text-primary-soft'
              : 'text-content-muted hover:text-content hover:bg-elevated');
          mobileMenu.appendChild(a);
        });
        var cta = document.createElement('a');
        cta.href = 'contact.html';
        cta.textContent = 'Обсудить проект →';
        cta.className =
          'block mt-2 px-4 py-3 rounded-lg text-sm font-semibold text-center bg-gradient-to-r from-primary to-accent text-white';
        mobileMenu.appendChild(cta);
      };
      menuBtn.addEventListener('click', function () {
        open = !open;
        mobileMenu.classList.toggle('hidden', !open);
        menuBtn.setAttribute('aria-expanded', String(open));
        if (open) render();
      });
      mobileMenu.addEventListener('click', function (e) {
        if (e.target.tagName === 'A') {
          open = false;
          mobileMenu.classList.add('hidden');
          menuBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    // Theme toggle buttons.
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', toggleTheme);
    });
    updateThemeIcons(getTheme());
  }

  /* ================= Scroll progress ================= */

  function initScrollProgress() {
    var bar = document.getElementById('scroll-progress');
    if (!bar) return;
    var update = function () {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var pct = h > 0 ? (window.scrollY / h) * 100 : 0;
      bar.style.width = Math.min(100, pct) + '%';
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ================= Reveal on scroll ================= */

  function initReveals() {
    var els = document.querySelectorAll('.reveal');
    if (!els.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      els.forEach(function (el) {
        el.classList.add('revealed');
      });
      return;
    }
    els.forEach(function (el) {
      var delay = el.getAttribute('data-delay');
      if (delay) el.style.transitionDelay = delay + 'ms';
    });
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    els.forEach(function (el) {
      io.observe(el);
    });
  }

  /* ================= Animated counters ================= */

  function initCounters() {
    var els = document.querySelectorAll('[data-counter]');
    if (!els.length) return;

    function animate(el) {
      var target = parseFloat(el.getAttribute('data-counter'));
      var suffix = el.getAttribute('data-suffix') || '';
      var duration = 1600;
      var start = performance.now();
      function tick(now) {
        var p = Math.min(1, (now - start) / duration);
        var eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
        var value = Math.round(target * eased);
        el.textContent = value.toLocaleString('ru-RU') + suffix;
        if (p < 1) requestAnimationFrame(tick);
      }
      if (reduceMotion) {
        el.textContent = target.toLocaleString('ru-RU') + suffix;
        return;
      }
      requestAnimationFrame(tick);
    }

    if (!('IntersectionObserver' in window)) {
      els.forEach(animate);
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animate(entry.target);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );
    els.forEach(function (el) {
      io.observe(el);
    });
  }

  /* ================= Skill bars ================= */

  function initSkillBars() {
    var bars = document.querySelectorAll('[data-skill]');
    if (!bars.length) return;
    if (!('IntersectionObserver' in window)) {
      bars.forEach(function (b) {
        b.style.width = b.getAttribute('data-skill') + '%';
      });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.style.width = entry.target.getAttribute('data-skill') + '%';
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 }
    );
    bars.forEach(function (b) {
      io.observe(b);
    });
  }

  /* ================= Tilt cards ================= */

  function initTilt() {
    if (reduceMotion || coarsePointer) return;
    document.querySelectorAll('.tilt').forEach(function (card) {
      var raf = null;
      card.addEventListener('mousemove', function (e) {
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = null;
          var rect = card.getBoundingClientRect();
          var x = (e.clientX - rect.left) / rect.width - 0.5;
          var y = (e.clientY - rect.top) / rect.height - 0.5;
          card.style.transform =
            'perspective(900px) rotateY(' + x * 8 + 'deg) rotateX(' + -y * 8 + 'deg) translateY(-4px)';
        });
      });
      card.addEventListener('mouseleave', function () {
        card.style.transform = '';
      });
    });
  }

  /* ================= Accordions ================= */

  function initAccordions() {
    document.querySelectorAll('[data-acc-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var item = btn.closest('.acc-item');
        if (!item) return;
        var group = item.closest('[data-acc-group]');
        if (group && !item.classList.contains('open')) {
          group.querySelectorAll('.acc-item.open').forEach(function (other) {
            other.classList.remove('open');
            var t = other.querySelector('[data-acc-toggle]');
            if (t) t.setAttribute('aria-expanded', 'false');
          });
        }
        item.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(item.classList.contains('open')));
      });
    });
  }

  /* ================= Back to top ================= */

  function initBackToTop() {
    var btn = document.createElement('button');
    btn.id = 'back-to-top';
    btn.className =
      'fixed bottom-5 left-5 z-[110] w-11 h-11 rounded-full glass text-content-muted hover:text-content ' +
      'flex items-center justify-center opacity-0 translate-y-3 pointer-events-none transition-all duration-300 shadow-lg';
    btn.setAttribute('aria-label', 'Наверх');
    btn.innerHTML =
      '<svg viewBox="0 0 20 20" fill="currentColor" class="w-5 h-5"><path fill-rule="evenodd" d="M14.7 7.3a1 1 0 010 1.4l-4 4a1 1 0 01-1.4 0l-4-4a1 1 0 111.4-1.4L10 10.6l3.3-3.3a1 1 0 011.4 0z" clip-rule="evenodd"/></svg>';
    document.body.appendChild(btn);
    var toggle = function () {
      var show = window.scrollY > 600;
      btn.classList.toggle('opacity-0', !show);
      btn.classList.toggle('translate-y-3', !show);
      btn.classList.toggle('pointer-events-none', !show);
    };
    window.addEventListener('scroll', toggle, { passive: true });
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    toggle();
  }

  /* ================= Command palette ================= */

  function initCommandPalette() {
    var openState = { open: false, selected: 0, items: [] };
    var overlay = null;

    var ACTIONS = [
      { label: 'Переключить тему', hint: 'светлая / тёмная', run: toggleTheme },
      {
        label: 'Скопировать email',
        hint: 'hello@orbita.studio',
        run: function () {
          copyText('hello@orbita.studio');
        },
      },
      {
        label: 'Написать нам',
        hint: 'открыть форму контактов',
        run: function () {
          location.href = 'contact.html';
        },
      },
    ];

    function buildItems(query) {
      var q = (query || '').toLowerCase();
      var items = [];
      NAV.forEach(function (n) {
        if (!q || n.label.toLowerCase().indexOf(q) !== -1 || n.href.indexOf(q) !== -1) {
          items.push({ label: n.label, hint: 'страница', run: function () { location.href = n.href; } });
        }
      });
      ACTIONS.forEach(function (a) {
        if (!q || a.label.toLowerCase().indexOf(q) !== -1) items.push(a);
      });
      return items;
    }

    function copyText(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(text)
          .then(function () {
            showToast('Email скопирован: ' + text, 'success');
          })
          .catch(function () {
            showToast('Не удалось скопировать: ' + text, 'error');
          });
      } else {
        var ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          showToast('Email скопирован: ' + text, 'success');
        } catch (e) {
          showToast('Скопируйте вручную: ' + text, 'info');
        }
        ta.remove();
      }
    }

    function renderList() {
      var listEl = overlay.querySelector('[data-palette-list]');
      listEl.innerHTML = '';
      openState.items.forEach(function (item, idx) {
        var li = document.createElement('button');
        li.type = 'button';
        li.className =
          'palette-item w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg border border-transparent text-left transition-colors ' +
          (idx === openState.selected ? 'selected' : 'hover:bg-elevated');
        li.innerHTML =
          '<span class="flex items-center gap-3 text-sm text-content">' +
          '<svg viewBox="0 0 20 20" fill="currentColor" class="w-4 h-4 text-content-faint"><path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v5a1 1 0 01-1 1H4a1 1 0 01-1-1v-5zM14 9a1 1 0 00-1 1v5a1 1 0 001 1h2a1 1 0 001-1v-5a1 1 0 00-1-1h-2z"/></svg>' +
          '<span></span></span>' +
          '<span class="text-xs text-content-faint"></span>';
        li.querySelectorAll('span span')[0].textContent = item.label;
        li.querySelectorAll('span')[1].textContent = item.hint || '';
        li.addEventListener('click', function () {
          close();
          item.run();
        });
        li.addEventListener('mousemove', function () {
          openState.selected = idx;
          paintSelection();
        });
        listEl.appendChild(li);
      });
      if (!openState.items.length) {
        var empty = document.createElement('div');
        empty.className = 'px-4 py-6 text-center text-sm text-content-faint';
        empty.textContent = 'Ничего не найдено';
        listEl.appendChild(empty);
      }
    }

    function paintSelection() {
      var nodes = overlay.querySelectorAll('.palette-item');
      nodes.forEach(function (n, i) {
        n.classList.toggle('selected', i === openState.selected);
        if (i === openState.selected) n.scrollIntoView({ block: 'nearest' });
      });
    }

    function open() {
      if (openState.open) return;
      openState.open = true;
      openState.selected = 0;
      overlay = document.createElement('div');
      overlay.id = 'cmd-palette';
      overlay.className = 'fixed inset-0 z-[130] flex items-start justify-center pt-[18vh] px-4';
      overlay.innerHTML =
        '<div class="absolute inset-0 bg-black/60 backdrop-blur-sm" data-palette-close></div>' +
        '<div class="palette-panel relative w-full max-w-lg rounded-2xl glass shadow-glow-lg overflow-hidden" role="dialog" aria-label="Командная палитра">' +
        '<div class="flex items-center gap-3 px-4 py-3 border-b border-line">' +
        '<svg viewBox="0 0 20 20" fill="currentColor" class="w-4 h-4 text-content-faint"><path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.9 3.5l4.3 4.3a1 1 0 01-1.4 1.4l-4.3-4.3A6 6 0 012 8z" clip-rule="evenodd"/></svg>' +
        '<input type="text" data-palette-input placeholder="Команда или страница…" class="flex-1 bg-transparent text-sm text-content placeholder:text-content-faint outline-none" autocomplete="off" />' +
        '<kbd class="text-[10px] px-1.5 py-0.5 rounded border border-line text-content-faint">ESC</kbd>' +
        '</div>' +
        '<div class="max-h-72 overflow-y-auto p-2 space-y-1" data-palette-list></div>' +
        '<div class="px-4 py-2 border-t border-line flex gap-4 text-[10px] text-content-faint">' +
        '<span>↑↓ навигация</span><span>⏎ выбор</span><span>Ctrl+K — открыть/закрыть</span>' +
        '</div></div>';
      document.body.appendChild(overlay);
      document.body.classList.add('modal-open');
      var input = overlay.querySelector('[data-palette-input]');
      openState.items = buildItems('');
      renderList();
      input.focus();
      input.addEventListener('input', function () {
        openState.items = buildItems(input.value);
        openState.selected = 0;
        renderList();
      });
      overlay.querySelector('[data-palette-close]').addEventListener('click', close);
      overlay.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          openState.selected = Math.min(openState.items.length - 1, openState.selected + 1);
          paintSelection();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          openState.selected = Math.max(0, openState.selected - 1);
          paintSelection();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          var item = openState.items[openState.selected];
          if (item) {
            close();
            item.run();
          }
        } else if (e.key === 'Escape') {
          close();
        }
      });
    }

    function close() {
      if (!openState.open) return;
      openState.open = false;
      if (overlay) overlay.remove();
      overlay = null;
      document.body.classList.remove('modal-open');
    }

    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openState.open ? close() : open();
      }
    });

    document.querySelectorAll('[data-cmd-k-btn]').forEach(function (btn) {
      btn.addEventListener('click', open);
    });
  }

  /* ================= Footer newsletter ================= */

  function initNewsletter() {
    document.querySelectorAll('[data-newsletter]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = form.querySelector('input[type="email"]');
        var value = (input.value || '').trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
          showToast('Введите корректный email, чтобы подписаться', 'error');
          input.focus();
          return;
        }
        try {
          var list = JSON.parse(localStorage.getItem('orbita-subscribers') || '[]');
          if (list.indexOf(value) === -1) list.push(value);
          localStorage.setItem('orbita-subscribers', JSON.stringify(list));
        } catch (err) {
          /* ignore */
        }
        showToast('Подписка оформлена: ' + value, 'success');
        input.value = '';
      });
    });
  }

  /* ================= Misc ================= */

  function initYear() {
    var year = String(new Date().getFullYear());
    document.querySelectorAll('[data-year]').forEach(function (el) {
      el.textContent = year;
    });
  }

  function initCopyEmail() {
    document.querySelectorAll('[data-copy-email]').forEach(function (el) {
      el.addEventListener('click', function () {
        var email = el.getAttribute('data-copy-email');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard
            .writeText(email)
            .then(function () {
              showToast('Email скопирован: ' + email, 'success');
            })
            .catch(function () {
              showToast(email, 'info');
            });
        } else {
          showToast(email, 'info');
        }
      });
    });
  }

  /* ================= Boot ================= */

  function boot() {
    initStarfield();
    initNav();
    initScrollProgress();
    initReveals();
    initCounters();
    initSkillBars();
    initTilt();
    initAccordions();
    initBackToTop();
    initCommandPalette();
    initNewsletter();
    initYear();
    initCopyEmail();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // Public API for page-specific scripts.
  window.Orbita = {
    showToast: showToast,
    getTheme: getTheme,
    applyTheme: applyTheme,
    toggleTheme: toggleTheme,
    NAV: NAV,
    reduceMotion: reduceMotion,
  };
})();