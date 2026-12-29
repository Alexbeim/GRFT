/* /at-home: the sticker you can tag and the interest-list form.
   A tag is saved only when its maker joins the list: it goes to Kit as short
   text in the field `sticker`, with their answer about showing it in
   `show_sticker`. The tag wall page turns that text back into pictures. */
(function () {
  /* ── WHERE SIGNUPS GO ──
     KIT_FORM_ID: the number of the form in the Kit account (kit.com).
     While it is empty nothing is saved, and the live site says so instead of
     thanking people, so no signup is ever lost quietly. */
  var KIT_FORM_ID = '10397572';
  var EMAIL = 'info@graffitiplus.io';
  var preview = window.AT_HOME_PREVIEW === true;

  /* ── FORM ── */
  var form = document.getElementById('ah-form');
  var err = document.getElementById('ah-err');
  var send = document.getElementById('ah-send');
  var done = document.getElementById('ah-done');

  function fail(msg, field) {
    err.textContent = msg;
    if (field) { field.setAttribute('aria-invalid', 'true'); field.focus(); }
  }
  function thanks() {
    form.hidden = true; document.getElementById('ah-leave').hidden = true; done.hidden = false; done.focus();
    if (typeof gtag === 'function') gtag('event', 'generate_lead', { form: 'at-home-list', page_path: location.pathname });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    err.textContent = '';
    [form.elements.name, form.elements.email].forEach(function (f) { f.removeAttribute('aria-invalid'); f.value = f.value.trim(); });
    if (form.elements.company_url.value) return;               // honeypot
    var name = form.elements.name, email = form.elements.email, ok = form.elements.consent;
    if (!name.value) return fail('Please add your name.', name);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) return fail('Please add a valid email.', email);
    if (!ok.checked) return fail('Tick the box so we can email you.', ok);
    if (preview) return thanks();
    if (!KIT_FORM_ID) return fail('The list is not open yet. Email ' + EMAIL + ' and we will add you.');

    var data = new FormData();
    data.append('email_address', email.value);
    data.append('fields[first_name]', name.value);
    data.append('fields[use]', form.elements.use.value || 'Not said');
    if (kept()) {
      data.append('fields[sticker]', pack());
      data.append('fields[show_sticker]', form.elements.show.checked ? 'Yes' : 'No');
    }
    data.append('fields[consent]', 'Ticked on ' + location.pathname + ' ' + new Date().toISOString());
    send.disabled = true; send.textContent = 'Sending';
    var ctrl = new AbortController(), timer = setTimeout(function () { ctrl.abort(); }, 20000);
    fetch('https://app.kit.com/forms/' + KIT_FORM_ID + '/subscriptions', { method: 'POST', body: data, headers: { Accept: 'application/json' }, signal: ctrl.signal })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (r) {
        /* Kit asks some visitors to prove they are human on its own page first */
        if (r.status === 'quarantined' && /^https:\/\/([a-z0-9-]+\.)*(kit|convertkit)\.com\//.test(r.url || '')) { location.href = r.url; return; }
        if (r.status !== 'success') throw 0;
        thanks();
      })
      .catch(function () { fail('That did not go through. Please try again, or email ' + EMAIL + '.'); })
      .then(function () { clearTimeout(timer); send.disabled = false; send.textContent = 'Get on the list'; });
  });

  /* ── THE STICKER ── a chisel-tip marker on paper, nothing from the product. */
  var cv = document.getElementById('ah-screen'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
  var stage = document.getElementById('ah-stage'), pen = document.getElementById('ah-pen');
  var mini = document.getElementById('ah-mini'), mg = mini.getContext('2d'), tag = document.getElementById('ah-tag');
  /* a saved tag holds an ink's place in this list, so never reorder it */
  var INKS = [['#0b0d10', 'Black'], ['#1d86ff', 'Blue'], ['#f0342b', 'Red'], ['#18b650', 'Green']], TRAY = [2, 3, 1, 0];
  var tags = [], keep = true;                                   // every stroke: {c: ink number, p: [x, y] points}
  var ink = INKS[TRAY[0]][0], TILT = -4 * Math.PI / 180, inked = false, last = null, mid = null, hand = null;
  var N = 15, NIB = 38, SLANT = 24 * Math.PI / 180, dry = [];     // a row of N fibres along the cut edge of the drawn tip
  for (var i = 0; i < N; i++) dry.push(110 + Math.random() * 260);

  function at(e) {                                              // undo the sticker's tilt
    var b = cv.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2;
    var c = Math.cos(-TILT), s = Math.sin(-TILT);
    return [(x * c - y * s) / cv.clientWidth * W + W / 2, (x * s + y * c) / cv.clientHeight * H + H / 2];
  }
  function stroke(p) {
    var m = [(last[0] + p[0]) / 2, (last[1] + p[1]) / 2], fast = Math.hypot(p[0] - last[0], p[1] - last[1]);
    g.strokeStyle = ink; g.lineWidth = 8; g.lineCap = g.lineJoin = 'round'; g.beginPath();
    for (var i = 0; i < N; i++) {
      if (fast > dry[i]) continue;                              // a quick flick leaves dry streaks
      var o = (i / (N - 1) - 0.5) * NIB, ox = o * Math.cos(SLANT), oy = o * Math.sin(SLANT);
      g.moveTo(mid[0] + ox, mid[1] - oy); g.quadraticCurveTo(last[0] + ox, last[1] - oy, m[0] + ox, m[1] - oy);
    }
    g.stroke();
    last = p; mid = m;
  }
  /* ── THE TAG AS TEXT ── 1, then per stroke: "." ink x x y y and one character
     each for the steps in x and y, on a 640 x 400 grid; "~" closes it, so a cut
     text can be told from a whole one. Kit held 3,003 characters in a test on
     29 December 2026, so a busy tag is drawn with fewer points to stay under. */
  var ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_', ROOM = 3000;
  function thin(p, eps) {
    if (p.length < 3) return p;
    var a = p[0], b = p[p.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], len = dx * dx + dy * dy, far = 0, k = 0;
    for (var i = 1; i < p.length - 1; i++) {
      var t = len ? Math.max(0, Math.min(1, ((p[i][0] - a[0]) * dx + (p[i][1] - a[1]) * dy) / len)) : 0;
      var d = Math.hypot(p[i][0] - a[0] - t * dx, p[i][1] - a[1] - t * dy);
      if (d > far) { far = d; k = i; }
    }
    return far <= eps ? [a, b] : thin(p.slice(0, k + 1), eps).slice(0, -1).concat(thin(p.slice(k), eps));
  }
  function pair(n) { return ABC[n >> 6] + ABC[n & 63]; }
  function text(list, eps) {
    return '1' + list.map(function (s) {
      var q = thin(s.p, eps).map(function (o) { return [Math.max(0, Math.min(639, Math.round(o[0] / 2))), Math.max(0, Math.min(399, Math.round(o[1] / 2)))]; });
      var x = q[0][0], y = q[0][1], t = '.' + s.c + pair(x) + pair(y);
      q.slice(1).forEach(function (o) {
        var n = Math.ceil(Math.max(Math.abs(o[0] - x), Math.abs(o[1] - y)) / 31), sx = x, sy = y;
        for (var i = 1; i <= n; i++) {
          var nx = Math.round(sx + (o[0] - sx) * i / n), ny = Math.round(sy + (o[1] - sy) * i / n);
          t += ABC[nx - x + 32] + ABC[ny - y + 32]; x = nx; y = ny;
        }
      });
      return t;
    }).join('') + '~';
  }
  function pack() {
    var eps = 1.5, list = tags.slice(), t = text(list, eps);
    while (t.length > ROOM && eps < 14) t = text(list, eps *= 1.4);
    while (t.length > ROOM) { list.pop(); t = text(list, eps); }
    return t;
  }
  function kept() { return inked && keep; }

  var note = document.getElementById('ah-note'), show = document.getElementById('ah-show-row');
  document.getElementById('ah-leave').onclick = function () { keep = !keep; copy(); };
  function copy() {
    note.hidden = !inked; show.hidden = !kept();
    if (!kept()) form.elements.show.checked = false;
    note.firstElementChild.textContent = keep ? 'Your tag gets saved with your signup.' : 'Your tag stays out. Nothing you drew gets saved.';
    note.lastElementChild.textContent = keep ? 'Leave my tag out' : 'Put my tag back in';
    mg.clearRect(0, 0, mini.width, mini.height);
    if (kept()) mg.drawImage(cv, 0, 0, mini.width, mini.height);
    var t = kept() ? '' : form.elements.name.value.trim().split(/\s+/)[0].slice(0, 14);
    tag.textContent = t; tag.style.fontSize = Math.min(34, 165 / Math.max(t.length, 1)) + 'cqw';
  }
  /* while drawing, the marker sits where the ink ends, half a step behind the pointer */
  function hold(e) { var b = stage.getBoundingClientRect(); pen.style.transform = 'translate(' + (e.clientX - b.left) + 'px,' + (e.clientY - b.top) + 'px)'; }
  function rest() { pen.classList.remove('on', 'down'); pen.style.transform = 'translate(' + stage.clientWidth * 0.66 + 'px,' + stage.clientHeight * 0.83 + 'px)'; }
  function lift() { if (!last) return; stroke(last); last = null; pen.classList.remove('down'); copy(); }

  cv.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    cv.setPointerCapture(e.pointerId); inked = true; hand = e; last = mid = at(e); tags.push({ c: INKS.findIndex(function (c) { return c[0] === ink; }), p: [last] }); stroke(last);
    pen.classList.add('on', 'down'); hold(e);
  });
  cv.addEventListener('pointermove', function (e) {
    if (!last && e.pointerType !== 'mouse') return;
    pen.classList.add('on');
    if (!last) return hold(e);
    var tip = e;
    (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (q) { var o = at(q); tags[tags.length - 1].p.push(o); stroke(o); tip = { clientX: (hand.clientX + q.clientX) / 2, clientY: (hand.clientY + q.clientY) / 2 }; hand = q; });
    hold(tip);
  });
  cv.addEventListener('pointerup', function (e) { lift(); if (e.pointerType !== 'mouse') rest(); });
  cv.addEventListener('pointercancel', function () { lift(); rest(); });
  cv.addEventListener('pointerleave', function () { if (!last) rest(); });
  addEventListener('resize', rest);
  form.elements.name.addEventListener('input', copy);

  var bar = document.getElementById('ah-tools');
  /* the tail end of the same marker, standing in the tray */
  var USE = '<use href="#grft" class="C" width="92" height="38.1" transform="translate(5 114) rotate(-90)"/>', BODY = 'M2 140V19c0-3 2-5 5-5h34c3 0 5 2 5 5v121Z';
  var CAP = '<svg viewBox="0 0 48 140" aria-hidden="true"><path class="trim" d="M7 16V8c0-4 3-7 7-7h20c4 0 7 3 7 7v8Z"/><path d="M7 16V8c0-4 3-7 7-7h20c4 0 7 3 7 7v8Z" fill="url(#pb)"/>' +
    '<path d="' + BODY + '" fill="#eef5f5" fill-opacity=".62"/><path d="M4 21q10-4 20 0t20 0v129H4Z" fill="currentColor"/>' + USE.replace('C', 't-black') +
    '<g class="t-wet" clip-path="url(#ah-tray-wet)">' + USE.replace('C', 't-white') + '</g><path d="' + BODY + '" fill="url(#pg)" stroke="#fff" stroke-opacity=".5"/></svg>';
  /* on black paint the black tag would vanish, so the part under paint turns white */
  function tagOn(node, c) { node.classList.toggle('black-ink', c === INKS[0]); }
  TRAY.forEach(function (n) {
    var c = INKS[n], b = document.createElement('button');
    b.type = 'button'; b.className = 'ah-m'; b.style.setProperty('--c', c[0]); tagOn(b, c); b.setAttribute('aria-label', c[1] + ' marker');
    b.setAttribute('aria-pressed', c[0] === ink); b.innerHTML = CAP;
    b.onclick = function () { ink = pen.style.color = c[0]; tagOn(pen, c); bar.querySelectorAll('[aria-pressed]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); }); };
    bar.appendChild(b);
  });
  var fresh = document.createElement('button');
  fresh.type = 'button'; fresh.className = 'ah-buff'; fresh.textContent = 'New sticker';
  fresh.onclick = function () { g.clearRect(0, 0, W, H); inked = false; keep = true; tags = []; copy(); };
  bar.appendChild(fresh);

  pen.style.color = ink; tagOn(pen, INKS[TRAY[0]]); rest(); copy();
})();
