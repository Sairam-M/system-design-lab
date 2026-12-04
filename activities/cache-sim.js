/* Activity: cache simulator (predict, play, sale-day call). Configured from JSON; text in en/ta tables. */
(function () {
  /*SIM_START*/
  var SIM = { DATASET: 100, WRITE_SHARE: 0.2, DB_CAP: 3000, COST_GB: 400, BUDGET: 10000, TARGET: 5000,
    MAX_UTIL: 0.75, MAX_LAT: 20, MAX_TTL: 120, CACHE_MS: 2 };
  function ttlFactor(t) { return t / (t + 10); }
  function simulate(o) {
    var reads = o.traffic * (1 - SIM.WRITE_SHARE);
    var writes = o.traffic * SIM.WRITE_SHARE;
    var f = Math.min(1, o.gb / SIM.DATASET);
    var hit = (o.cold || f <= 0) ? 0 : Math.pow(f, 0.14) * ttlFactor(o.ttl);
    var misses = reads * (1 - hit);
    var dbQps = writes + misses;
    var util = dbQps / SIM.DB_CAP;
    var overloaded = util >= 1;
    var failPct = overloaded ? (1 - SIM.DB_CAP / dbQps) * 100 : 0;
    var dbMs = overloaded ? null : 25 / (1 - 0.85 * util);
    var avgMs = overloaded ? null : hit * SIM.CACHE_MS + (1 - hit) * dbMs;
    var cost = o.gb * SIM.COST_GB;
    var tests = [
      { id: 'db', pass: !overloaded && util <= SIM.MAX_UTIL },
      { id: 'lat', pass: !overloaded && avgMs <= SIM.MAX_LAT },
      { id: 'cost', pass: cost <= SIM.BUDGET },
      { id: 'ttl', pass: o.gb === 0 || o.ttl <= SIM.MAX_TTL }
    ];
    var passed = tests.filter(function (t) { return t.pass; }).length;
    return { reads: reads, writes: writes, hit: hit, misses: misses, dbQps: dbQps, util: util,
      overloaded: overloaded, failPct: failPct, avgMs: avgMs, cost: cost, tests: tests, passed: passed };
  }
  /*SIM_END*/

  var T = Shell.makeT({
    en: {
      predictFirst: 'Predict first',
      skip: 'Skip and just play',
      predQ: 'With no cache, {reads} reads and {writes} writes a second hit a database that handles {cap} queries a second. You add a cache that answers {hit}% of reads. What load does the database show?',
      predExplain: 'The cache answers {hit}% of reads, so {left} of the {reads} reads a second still go to the database. Add all {writes} writes, which a cache never removes, and that is {total} of {cap} queries a second, or {pct}%. In the simulator, a {gb} GB cache with a {ttl} TTL reaches about that hit rate and passes {passed} of 4 tests. The controls are set to it below. Change them and try for all four.',
      right: 'Right. ', notQuite: 'Not quite. ',
      controls: 'Controls', cacheSize: 'Cache size', ttl: 'TTL', traffic: 'Traffic',
      coldBtn: 'What if the cache restarts empty?',
      coldOn: 'Cache is restarting empty. Tap to bring it back.',
      testsNote: 'Tests run on the traffic you pick. Passing all four at {target} requests a second completes this step.',
      score: '{n} of 4 tests passing',
      liveNone: 'No cache · database load {util}% · {n} of 4 passing',
      liveHit: 'Hit rate {hit}% · database load {util}% · {n} of 4 passing',
      lDb: 'Database load stays at or under {pct}%',
      lLat: 'Average read under {ms} ms',
      lCost: 'Cache fits the ₹{budget} monthly budget',
      vDb: 'Now {pct}% ({qps} of {cap} queries/s)',
      vLatOver: 'Database overloaded, requests failing',
      vLat: 'Average read {ms} ms, limit {max} ms',
      vCost: '₹{cost} a month, budget ₹{budget}',
      vTtlNone: 'No cache, so nothing is stale',
      vTtl: 'Data up to {ttl} old, limit {limit}',
      pass: 'Pass', fail: 'Fail',
      cold: 'With an empty cache every read goes to the database: {qps} queries a second against a limit of {cap}. ',
      coldFail: 'About {fail}% of requests would fail until the cache refills. This is why teams warm caches before sending traffic.',
      coldOk: 'It copes here, but with little room to spare.',
      over: 'The database is asked for {qps} queries a second but handles {cap}. About {fail}% of requests would fail. ',
      overNone: 'Add a cache to take the reads off it.',
      overSome: 'Grow the cache or keep data longer so more reads become hits.',
      allPass: 'All four tests pass. The cache answers {hit}% of reads, so the database sees {qps} queries a second. ',
      allPassTarget: 'Try the sale-day traffic to see how much headroom you left.',
      allPassSale: 'Sale-day traffic still passes, so this design has headroom.',
      cCost: 'Over budget. Memory has diminishing returns, so a smaller cache may hold most of the benefit.',
      cTtl: 'Prices would be stale for up to {ttl}. The business needs {limit} or less. The longest TTL allowed gives the most hits.',
      cDb: 'Too many reads still reach the database. Raise the hit rate with a bigger cache or a longer TTL, within the freshness limit.',
      cLat: 'Misses are slow, so the average suffers. A higher hit rate pulls it down.',
      optSome: 'A setup passes all four', optNone: 'No setup passes',
      saleSome: 'A passing setup does exist in this model. Pick sale-day traffic above and keep exploring.',
      saleNone: 'Sale day sends {traffic} requests a second, and {writes} of them are writes that always reach the database. That already uses {wpct}% of its {cap} queries a second before the cache helps at all. I tried every cache size up to {gbmax} GB with every TTL. The best case, {gbmax} GB with a 2-minute TTL, leaves the database at {bigpct}% against a {maxutil}% limit and costs ₹{bigcost} a month against a ₹{budget} budget. Inside the budget ({bgb} GB) the database is at {inpct}% of its capacity{fail}. When one cache cannot meet the target, a good answer names the limit that breaks and what would have to change: more database capacity (for example read replicas), a bigger budget, or accepting slower reads.',
      requestsFail: ', so requests fail',
      dReqs: '{n} requests/s', dReads: 'reads {n}/s', dMiss: 'misses {n}/s',
      dNone: 'none', dEmpty: 'Cache (empty)', dCache: 'Cache', dHit: '{gb} GB · hit rate {h}%', dLoad: 'load {p}% of {cap}/s',
      dAria: 'Diagram: shoppers send reads to the cache and writes to the database; cache misses go to the database.'
    },
    ta: {
      predictFirst: 'முதல்ல predict பண்ணுங்க',
      skip: 'Skip பண்ணிட்டு நேரா விளையாடலாம்',
      predQ: 'Cache இல்லனா, ஒரு second க்கு {reads} reads உம் {writes} writes உம் database மேல வருது. அந்த database ஒரு second க்கு {cap} queries தான் handle பண்ணும். இப்போ reads ல {hit}% ஐ answer பண்ற ஒரு cache ஐ சேக்கறீங்க. Database ல load எவ்வளவா தெரியும்?',
      predExplain: 'Cache, reads ல {hit}% ஐ answer பண்ணும். அதனால ஒரு second க்கு {reads} reads ல {left} இன்னும் database க்கே போகும். அதோட எல்லா {writes} writes உம் சேரும் (cache ஒரு write ஐயும் குறைக்காது). மொத்தம் ஒரு second க்கு {cap} queries ல {total}, அதாவது {pct}%. Simulator ல {gb} GB cache, {ttl} TTL வச்சா கிட்டத்தட்ட இந்த hit rate கிடைக்கும்; 4 tests ல {passed} pass ஆகும். Controls ஐ அதே மாதிரி கீழ set பண்ணிட்டோம். மாத்திப் பார்த்து நாலும் pass பண்ண try பண்ணுங்க.',
      right: 'சரி. ', notQuite: 'கொஞ்சம் தப்பு. ',
      controls: 'Controls', cacheSize: 'Cache size', ttl: 'TTL', traffic: 'Traffic',
      coldBtn: 'Cache காலியா restart ஆனா என்ன ஆகும்?',
      coldOn: 'Cache காலியா restart ஆகுது. திரும்ப கொண்டு வர tap பண்ணுங்க.',
      testsNote: 'நீங்க தேர்ந்தெடுக்குற traffic ல tests ஓடும். ஒரு second க்கு {target} requests ல நாலும் pass ஆனா இந்த step முடிஞ்சது.',
      score: '4 tests ல {n} pass ஆகுது',
      liveNone: 'Cache இல்ல · database load {util}% · 4 ல {n} pass',
      liveHit: 'Hit rate {hit}% · database load {util}% · 4 ல {n} pass',
      lDb: 'Database load {pct}% அல்லது அதுக்கு கீழ இருக்கணும்',
      lLat: 'Average read {ms} ms க்கு கீழ இருக்கணும்',
      lCost: 'Cache, மாசம் ₹{budget} budget க்குள்ள இருக்கணும்',
      vDb: 'இப்போ {pct}% (ஒரு second க்கு {cap} ல {qps} queries)',
      vLatOver: 'Database overload ஆயிடுச்சு, requests fail ஆகுது',
      vLat: 'Average read {ms} ms, limit {max} ms',
      vCost: 'மாசம் ₹{cost}, budget ₹{budget}',
      vTtlNone: 'Cache இல்ல, அதனால எதுவும் பழசாகாது',
      vTtl: 'Data {ttl} வரைக்கும் பழசா இருக்கலாம், limit {limit}',
      pass: 'Pass', fail: 'Fail',
      cold: 'Cache காலியா இருந்தா ஒவ்வொரு read உம் database க்கே போகும்: ஒரு second க்கு {qps} queries, ஆனா limit {cap}. ',
      coldFail: 'Cache மறுபடி நிறையற வரைக்கும் கிட்டத்தட்ட {fail}% requests fail ஆகும். அதனால தான் traffic விடுறதுக்கு முன்னாடி cache ஐ warm பண்ணுவாங்க.',
      coldOk: 'இங்க சமாளிச்சிடும், ஆனா கொஞ்சம் கூட இடம் இல்ல.',
      over: 'Database ஐ ஒரு second க்கு {qps} queries கேக்குறாங்க, ஆனா அது {cap} தான் handle பண்ணும். கிட்டத்தட்ட {fail}% requests fail ஆகும். ',
      overNone: 'Reads ஐ அதுல இருந்து எடுக்க ஒரு cache ஐ சேருங்க.',
      overSome: 'Cache ஐ பெருசு பண்ணுங்க, இல்லன்னா data ஐ நீண்ட நேரம் வச்சுக்கோங்க; அப்போ அதிக reads hit ஆகும்.',
      allPass: 'நாலு tests உம் pass. Cache, reads ல {hit}% ஐ answer பண்ணுது, அதனால database க்கு ஒரு second க்கு {qps} queries தான் வருது. ',
      allPassTarget: 'Sale-day traffic ஐ வச்சு பாருங்க, எவ்வளவு headroom விட்டிருக்கீங்கன்னு தெரியும்.',
      allPassSale: 'Sale-day traffic ல கூட pass ஆகுது, அதனால இந்த design ல headroom இருக்கு.',
      cCost: 'Budget ஐ தாண்டிடுச்சு. Memory ல கூட கூட கிடைக்கிற பலன் குறையும், அதனால சின்ன cache கூட பெரும்பாலான பலனை குடுக்கலாம்.',
      cTtl: 'Prices {ttl} வரைக்கும் பழசா இருக்கும். Business க்கு {limit} அல்லது அதுக்கு கம்மி வேணும். அனுமதிக்கிற அதிகபட்ச TTL தான் அதிக hits குடுக்கும்.',
      cDb: 'இன்னும் நிறைய reads database க்கு போகுது. பெரிய cache அல்லது நீண்ட TTL வச்சு (freshness limit க்குள்ள) hit rate ஐ ஏத்துங்க.',
      cLat: 'Misses மெதுவா இருக்கு, அதனால average பாதிக்கப்படுது. Hit rate அதிகமானா average குறையும்.',
      optSome: 'ஒரு setup நாலு tests உம் pass பண்ணும்', optNone: 'எந்த setup உம் pass பண்ணாது',
      saleSome: 'இந்த model ல pass ஆகுற ஒரு setup இருக்கு. மேல sale-day traffic ஐ தேர்ந்தெடுத்து தொடர்ந்து try பண்ணுங்க.',
      saleNone: 'Sale day ல ஒரு second க்கு {traffic} requests வருது; அதுல {writes} writes, அதெல்லாம் எப்பவும் database க்கே போகும். Cache எதுவும் பண்றதுக்கு முன்னாடியே, database ஓட ஒரு second க்கு {cap} queries ல {wpct}% இதுக்கே போயிடுது. {gbmax} GB வரைக்கும் எல்லா cache size உம், எல்லா TTL உம் try பண்ணினேன். Best case ஆன {gbmax} GB cache, 2-minute TTL வச்சாலும் database {bigpct}% ல இருக்கு (limit {maxutil}%), மாசம் ₹{bigcost} செலவு (budget ₹{budget}). Budget க்குள்ள ({bgb} GB) வச்சா database அதோட capacity ல {inpct}% ல இருக்கு{fail}. ஒரு cache ஆல target ஐ எட்ட முடியலன்னா, எந்த limit உடையுது, என்ன மாறணும்னு சொல்றது தான் நல்ல பதில்: database capacity அதிகம் (உதாரணமா read replicas), பெரிய budget, இல்லன்னா மெதுவான reads ஐ ஏத்துக்கிறது.',
      requestsFail: ', அதனால requests fail ஆகுது',
      dReqs: '{n} requests/s', dReads: 'reads {n}/s', dMiss: 'misses {n}/s',
      dNone: 'இல்ல', dEmpty: 'Cache (காலி)', dCache: 'Cache', dHit: '{gb} GB · hit rate {h}%', dLoad: 'load {p}% / {cap}/s',
      dAria: 'Diagram: shoppers, reads ஐ cache க்கும் writes ஐ database க்கும் அனுப்புறாங்க; cache misses database க்கு போகும்.'
    }
  });

  var fmt = function (n) { return Shell.fmt(n); };
  var el = function (tag, c, x) { return Shell.el(tag, c, x); };

  function applyConfig(cfg) { var o = cfg.sim || {}; for (var k in o) SIM[k] = o[k]; }

  function svg() {
    return '<svg class="diagram" viewBox="0 0 340 252" role="img" aria-label="' + T('dAria') + '">' +
      '<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="head"/></marker></defs>' +
      '<rect class="box" x="100" y="6" width="140" height="34" rx="8"/>' +
      '<text x="170" y="21" text-anchor="middle" font-weight="600">Shoppers</text>' +
      '<text class="dim" data-r="dTraffic" x="170" y="34" text-anchor="middle"></text>' +
      '<line class="flow" data-r="fRead" x1="125" y1="42" x2="125" y2="94" stroke-width="8" marker-end="url(#ah)"/>' +
      '<text class="dim" data-r="lRead" x="136" y="72"></text>' +
      '<line class="flow write" data-r="fWrite" x1="270" y1="42" x2="270" y2="196" stroke-width="4" marker-end="url(#ah)"/>' +
      '<text class="dim" x="262" y="104" text-anchor="end">writes</text>' +
      '<text class="dim" data-r="lWrite" x="262" y="116" text-anchor="end"></text>' +
      '<rect class="box cache" data-r="cacheBox" x="45" y="98" width="160" height="46" rx="8"/>' +
      '<text data-r="cacheT1" x="125" y="117" text-anchor="middle" font-weight="600">Cache</text>' +
      '<text class="dim" data-r="cacheT2" x="125" y="133" text-anchor="middle"></text>' +
      '<line class="flow bad" data-r="fMiss" x1="125" y1="146" x2="125" y2="196" stroke-width="8" marker-end="url(#ah)"/>' +
      '<text class="dim" data-r="lMiss" x="136" y="176"></text>' +
      '<rect class="box db ok" data-r="dbBox" x="45" y="200" width="250" height="46" rx="8"/>' +
      '<text x="170" y="219" text-anchor="middle" font-weight="600">Database</text>' +
      '<text class="dim" data-r="dbT2" x="170" y="235" text-anchor="middle"></text></svg>';
  }

  function ttlName(ttls, t) { for (var i = 0; i < ttls.length; i++) if (ttls[i][0] === t) return ttls[i][1]; return t + ' s'; }
  function width(rate) { return Math.max(1.5, 1.5 + rate / 8000 * 14); }

  function mount(host, cfg, ctx) {
    applyConfig(cfg);
    var TTLS = cfg.ttls, TRAFFIC = cfg.traffic, PRED = cfg.predict, SALE = { traffic: cfg.saleTraffic };
    var S = { traffic: SIM.TARGET, gb: 0, ttl: 300, cold: false };
    var AUTO = false;
    var R = {};
    var uid = 'cs' + Math.random().toString(36).slice(2, 6);

    var prob = el('div', 'card'); prob.appendChild(el('h2', null, cfg.title));
    cfg.intro.forEach(function (x) { prob.appendChild(el('p', null, x)); });
    prob.appendChild(el('p', 'note', cfg.modelNote));
    host.appendChild(prob);

    var predCard = el('div', 'card'); predCard.appendChild(el('h3', null, T('predictFirst')));
    var predQ = el('p'); predQ.id = uid + 'q'; predCard.appendChild(predQ);
    var predOpts = el('div', 'seg'); predOpts.setAttribute('role', 'group'); predOpts.setAttribute('aria-labelledby', predQ.id); predCard.appendChild(predOpts);
    var predOut = el('p', 'coach'); predOut.hidden = true; predOut.setAttribute('aria-live', 'polite'); predCard.appendChild(predOut);
    var skipRow = el('div', 'row'); skipRow.style.marginTop = '12px';
    var skip = el('button', 'btn ghost small', T('skip')); skip.type = 'button'; skipRow.appendChild(skip); predCard.appendChild(skipRow);
    host.appendChild(predCard);

    var body = el('div'); host.appendChild(body);
    var live = el('div', 'live'); body.appendChild(live);

    var dCard = el('div', 'card'); dCard.innerHTML = svg();
    Array.prototype.forEach.call(dCard.querySelectorAll('[data-r]'), function (n) { R[n.getAttribute('data-r')] = n; });
    var coach = el('p', 'coach'); coach.setAttribute('aria-live', 'polite'); dCard.appendChild(coach);
    body.appendChild(dCard);

    var cCard = el('div', 'card'); cCard.appendChild(el('h3', null, T('controls')));
    var c1 = el('div', 'ctl'); var h1 = el('div', 'ctl-head');
    var gbLab = el('label', null, T('cacheSize')); gbLab.htmlFor = uid + 'gb';
    var gbVal = el('span', 'num', '0 GB'); h1.appendChild(gbLab); h1.appendChild(gbVal);
    var gb = document.createElement('input'); gb.type = 'range'; gb.id = uid + 'gb'; gb.min = 0; gb.max = cfg.gbMax; gb.step = 1; gb.value = 0;
    c1.appendChild(h1); c1.appendChild(gb); c1.appendChild(el('span', 'note', cfg.gbNote)); cCard.appendChild(c1);
    var c2 = el('div', 'ctl'); var h2 = el('div', 'ctl-head'); var ttlLab = el('span', null, T('ttl')); ttlLab.id = uid + 'tl';
    var ttlVal = el('span', 'num'); h2.appendChild(ttlLab); h2.appendChild(ttlVal);
    var ttlSeg = el('div', 'seg'); ttlSeg.setAttribute('role', 'radiogroup'); ttlSeg.setAttribute('aria-labelledby', ttlLab.id);
    c2.appendChild(h2); c2.appendChild(ttlSeg); cCard.appendChild(c2);
    var c3 = el('div', 'ctl'); var h3 = el('div', 'ctl-head'); var trLab = el('span', null, T('traffic')); trLab.id = uid + 'tr'; h3.appendChild(trLab);
    var trSeg = el('div', 'seg'); trSeg.setAttribute('role', 'radiogroup'); trSeg.setAttribute('aria-labelledby', trLab.id);
    c3.appendChild(h3); c3.appendChild(trSeg); cCard.appendChild(c3);
    var c4 = el('div', 'ctl'); c4.style.marginBottom = '0';
    var cold = el('button', 'btn ghost small'); cold.type = 'button'; cold.setAttribute('aria-pressed', 'false'); c4.appendChild(cold); cCard.appendChild(c4);
    body.appendChild(cCard);

    var tCard = el('div', 'card'); var score = el('div', 'score'); var tests = el('ul', 'tests');
    tCard.appendChild(score); tCard.appendChild(tests);
    var tn = el('p', 'note', T('testsNote', { target: fmt(SIM.TARGET) })); tn.style.margin = '10px 0 0'; tCard.appendChild(tn);
    body.appendChild(tCard);

    var saleCard = el('div', 'card'); saleCard.appendChild(el('h3', null, cfg.saleTitle));
    var saleQ = el('p', null, cfg.saleQuestion); saleQ.id = uid + 'sq'; saleCard.appendChild(saleQ);
    var saleOpts = el('div', 'seg'); saleOpts.setAttribute('role', 'radiogroup'); saleOpts.setAttribute('aria-labelledby', saleQ.id); saleCard.appendChild(saleOpts);
    var saleOut = el('p', 'coach'); saleOut.hidden = true; saleOut.setAttribute('aria-live', 'polite'); saleCard.appendChild(saleOut);
    body.appendChild(saleCard);

    function segment(wrap, items, key, onPick) {
      wrap.innerHTML = '';
      items.forEach(function (it) {
        var b = el('button', null, it[1]); b.type = 'button'; b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', S[key] === it[0] ? 'true' : 'false');
        b.addEventListener('click', function () { S[key] = it[0]; onPick(); });
        wrap.appendChild(b);
      });
    }

    function paint() {
      segment(ttlSeg, TTLS, 'ttl', paint);
      segment(trSeg, TRAFFIC, 'traffic', paint);
      gbVal.textContent = S.gb + ' GB';
      ttlVal.textContent = ttlName(TTLS, S.ttl);
      cold.setAttribute('aria-pressed', S.cold ? 'true' : 'false');
      cold.textContent = S.cold ? T('coldOn') : T('coldBtn');
      var r = simulate(S);
      R.dTraffic.textContent = T('dReqs', { n: fmt(S.traffic) });
      R.fRead.setAttribute('stroke-width', width(r.reads));
      R.lRead.textContent = T('dReads', { n: fmt(r.reads) });
      R.fWrite.setAttribute('stroke-width', width(r.writes));
      R.lWrite.textContent = fmt(r.writes) + '/s';
      R.cacheBox.setAttribute('class', 'box cache' + (S.cold ? ' off' : ''));
      R.cacheT1.textContent = S.cold ? T('dEmpty') : T('dCache');
      R.cacheT2.textContent = S.gb === 0 ? T('dNone') : T('dHit', { gb: S.gb, h: Math.round(r.hit * 100) });
      R.fMiss.setAttribute('stroke-width', width(r.misses));
      R.fMiss.setAttribute('class', 'flow' + (r.misses > 0 ? ' bad' : ''));
      R.lMiss.textContent = T('dMiss', { n: fmt(r.misses) });
      R.dbBox.setAttribute('class', 'box db ' + (r.overloaded ? 'bad' : (r.util > SIM.MAX_UTIL ? 'warn' : 'ok')));
      R.dbT2.textContent = T('dLoad', { p: Math.round(r.util * 100), cap: fmt(SIM.DB_CAP) });

      var labels = {
        db: T('lDb', { pct: Math.round(SIM.MAX_UTIL * 100) }),
        lat: T('lLat', { ms: SIM.MAX_LAT }),
        cost: T('lCost', { budget: fmt(SIM.BUDGET) }),
        ttl: cfg.labels.ttl
      };
      var vals = {
        db: T('vDb', { pct: Math.round(r.util * 100), qps: fmt(r.dbQps), cap: fmt(SIM.DB_CAP) }),
        lat: r.overloaded ? T('vLatOver') : T('vLat', { ms: r.avgMs.toFixed(1), max: SIM.MAX_LAT }),
        cost: T('vCost', { cost: fmt(r.cost), budget: fmt(SIM.BUDGET) }),
        ttl: S.gb === 0 ? T('vTtlNone') : T('vTtl', { ttl: ttlName(TTLS, S.ttl), limit: cfg.ttlLimitText })
      };
      tests.innerHTML = '';
      r.tests.forEach(function (x) {
        var li = el('li');
        li.appendChild(el('span', 'what', labels[x.id]));
        li.appendChild(el('span', 'pill ' + (x.pass ? 'pass' : 'fail'), x.pass ? T('pass') : T('fail')));
        li.appendChild(el('span', 'val', vals[x.id]));
        tests.appendChild(li);
      });
      score.textContent = T('score', { n: r.passed });
      live.textContent = S.gb === 0 ? T('liveNone', { util: Math.round(r.util * 100), n: r.passed }) : T('liveHit', { hit: Math.round(r.hit * 100), util: Math.round(r.util * 100), n: r.passed });

      coach.className = 'coach'; var msg;
      var failing = r.tests.filter(function (x) { return !x.pass; }).map(function (x) { return x.id; });
      if (S.cold) {
        coach.classList.add('bad');
        msg = T('cold', { qps: fmt(r.dbQps), cap: fmt(SIM.DB_CAP) }) + (r.overloaded ? T('coldFail', { fail: Math.round(r.failPct) }) : T('coldOk'));
      } else if (r.overloaded) {
        coach.classList.add('bad');
        msg = T('over', { qps: fmt(r.dbQps), cap: fmt(SIM.DB_CAP), fail: Math.round(r.failPct) }) + (S.gb === 0 ? T('overNone') : T('overSome'));
      } else if (failing.length === 0) {
        coach.classList.add('good');
        msg = T('allPass', { hit: Math.round(r.hit * 100), qps: fmt(r.dbQps) }) + (S.traffic === SIM.TARGET ? T('allPassTarget') : T('allPassSale'));
      } else if (failing[0] === 'cost') {
        msg = T('cCost');
      } else if (failing[0] === 'ttl') {
        msg = T('cTtl', { ttl: ttlName(TTLS, S.ttl), limit: cfg.ttlLimitText });
      } else if (failing[0] === 'db') {
        msg = T('cDb');
      } else {
        msg = T('cLat');
      }
      coach.textContent = msg;

      if (!AUTO && !S.cold && S.traffic === SIM.TARGET && S.gb > 0 && r.passed === 4 && !ctx.isDone()) ctx.done();
    }
    gb.addEventListener('input', function () { S.gb = +gb.value; paint(); });
    cold.addEventListener('click', function () { S.cold = !S.cold; paint(); });

    /* predict */
    function lock() { body.setAttribute('inert', ''); body.classList.add('locked'); }
    function unlock() { body.removeAttribute('inert'); body.classList.remove('locked'); }
    var r0 = simulate({ traffic: SIM.TARGET, gb: 0, ttl: PRED.ttl, cold: false });
    predQ.textContent = T('predQ', { reads: fmt(r0.reads), writes: fmt(r0.writes), cap: fmt(SIM.DB_CAP), hit: Math.round(PRED.hit * 100) });
    PRED.opts.forEach(function (x, i) {
      var b = el('button', null, x); b.type = 'button';
      b.addEventListener('click', function () { answerPred(i, false); });
      predOpts.appendChild(b);
    });
    function answerPred(i, restore) {
      if (!restore && !ctx.data.pred) {
        S.gb = PRED.gb; S.ttl = PRED.ttl; S.traffic = SIM.TARGET; S.cold = false;
        gb.value = S.gb;
        AUTO = true; paint(); AUTO = false;
      }
      var r = simulate({ traffic: SIM.TARGET, gb: PRED.gb, ttl: PRED.ttl, cold: false });
      Array.prototype.forEach.call(predOpts.children, function (b, j) {
        b.disabled = true;
        if (j === PRED.right) b.style.borderColor = 'var(--good)'; else if (j === i) b.style.borderColor = 'var(--bad)';
        b.setAttribute('aria-pressed', j === i ? 'true' : 'false');
      });
      predOut.hidden = false;
      predOut.className = 'coach ' + (i === PRED.right ? 'good' : 'bad');
      var left = r.reads * (1 - PRED.hit);
      predOut.textContent = (i === PRED.right ? T('right') : T('notQuite')) + T('predExplain', {
        hit: Math.round(PRED.hit * 100), left: fmt(left), reads: fmt(r.reads), writes: fmt(r.writes), total: fmt(left + r.writes),
        cap: fmt(SIM.DB_CAP), pct: Math.round((left + r.writes) / SIM.DB_CAP * 100), gb: PRED.gb, ttl: ttlName(TTLS, PRED.ttl), passed: r.passed });
      skipRow.hidden = true;
      if (!restore) { ctx.data.pred = true; ctx.data.predPick = i; ctx.save(); }
      unlock();
    }
    skip.addEventListener('click', function () { ctx.data.pred = true; ctx.data.predPick = -1; ctx.save(); skipRow.hidden = true; unlock(); });

    /* sale day */
    function saleFacts() {
      var any = false;
      for (var g = 0; g <= cfg.gbMax && !any; g++) {
        for (var k = 0; k < TTLS.length; k++) {
          if (simulate({ traffic: SALE.traffic, gb: g, ttl: TTLS[k][0], cold: false }).passed === 4) { any = true; break; }
        }
      }
      var budgetGb = Math.floor(SIM.BUDGET / SIM.COST_GB);
      return { any: any, budgetGb: budgetGb,
        big: simulate({ traffic: SALE.traffic, gb: cfg.gbMax, ttl: SIM.MAX_TTL, cold: false }),
        inBudget: simulate({ traffic: SALE.traffic, gb: budgetGb, ttl: SIM.MAX_TTL, cold: false }) };
    }
    function answerSale(choice) {
      ctx.data.sale = choice; ctx.save();
      Array.prototype.forEach.call(saleOpts.children, function (b) { b.setAttribute('aria-checked', b.dataset.v === choice ? 'true' : 'false'); });
      var f = saleFacts(); saleOut.hidden = false;
      var right = f.any ? 'some' : 'none';
      saleOut.className = 'coach ' + (choice === right ? 'good' : 'bad');
      if (f.any) { saleOut.textContent = T('saleSome'); return; }
      var writes = SALE.traffic * SIM.WRITE_SHARE;
      saleOut.textContent = (choice === 'none' ? T('right') : T('notQuite')) + T('saleNone', {
        traffic: fmt(SALE.traffic), writes: fmt(writes), wpct: Math.round(writes / SIM.DB_CAP * 100), cap: fmt(SIM.DB_CAP), gbmax: cfg.gbMax,
        bigpct: Math.round(f.big.util * 100), maxutil: Math.round(SIM.MAX_UTIL * 100), bigcost: fmt(f.big.cost), budget: fmt(SIM.BUDGET),
        bgb: f.budgetGb, inpct: Math.round(f.inBudget.util * 100), fail: f.inBudget.overloaded ? T('requestsFail') : '' });
    }
    [['some', T('optSome')], ['none', T('optNone')]].forEach(function (o) {
      var b = el('button', null, o[1]); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.v = o[0]; b.setAttribute('aria-checked', 'false');
      b.addEventListener('click', function () { answerSale(o[0]); });
      saleOpts.appendChild(b);
    });

    paint();
    if (typeof ctx.data.predPick === 'number' && ctx.data.predPick >= 0) answerPred(ctx.data.predPick, true);
    else if (ctx.data.pred) { skipRow.hidden = true; unlock(); }
    else lock();
    if (ctx.data.sale) answerSale(ctx.data.sale);
  }

  function engineText(cfg) {
    applyConfig(cfg || {});
    return 'var SIM = ' + JSON.stringify(SIM) + ';\n' + ttlFactor.toString() + '\n' + simulate.toString();
  }

  Shell.activities['cache-sim'] = { mount: mount, engineText: engineText };
})();
