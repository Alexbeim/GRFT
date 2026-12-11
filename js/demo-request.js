/* Book-a-demo dialog.
   Clarity showed every "Book a demo" click was dead: it was a mailto: link, and most
   desktop browsers have no mail app set up, so nothing opened. This turns any
   a.nav-cta[href^="mailto:"] and any [data-demo] element into a short in-page form
   that posts to Formspree (same account as partner-intake.html). The email address,
   a copy button and the phone number stay visible as a fallback.
   The mailto href stays on the link, so it still works with JS off. */
(function () {
  var ENDPOINT = 'https://formspree.io/f/xwleovkr';
  var EMAIL = 'info@graffitiplus.io';
  var PHONE = '+1 (323) 991-6463';
  var PHONE_HREF = 'tel:+13239916463';

  var css = [
    '.gd-overlay{position:fixed;inset:0;z-index:10000;background:rgba(0,7,9,0.78);display:flex;align-items:center;justify-content:center;padding:20px;opacity:0;transition:opacity .25s ease;}',
    '.gd-overlay.is-open{opacity:1;}',
    '.gd-panel{position:relative;width:100%;max-width:520px;max-height:calc(100svh - 40px);overflow:auto;background:#000d10;color:#fff;border:1px solid rgba(255,255,255,0.14);padding:36px 32px 28px;font-family:Inter,system-ui,sans-serif;transform:translateY(12px);transition:transform .3s cubic-bezier(0.16,1,0.3,1);}',
    '.gd-overlay.is-open .gd-panel{transform:none;}',
    '.gd-close{position:absolute;top:10px;right:10px;width:40px;height:40px;background:none;border:0;color:rgba(255,255,255,0.7);font-size:26px;line-height:1;cursor:pointer;}',
    '.gd-close:hover{color:#FEBD17;}',
    '.gd-panel h2{font-size:28px;line-height:1.1;font-weight:800;margin:0 0 8px;color:#fff;letter-spacing:-0.01em;}',
    '.gd-sub{font-size:15px;line-height:1.5;color:rgba(255,255,255,0.65);margin:0 0 22px;}',
    '.gd-form{display:grid;grid-template-columns:1fr 1fr;gap:14px;}',
    '.gd-field{display:flex;flex-direction:column;gap:6px;}',
    '.gd-field.is-wide{grid-column:1 / -1;}',
    '.gd-field label{font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:rgba(255,255,255,0.6);}',
    '.gd-field input,.gd-field textarea{font:inherit;font-size:16px;color:#fff;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.18);padding:11px 12px;border-radius:0;outline:none;width:100%;box-sizing:border-box;}',
    '.gd-field input:focus,.gd-field textarea:focus{border-color:#FEBD17;}',
    '.gd-field textarea{min-height:92px;resize:vertical;}',
    '.gd-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden;}',
    '.gd-submit{grid-column:1 / -1;margin-top:4px;background:#FEBD17;color:#000d10;border:0;font:inherit;font-size:14px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;padding:15px 20px;cursor:pointer;}',
    '.gd-submit:hover{opacity:0.9;}',
    '.gd-submit[disabled]{opacity:0.6;cursor:wait;}',
    '.gd-error{grid-column:1 / -1;display:none;font-size:14px;color:#ff8a7a;margin:0;}',
    '.gd-error.is-shown{display:block;}',
    '.gd-alt{margin:22px 0 0;padding-top:18px;border-top:1px solid rgba(255,255,255,0.1);font-size:14px;color:rgba(255,255,255,0.6);display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;}',
    '.gd-alt a{color:#fff;text-decoration:underline;text-underline-offset:3px;}',
    '.gd-copy{background:none;border:1px solid rgba(255,255,255,0.25);color:rgba(255,255,255,0.7);font:inherit;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;padding:5px 10px;cursor:pointer;}',
    '.gd-copy:hover{border-color:#FEBD17;color:#FEBD17;}',
    '.gd-done{display:none;text-align:left;}',
    '.gd-done.is-shown{display:block;}',
    '.gd-done p{font-size:16px;line-height:1.55;color:rgba(255,255,255,0.75);margin:0 0 20px;}',
    '.gd-done a{display:inline-block;margin-right:18px;color:#FEBD17;font-weight:700;font-size:14px;letter-spacing:0.04em;text-transform:uppercase;}',
    '@media (max-width:560px){.gd-panel{padding:30px 20px 22px;}.gd-form{grid-template-columns:1fr;}.gd-panel h2{font-size:24px;}}'
  ].join('');

  var overlay, panel, form, errBox, submitBtn, done, lastFocus, source = '';

  function build() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    overlay = document.createElement('div');
    overlay.className = 'gd-overlay';
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="gd-panel" role="dialog" aria-modal="true" aria-labelledby="gd-title">' +
        '<button type="button" class="gd-close" aria-label="Close">&times;</button>' +
        '<div class="gd-body">' +
          '<h2 id="gd-title">Book a demo</h2>' +
          '<p class="gd-sub">Tell us a little about your event or space. We get back to you fast to set up a call and a live demo.</p>' +
          '<form class="gd-form" novalidate>' +
            '<div class="gd-field"><label for="gd-name">Name</label><input id="gd-name" name="name" autocomplete="name" required></div>' +
            '<div class="gd-field"><label for="gd-email">Email</label><input id="gd-email" name="email" type="email" autocomplete="email" required></div>' +
            '<div class="gd-field"><label for="gd-date">Date or timeline</label><input id="gd-date" name="event_date" placeholder="Approx. is fine"></div>' +
            '<div class="gd-field"><label for="gd-city">City / venue</label><input id="gd-city" name="city"></div>' +
            '<div class="gd-field is-wide"><label for="gd-details">What are you planning?</label><textarea id="gd-details" name="details" placeholder="Brand launch, festival, museum or store install, audience size..."></textarea></div>' +
            '<div class="gd-hp" aria-hidden="true"><label>Company URL<input name="company_url" tabindex="-1" autocomplete="off"></label></div>' +
            '<p class="gd-error" role="alert"></p>' +
            '<button type="submit" class="gd-submit">Send request</button>' +
          '</form>' +
          '<p class="gd-alt">Prefer email? <a href="mailto:' + EMAIL + '">' + EMAIL + '</a>' +
            '<button type="button" class="gd-copy">Copy</button>' +
            '<a href="' + PHONE_HREF + '">' + PHONE + '</a></p>' +
        '</div>' +
        '<div class="gd-done" aria-live="polite">' +
          '<h2>Thanks, we got it.</h2>' +
          '<p>We will be in touch soon. In the meantime, have a look at what we have built.</p>' +
          '<a href="/gallery">See the gallery</a><a href="/rentals">Rentals</a>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);

    panel = overlay.querySelector('.gd-panel');
    form = overlay.querySelector('.gd-form');
    errBox = overlay.querySelector('.gd-error');
    submitBtn = overlay.querySelector('.gd-submit');
    done = overlay.querySelector('.gd-done');

    overlay.querySelector('.gd-close').addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    document.addEventListener('keydown', function (e) {
      if (overlay.hidden) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Tab') trapFocus(e);
    });
    overlay.querySelector('.gd-copy').addEventListener('click', function () {
      var btn = this;
      var ok = function () { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = 'Copy'; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(EMAIL).then(ok, ok); else ok();
    });
    form.addEventListener('submit', submit);
  }

  function trapFocus(e) {
    var f = panel.querySelectorAll('button, a, input, textarea');
    var list = Array.prototype.filter.call(f, function (el) { return el.offsetParent !== null && el.tabIndex !== -1; });
    if (!list.length) return;
    var first = list[0], last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function open(from) {
    if (!overlay) build();
    source = from || '';
    lastFocus = document.activeElement;
    overlay.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(function () { overlay.classList.add('is-open'); });
    setTimeout(function () { var n = overlay.querySelector('#gd-name'); if (n && !done.classList.contains('is-shown')) n.focus(); }, 60);
    if (typeof gtag === 'function') gtag('event', 'demo_form_open', { page_path: location.pathname, source: source });
  }

  function close() {
    overlay.classList.remove('is-open');
    document.documentElement.style.overflow = '';
    setTimeout(function () { overlay.hidden = true; }, 250);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function showError(msg) { errBox.textContent = msg; errBox.classList.add('is-shown'); }

  function submit(e) {
    e.preventDefault();
    errBox.classList.remove('is-shown');
    if (form.company_url.value) return;                       // honeypot
    ['name', 'email', 'event_date', 'city', 'details'].forEach(function (n) { form[n].value = form[n].value.trim(); });
    if (!form.name.value.trim()) { showError('Please add your name.'); form.name.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.value.trim())) { showError('Please add a valid email so we can reply.'); form.email.focus(); return; }

    var data = new FormData(form);
    data.append('_subject', 'Demo request from graffitiplus.io');
    data.append('form', 'book-a-demo');
    data.append('page', location.pathname);
    if (source) data.append('clicked', source);

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending...';
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = ctrl && setTimeout(function () { ctrl.abort(); }, 20000);
    fetch(ENDPOINT, { method: 'POST', body: data, headers: { 'Accept': 'application/json' }, signal: ctrl ? ctrl.signal : undefined })
      .then(function (res) {
        if (!res.ok) throw new Error('failed');
        overlay.querySelector('.gd-body').style.display = 'none';
        done.classList.add('is-shown');
        if (typeof gtag === 'function') gtag('event', 'generate_lead', { form: 'book-a-demo', page_path: location.pathname });
      })
      .catch(function () {
        showError('That did not go through. Please email ' + EMAIL + ' or call ' + PHONE + '.');
      })
      .then(function () { clearTimeout(timer); submitBtn.disabled = false; submitBtn.textContent = 'Send request'; });
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('a.nav-cta[href^="mailto:"], [data-demo]');
    if (!t || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    e.stopPropagation();
    open((t.getAttribute('data-demo') || t.textContent || '').trim().slice(0, 40));
  }, true);
})();
