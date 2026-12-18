/* ============================================================
   ORBITA — home page logic: typing effect + testimonial rotator.
   ============================================================ */
(function () {
  'use strict';

  /* ---------- Typing effect ---------- */
  var typedEl = document.getElementById('typed-word');
  if (typedEl) {
    var words = ['сайты', 'бренды', 'интерфейсы', 'запуски', 'истории'];
    if (window.Orbita && window.Orbita.reduceMotion) {
      typedEl.textContent = words[0];
    } else {
      var wordIdx = 0;
      var charIdx = 0;
      var deleting = false;

      function type() {
        var word = words[wordIdx];
        if (!deleting) {
          charIdx++;
          typedEl.textContent = word.slice(0, charIdx);
          if (charIdx === word.length) {
            deleting = true;
            setTimeout(type, 1800);
            return;
          }
          setTimeout(type, 70 + Math.random() * 60);
        } else {
          charIdx--;
          typedEl.textContent = word.slice(0, charIdx);
          if (charIdx === 0) {
            deleting = false;
            wordIdx = (wordIdx + 1) % words.length;
            setTimeout(type, 350);
            return;
          }
          setTimeout(type, 38);
        }
      }
      setTimeout(type, 600);
    }
  }

  /* ---------- Testimonial rotator ---------- */
  var rotator = document.getElementById('testimonials');
  if (rotator && window.DATA && window.DATA.testimonials) {
    var slides = rotator.querySelectorAll('[data-testi]');
    var dots = rotator.querySelectorAll('[data-testi-dot]');
    var current = 0;
    var timer = null;

    function show(idx) {
      current = (idx + slides.length) % slides.length;
      slides.forEach(function (s, i) {
        s.classList.toggle('hidden', i !== current);
        s.classList.toggle('animate-fade-up', i === current);
      });
      dots.forEach(function (d, i) {
        d.classList.toggle('bg-primary', i === current);
        d.classList.toggle('bg-line', i !== current);
        d.classList.toggle('w-6', i === current);
      });
    }

    function restart() {
      clearInterval(timer);
      if (!(window.Orbita && window.Orbita.reduceMotion)) {
        timer = setInterval(function () {
          show(current + 1);
        }, 6500);
      }
    }

    dots.forEach(function (dot, i) {
      dot.addEventListener('click', function () {
        show(i);
        restart();
      });
    });

    show(0);
    restart();
  }
})();