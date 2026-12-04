/* Activity: "Noisy neighbour" rate limiting simulator (predict, then tune a per-client limit). Text in en/ta tables. */
(function () {
  /*SIM_START*/
  var RL = { CAP: 100, HONEST: 12, N_HONEST: 4, MAX_LOAD: 0.75, FAIR: 20, MIN_OK: 0.95 };
  function limitSim(o) {
    var clients = [];
    for (var i = 0; i < RL.N_HONEST; i++) clients.push({ name: 'Client ' + String.fromCharCode(65 + i), sent: RL.HONEST, noisy: false });
    clients.push({ name: 'Client ' + String.fromCharCode(65 + RL.N_HONEST), sent: o.flood, noisy: true });
    var total = 0;
    clients.forEach(function (c) {
      c.allowed = o.limit == null ? c.sent : Math.min(c.sent, o.limit);
      c.rejected = c.sent - c.allowed;
      total += c.allowed;
    });
    var load = total / RL.CAP;
    var keep = total <= RL.CAP ? 1 : RL.CAP / total;
    clients.forEach(function (c) { c.served = c.allowed * keep; c.dropped = c.allowed - c.served; });
    var honest = clients.filter(function (c) { return !c.noisy; });
    var noisy = clients[clients.length - 1];
    var honestOk = honest.every(function (c) { return c.served >= RL.MIN_OK * c.sent; });
    var tests = [
      { id: 'honest', pass: honestOk },
      { id: 'noisy', pass: noisy.served <= RL.FAIR },
      { id: 'load', pass: load <= RL.MAX_LOAD }
    ];
    return { clients: clients, total: total, load: load, keep: keep, tests: tests,
      passed: tests.filter(function (t) { return t.pass; }).length };
  }
  /*SIM_END*/

  var T = Shell.makeT({
    en: {
      predictFirst: 'Predict first',
      skip: 'Skip and just play',
      predQ: 'There is no limiter. Four honest clients send {honest} requests a second each and Client E sends {flood}. The service cannot tell clients apart. It answers any {cap} of the requests that arrive each second, picked at random, so every request has the same chance. What share of Client A’s requests get answered?',
      predExplain: '{total} requests arrive and only {cap} can be answered, so each request has a {cap} in {total} chance, about {pct}%. Client A did nothing wrong and still loses nearly four requests in five. Now turn the limiter on below and find a limit that fixes it.',
      right: 'Right. ', notQuite: 'Not quite. ',
      serviceLoad: 'Service load',
      loadVal: '{pct}% of {cap} requests a second',
      legAns: 'answered', legRej: 'refused by the limit (429)', legDrop: 'lost to overload',
      noisySuffix: ' (the noisy one)', sends: 'sends {n}/s', answeredOf: 'answered {a} of {b}',
      controls: 'Controls', floodLabel: 'What Client E sends',
      limOff: 'Turn the limiter on', limOn: 'Limiter is on. Tap to turn it off.',
      limitLabel: 'Limit per client', limitNote: 'Requests a second each client may send. The same limit applies to everyone.', off: 'off',
      lHonest: 'Every honest client gets at least {pct}% of its requests answered',
      lNoisy: 'Client E is held to a fair share ({fair} a second or less)',
      lLoad: 'Service load stays at or under {pct}%',
      vHonest: 'Client A: {a} of {b} answered ({pct}%)',
      vNoisy: 'Client E gets {n} a second answered',
      vLoad: 'Now {pct}%',
      pass: 'Pass', fail: 'Fail',
      score: '{n} of 3 tests passing',
      testsNote: 'Passing all three with the limiter on, while Client E floods, completes this step.',
      live: 'Client A answered {a} of {b} · service load {pct}% · {n} of 3 passing',
      cBehave: 'Everyone is behaving, so no limit is needed and every request is answered. Limits only matter when something goes wrong.',
      cOverload: 'The service can answer {cap} requests a second but {total} arrive. It cannot tell clients apart and answers a random {cap} of them, so every request, honest or not, has about a {keep}% chance. The client that sends the most gets the most answered, and honest clients lose.',
      cLow: 'The limit is below what an honest client needs ({honest} a second), so the limiter is now refusing good requests too.',
      cPass: 'The noisy client is held to {allowed} a second and its extra {rej} are refused quickly with a 429. Honest clients are untouched and the service is at {pct}%.',
      cGenerous: 'The limit is generous enough that the noisy client still takes more than its share. Lower it, but not below what honest clients need.',
      cDefault: 'Adjust the limit and watch the bars.'
    },
    ta: {
      predictFirst: 'முதல்ல predict பண்ணுங்க',
      skip: 'Skip பண்ணிட்டு நேரா விளையாடலாம்',
      predQ: 'Limiter எதுவும் இல்ல. நாலு honest clients ஒவ்வொருத்தரும் ஒரு second க்கு {honest} requests அனுப்புறாங்க, Client E {flood} அனுப்புது. Service க்கு எந்த client யாருன்னு தெரியாது. ஒவ்வொரு second உம் வர்ற requests ல random ஆ எதையோ {cap} ஐ answer பண்ணும், அதனால எல்லா request க்கும் ஒரே chance தான். Client A ஓட requests ல எத்தனை சதவீதம் answer ஆகும்?',
      predExplain: '{total} requests வருது, {cap} தான் answer பண்ண முடியும். அதனால ஒவ்வொரு request க்கும் {total} ல {cap} chance, கிட்டத்தட்ட {pct}%. Client A ஒரு தப்பும் பண்ணல, ஆனாலும் அஞ்சு requests ல கிட்டத்தட்ட நாலு இழக்குது. இப்போ கீழ limiter ஐ on பண்ணி, இதை சரிபண்ற limit ஐ கண்டுபிடிங்க.',
      right: 'சரி. ', notQuite: 'கொஞ்சம் தப்பு. ',
      serviceLoad: 'Service load',
      loadVal: 'ஒரு second க்கு {cap} requests ல {pct}%',
      legAns: 'answer ஆனது', legRej: 'limit ஆல refuse (429)', legDrop: 'overload ல இழந்தது',
      noisySuffix: ' (இடைஞ்சல் பண்றது)', sends: '{n}/s அனுப்புது', answeredOf: '{b} ல {a} answer ஆச்சு',
      controls: 'Controls', floodLabel: 'Client E எவ்வளவு அனுப்புது',
      limOff: 'Limiter ஐ on பண்ணுங்க', limOn: 'Limiter on ல இருக்கு. Off பண்ண tap பண்ணுங்க.',
      limitLabel: 'ஒரு client க்கு limit', limitNote: 'ஒவ்வொரு client உம் ஒரு second க்கு அனுப்பலாம்கிற requests. எல்லாருக்கும் ஒரே limit தான்.', off: 'off',
      lHonest: 'ஒவ்வொரு honest client உம் தன் requests ல குறைஞ்சது {pct}% answer ஆகணும்',
      lNoisy: 'Client E க்கு நியாயமான பங்கு மட்டும் ({fair} அல்லது கம்மி / second)',
      lLoad: 'Service load {pct}% அல்லது அதுக்கு கீழ இருக்கணும்',
      vHonest: 'Client A: {b} ல {a} answer ஆச்சு ({pct}%)',
      vNoisy: 'Client E க்கு ஒரு second க்கு {n} answer ஆகுது',
      vLoad: 'இப்போ {pct}%',
      pass: 'Pass', fail: 'Fail',
      score: '3 tests ல {n} pass ஆகுது',
      testsNote: 'Limiter on ல இருக்கும்போது, Client E flood பண்றப்போ, மூணும் pass ஆனா இந்த step முடிஞ்சது.',
      live: 'Client A: {b} ல {a} answer · service load {pct}% · 3 ல {n} pass',
      cBehave: 'எல்லாரும் ஒழுங்கா இருக்காங்க, அதனால limit தேவையில்ல; எல்லா request உம் answer ஆகுது. ஏதாவது தப்பா போகும்போது தான் limit முக்கியம்.',
      cOverload: 'Service ஒரு second க்கு {cap} requests தான் answer பண்ணும், ஆனா {total} வருது. அதுக்கு client யாருன்னு தெரியாது, random ஆ {cap} ஐ answer பண்ணும். அதனால honest ஆ இருந்தாலும் இல்லன்னாலும் ஒவ்வொரு request க்கும் கிட்டத்தட்ட {keep}% chance தான். அதிகமா அனுப்புற client க்கு அதிகமா answer ஆகும், honest clients தோக்கும்.',
      cLow: 'Limit, honest client க்கு தேவையானதை விட ({honest} / second) கம்மியா இருக்கு. அதனால limiter இப்போ நல்ல requests ஐயும் refuse பண்ணுது.',
      cPass: 'Noisy client ஐ ஒரு second க்கு {allowed} க்குள்ள நிறுத்திட்டீங்க, அதோட மீதி {rej} ஐ 429 சொல்லி உடனே refuse பண்ணிடுது. Honest clients க்கு ஒண்ணும் ஆகல, service {pct}% ல இருக்கு.',
      cGenerous: 'Limit கொஞ்சம் அதிகமா இருக்கறதால noisy client இன்னும் தன் பங்கை விட அதிகம் எடுக்குது. குறைங்க, ஆனா honest clients க்கு தேவையானதை விட கீழ போகாதீங்க.',
      cDefault: 'Limit ஐ மாத்தி bars ஐ பாருங்க.'
    }
  });

  var fmt = function (n) { return Shell.fmt(n); };
  var el = function (tag, c, x) { return Shell.el(tag, c, x); };
  function applyConfig(cfg) { var o = cfg.sim || {}; for (var k in o) RL[k] = o[k]; }

  function mount(host, cfg, ctx) {
    applyConfig(cfg);
    var P = cfg.predict;
    var S = { flood: cfg.floods[cfg.floods.length - 1][0], on: false, limit: 40 };
    var uid = 'rl' + Math.random().toString(36).slice(2, 6);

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

    var vCard = el('div', 'card');
    var loadHead = el('div', 'ctl-head'); loadHead.appendChild(el('span', null, T('serviceLoad')));
    var loadVal = el('span', 'num'); loadHead.appendChild(loadVal); vCard.appendChild(loadHead);
    var meter = el('div', 'meter'); var fill = el('i'); meter.appendChild(fill); vCard.appendChild(meter);
    var rows = el('div', 'crows'); vCard.appendChild(rows);
    var legend = el('p', 'legend');
    [['ok', 'legAns'], ['rej', 'legRej'], ['drop', 'legDrop']].forEach(function (l, i) {
      var k = document.createElement('span'); k.className = 'k ' + l[0]; legend.appendChild(k);
      legend.appendChild(document.createTextNode(T(l[1]) + (i < 2 ? ' ' : '')));
    });
    vCard.appendChild(legend);
    var coach = el('p', 'coach'); coach.setAttribute('aria-live', 'polite'); vCard.appendChild(coach);
    body.appendChild(vCard);

    var cCard = el('div', 'card'); cCard.appendChild(el('h3', null, T('controls')));
    var c1 = el('div', 'ctl'); var h1 = el('div', 'ctl-head'); var fl = el('span', null, T('floodLabel')); fl.id = uid + 'f'; h1.appendChild(fl);
    var floodSeg = el('div', 'seg'); floodSeg.setAttribute('role', 'radiogroup'); floodSeg.setAttribute('aria-labelledby', fl.id);
    c1.appendChild(h1); c1.appendChild(floodSeg); cCard.appendChild(c1);
    var c2 = el('div', 'ctl'); var onBtn = el('button', 'btn ghost small'); onBtn.type = 'button'; onBtn.setAttribute('aria-pressed', 'false'); c2.appendChild(onBtn); cCard.appendChild(c2);
    var c3 = el('div', 'ctl'); c3.style.marginBottom = '0'; var h3 = el('div', 'ctl-head');
    var lim = el('label', null, T('limitLabel')); lim.htmlFor = uid + 'l'; var limVal = el('span', 'num');
    h3.appendChild(lim); h3.appendChild(limVal);
    var rng = document.createElement('input'); rng.type = 'range'; rng.id = uid + 'l'; rng.min = 5; rng.max = 100; rng.step = 1; rng.value = S.limit;
    c3.appendChild(h3); c3.appendChild(rng); c3.appendChild(el('span', 'note', T('limitNote'))); cCard.appendChild(c3);
    body.appendChild(cCard);

    var tCard = el('div', 'card'); var score = el('div', 'score'); var tests = el('ul', 'tests');
    tCard.appendChild(score); tCard.appendChild(tests);
    var tn = el('p', 'note', T('testsNote')); tn.style.margin = '10px 0 0'; tCard.appendChild(tn);
    body.appendChild(tCard);

    function paint() {
      floodSeg.innerHTML = '';
      cfg.floods.forEach(function (it) {
        var b = el('button', null, it[1]); b.type = 'button'; b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', S.flood === it[0] ? 'true' : 'false');
        b.addEventListener('click', function () { S.flood = it[0]; paint(); });
        floodSeg.appendChild(b);
      });
      onBtn.setAttribute('aria-pressed', S.on ? 'true' : 'false');
      onBtn.textContent = S.on ? T('limOn') : T('limOff');
      rng.disabled = !S.on; limVal.textContent = S.on ? S.limit + ' / s' : T('off');
      var r = limitSim({ flood: S.flood, limit: S.on ? S.limit : null });
      loadVal.textContent = T('loadVal', { pct: Math.round(r.load * 100), cap: fmt(RL.CAP) });
      fill.style.width = Math.min(100, r.load * 100) + '%';
      fill.className = r.load >= 1 ? 'bad' : (r.load > RL.MAX_LOAD ? 'warn' : 'ok');
      rows.innerHTML = '';
      r.clients.forEach(function (c) {
        var row = el('div', 'crow');
        var head = el('div', 'chead'); head.appendChild(el('span', null, c.name + (c.noisy ? T('noisySuffix') : '')));
        head.appendChild(el('span', 'num', T('sends', { n: fmt(c.sent) })));
        var bar = el('div', 'cbar');
        [['ok', c.served], ['rej', c.rejected], ['drop', c.dropped]].forEach(function (seg) {
          var i = document.createElement('i'); i.className = seg[0]; i.style.width = (c.sent ? seg[1] / c.sent * 100 : 0) + '%'; bar.appendChild(i);
        });
        var info = el('div', 'cinfo', T('answeredOf', { a: fmt(c.served), b: fmt(c.sent) }));
        row.appendChild(head); row.appendChild(bar); row.appendChild(info); rows.appendChild(row);
      });
      var labels = {
        honest: T('lHonest', { pct: Math.round(RL.MIN_OK * 100) }),
        noisy: T('lNoisy', { fair: RL.FAIR }),
        load: T('lLoad', { pct: Math.round(RL.MAX_LOAD * 100) })
      };
      var honest = r.clients[0], noisy = r.clients[r.clients.length - 1];
      var vals = {
        honest: T('vHonest', { a: fmt(honest.served), b: fmt(honest.sent), pct: Math.round(honest.served / honest.sent * 100) }),
        noisy: T('vNoisy', { n: fmt(noisy.served) }),
        load: T('vLoad', { pct: Math.round(r.load * 100) })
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
      live.textContent = T('live', { a: fmt(honest.served), b: fmt(honest.sent), pct: Math.round(r.load * 100), n: r.passed });

      coach.className = 'coach'; var msg;
      var hOk = r.tests[0].pass;
      if (S.flood <= RL.HONEST && !S.on) {
        coach.classList.add('good'); msg = T('cBehave');
      } else if (r.load >= 1 && !S.on) {
        coach.classList.add('bad'); msg = T('cOverload', { cap: fmt(RL.CAP), total: fmt(r.total), keep: Math.round(r.keep * 100) });
      } else if (S.on && !hOk && S.limit < RL.HONEST) {
        coach.classList.add('bad'); msg = T('cLow', { honest: RL.HONEST });
      } else if (r.passed === 3) {
        coach.classList.add('good'); msg = T('cPass', { allowed: fmt(noisy.allowed), rej: fmt(noisy.rejected), pct: Math.round(r.load * 100) });
      } else if (r.tests[1].pass === false || r.tests[2].pass === false) {
        msg = T('cGenerous');
      } else { msg = T('cDefault'); }
      coach.textContent = msg;

      if (S.on && S.flood === cfg.floods[cfg.floods.length - 1][0] && r.passed === 3 && !ctx.isDone()) ctx.done();
    }
    onBtn.addEventListener('click', function () { S.on = !S.on; paint(); });
    rng.addEventListener('input', function () { S.limit = +rng.value; paint(); });

    function lock() { body.setAttribute('inert', ''); body.classList.add('locked'); }
    function unlock() { body.removeAttribute('inert'); body.classList.remove('locked'); }
    var r0 = limitSim({ flood: P.flood, limit: null });
    predQ.textContent = T('predQ', { honest: RL.HONEST, flood: P.flood, cap: RL.CAP });
    P.opts.forEach(function (x, i) {
      var b = el('button', null, x); b.type = 'button';
      b.addEventListener('click', function () { answer(i, false); });
      predOpts.appendChild(b);
    });
    function answer(i, restore) {
      if (!restore && !ctx.data.pred) { S.flood = P.flood; S.on = false; paint(); }
      Array.prototype.forEach.call(predOpts.children, function (b, j) {
        b.disabled = true;
        if (j === P.right) b.style.borderColor = 'var(--good)'; else if (j === i) b.style.borderColor = 'var(--bad)';
        b.setAttribute('aria-pressed', j === i ? 'true' : 'false');
      });
      predOut.hidden = false; predOut.className = 'coach ' + (i === P.right ? 'good' : 'bad');
      predOut.textContent = (i === P.right ? T('right') : T('notQuite')) + T('predExplain', { total: fmt(r0.total), cap: fmt(RL.CAP), pct: Math.round(r0.keep * 100) });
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
    return 'var RL = ' + JSON.stringify(RL) + ';\n' + limitSim.toString();
  }
  Shell.activities['rate-limit-sim'] = { mount: mount, engineText: engineText };
})();
