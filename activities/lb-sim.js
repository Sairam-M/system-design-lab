/* Activity: "Be the balancer". You route 24 requests by hand, then compare round robin, random and least connections. en/ta tables. */
(function () {
  /*SIM_START*/
  var LB = { SERVERS: 3, SLOW: 8, MAX_SLOW: 1, MAX_AVG: 3, MAX_WORST: 9, SEED: 7,
    MIXED: [1,1,7,1,1,1,7,1,1,1,1,7,1,1,7,1,1,1,7,1,1,1,1,7],
    SAME: [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2] };
  function balanceRun(o) {
    var n = LB.SERVERS, stream = o.stream, upto = o.upto == null ? stream.length : o.upto;
    var qs = [], work = [], i, choices = [], lat = [], seed = LB.SEED, rr = 0;
    for (i = 0; i < n; i++) { qs.push([]); work.push(0); }
    function pick(t) {
      if (o.policy === 'rr') return (rr++) % n;
      if (o.policy === 'random') { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed >>> 16) % n; }
      if (o.policy === 'least') { var b = 0; for (var k = 1; k < n; k++) if (qs[k].length < qs[b].length) b = k; return b; }
      return o.choices[t];
    }
    function tick(now) {
      for (var s = 0; s < n; s++) {
        var h = qs[s][0]; if (!h) continue;
        h.left--; if (h.left === 0) { lat[h.id] = now + 1 - h.at; qs[s].shift(); }
      }
    }
    var t = 0;
    for (; t < upto; t++) {
      var s = pick(t); choices.push(s); work[s] += stream[t];
      qs[s].push({ id: t, at: t, left: stream[t] });
      tick(t);
    }
    var open = qs.map(function (q) { return q.length; });
    if (upto < stream.length) return { done: false, open: open, choices: choices, work: work };
    var now = t, left = 1;
    while (left && now < 500) { tick(now); now++; left = 0; for (i = 0; i < n; i++) left += qs[i].length; }
    var slow = lat.filter(function (x) { return x > LB.SLOW; }).length;
    var avg = lat.reduce(function (a, b) { return a + b; }, 0) / lat.length;
    var worst = Math.max.apply(null, lat);
    var tests = [{ id: 'slow', pass: slow <= LB.MAX_SLOW }, { id: 'avg', pass: avg <= LB.MAX_AVG }, { id: 'worst', pass: worst <= LB.MAX_WORST }];
    return { done: true, open: open, choices: choices, work: work, lat: lat, slow: slow, avg: avg, worst: worst, tests: tests,
      passed: tests.filter(function (x) { return x.pass; }).length };
  }
  /*SIM_END*/

  var T = Shell.makeT({
    en: {
      predictFirst: 'Predict first',
      skip: 'Skip and just play',
      right: 'Right. ', notQuite: 'Not quite. ',
      predQ: 'Round robin sends request 1 to A, 2 to B, 3 to C, 4 to A, and so on, so every server gets the same number of requests. Now suppose most requests take 1 second but some heavy ones take 7. Will every server end up with the same amount of work?',
      predO0: 'Yes, the same number of requests means the same work',
      predO1: 'No, one server can end up with most of the heavy requests',
      predO2: 'Yes, as long as all servers are equally fast',
      predO3: 'No, because round robin picks servers at random',
      predExplain: 'Round robin counts requests, not work. When a heavy request turns up every few turns, the pattern can line up so one server keeps getting them while another gets almost none. Now be the balancer yourself.',
      gameTitle: 'You are the load balancer',
      gameIntro: '{t} requests arrive, one every second. Send each one to a server. Every server works through its own line, one second of work at a time. You can see how many requests each server has open, but not how big the next request is. Most are light (1 second) and some are heavy (7 seconds).',
      reqLabel: 'Request {n} of {t}',
      sendTo: 'Send to {s}',
      open: '{n} open',
      revealLight: 'That was a light request (1 second).',
      revealHeavy: 'That was a heavy request ({d} seconds).',
      revealSame: 'That request takes {d} seconds.',
      restart: 'Start over',
      startMsg: 'Look at the open counts, then pick a server.',
      liveRun: 'Request {n} of {t} · open: A {a}, B {b}, C {c}',
      liveDone: 'Slow {a} · average {b} s · {n} of 3 passing',
      resTitle: 'Your run',
      lSlow: 'At most {n} request takes longer than {s} seconds',
      lAvg: 'The average request takes {n} seconds or less',
      lWorst: 'The slowest request takes {n} seconds or less',
      vSlow: '{n} slow requests',
      vAvg: 'Average {n} s',
      vWorst: 'Slowest {n} s',
      pass: 'Pass', fail: 'Fail',
      score: '{n} of 3 tests passing',
      testsNote: 'Passing all three completes this step.',
      workTitle: 'Seconds of work each server did',
      cPass: 'Well balanced. Picking the server with the fewest open requests is what least connections does, so heavy requests rarely queued behind each other.',
      cFail: 'Some requests waited behind heavy ones. Try again and watch the open counts: the server with the fewest open requests is usually the best choice.',
      cmpTitle: 'How would an algorithm do?',
      cmpIntro: 'Run each algorithm on the same requests.',
      streamMixed: 'Mixed sizes', streamSame: 'All the same size',
      rr: 'Round robin', random: 'Random', least: 'Least connections', you: 'You',
      cmpRow: 'slow {a} · average {b} s · slowest {c} s',
      cmpMixed: 'With mixed sizes, round robin and random pile heavy requests onto one server, while least connections adapts to what is actually open.',
      cmpSame: 'When every request is the same size, round robin is just as good as anything and much simpler. Algorithms matter when requests vary.'
    },
    ta: {
      predictFirst: 'முதல்ல predict பண்ணுங்க',
      skip: 'Skip பண்ணிட்டு நேரா விளையாடலாம்',
      right: 'சரி. ', notQuite: 'கொஞ்சம் தப்பு. ',
      predQ: 'Round robin, request 1 ஐ A க்கும், 2 ஐ B க்கும், 3 ஐ C க்கும், 4 ஐ திரும்ப A க்கும்னு அனுப்பும், அதனால ஒவ்வொரு server க்கும் ஒரே எண்ணிக்கை requests கிடைக்கும். இப்போ பெரும்பாலான requests 1 second எடுக்கும், ஆனா சில heavy ஆனவை 7 seconds எடுக்கும்னு வச்சுக்கோங்க. எல்லா servers க்கும் ஒரே அளவு வேலை கிடைக்குமா?',
      predO0: 'ஆமா, ஒரே எண்ணிக்கை requests ன்னா ஒரே அளவு வேலை',
      predO1: 'இல்ல, ஒரு server க்கு பெரும்பாலான heavy requests போயிடலாம்',
      predO2: 'ஆமா, எல்லா servers உம் ஒரே வேகமா இருந்தா',
      predO3: 'இல்ல, ஏன்னா round robin servers ஐ random ஆ தேர்ந்தெடுக்கும்',
      predExplain: 'Round robin requests ஐ தான் எண்ணும், வேலையை எண்ணாது. சில turns க்கு ஒரு தடவை heavy request வரும்போது, pattern ஒரே இடத்துல ஒத்துப்போயி ஒரு server க்கு அது தொடர்ந்து கிடைக்கும், இன்னொண்ணுக்கு கிட்டத்தட்ட எதுவும் கிடைக்காது. இப்போ நீங்களே balancer ஆ இருங்க.',
      gameTitle: 'நீங்க தான் load balancer',
      gameIntro: '{t} requests வருது, ஒவ்வொரு second உம் ஒண்ணு. ஒவ்வொண்ணையும் ஒரு server க்கு அனுப்புங்க. ஒவ்வொரு server உம் அதோட சொந்த line ல, ஒரு second வேலைன்னு முடிச்சுட்டு போகும். ஒவ்வொரு server லயும் எத்தனை requests open ஆ இருக்குன்னு தெரியும், ஆனா அடுத்த request எவ்வளவு பெருசுன்னு தெரியாது. பெரும்பாலானவை light (1 second), சில heavy (7 seconds).',
      reqLabel: 'Request {n} / {t}',
      sendTo: '{s} க்கு அனுப்பு',
      open: '{n} open',
      revealLight: 'அது ஒரு light request (1 second).',
      revealHeavy: 'அது ஒரு heavy request ({d} seconds).',
      revealSame: 'அந்த request {d} seconds எடுக்கும்.',
      restart: 'திரும்ப ஆரம்பிக்கணும்',
      startMsg: 'Open counts ஐ பாத்துட்டு, ஒரு server ஐ தேர்ந்தெடுங்க.',
      liveRun: 'Request {n} / {t} · open: A {a}, B {b}, C {c}',
      liveDone: 'Slow {a} · average {b} s · 3 ல {n} pass',
      resTitle: 'உங்க run',
      lSlow: '{s} seconds க்கு மேல எடுக்கிற request அதிகபட்சம் {n} தான் இருக்கணும்',
      lAvg: 'Average request {n} seconds அல்லது குறைவா இருக்கணும்',
      lWorst: 'மிகவும் மெதுவான request {n} seconds அல்லது குறைவா இருக்கணும்',
      vSlow: '{n} slow requests',
      vAvg: 'Average {n} s',
      vWorst: 'மெதுவானது {n} s',
      pass: 'Pass', fail: 'Fail',
      score: '3 tests ல {n} pass ஆகுது',
      testsNote: 'மூணும் pass ஆனா இந்த step முடிஞ்சது.',
      workTitle: 'ஒவ்வொரு server உம் செஞ்ச வேலை (seconds)',
      cPass: 'நல்லா balance பண்ணிருக்கீங்க. Open requests குறைவா இருக்கிற server ஐ தேர்ந்தெடுக்கிறது தான் least connections பண்றது, அதனால heavy requests ஒண்ணுக்கு பின்னாடி ஒண்ணு காத்திருக்கறது அரிதா தான் நடந்தது.',
      cFail: 'சில requests, heavy ஆனவைக்கு பின்னாடி காத்திருந்தது. திரும்ப try பண்ணி open counts ஐ கவனிங்க: open requests ரொம்ப குறைவா இருக்கிற server தான் பெரும்பாலும் சிறந்த தேர்வு.',
      cmpTitle: 'ஒரு algorithm எப்படி பண்ணும்?',
      cmpIntro: 'ஒவ்வொரு algorithm ஐயும் அதே requests மேல run பண்ணி பாருங்க.',
      streamMixed: 'கலந்த அளவுகள்', streamSame: 'எல்லாமே ஒரே அளவு',
      rr: 'Round robin', random: 'Random', least: 'Least connections', you: 'நீங்க',
      cmpRow: 'slow {a} · average {b} s · மெதுவானது {c} s',
      cmpMixed: 'அளவுகள் கலந்திருக்கும்போது, round robin உம் random உம் heavy requests ஐ ஒரே server மேல குவிக்கும், ஆனா least connections உண்மையில் open ஆ இருக்கிறதுக்கு ஏத்த மாதிரி மாறிக்கும்.',
      cmpSame: 'எல்லா requests உம் ஒரே அளவுன்னா, round robin எதுக்கும் சளைச்சது இல்ல, ரொம்ப எளிமையும் கூட. Requests மாறுபடும்போது தான் algorithms முக்கியம்.'
    }
  });

  var fmt = function (n) { return Shell.fmt(n); };
  var el = function (tag, c, x) { return Shell.el(tag, c, x); };
  var NAMES = ['A', 'B', 'C'];
  function one(n) { return (Math.round(n * 10) / 10).toString(); }

  function mount(host, cfg, ctx) {
    var S = { choices: [], cmpStream: 'MIXED', cmpOpen: false };
    var total = LB.MIXED.length;
    var uid = 'lb' + Math.random().toString(36).slice(2, 6);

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

    var gCard = el('div', 'card'); gCard.appendChild(el('h2', null, T('gameTitle')));
    gCard.appendChild(el('p', null, T('gameIntro', { t: total })));
    var reqLine = el('div', 'score'); gCard.appendChild(reqLine);
    var srvRow = el('div'); srvRow.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0';
    var srvEls = [];
    NAMES.forEach(function (nm) {
      var box = el('div', 'card'); box.style.cssText = 'margin:0;padding:10px;text-align:center';
      var h = el('div', 'chead'); h.style.justifyContent = 'center'; h.textContent = nm;
      var cnt = el('div', 'cinfo');
      var dots = el('div', 'tokrow'); dots.style.cssText = 'justify-content:center;min-height:32px'; dots.setAttribute('aria-hidden', 'true');
      var btn = el('button', 'btn small', T('sendTo', { s: nm })); btn.type = 'button'; btn.style.width = '100%';
      btn.addEventListener('click', function () { route(NAMES.indexOf(nm)); });
      box.appendChild(h); box.appendChild(cnt); box.appendChild(dots); box.appendChild(btn); srvRow.appendChild(box);
      srvEls.push({ cnt: cnt, dots: dots, btn: btn });
    });
    gCard.appendChild(srvRow);
    var gCoach = el('p', 'coach'); gCoach.setAttribute('aria-live', 'polite'); gCard.appendChild(gCoach);
    var restartRow = el('div', 'row'); restartRow.style.marginTop = '12px';
    var restart = el('button', 'btn ghost small', T('restart')); restart.type = 'button'; restartRow.appendChild(restart); gCard.appendChild(restartRow);
    body.appendChild(gCard);

    var rCard = el('div', 'card'); rCard.hidden = true; rCard.appendChild(el('h3', null, T('resTitle')));
    var score = el('div', 'score'); var tests = el('ul', 'tests'); var workP = el('p', 'note');
    rCard.appendChild(score); rCard.appendChild(tests); rCard.appendChild(workP);
    var rn = el('p', 'note', T('testsNote')); rn.style.margin = '10px 0 0'; rCard.appendChild(rn);
    body.appendChild(rCard);

    var cmpCard = el('div', 'card'); cmpCard.appendChild(el('h3', null, T('cmpTitle'))); cmpCard.appendChild(el('p', 'note', T('cmpIntro')));
    var streamSeg = el('div', 'seg'); streamSeg.setAttribute('role', 'radiogroup'); streamSeg.style.marginBottom = '10px';
    var streamBtns = {};
    [['MIXED', 'streamMixed'], ['SAME', 'streamSame']].forEach(function (s) {
      var b = el('button', null, T(s[1])); b.type = 'button'; b.setAttribute('role', 'radio');
      b.addEventListener('click', function () { S.cmpStream = s[0]; paintCmp(); });
      streamSeg.appendChild(b); streamBtns[s[0]] = b;
    });
    cmpCard.appendChild(streamSeg);
    var cmpList = el('ul', 'tests'); cmpCard.appendChild(cmpList);
    var cmpCoach = el('p', 'coach'); cmpCard.appendChild(cmpCoach);
    body.appendChild(cmpCard);

    function paintCmp() {
      Object.keys(streamBtns).forEach(function (k) { streamBtns[k].setAttribute('aria-checked', S.cmpStream === k ? 'true' : 'false'); });
      cmpList.innerHTML = '';
      ['rr', 'random', 'least'].forEach(function (p) {
        var r = balanceRun({ policy: p, stream: LB[S.cmpStream] });
        var li = el('li'); li.appendChild(el('span', 'what', T(p)));
        li.appendChild(el('span', 'pill ' + (r.passed === 3 ? 'pass' : 'fail'), r.passed === 3 ? T('pass') : T('fail')));
        li.appendChild(el('span', 'val', T('cmpRow', { a: r.slow, b: one(r.avg), c: r.worst })));
        cmpList.appendChild(li);
      });
      cmpCoach.textContent = S.cmpStream === 'MIXED' ? T('cmpMixed') : T('cmpSame');
    }

    function paint() {
      var n = S.choices.length, finished = n >= total;
      var st = balanceRun({ stream: LB.MIXED, choices: S.choices, upto: n });
      reqLine.textContent = finished ? '' : T('reqLabel', { n: n + 1, t: total });
      reqLine.hidden = finished;
      srvEls.forEach(function (s, i) {
        s.cnt.textContent = T('open', { n: st.open[i] });
        s.dots.textContent = '';
        for (var k = 0; k < Math.min(st.open[i], 10); k++) { var d = document.createElement('i'); d.className = 'on'; d.style.cssText = 'width:14px;height:14px'; s.dots.appendChild(d); }
        s.btn.disabled = finished;
      });
      if (!finished) {
        live.textContent = T('liveRun', { n: n + 1, t: total, a: st.open[0], b: st.open[1], c: st.open[2] });
        rCard.hidden = true;
      } else {
        var r = balanceRun({ stream: LB.MIXED, choices: S.choices });
        rCard.hidden = false;
        var labels = { slow: T('lSlow', { n: LB.MAX_SLOW, s: LB.SLOW }), avg: T('lAvg', { n: LB.MAX_AVG }), worst: T('lWorst', { n: LB.MAX_WORST }) };
        var vals = { slow: T('vSlow', { n: r.slow }), avg: T('vAvg', { n: one(r.avg) }), worst: T('vWorst', { n: r.worst }) };
        tests.innerHTML = '';
        r.tests.forEach(function (x) {
          var li = el('li'); li.appendChild(el('span', 'what', labels[x.id]));
          li.appendChild(el('span', 'pill ' + (x.pass ? 'pass' : 'fail'), x.pass ? T('pass') : T('fail')));
          li.appendChild(el('span', 'val', vals[x.id])); tests.appendChild(li);
        });
        score.textContent = T('score', { n: r.passed });
        workP.textContent = T('workTitle') + ': ' + NAMES.map(function (nm, i) { return nm + ' ' + r.work[i]; }).join(' · ');
        live.textContent = T('liveDone', { a: r.slow, b: one(r.avg), n: r.passed });
        gCoach.className = 'coach ' + (r.passed === 3 ? 'good' : 'bad');
        gCoach.textContent = r.passed === 3 ? T('cPass') : T('cFail');
        if (r.passed === 3 && !ctx.isDone()) ctx.done();
      }
    }

    function route(i) {
      var n = S.choices.length; if (n >= total) return;
      var d = LB.MIXED[n]; S.choices.push(i);
      paint();
      if (S.choices.length < total) {
        gCoach.className = 'coach good';
        gCoach.textContent = NAMES[i] + ': ' + (d >= 4 ? T('revealHeavy', { d: d }) : T('revealLight'));
      }
    }
    restart.addEventListener('click', function () { S.choices = []; gCoach.className = 'coach'; gCoach.textContent = T('startMsg'); paint(); });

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

    gCoach.textContent = T('startMsg');
    paint(); paintCmp();
    if (typeof ctx.data.predPick === 'number' && ctx.data.predPick >= 0) answer(ctx.data.predPick, true);
    else if (ctx.data.pred) { skipRow.hidden = true; unlock(); }
    else lock();
  }

  function engineText() {
    return 'var LB = ' + JSON.stringify(LB) + ';\n' + balanceRun.toString();
  }
  Shell.activities['lb-sim'] = { mount: mount, engineText: engineText };
})();
