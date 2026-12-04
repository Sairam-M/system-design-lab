/* Widget: send requests through a round robin balancer, with a server that can be down and an optional health check. */
(function () {
  var T = Shell.makeT({
    en: {
      send: 'Send a request',
      down: 'Server B is down',
      hc: 'Health check is on',
      start: 'Tap to send requests. They go to A, B, C in turn. Then switch B off and keep tapping.',
      ok: 'Request {n} went to server {s} and was answered.',
      fail: 'Request {n} went to server {s}, which is down. The user got an error.',
      skipped: 'Request {n} went to server {s}. The health check had removed B, so nobody was sent there.',
      info: 'Answered: A {a}, B {b}, C {c} · errors: {e}'
    },
    ta: {
      send: 'Request அனுப்பு',
      down: 'Server B down',
      hc: 'Health check ON',
      start: 'Requests அனுப்ப tap பண்ணுங்க. அவை A, B, C னு மாத்தி மாத்தி போகும். அப்புறம் B ஐ off பண்ணிட்டு tap பண்ணிட்டே இருங்க.',
      ok: 'Request {n}, server {s} க்கு போச்சு, answer கிடைச்சது.',
      fail: 'Request {n}, server {s} க்கு போச்சு, அது down. User க்கு error கிடைச்சது.',
      skipped: 'Request {n}, server {s} க்கு போச்சு. Health check, B ஐ நீக்கிடுச்சு, அதனால அங்க யாரும் அனுப்பப்படல.',
      info: 'Answer ஆனவை: A {a}, B {b}, C {c} · errors: {e}'
    }
  });
  Shell.widgets['lb-tap'] = {
    mount: function (host) {
      var names = ['A', 'B', 'C'], cnt = [0, 0, 0], errs = 0, n = 0, next = 0, down = false, hc = false;
      var info = Shell.el('p', 'note');
      var seg = Shell.el('div', 'seg'); seg.style.marginBottom = '10px';
      var bDown = Shell.el('button', null, T('down')); bDown.type = 'button';
      var bHc = Shell.el('button', null, T('hc')); bHc.type = 'button';
      seg.appendChild(bDown); seg.appendChild(bHc);
      var btn = Shell.el('button', 'btn', T('send')); btn.type = 'button';
      var out = Shell.el('p', 'coach'); out.setAttribute('aria-live', 'polite'); out.textContent = T('start');
      var row = Shell.el('div', 'row'); row.appendChild(btn);
      host.appendChild(seg); host.appendChild(info); host.appendChild(row); host.appendChild(out);
      function paint() {
        bDown.setAttribute('aria-pressed', down ? 'true' : 'false'); bHc.setAttribute('aria-pressed', hc ? 'true' : 'false');
        info.textContent = T('info', { a: cnt[0], b: cnt[1], c: cnt[2], e: errs });
      }
      bDown.addEventListener('click', function () { down = !down; paint(); });
      bHc.addEventListener('click', function () { hc = !hc; paint(); });
      btn.addEventListener('click', function () {
        n++;
        var s = next % 3; next++;
        var skipped = false;
        if (hc && down && s === 1) { s = next % 3; next++; skipped = true; }
        if (down && s === 1) { errs++; out.className = 'coach bad'; out.textContent = T('fail', { n: n, s: names[s] }); }
        else { cnt[s]++; out.className = 'coach good'; out.textContent = T(skipped ? 'skipped' : 'ok', { n: n, s: names[s] }); }
        paint();
      });
      paint();
    }
  };
})();
