(function () {
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
  var STORAGE_KEY = 'mcc_utm';

  function captureUtm() {
    var params = new URLSearchParams(window.location.search);
    var hasUtm = UTM_KEYS.some(function (key) { return params.has(key); });
    if (hasUtm) {
      var utm = {};
      UTM_KEYS.forEach(function (key) { utm[key] = params.get(key) || ''; });
      try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(utm)); } catch (e) {}
      return utm;
    }
    try {
      var stored = sessionStorage.getItem(STORAGE_KEY);
      if (stored) return JSON.parse(stored);
    } catch (e) {}
    return null;
  }

  function utmSourceValue(utm) {
    if (!utm) return '';
    return [utm.utm_source, utm.utm_medium, utm.utm_campaign, utm.utm_term, utm.utm_content]
      .filter(Boolean)
      .join(' / ');
  }

  function showMessage(form, text, isError) {
    var el = form.querySelector('.form-status');
    if (!el) {
      el = document.createElement('p');
      el.className = 'form-status';
      form.appendChild(el);
    }
    el.textContent = text;
    el.style.marginTop = '0.75rem';
    el.style.fontWeight = 'bold';
    el.style.color = isError ? '#c0392b' : '#1e7e34';
  }

  function setLoading(form, loading) {
    var btn = form.querySelector('button[type="submit"]');
    if (!btn) return;
    btn.disabled = loading;
    if (loading) {
      btn.dataset.originalText = btn.textContent;
      btn.textContent = 'Sending…';
    } else if (btn.dataset.originalText) {
      btn.textContent = btn.dataset.originalText;
    }
  }

  function attach(form) {
    var utm = captureUtm();

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var data = new FormData(form);
      var payload = {
        name: data.get('name') || '',
        company: data.get('company') || '',
        facility: data.get('facility') || '',
        sqft: data.get('sqft') || '',
        frequency: data.get('frequency') || '',
        city: data.get('city') || '',
        phone: data.get('phone') || '',
        email: data.get('email') || '',
        notes: data.get('notes') || '',
        website: data.get('website') || '',
        utm_source: utmSourceValue(utm),
        source_page: window.location.pathname,
      };

      setLoading(form, true);

      fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
        .then(function (response) {
          return response.json().then(function (body) {
            return { ok: response.ok, body: body };
          });
        })
        .then(function (result) {
          setLoading(form, false);
          if (result.ok) {
            form.reset();
            showMessage(form, 'Thanks! Your quote request was received. We confirm by email or phone the same business day.', false);
          } else {
            showMessage(form, result.body && result.body.error ? result.body.error : 'Something went wrong. Please call (866) 958-8773.', true);
          }
        })
        .catch(function () {
          setLoading(form, false);
          showMessage(form, 'Something went wrong. Please call (866) 958-8773.', true);
        });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('form[data-lead-form]').forEach(attach);
  });
})();
