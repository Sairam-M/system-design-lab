/* Widget: a real-time token bucket you can tap. */
(function () {
  var T = Shell.makeT({
    en: {
      send: 'Send a request',
      start: 'The bucket is full. Tap as fast as you like.',
      ok: 'Allowed. One token used.',
      no: '429 Too Many Requests. The bucket is empty, wait for a token to drip back.',
      info: 'Tokens: {t} of {c} · refills {r} a second · allowed {a}, refused {b}'
    },
    ta: {
      send: 'Request அனுப்பு',
      start: 'Bucket நிறைஞ்சிருக்கு. எவ்வளவு வேகமா வேணும்னாலும் tap பண்ணுங்க.',
      ok: 'அனுமதிச்சாச்சு. ஒரு token செலவாயிடுச்சு.',
      no: '429 Too Many Requests. Bucket காலி. ஒரு token திரும்ப வர்ற வரைக்கும் காத்திருங்க.',
      info: 'Tokens: {c} ல {t} · ஒரு second க்கு {r} refill · allowed {a}, refused {b}'
    }
  });
  Shell.widgets['bucket-tap'] = {
    mount: function (host, config) {
      var cap = config.capacity || 5, rate = config.rate || 1;
      var tokens = cap, last = Date.now(), allowed = 0, refused = 0;
      var tokRow = Shell.el('div', 'tokrow'); tokRow.setAttribute('aria-hidden', 'true');
      var dots = [];
      for (var i = 0; i < cap; i++) { var d = document.createElement('i'); tokRow.appendChild(d); dots.push(d); }
      var info = Shell.el('p', 'note'); info.setAttribute('aria-live', 'off');
      var btn = Shell.el('button', 'btn', T('send')); btn.type = 'button';
      var out = Shell.el('p', 'coach'); out.setAttribute('aria-live', 'polite'); out.textContent = T('start');
      var row = Shell.el('div', 'row'); row.appendChild(btn);
      host.appendChild(tokRow); host.appendChild(info); host.appendChild(row); host.appendChild(out);

      function refill() {
        var now = Date.now();
        tokens = Math.min(cap, tokens + (now - last) / 1000 * rate);
        last = now;
      }
      function paint() {
        dots.forEach(function (d, i) { d.className = i < Math.floor(tokens) ? 'on' : ''; });
        info.textContent = T('info', { t: tokens.toFixed(1), c: cap, r: rate, a: allowed, b: refused });
      }
      btn.addEventListener('click', function () {
        refill();
        if (tokens >= 1) {
          tokens -= 1; allowed++;
          out.className = 'coach good'; out.textContent = T('ok');
        } else {
          refused++;
          out.className = 'coach bad'; out.textContent = T('no');
        }
        paint();
      });
      var timer = setInterval(function () {
        if (!host.isConnected) { clearInterval(timer); return; }
        refill(); paint();
      }, 200);
      paint();
    }
  };
})();
