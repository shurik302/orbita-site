/* ============================================================
   ORBITA — contact page: form validation, simulated submit,
   localStorage history of "sent" messages.
   ============================================================ */
(function () {
  'use strict';

  var form = document.getElementById('contact-form');
  if (!form) return;

  var successPanel = document.getElementById('form-success');
  var historyList = document.getElementById('messages-history');
  var historyHost = document.getElementById('messages-history-host');
  var clearBtn = document.getElementById('clear-history');

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function setError(input, message) {
    var host = document.querySelector('[data-error-for="' + input.id + '"]');
    input.classList.add('invalid');
    if (host) {
      host.textContent = message;
      host.classList.add('show');
    }
  }

  function clearError(input) {
    var host = document.querySelector('[data-error-for="' + input.id + '"]');
    input.classList.remove('invalid');
    if (host) host.classList.remove('show');
  }

  function validate() {
    var ok = true;
    var name = form.querySelector('#cf-name');
    var email = form.querySelector('#cf-email');
    var topic = form.querySelector('#cf-topic');
    var message = form.querySelector('#cf-message');
    var consent = form.querySelector('#cf-consent');

    if (name.value.trim().length < 2) {
      setError(name, 'Укажите имя — минимум 2 символа');
      ok = false;
    } else clearError(name);

    if (!EMAIL_RE.test(email.value.trim())) {
      setError(email, 'Похоже, в email опечатка');
      ok = false;
    } else clearError(email);

    if (!topic.value) {
      setError(topic, 'Выберите тему обращения');
      ok = false;
    } else clearError(topic);

    if (message.value.trim().length < 10) {
      setError(message, 'Расскажите о задаче подробнее — минимум 10 символов');
      ok = false;
    } else clearError(message);

    if (!consent.checked) {
      setError(consent, 'Без согласия на обработку не сможем ответить');
      ok = false;
    } else clearError(consent);

    return ok;
  }

  // Live validation: clear errors while typing.
  form.querySelectorAll('input, textarea, select').forEach(function (input) {
    var evt = input.tagName === 'SELECT' || input.type === 'checkbox' ? 'change' : 'input';
    input.addEventListener(evt, function () {
      clearError(input);
    });
  });

  /* ---------- History ---------- */
  function loadHistory() {
    try {
      return JSON.parse(localStorage.getItem('orbita-messages') || '[]');
    } catch (e) {
      return [];
    }
  }

  function saveHistory(list) {
    try {
      localStorage.setItem('orbita-messages', JSON.stringify(list));
    } catch (e) {
      /* ignore */
    }
  }

  function renderHistory() {
    var list = loadHistory();
    var has = list.length > 0;
    historyHost.classList.toggle('hidden', !has);
    historyList.innerHTML = '';
    list
      .slice(-5)
      .reverse()
      .forEach(function (item) {
        var li = document.createElement('li');
        li.className =
          'flex items-start justify-between gap-3 rounded-lg border border-line bg-elevated/50 px-3.5 py-2.5 text-xs';
        var left = document.createElement('div');
        left.className = 'min-w-0';
        var topic = document.createElement('div');
        topic.className = 'font-semibold text-content';
        topic.textContent = item.topicLabel;
        var when = document.createElement('div');
        when.className = 'text-content-faint mt-0.5';
        when.textContent = new Date(item.ts).toLocaleString('ru-RU', {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        });
        left.appendChild(topic);
        left.appendChild(when);
        var status = document.createElement('span');
        status.className = 'shrink-0 text-emerald-400 font-medium';
        status.textContent = 'доставлено ✓';
        li.appendChild(left);
        li.appendChild(status);
        historyList.appendChild(li);
      });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      saveHistory([]);
      renderHistory();
      if (window.Orbita) window.Orbita.showToast('История сообщений очищена', 'info');
    });
  }

  /* ---------- Submit ---------- */
  var submitBtn = document.getElementById('cf-submit');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validate()) {
      if (window.Orbita) window.Orbita.showToast('Проверьте выделенные поля', 'error');
      var firstInvalid = form.querySelector('.invalid');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    // Simulated async send — no backend, just a delay + success state.
    submitBtn.disabled = true;
    var original = submitBtn.innerHTML;
    submitBtn.innerHTML =
      '<svg class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" opacity="0.25"/><path d="M22 12a10 10 0 00-10-10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg> Отправляем…';

    var topicSelect = form.querySelector('#cf-topic');
    var topicLabel = topicSelect.options[topicSelect.selectedIndex].textContent;

    setTimeout(function () {
      var list = loadHistory();
      list.push({
        name: form.querySelector('#cf-name').value.trim(),
        email: form.querySelector('#cf-email').value.trim(),
        topicLabel: topicLabel,
        message: form.querySelector('#cf-message').value.trim(),
        ts: Date.now(),
      });
      saveHistory(list);

      form.classList.add('hidden');
      successPanel.classList.remove('hidden');
      submitBtn.disabled = false;
      submitBtn.innerHTML = original;
      renderHistory();

      if (window.Orbita) {
        window.Orbita.showToast(
          'Сообщение отправлено. Ответим в течение одного рабочего дня.',
          'success',
          6000
        );
      }
    }, 1300);
  });

  document.getElementById('cf-again').addEventListener('click', function () {
    successPanel.classList.add('hidden');
    form.classList.remove('hidden');
    form.reset();
    form.querySelectorAll('.invalid').forEach(function (el) {
      el.classList.remove('invalid');
    });
    form.querySelectorAll('.field-error.show').forEach(function (el) {
      el.classList.remove('show');
    });
  });

  renderHistory();
})();