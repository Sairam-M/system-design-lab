/* Widget: a 3-slot cache you can request items from, with a choice of eviction policy. */
(function () {
  var T = Shell.makeT({
    en: {
      policy: 'Eviction policy',
      start: 'The cache holds 3 items and starts empty. Tap items to request them.',
      hit: 'Hit. {k} was already in the cache.',
      miss: 'Miss. {k} was fetched and added.',
      missEv: 'Miss. {k} was added, and {e} was evicted to make room.',
      note: 'Hits: {h} · misses: {m}',
      empty: 'empty'
    },
    ta: {
      policy: 'Eviction policy',
      start: 'Cache ல 3 items வைக்கலாம், காலியா ஆரம்பிக்குது. Items ஐ request பண்ண tap பண்ணுங்க.',
      hit: 'Hit. {k} ஏற்கனவே cache ல இருந்தது.',
      miss: 'Miss. {k} ஐ fetch பண்ணி சேத்தாச்சு.',
      missEv: 'Miss. {k} ஐ சேத்தாச்சு, இடம் குடுக்க {e} evict ஆச்சு.',
      note: 'Hits: {h} · misses: {m}',
      empty: 'காலி'
    }
  });
  Shell.widgets['evict-tap'] = {
    mount: function (host) {
      var SIZE = 3, items = ['A', 'B', 'C', 'D', 'E'], policy = 'lru', cache = [], clock = 0, hits = 0, misses = 0;
      var seg = Shell.el('div', 'seg'); seg.setAttribute('role', 'radiogroup'); seg.style.marginBottom = '10px';
      var pb = {};
      ['fifo', 'lru', 'lfu'].forEach(function (p) {
        var b = Shell.el('button', null, p.toUpperCase()); b.type = 'button'; b.setAttribute('role', 'radio');
        b.addEventListener('click', function () { policy = p; cache = []; hits = 0; misses = 0; out.className = 'coach'; out.textContent = T('start'); paint(); });
        seg.appendChild(b); pb[p] = b;
      });
      var slots = Shell.el('div', 'row'); slots.style.margin = '6px 0';
      var info = Shell.el('p', 'note');
      var reqRow = Shell.el('div', 'seg');
      items.forEach(function (k) {
        var b = Shell.el('button', null, k); b.type = 'button';
        b.addEventListener('click', function () { request(k); });
        reqRow.appendChild(b);
      });
      var out = Shell.el('p', 'coach'); out.setAttribute('aria-live', 'polite'); out.textContent = T('start');
      host.appendChild(seg); host.appendChild(slots); host.appendChild(info); host.appendChild(reqRow); host.appendChild(out);
      function paint() {
        Object.keys(pb).forEach(function (p) { pb[p].setAttribute('aria-checked', policy === p ? 'true' : 'false'); });
        slots.textContent = '';
        for (var i = 0; i < SIZE; i++) {
          var c = cache[i]; var s = Shell.el('span', 'pill ' + (c ? 'pass' : ''), c ? c.k + (policy === 'lfu' ? ' ×' + c.f : '') : T('empty'));
          s.style.minWidth = '56px'; s.style.textAlign = 'center'; slots.appendChild(s);
        }
        info.textContent = T('note', { h: hits, m: misses });
      }
      function request(k) {
        clock++;
        var hit = null; cache.forEach(function (c) { if (c.k === k) hit = c; });
        if (hit) { hit.f++; hit.used = clock; hits++; out.className = 'coach good'; out.textContent = T('hit', { k: k }); }
        else {
          misses++; var ev = null;
          if (cache.length >= SIZE) {
            var v = 0;
            for (var j = 1; j < cache.length; j++) {
              var a = cache[j], b = cache[v], worse;
              if (policy === 'fifo') worse = a.added < b.added;
              else if (policy === 'lru') worse = a.used < b.used;
              else worse = a.f < b.f || (a.f === b.f && a.used < b.used);
              if (worse) v = j;
            }
            ev = cache.splice(v, 1)[0].k;
          }
          cache.push({ k: k, f: 1, added: clock, used: clock });
          out.className = 'coach bad'; out.textContent = ev ? T('missEv', { k: k, e: ev }) : T('miss', { k: k });
        }
        paint();
      }
      paint();
    }
  };
})();
