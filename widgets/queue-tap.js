/* Widget: a tiny order queue you can feed. One worker takes one order every 2 seconds. */
(function () {
  var T = Shell.makeT({
    en: {
      send: 'Place an order',
      start: 'Tap to place orders. Checkout answers you straight away, and the worker handles the email in the background.',
      sent: 'Order placed. You got your confirmation at once, the email is waiting in the queue.',
      info: 'Waiting in the queue: {q} · emails sent: {d} · the worker sends one every {s} seconds'
    },
    ta: {
      send: 'Order பண்ணு',
      start: 'Orders போட tap பண்ணுங்க. Checkout உங்களுக்கு உடனே பதில் சொல்லிடும், email ஐ worker பின்னாடி handle பண்ணும்.',
      sent: 'Order போட்டாச்சு. Confirmation உடனே கிடைச்சுடுச்சு, email queue ல காத்திருக்கு.',
      info: 'Queue ல காத்திருக்கிறது: {q} · அனுப்பின emails: {d} · Worker ஒவ்வொரு {s} seconds க்கும் ஒண்ணு அனுப்பும்'
    }
  });
  Shell.widgets['queue-tap'] = {
    mount: function (host, config) {
      var every = config.every || 2, q = 0, done = 0, acc = 0, last = Date.now();
      var row = Shell.el('div', 'tokrow'); row.setAttribute('aria-hidden', 'true');
      var info = Shell.el('p', 'note'); info.setAttribute('aria-live', 'off');
      var btn = Shell.el('button', 'btn', T('send')); btn.type = 'button';
      var out = Shell.el('p', 'coach'); out.setAttribute('aria-live', 'polite'); out.textContent = T('start');
      var brow = Shell.el('div', 'row'); brow.appendChild(btn);
      host.appendChild(row); host.appendChild(info); host.appendChild(brow); host.appendChild(out);
      function work() {
        var now = Date.now(); acc += (now - last) / 1000; last = now;
        while (acc >= every) { acc -= every; if (q > 0) { q--; done++; } else acc = 0; }
        if (q === 0) acc = 0;
      }
      function paint() {
        row.textContent = '';
        for (var i = 0; i < Math.min(q, 40); i++) { var d = document.createElement('i'); d.className = 'on'; row.appendChild(d); }
        info.textContent = T('info', { q: q, d: done, s: every });
      }
      btn.addEventListener('click', function () { work(); q++; out.className = 'coach good'; out.textContent = T('sent'); paint(); });
      var timer = setInterval(function () { if (!host.isConnected) { clearInterval(timer); return; } work(); paint(); }, 250);
      paint();
    }
  };
})();
