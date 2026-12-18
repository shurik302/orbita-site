/* ============================================================
   ORBITA — about page: renders timeline and team from DATA.
   ============================================================ */
(function () {
  'use strict';

  if (!window.DATA) return;

  /* ---------- Timeline ---------- */
  var timeline = document.getElementById('timeline');
  if (timeline) {
    window.DATA.timeline.forEach(function (item, i) {
      var wrap = document.createElement('div');
      wrap.className = 'relative reveal';
      wrap.setAttribute('data-delay', String(i * 90));

      var dot = document.createElement('span');
      dot.className =
        'absolute -left-8 sm:-left-10 top-1.5 w-4 h-4 rounded-full border-2 border-accent bg-bg shadow-accent';
      dot.style.left = '';
      wrap.appendChild(dot);

      var year = document.createElement('span');
      year.className = 'font-display text-xs font-bold tracking-widest text-accent uppercase';
      year.textContent = item.year;

      var title = document.createElement('h3');
      title.className = 'mt-1.5 font-display text-base sm:text-lg font-semibold text-content';
      title.textContent = item.title;

      var text = document.createElement('p');
      text.className = 'mt-2 text-sm text-content-muted leading-relaxed max-w-xl';
      text.textContent = item.text;

      wrap.appendChild(year);
      wrap.appendChild(title);
      wrap.appendChild(text);
      timeline.appendChild(wrap);

      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          wrap.classList.add('revealed');
        });
      });
    });
  }

  /* ---------- Team ---------- */
  var team = document.getElementById('team');
  if (team) {
    window.DATA.team.forEach(function (member, i) {
      var card = document.createElement('div');
      card.className = 'tilt group rounded-2xl border border-line bg-surface/70 p-6 text-center reveal hover:border-primary/50';
      card.setAttribute('data-delay', String(i * 90));
      card.innerHTML =
        '<div class="tilt-inner">' +
        '<div class="mx-auto w-20 h-20 rounded-full flex items-center justify-center font-display text-xl font-bold text-white shadow-glow group-hover:scale-105 transition-transform duration-300" data-avatar></div>' +
        '<h3 class="mt-4 font-display text-sm font-semibold text-content" data-name></h3>' +
        '<p class="mt-1 text-xs text-accent font-medium" data-role></p>' +
        '<p class="mt-3.5 text-xs text-content-muted leading-relaxed" data-bio></p>' +
        '</div>';
      card.querySelector('[data-avatar]').style.background = member.gradient;
      card.querySelector('[data-avatar]').textContent = member.initials;
      card.querySelector('[data-name]').textContent = member.name;
      card.querySelector('[data-role]').textContent = member.role;
      card.querySelector('[data-bio]').textContent = member.bio;
      team.appendChild(card);

      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          card.classList.add('revealed');
        });
      });
    });

    // Re-apply tilt behaviour to dynamically added cards.
    if (window.Orbita && !window.Orbita.reduceMotion) {
      var coarse = window.matchMedia('(pointer: coarse)').matches;
      if (!coarse) {
        team.querySelectorAll('.tilt').forEach(function (card) {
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
    }
  }
})();