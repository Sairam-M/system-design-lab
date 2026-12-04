/* Activity: "Tune the bucket" token bucket simulator (predict, then tune capacity and refill). Text in en/ta tables. */
(function () {
  /*SIM_START*/
  var TB = { SECONDS: 60, BASE: 2, BURST_AT: [0, 20, 40], BURST: 10, ATTACK: 40, MAX_FALSE: 2, MAX_ABUSE: 200, MAX_SPIKE: 25 };
  function bucketSim(o) {
    function run(sent) {
      var tokens = o.cap, out = [];
      for (var t = 0; t < TB.SECONDS; t++) {
        if (t > 0) tokens = Math.min(o.cap, tokens + o.rate);
        var allowed = Math.min(sent[t], Math.floor(tokens));
        tokens -= allowed;
        out.push({ sent: sent[t], allowed: allowed, rejected: sent[t] - allowed });
      }
      return out;
    }
    var honestSent = [], attackSent = [];
    for (var t = 0; t < TB.SECONDS; t++) {
      honestSent.push(TB.BURST_AT.indexOf(t) >= 0 ? TB.BURST : TB.BASE);
      attackSent.push(TB.ATTACK);
    }
    var honest = run(honestSent), attacker = run(attackSent);
    function sum(a, k) { return a.reduce(function (s, x) { return s + x[k]; }, 0); }
    var falseRej = sum(honest, 'rejected');
    var abuse = sum(attacker, 'allowed');
    var spike = Math.max.apply(null, attacker.map(function (x) { return x.allowed; }));
    var tests = [
      { id: 'honest', pass: falseRej <= TB.MAX_FALSE },
      { id: 'abuse', pass: abuse <= TB.MAX_ABUSE },
      { id: 'spike', pass: spike <= TB.MAX_SPIKE }
    ];
    return { honest: honest, attacker: attacker, falseRej: falseRej, honestSent: sum(honest, 'sent'),
      abuse: abuse, attackSent: sum(attacker, 'sent'), spike: spike, tests: tests,
      passed: tests.filter(function (x) { return x.pass; }).length };
  }
  /*SIM_END*/

  var T = Shell.makeT({
    en: {
      predictFirst: 'Predict first',
      skip: 'Skip and just play',
      right: 'Right. ', notQuite: 'Not quite. ',
      tlHonest: 'Honest app, {s} seconds (taller bars are bursts)',
      tlAttack: 'Attacker, {s} seconds, sending {n} a second',
      legAllowed: 'allowed', legRef: 'refused (429)', legAbuse: 'abuser allowed',
      bucketTitle: 'The bucket',
      capLabel: 'Capacity', capUnit: ' tokens', capNote: 'The most tokens the bucket holds, so the biggest burst allowed.',
      rateLabel: 'Refill rate', rateUnit: ' a second', rateNote: 'Tokens added every second, so the average rate allowed over time.',
      lHonest: 'Honest app refused at most {n} times',
      lAbuse: 'Attacker gets at most {max} of its {sent} requests through',
      lSpike: 'Attacker never gets more than {n} through in one second',
      vHonest: 'Refused {a} of {b} honest requests',
      vAbuse: '{n} got through',
      vSpike: 'Biggest second: {n}',
      pass: 'Pass', fail: 'Fail',
      testsNote: 'Passing all three completes this step.',
      score: '{n} of 3 tests passing',
      live: 'Honest refused {a} · attacker through {b} · {n} of 3 passing',
      cPass: 'The honest app gets through, even its bursts, and the attacker is held to {abuse} requests. Capacity covers the burst and refill covers the steady rate.',
      cBurst: 'The honest app opens with a burst of {burst} requests, but the bucket only holds {cap}, so good requests are refused. Capacity sets the biggest burst.',
      cDry: 'The bucket runs dry between the honest app’s bursts, so good requests are refused. Its steady rate of {base} a second needs enough refill, with a little spare to refill after a burst.',
      cAbuse: 'The honest app is fine, but too many attacker requests get through over the minute. The refill rate decides the long-run average, so try lowering it.',
      cSpike: 'Over the minute it is fine, but the attacker gets too many requests through in a single second. Capacity decides the burst, so try lowering it.'
    },
    ta: {
      predictFirst: 'முதல்ல predict பண்ணுங்க',
      skip: 'Skip பண்ணிட்டு நேரா விளையாடலாம்',
      right: 'சரி. ', notQuite: 'கொஞ்சம் தப்பு. ',
      tlHonest: 'Honest app, {s} seconds (உயரமான bars தான் bursts)',
      tlAttack: 'Attacker, {s} seconds, ஒரு second க்கு {n} அனுப்புது',
      legAllowed: 'allowed', legRef: 'refused (429)', legAbuse: 'abuser க்கு allowed',
      bucketTitle: 'Bucket',
      capLabel: 'Capacity', capUnit: ' tokens', capNote: 'Bucket ல அதிகபட்சம் எத்தனை tokens வைக்கலாம், அதாவது அனுமதிக்கிற பெரிய burst.',
      rateLabel: 'Refill rate', rateUnit: ' / second', rateNote: 'ஒவ்வொரு second உம் சேர்ற tokens, அதாவது நீண்ட நேரத்துல அனுமதிக்கிற average rate.',
      lHonest: 'Honest app அதிகபட்சம் {n} தடவை தான் refuse ஆகணும்',
      lAbuse: 'Attacker அனுப்புற {sent} requests ல அதிகபட்சம் {max} தான் உள்ள போகணும்',
      lSpike: 'Attacker க்கு ஒரு second ல {n} க்கு மேல உள்ள போகக்கூடாது',
      vHonest: '{b} honest requests ல {a} refuse ஆச்சு',
      vAbuse: '{n} உள்ள போச்சு',
      vSpike: 'அதிகமான second: {n}',
      pass: 'Pass', fail: 'Fail',
      testsNote: 'மூணும் pass ஆனா இந்த step முடிஞ்சது.',
      score: '3 tests ல {n} pass ஆகுது',
      live: 'Honest refuse {a} · attacker உள்ள {b} · 3 ல {n} pass',
      cPass: 'Honest app, அதோட bursts உட்பட, உள்ள போகுது. Attacker {abuse} requests க்குள்ள நிறுத்தப்படுது. Burst ஐ capacity பாத்துக்குது, சீரான rate ஐ refill பாத்துக்குது.',
      cBurst: 'Honest app திறக்கும்போது {burst} requests burst ஆ வருது, ஆனா bucket ல {cap} தான் வைக்க முடியும். அதனால நல்ல requests refuse ஆகுது. பெரிய burst ஐ capacity தான் தீர்மானிக்கும்.',
      cDry: 'Honest app ஓட bursts க்கு நடுவுல bucket காலியாயிடுது, அதனால நல்ல requests refuse ஆகுது. அதோட சீரான rate ஆன ஒரு second க்கு {base} க்கு போதுமான refill வேணும், burst க்கு அப்புறம் refill ஆக கொஞ்சம் மிச்சமும் வேணும்.',
      cAbuse: 'Honest app நல்லா இருக்கு, ஆனா ஒரு நிமிஷத்துல attacker ஓட requests நிறைய உள்ள போகுது. நீண்ட நேர average ஐ refill rate தான் தீர்மானிக்கும், அதை குறைச்சு பாருங்க.',
      cSpike: 'ஒரு நிமிஷத்துக்கு கணக்கு சரியா இருக்கு, ஆனா ஒரே second ல attacker க்கு நிறைய requests உள்ள போகுது. Burst ஐ capacity தீர்மானிக்கும், அதை குறைச்சு பாருங்க.'
    }
  });

  var fmt = function (n) { return Shell.fmt(n); };
  var el = function (tag, c, x) { return Shell.el(tag, c, x); };
  function applyConfig(cfg) { var o = cfg.sim || {}; for (var k in o) TB[k] = o[k]; }

  function timeline(title, data, scale, okCls, rejCls) {
    var wrap = el('div', 'tlwrap'); wrap.appendChild(el('div', 'tltitle', title));
    var tl = el('div', 'tl'); tl.setAttribute('aria-hidden', 'true');
    data.forEach(function (d) {
      var col = el('div', 'col');
      var a = document.createElement('i'); a.className = okCls; a.style.height = Math.min(100, d.allowed / scale * 100) + '%';
      var r = document.createElement('i'); r.className = rejCls; r.style.height = Math.min(100, d.rejected / scale * 100) + '%';
      col.appendChild(a); col.appendChild(r); tl.appendChild(col);
    });
    wrap.appendChild(tl);
    return wrap;
  }

  function mount(host, cfg, ctx) {
    applyConfig(cfg);
    var P = cfg.predict;
    var S = { cap: cfg.start.cap, rate: cfg.start.rate };
    var uid = 'bk' + Math.random().toString(36).slice(2, 6);

    var prob = el('div', 'card'); prob.appendChild(el('h2', null, cfg.title));
    cfg.intro.forEach(function (x) { prob.appendChild(el('p', null, x)); });
    prob.appendChild(el('p', 'note', cfg.modelNote));
    host.appendChild(prob);

    var predCard = el('div', 'card'); predCard.appendChild(el('h3', null, T('predictFirst')));
    var predQ = el('p', null, P.question); predQ.id = uid + 'q'; predCard.appendChild(predQ);
    var predOpts = el('div', 'seg'); predOpts.setAttribute('role', 'group'); predOpts.setAttribute('aria-labelledby', predQ.id); predCard.appendChild(predOpts);
    var predOut = el('p', 'coach'); predOut.hidden = true; predOut.setAttribute('aria-live', 'polite'); predCard.appendChild(predOut);
    var skipRow = el('div', 'row'); skipRow.style.marginTop = '12px';
    var skip = el('button', 'btn ghost small', T('skip')); skip.type = 'button'; skipRow.appendChild(skip); predCard.appendChild(skipRow);
    host.appendChild(predCard);

    var body = el('div'); host.appendChild(body);
    var live = el('div', 'live'); body.appendChild(live);

    var vCard = el('div', 'card');
    var tlHost = el('div'); vCard.appendChild(tlHost);
    var legend = el('p', 'legend');
    [['ok', 'legAllowed'], ['rej', 'legRef'], ['abuse', 'legAbuse']].forEach(function (l, i) {
      var k = document.createElement('span'); k.className = 'k ' + l[0]; legend.appendChild(k);
      legend.appendChild(document.createTextNode(T(l[1]) + (i < 2 ? ' ' : '')));
    });
    vCard.appendChild(legend);
    var coach = el('p', 'coach'); coach.setAttribute('aria-live', 'polite'); vCard.appendChild(coach);
    body.appendChild(vCard);

    var cCard = el('div', 'card'); cCard.appendChild(el('h3', null, T('bucketTitle')));
    function slider(label, key, min, max, unit, note) {
      var c = el('div', 'ctl'); var h = el('div', 'ctl-head');
      var lab = el('label', null, label); var id = uid + key; lab.htmlFor = id; var val = el('span', 'num');
      h.appendChild(lab); h.appendChild(val);
      var r = document.createElement('input'); r.type = 'range'; r.id = id; r.min = min; r.max = max; r.step = 1; r.value = S[key];
      c.appendChild(h); c.appendChild(r); c.appendChild(el('span', 'note', note)); cCard.appendChild(c);
      r.addEventListener('input', function () { S[key] = +r.value; paint(); });
      return { val: val, unit: unit };
    }
    var capCtl = slider(T('capLabel'), 'cap', 1, 60, T('capUnit'), T('capNote'));
    var rateCtl = slider(T('rateLabel'), 'rate', 1, 10, T('rateUnit'), T('rateNote'));
    body.appendChild(cCard);

    var tCard = el('div', 'card'); var score = el('div', 'score'); var tests = el('ul', 'tests');
    tCard.appendChild(score); tCard.appendChild(tests);
    var tn = el('p', 'note', T('testsNote')); tn.style.margin = '10px 0 0'; tCard.appendChild(tn);
    body.appendChild(tCard);

    function paint() {
      capCtl.val.textContent = S.cap + capCtl.unit; rateCtl.val.textContent = S.rate + rateCtl.unit;
      var r = bucketSim(S);
      tlHost.innerHTML = '';
      tlHost.appendChild(timeline(T('tlHonest', { s: TB.SECONDS }), r.honest, TB.BURST, 'ok', 'rej'));
      tlHost.appendChild(timeline(T('tlAttack', { s: TB.SECONDS, n: TB.ATTACK }), r.attacker, TB.ATTACK, 'abuse', 'rej'));
      var labels = {
        honest: T('lHonest', { n: TB.MAX_FALSE }),
        abuse: T('lAbuse', { max: TB.MAX_ABUSE, sent: fmt(r.attackSent) }),
        spike: T('lSpike', { n: TB.MAX_SPIKE })
      };
      var vals = {
        honest: T('vHonest', { a: r.falseRej, b: r.honestSent }),
        abuse: T('vAbuse', { n: fmt(r.abuse) }),
        spike: T('vSpike', { n: r.spike })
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
      live.textContent = T('live', { a: r.falseRej, b: fmt(r.abuse), n: r.passed });

      coach.className = 'coach'; var msg;
      if (r.passed === 3) {
        coach.classList.add('good'); msg = T('cPass', { abuse: fmt(r.abuse) });
      } else if (!r.tests[0].pass) {
        coach.classList.add('bad');
        msg = r.falseRej > 0 && S.cap < TB.BURST ? T('cBurst', { burst: TB.BURST, cap: S.cap }) : T('cDry', { base: TB.BASE });
      } else if (!r.tests[1].pass) {
        msg = T('cAbuse');
      } else {
        msg = T('cSpike');
      }
      coach.textContent = msg;
      if (r.passed === 3 && !ctx.isDone()) ctx.done();
    }

    function lock() { body.setAttribute('inert', ''); body.classList.add('locked'); }
    function unlock() { body.removeAttribute('inert'); body.classList.remove('locked'); }
    P.opts.forEach(function (x, i) {
      var b = el('button', null, x); b.type = 'button';
      b.addEventListener('click', function () { answer(i, false); });
      predOpts.appendChild(b);
    });
    function answer(i, restore) {
      Array.prototype.forEach.call(predOpts.children, function (b, j) {
        b.disabled = true;
        if (j === P.right) b.style.borderColor = 'var(--good)'; else if (j === i) b.style.borderColor = 'var(--bad)';
        b.setAttribute('aria-pressed', j === i ? 'true' : 'false');
      });
      predOut.hidden = false; predOut.className = 'coach ' + (i === P.right ? 'good' : 'bad');
      predOut.textContent = (i === P.right ? T('right') : T('notQuite')) + P.explain;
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
    return 'var TB = ' + JSON.stringify(TB) + ';\n' + bucketSim.toString();
  }
  Shell.activities['bucket-sim'] = { mount: mount, engineText: engineText };
})();
