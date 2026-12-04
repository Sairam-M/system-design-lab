/* Activity: "Eviction arena". Compare FIFO, LRU and LFU on one request stream with a scan and a change of trend, and size the cache. en/ta tables. */
(function () {
  /*SIM_START*/
  var EV = { A_END: 100, SCAN_END: 160, TOTAL: 260, SEED: 11, W: [30,20,15,10,8,7,5,5], MIN_ALL: 0.6, MIN_SCAN: 0.7, MIN_TREND: 0.45, MAX_SIZE: 12 };
  function makeStream() {
    var seed = EV.SEED, s = [], i, scan = 0;
    function rnd() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed >>> 8) / 16777216; }
    function hot(prefix) { var r = rnd() * 100, c = 0; for (var k = 0; k < EV.W.length; k++) { c += EV.W[k]; if (r < c) return prefix + k; } return prefix + '7'; }
    for (i = 0; i < EV.TOTAL; i++) {
      if (i < EV.A_END) s.push({ k: hot('a'), ph: 0 });
      else if (i < EV.SCAN_END) s.push(i % 3 === 0 ? { k: hot('a'), ph: 1, hotreq: true } : { k: 's' + (scan++), ph: 1 });
      else s.push(i % 5 === 0 ? { k: hot('a'), ph: 2, old: true } : { k: hot('b'), ph: 2 });
    }
    return s;
  }
  function evictSim(o) {
    var stream = makeStream(), cache = [], hits = 0, scanHot = 0, scanHotHit = 0, trend = 0, trendHit = 0, snap = [];
    var size = o.size, policy = o.policy;
    stream.forEach(function (r, i) {
      var idx = -1; for (var j = 0; j < cache.length; j++) if (cache[j].k === r.k) { idx = j; break; }
      var hit = idx >= 0;
      if (hit) { cache[idx].f++; cache[idx].used = i; hits++; }
      else {
        if (cache.length >= size) {
          var v = 0;
          for (var j2 = 1; j2 < cache.length; j2++) {
            var a = cache[j2], b = cache[v], worse;
            if (policy === 'fifo') worse = a.added < b.added;
            else if (policy === 'lru') worse = a.used < b.used;
            else worse = a.f < b.f || (a.f === b.f && a.used < b.used);
            if (worse) v = j2;
          }
          cache.splice(v, 1);
        }
        cache.push({ k: r.k, f: 1, added: i, used: i });
      }
      if (r.hotreq) { scanHot++; if (hit) scanHotHit++; }
      if (i >= EV.SCAN_END + 40 && r.ph === 2 && !r.old) { trend++; if (hit) trendHit++; }
      if (i === EV.SCAN_END - 1) snap = cache.map(function (c) { return c.k; });
    });
    var all = hits / stream.length, scan = scanHot ? scanHotHit / scanHot : 0, tr = trend ? trendHit / trend : 0;
    var tests = [{ id: 'all', pass: all >= EV.MIN_ALL }, { id: 'scan', pass: scan >= EV.MIN_SCAN }, { id: 'trend', pass: tr >= EV.MIN_TREND }, { id: 'size', pass: size <= EV.MAX_SIZE }];
    return { all: all, scan: scan, trend: tr, snap: snap, tests: tests, passed: tests.filter(function (x) { return x.pass; }).length };
  }
  /*SIM_END*/

  var T = Shell.makeT({
    en: {
      predictFirst: 'Predict first',
      skip: 'Skip and just play',
      right: 'Right. ', notQuite: 'Not quite. ',
      predQ: 'Customers keep asking for the same 8 popular products. Then a nightly job reads 60 different products, once each, while customers carry on. The cache uses LRU and holds 8 items. What happens to the popular products during the job?',
      predO0: 'They stay, because LRU keeps recently used items',
      predO1: 'They get pushed out by the one-time products',
      predO2: 'LRU notices the job is a scan and ignores it',
      predO3: 'They stay, because the cache is exactly the size of the popular set',
      predExplain: 'LRU removes whatever was used longest ago. Each one-time product is, for a moment, the most recently used, so it pushes something out, and soon the popular ones are gone. This is called scan pollution. Now compare the policies below.',
      polLabel: 'Eviction policy',
      polNote: 'FIFO removes the oldest entry. LRU removes the one used longest ago. LFU removes the one used least often.',
      sizeLabel: 'Cache size', sizeUnit: ' slots', sizeNote: 'Each slot holds one item. More slots cost more memory, and the budget is {n}.',
      snapTitle: 'The cache at the end of the scan',
      snapNote: '{h} popular items and {s} one-time items are in the cache.',
      legHot: 'popular item', legOnce: 'one-time item from the scan',
      curveTitle: 'Overall hit rate at each cache size, {a} to {b} slots (green is your size)',
      lAll: 'Overall hit rate is at least {n}%',
      lScan: 'Popular items survive the scan: at least {n}% of their requests are hits during it',
      lTrend: 'New favourites get cached: at least {n}% hits on them after the trend changes',
      lSize: 'Within the memory budget: {n} slots or fewer',
      vAll: '{n}% hits',
      vScan: '{n}% of popular requests were hits',
      vTrend: '{n}% hits on the new favourites',
      vSize: '{n} slots',
      pass: 'Pass', fail: 'Fail',
      score: '{n} of 4 tests passing',
      testsNote: 'Passing all four completes this step.',
      live: 'Hit rate {a}% · during the scan {b}% · new trend {c}% · {n} of 4 passing',
      cSize: 'Over the memory budget. Every slot costs money, so a bigger cache is not free. Try a smaller one.',
      cScanFifo: 'FIFO ignores how often an item is used, so even a popular item is removed once it is the oldest, and the scan items push the rest out.',
      cScanLru: 'The one-time scan items push the popular ones out. LRU treats a brand new item as important, so a long scan of items nobody will ask for again flushes the cache. Only a much bigger cache would survive it.',
      cTrend: 'LFU protects the old favourites so well that the new ones struggle to get in: their high counts from before keep them in the cache. A bigger cache has room for both.',
      cAll: 'Too many misses overall. More slots help, up to the budget.',
      cPass: 'LFU keeps the items requested most often, so the one-time scan items cannot push them out, and the new favourites get in once there is room. Real caches often add ageing so old favourites fade, which is why LFU alone is slow to adapt.',
      cStart: 'Pick a policy and a size.'
    },
    ta: {
      predictFirst: 'முதல்ல predict பண்ணுங்க',
      skip: 'Skip பண்ணிட்டு நேரா விளையாடலாம்',
      right: 'சரி. ', notQuite: 'கொஞ்சம் தப்பு. ',
      predQ: 'Customers திரும்ப திரும்ப அதே 8 popular products ஐ கேக்கறாங்க. அப்புறம் ஒரு nightly job 60 வெவ்வேற products ஐ ஒவ்வொண்ணும் ஒரே ஒரு தடவை படிக்குது, customers உம் தொடர்ந்து வராங்க. Cache LRU use பண்ணுது, 8 items வைக்கலாம். Job ஓடும்போது popular products க்கு என்ன ஆகும்?',
      predO0: 'அவை இருக்கும், ஏன்னா LRU சமீபத்துல use ஆனதை வச்சுக்கும்',
      predO1: 'ஒரு தடவை மட்டும் வர்ற products அவற்றை வெளிய தள்ளிடும்',
      predO2: 'இது scan ன்னு LRU கண்டுபிடிச்சு அதை ignore பண்ணும்',
      predO3: 'அவை இருக்கும், ஏன்னா cache popular set ஓட அதே அளவு',
      predExplain: 'LRU, ரொம்ப நேரத்துக்கு முன்னாடி use ஆனதை remove பண்ணும். ஒவ்வொரு ஒரு தடவை மட்டும் வர்ற product உம் ஒரு நிமிஷத்துக்கு மிக சமீபத்துல use ஆனதா இருக்கும், அதனால ஏதாவது ஒண்ணை வெளிய தள்ளும், சீக்கிரமே popular ஆனவை போயிடும். இதுக்கு scan pollution ன்னு பேரு. இப்போ கீழ policies ஐ ஒப்பிட்டு பாருங்க.',
      polLabel: 'Eviction policy',
      polNote: 'FIFO ரொம்ப பழைய entry ஐ remove பண்ணும். LRU ரொம்ப நேரத்துக்கு முன்னாடி use ஆனதை remove பண்ணும். LFU ரொம்ப குறைவா use ஆனதை remove பண்ணும்.',
      sizeLabel: 'Cache size', sizeUnit: ' slots', sizeNote: 'ஒவ்வொரு slot உம் ஒரு item ஐ வச்சுக்கும். Slots கூட கூட memory செலவும் கூடும், budget {n}.',
      snapTitle: 'Scan முடியும்போது cache',
      snapNote: 'Cache ல {h} popular items உம், {s} ஒரு தடவை மட்டும் வந்த items உம் இருக்கு.',
      legHot: 'popular item', legOnce: 'scan ல இருந்து ஒரு தடவை வந்த item',
      curveTitle: 'ஒவ்வொரு cache size லயும் மொத்த hit rate, {a} முதல் {b} slots வரை (பச்சை தான் உங்க size)',
      lAll: 'மொத்த hit rate குறைஞ்சது {n}% இருக்கணும்',
      lScan: 'Popular items scan ஐ தாண்டி இருக்கணும்: அப்போ அவற்றோட requests ல குறைஞ்சது {n}% hits ஆ இருக்கணும்',
      lTrend: 'புது favourites cache ஆகணும்: trend மாறினதுக்கு அப்புறம் அவற்றுக்கு குறைஞ்சது {n}% hits வரணும்',
      lSize: 'Memory budget க்குள்ள: {n} slots அல்லது குறைவு',
      vAll: '{n}% hits',
      vScan: 'Popular requests ல {n}% hits',
      vTrend: 'புது favourites க்கு {n}% hits',
      vSize: '{n} slots',
      pass: 'Pass', fail: 'Fail',
      score: '4 tests ல {n} pass ஆகுது',
      testsNote: 'நாலும் pass ஆனா இந்த step முடிஞ்சது.',
      live: 'Hit rate {a}% · scan ஓடும்போது {b}% · புது trend {c}% · 4 ல {n} pass',
      cSize: 'Memory budget ஐ தாண்டிடுச்சு. ஒவ்வொரு slot க்கும் காசு ஆகும், அதனால பெரிய cache இலவசம் இல்ல. சின்னதா try பண்ணுங்க.',
      cScanFifo: 'FIFO ஒரு item எவ்வளவு தடவை use ஆகுதுன்னு பாக்காது, அதனால popular item ஆ இருந்தாலும் அது ரொம்ப பழசானதும் remove ஆயிடும், scan items மத்தவற்றை வெளிய தள்ளிடும்.',
      cScanLru: 'ஒரு தடவை மட்டும் வர்ற scan items popular ஆனவற்றை வெளிய தள்ளுது. LRU, புது item ஐ முக்கியமானதா நினைக்கும், அதனால யாருமே திரும்ப கேக்காத items ஓட நீண்ட scan cache ஐ கழுவி விட்டுடும். ரொம்ப பெரிய cache தான் இதை தாண்டும்.',
      cTrend: 'LFU பழைய favourites ஐ ரொம்ப நல்லா பாதுகாக்கிறதால, புதுசுங்க உள்ள வர சிரமப்படுது: முன்னாடி வாங்கின அதிக counts அவற்றை cache ல வச்சிருக்கு. பெரிய cache ல ரெண்டுக்கும் இடம் இருக்கும்.',
      cAll: 'மொத்தத்துல misses அதிகம். Slots கூட்டுனா உதவும், budget வரைக்கும்.',
      cPass: 'LFU அதிகமா கேக்கப்படுற items ஐ வச்சுக்கும், அதனால ஒரு தடவை மட்டும் வர்ற scan items அவற்றை வெளிய தள்ள முடியாது, இடம் இருக்கும்போது புது favourites உள்ள வந்துடும். நிஜ caches ல பெரும்பாலும் ageing சேப்பாங்க, அப்போ பழைய favourites மங்கிப்போகும், அதனால தான் LFU மட்டும் மாற்றத்துக்கு மெதுவா இருக்கும்.',
      cStart: 'ஒரு policy ஐயும் ஒரு size ஐயும் தேர்ந்தெடுங்க.'
    }
  });

  var el = function (tag, c, x) { return Shell.el(tag, c, x); };
  function applyConfig(cfg) { var o = cfg.sim || {}; for (var k in o) EV[k] = o[k]; }
  function pc(x) { return Math.round(x * 100); }
  function bars(title, data, current) {
    var wrap = el('div', 'tlwrap'); wrap.appendChild(el('div', 'tltitle', title));
    var tl = el('div', 'tl'); tl.setAttribute('aria-hidden', 'true');
    data.forEach(function (d) {
      var col = el('div', 'col'); var a = document.createElement('i');
      a.className = d.size === current ? 'ok' : 'abuse'; a.style.height = Math.max(2, d.v * 100) + '%';
      col.appendChild(a); tl.appendChild(col);
    });
    wrap.appendChild(tl); return wrap;
  }

  function mount(host, cfg, ctx) {
    applyConfig(cfg);
    var S = { policy: 'lru', size: 8 };
    var uid = 'ev' + Math.random().toString(36).slice(2, 6);

    var prob = el('div', 'card'); prob.appendChild(el('h2', null, cfg.title));
    cfg.intro.forEach(function (x) { prob.appendChild(el('p', null, x)); });
    prob.appendChild(el('p', 'note', cfg.modelNote));
    host.appendChild(prob);

    var predCard = el('div', 'card'); predCard.appendChild(el('h3', null, T('predictFirst')));
    var predQ = el('p', null, T('predQ')); predQ.id = uid + 'q'; predCard.appendChild(predQ);
    var predOpts = el('div', 'seg'); predOpts.setAttribute('role', 'group'); predOpts.setAttribute('aria-labelledby', predQ.id); predCard.appendChild(predOpts);
    var predOut = el('p', 'coach'); predOut.hidden = true; predOut.setAttribute('aria-live', 'polite'); predCard.appendChild(predOut);
    var skipRow = el('div', 'row'); skipRow.style.marginTop = '12px';
    var skip = el('button', 'btn ghost small', T('skip')); skip.type = 'button'; skipRow.appendChild(skip); predCard.appendChild(skipRow);
    host.appendChild(predCard);

    var body = el('div'); host.appendChild(body);
    var live = el('div', 'live'); body.appendChild(live);

    var cCard = el('div', 'card');
    var c1 = el('div', 'ctl'); var h1 = el('div', 'ctl-head'); var pl = el('span', null, T('polLabel')); pl.id = uid + 'p'; h1.appendChild(pl);
    var polSeg = el('div', 'seg'); polSeg.setAttribute('role', 'radiogroup'); polSeg.setAttribute('aria-labelledby', pl.id);
    c1.appendChild(h1); c1.appendChild(polSeg); c1.appendChild(el('span', 'note', T('polNote'))); cCard.appendChild(c1);
    var polBtns = {};
    [['fifo', 'FIFO'], ['lru', 'LRU'], ['lfu', 'LFU']].forEach(function (p) {
      var b = el('button', null, p[1]); b.type = 'button'; b.setAttribute('role', 'radio');
      b.addEventListener('click', function () { S.policy = p[0]; paint(); });
      polSeg.appendChild(b); polBtns[p[0]] = b;
    });
    var c2 = el('div', 'ctl'); c2.style.marginBottom = '0'; var h2 = el('div', 'ctl-head');
    var sl = el('label', null, T('sizeLabel')); sl.htmlFor = uid + 's'; var sVal = el('span', 'num'); h2.appendChild(sl); h2.appendChild(sVal);
    var rng = document.createElement('input'); rng.type = 'range'; rng.id = uid + 's'; rng.min = 2; rng.max = 16; rng.step = 1; rng.value = S.size;
    c2.appendChild(h2); c2.appendChild(rng); c2.appendChild(el('span', 'note', T('sizeNote', { n: EV.MAX_SIZE }))); cCard.appendChild(c2);
    rng.addEventListener('input', function () { S.size = +rng.value; paint(); });
    body.appendChild(cCard);

    var vCard = el('div', 'card'); vCard.appendChild(el('h3', null, T('snapTitle')));
    var chips = el('div', 'row'); chips.style.gap = '6px'; vCard.appendChild(chips);
    var snapNote = el('p', 'note'); snapNote.style.marginTop = '8px'; vCard.appendChild(snapNote);
    var legend = el('p', 'legend');
    [['ok', 'legHot'], ['abuse', 'legOnce']].forEach(function (l, i) {
      var k = document.createElement('span'); k.className = 'k ' + l[0]; legend.appendChild(k);
      legend.appendChild(document.createTextNode(T(l[1]) + (i < 1 ? ' ' : '')));
    });
    vCard.appendChild(legend);
    var curveHost = el('div'); curveHost.style.marginTop = '14px'; vCard.appendChild(curveHost);
    var coach = el('p', 'coach'); coach.setAttribute('aria-live', 'polite'); vCard.appendChild(coach);
    body.appendChild(vCard);

    var tCard = el('div', 'card'); var score = el('div', 'score'); var tests = el('ul', 'tests');
    tCard.appendChild(score); tCard.appendChild(tests);
    var tn = el('p', 'note', T('testsNote')); tn.style.margin = '10px 0 0'; tCard.appendChild(tn);
    body.appendChild(tCard);

    function paint() {
      Object.keys(polBtns).forEach(function (k) { polBtns[k].setAttribute('aria-checked', S.policy === k ? 'true' : 'false'); });
      sVal.textContent = S.size + T('sizeUnit');
      var r = evictSim(S);
      chips.textContent = '';
      var hotN = 0, onceN = 0;
      r.snap.slice().sort().forEach(function (k) {
        var hot = k.charAt(0) === 'a'; if (hot) hotN++; else onceN++;
        chips.appendChild(el('span', 'pill ' + (hot ? 'pass' : ''), k));
      });
      snapNote.textContent = T('snapNote', { h: hotN, s: onceN });
      var curve = []; for (var z = 2; z <= 16; z++) curve.push({ size: z, v: evictSim({ policy: S.policy, size: z }).all });
      curveHost.textContent = '';
      curveHost.appendChild(bars(T('curveTitle', { a: 2, b: 16 }), curve, S.size));
      var labels = { all: T('lAll', { n: pc(EV.MIN_ALL) }), scan: T('lScan', { n: pc(EV.MIN_SCAN) }), trend: T('lTrend', { n: pc(EV.MIN_TREND) }), size: T('lSize', { n: EV.MAX_SIZE }) };
      var vals = { all: T('vAll', { n: pc(r.all) }), scan: T('vScan', { n: pc(r.scan) }), trend: T('vTrend', { n: pc(r.trend) }), size: T('vSize', { n: S.size }) };
      tests.textContent = '';
      r.tests.forEach(function (x) {
        var li = el('li'); li.appendChild(el('span', 'what', labels[x.id]));
        li.appendChild(el('span', 'pill ' + (x.pass ? 'pass' : 'fail'), x.pass ? T('pass') : T('fail')));
        li.appendChild(el('span', 'val', vals[x.id])); tests.appendChild(li);
      });
      score.textContent = T('score', { n: r.passed });
      live.textContent = T('live', { a: pc(r.all), b: pc(r.scan), c: pc(r.trend), n: r.passed });
      coach.className = 'coach'; var msg;
      if (r.passed === 4) { coach.classList.add('good'); msg = T('cPass'); }
      else if (!r.tests[3].pass) { coach.classList.add('bad'); msg = T('cSize'); }
      else if (!r.tests[1].pass) { coach.classList.add('bad'); msg = S.policy === 'fifo' ? T('cScanFifo') : T('cScanLru'); }
      else if (!r.tests[2].pass) msg = T('cTrend');
      else msg = T('cAll');
      coach.textContent = msg;
      if (r.passed === 4 && !ctx.isDone()) ctx.done();
    }

    function lock() { body.setAttribute('inert', ''); body.classList.add('locked'); }
    function unlock() { body.removeAttribute('inert'); body.classList.remove('locked'); }
    [0, 1, 2, 3].forEach(function (i) {
      var b = el('button', null, T('predO' + i)); b.type = 'button';
      b.addEventListener('click', function () { answer(i, false); });
      predOpts.appendChild(b);
    });
    function answer(i, restore) {
      Array.prototype.forEach.call(predOpts.children, function (b, j) {
        b.disabled = true;
        if (j === 1) b.style.borderColor = 'var(--good)'; else if (j === i) b.style.borderColor = 'var(--bad)';
        b.setAttribute('aria-pressed', j === i ? 'true' : 'false');
      });
      predOut.hidden = false; predOut.className = 'coach ' + (i === 1 ? 'good' : 'bad');
      predOut.textContent = (i === 1 ? T('right') : T('notQuite')) + T('predExplain');
      skipRow.hidden = true;
      if (!restore) { ctx.data.pred = true; ctx.data.predPick = i; ctx.save(); }
      unlock();
    }
    skip.addEventListener('click', function () { ctx.data.pred = true; ctx.data.predPick = -1; ctx.save(); skipRow.hidden = true; unlock(); });

    paint();
    if (typeof ctx.data.predPick === 'number' && ctx.data.predPick >= 0) answer(ctx.data.predPick, true);
    else if (ctx.data.pred) { skipRow.hidden = true; unlock(); }
    else lock();
  }

  function engineText(cfg) {
    applyConfig(cfg || {});
    return 'var EV = ' + JSON.stringify(EV) + ';\n' + makeStream.toString() + '\n' + evictSim.toString();
  }
  Shell.activities['evict-sim'] = { mount: mount, engineText: engineText };
})();
