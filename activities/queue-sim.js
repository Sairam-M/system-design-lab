/* Activity: "Spike absorber" queue simulator (predict, then pick direct call or queue and size the workers). en/ta text tables. */
(function () {
  /*SIM_START*/
  var Q = { SECONDS: 90, BASE: 20, SPIKE_FROM: 20, SPIKE_TO: 30, SPIKE: 120, PER_WORKER: 10, QMAX: 1000, BUDGET: 8, MAX_WAIT: 30, MAX_LOST: 0.01 };
  function queueSim(o) {
    var C = o.workers * Q.PER_WORKER, backlog = 0, rows = [], lost = 0, total = 0, maxWait = 0, maxBacklog = 0;
    for (var t = 0; t < Q.SECONDS; t++) {
      var a = (t >= Q.SPIKE_FROM && t < Q.SPIKE_TO) ? Q.SPIKE : Q.BASE;
      total += a;
      var done, dropped = 0, wait = 0;
      if (o.mode === 'direct') { done = Math.min(a, C); dropped = a - done; }
      else {
        var take = Math.min(a, Q.QMAX - backlog);
        dropped = a - take; backlog += take;
        wait = backlog / C;
        done = Math.min(backlog, C); backlog -= done;
      }
      lost += dropped; if (wait > maxWait) maxWait = wait; if (backlog > maxBacklog) maxBacklog = backlog;
      rows.push({ arrive: a, done: done, lost: dropped, backlog: backlog });
    }
    var tests = [
      { id: 'lost', pass: lost <= Q.MAX_LOST * total },
      { id: 'wait', pass: maxWait <= Q.MAX_WAIT },
      { id: 'budget', pass: o.workers <= Q.BUDGET }
    ];
    return { rows: rows, total: total, lost: lost, maxWait: maxWait, maxBacklog: maxBacklog, tests: tests,
      passed: tests.filter(function (x) { return x.pass; }).length };
  }
  /*SIM_END*/

  var T = Shell.makeT({
    en: {
      predictFirst: 'Predict first',
      skip: 'Skip and just play',
      right: 'Right. ', notQuite: 'Not quite. ',
      predQ: 'No queue. Each order calls the email and invoice service directly, and needs a free worker at that moment. {w} workers can handle {c} orders a second. During the sale {s} orders a second arrive for {d} seconds. What happens to the extra {x} orders a second?',
      predO0: 'They wait in line and are handled a little later', predO1: 'They fail, and the customer sees an error', predO2: 'The workers speed up to cope', predO3: 'The service adds capacity by itself',
      predExplain: 'Without a queue there is nowhere for an order to wait. A worker is free or it is not, so {x} of every {s} orders fail for {d} seconds, {n} lost orders in total. Now try the queue below.',
      tlOrders: 'Orders each second, {s} seconds (the tall bars are the sale)',
      tlBacklog: 'Messages waiting in the queue',
      legDone: 'handled', legLost: 'failed (lost)', legWait: 'waiting in queue',
      ctlTitle: 'The setup',
      modeLabel: 'How does checkout pass the work on?',
      modeDirect: 'Direct call', modeQueue: 'Through a queue',
      wLabel: 'Workers', wUnit: ' ({c} a second)', wNote: 'Each worker handles {p} orders a second. More workers cost more, and the budget is {b}.',
      lLost: 'At most {n}% of orders fail or are lost',
      lWait: 'Every order is handled within {n} seconds',
      lBudget: 'Within budget: {n} workers or fewer',
      vLost: '{a} of {b} orders lost ({p}%)',
      vWait: 'Longest wait: {n} seconds',
      vBudget: 'Using {n} workers',
      pass: 'Pass', fail: 'Fail',
      testsNote: 'Passing all three completes this step.',
      score: '{n} of 3 tests passing',
      live: 'Lost {a} orders · longest wait {b} s · {n} of 3 passing',
      cDirectLost: 'Direct call: an order needs a free worker right now. At the peak {s} orders a second arrive but only {c} can be handled, so the rest fail and the customer sees an error. {a} orders are lost.',
      cDirectBudget: 'No orders are lost, but only because you bought {w} workers for a spike that lasts {d} seconds. They sit idle the rest of the day, and it is over budget.',
      cQueueLost: 'The queue has a limit of {q} messages and the workers are too slow to drain it, so it overflows and {a} orders are lost. Add workers.',
      cQueueWait: 'Nothing is lost, but the backlog gets long: the last order in the sale waits about {x} seconds. More workers drain it faster.',
      cQueueBudget: 'Fast and nothing lost, but {w} workers is over budget. A queue means you do not have to pay for the peak.',
      cPass: 'The queue soaks up the sale. The backlog peaks at {b} messages and then drains, and nothing is lost. {w} workers are sized for the average load, not the peak.',
      cStart: 'Switch to a queue and pick the number of workers.'
    },
    ta: {
      predictFirst: 'முதல்ல predict பண்ணுங்க',
      skip: 'Skip பண்ணிட்டு நேரா விளையாடலாம்',
      right: 'சரி. ', notQuite: 'கொஞ்சம் தப்பு. ',
      predQ: 'Queue இல்ல. ஒவ்வொரு order உம் email, invoice service ஐ நேரடியா call பண்ணுது, அந்த நேரத்துல ஒரு worker free ஆ இருக்கணும். {w} workers ஒரு second க்கு {c} orders handle பண்ணும். Sale ல {d} seconds க்கு ஒரு second க்கு {s} orders வருது. கூடுதலா வர்ற ஒரு second க்கு {x} orders க்கு என்ன ஆகும்?',
      predO0: 'Line ல காத்திருந்து கொஞ்சம் லேட்டா handle ஆகும்', predO1: 'Fail ஆகும், customer க்கு error தெரியும்', predO2: 'Workers வேகமா வேலை செஞ்சு சமாளிப்பாங்க', predO3: 'Service தானாவே capacity ஐ கூட்டிக்கும்',
      predExplain: 'Queue இல்லன்னா, ஒரு order காத்திருக்க இடமே இல்ல. ஒரு worker free ஆ இருக்கும், இல்லன்னா இருக்காது. அதனால {d} seconds க்கு ஒவ்வொரு {s} orders ல {x} fail ஆகும், மொத்தம் {n} orders lost. இப்போ கீழ queue ஐ try பண்ணுங்க.',
      tlOrders: 'ஒவ்வொரு second உம் orders, {s} seconds (உயரமான bars தான் sale)',
      tlBacklog: 'Queue ல காத்திருக்கிற messages',
      legDone: 'handle ஆச்சு', legLost: 'fail (lost)', legWait: 'queue ல காத்திருக்கு',
      ctlTitle: 'Setup',
      modeLabel: 'Checkout வேலையை எப்படி அடுத்தவங்களுக்கு குடுக்குது?',
      modeDirect: 'Direct call', modeQueue: 'Queue வழியா',
      wLabel: 'Workers', wUnit: ' (ஒரு second க்கு {c})', wNote: 'ஒவ்வொரு worker உம் ஒரு second க்கு {p} orders handle பண்ணும். Workers கூட கூட செலவும் கூடும், budget {b}.',
      lLost: 'அதிகபட்சம் {n}% orders தான் fail ஆகணும் அல்லது lost ஆகணும்',
      lWait: 'ஒவ்வொரு order உம் {n} seconds க்குள்ள handle ஆகணும்',
      lBudget: 'Budget க்குள்ள: {n} workers அல்லது அதுக்கு குறைவு',
      vLost: '{b} orders ல {a} lost ({p}%)',
      vWait: 'அதிகபட்ச காத்திருப்பு: {n} seconds',
      vBudget: '{n} workers use பண்றோம்',
      pass: 'Pass', fail: 'Fail',
      testsNote: 'மூணும் pass ஆனா இந்த step முடிஞ்சது.',
      score: '3 tests ல {n} pass ஆகுது',
      live: '{a} orders lost · அதிகபட்ச காத்திருப்பு {b} s · 3 ல {n} pass',
      cDirectLost: 'Direct call: ஒரு order க்கு இப்பவே ஒரு worker free ஆ இருக்கணும். Peak ல ஒரு second க்கு {s} orders வருது, ஆனா {c} தான் handle ஆகும், மீதி fail ஆகி customer க்கு error தெரியும். {a} orders lost.',
      cDirectBudget: 'எந்த order உம் lost ஆகல, ஆனா {d} seconds மட்டும் இருக்கிற spike க்காக {w} workers வாங்கினதால தான். மீதி நாள் முழுக்க அவங்க சும்மா இருப்பாங்க, budget க்கும் மேல போச்சு.',
      cQueueLost: 'Queue க்கு {q} messages limit இருக்கு, workers அதை drain பண்ண ரொம்ப மெதுவா இருக்காங்க, அதனால அது overflow ஆகி {a} orders lost ஆச்சு. Workers ஐ கூட்டுங்க.',
      cQueueWait: 'எதுவும் lost ஆகல, ஆனா backlog நீளமாயிடுது: sale ல கடைசி order கிட்டத்தட்ட {x} seconds காத்திருக்கு. Workers கூட்டுனா சீக்கிரம் drain ஆகும்.',
      cQueueBudget: 'வேகமா இருக்கு, எதுவும் lost ஆகல, ஆனா {w} workers budget க்கு மேல. Queue இருந்தா peak க்கு காசு குடுக்க வேண்டாம்.',
      cPass: 'Queue, sale ஐ உள்வாங்கிக்குது. Backlog அதிகபட்சம் {b} messages வரைக்கும் போய் அப்புறம் drain ஆகுது, எதுவும் lost ஆகல. {w} workers average load க்கு size பண்ணது, peak க்கு இல்ல.',
      cStart: 'Queue க்கு மாத்தி, workers எண்ணிக்கையை தேர்ந்தெடுங்க.'
    }
  });

  var fmt = function (n) { return Shell.fmt(n); };
  var el = function (tag, c, x) { return Shell.el(tag, c, x); };
  function applyConfig(cfg) { var o = cfg.sim || {}; for (var k in o) Q[k] = o[k]; }

  function timeline(title, data, scale, okCls, rejCls) {
    var wrap = el('div', 'tlwrap'); wrap.appendChild(el('div', 'tltitle', title));
    var tl = el('div', 'tl'); tl.setAttribute('aria-hidden', 'true');
    data.forEach(function (d) {
      var col = el('div', 'col');
      var a = document.createElement('i'); a.className = okCls; a.style.height = Math.min(100, d.a / scale * 100) + '%';
      var r = document.createElement('i'); r.className = rejCls; r.style.height = Math.min(100, d.b / scale * 100) + '%';
      col.appendChild(a); col.appendChild(r); tl.appendChild(col);
    });
    wrap.appendChild(tl);
    return wrap;
  }

  function mount(host, cfg, ctx) {
    applyConfig(cfg);
    var S = { mode: 'direct', workers: cfg.startWorkers || 4 };
    var uid = 'qs' + Math.random().toString(36).slice(2, 6);
    var cap0 = S.workers * Q.PER_WORKER;
    var lost0 = queueSim({ mode: 'direct', workers: S.workers }).lost;

    var prob = el('div', 'card'); prob.appendChild(el('h2', null, cfg.title));
    cfg.intro.forEach(function (x) { prob.appendChild(el('p', null, x)); });
    prob.appendChild(el('p', 'note', cfg.modelNote));
    host.appendChild(prob);

    var predCard = el('div', 'card'); predCard.appendChild(el('h3', null, T('predictFirst')));
    var predQ = el('p', null, T('predQ', { w: S.workers, c: cap0, s: Q.SPIKE, d: Q.SPIKE_TO - Q.SPIKE_FROM, x: Q.SPIKE - cap0 }));
    predQ.id = uid + 'q'; predCard.appendChild(predQ);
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
    [['ok', 'legDone'], ['rej', 'legLost'], ['abuse', 'legWait']].forEach(function (l, i) {
      var k = document.createElement('span'); k.className = 'k ' + l[0]; legend.appendChild(k);
      legend.appendChild(document.createTextNode(T(l[1]) + (i < 2 ? ' ' : '')));
    });
    vCard.appendChild(legend);
    var coach = el('p', 'coach'); coach.setAttribute('aria-live', 'polite'); vCard.appendChild(coach);
    body.appendChild(vCard);

    var cCard = el('div', 'card'); cCard.appendChild(el('h3', null, T('ctlTitle')));
    var c1 = el('div', 'ctl'); var h1 = el('div', 'ctl-head'); var ml = el('span', null, T('modeLabel')); ml.id = uid + 'm'; h1.appendChild(ml);
    var modeSeg = el('div', 'seg'); modeSeg.setAttribute('role', 'radiogroup'); modeSeg.setAttribute('aria-labelledby', ml.id);
    c1.appendChild(h1); c1.appendChild(modeSeg); cCard.appendChild(c1);
    var modeBtns = {};
    [['direct', 'modeDirect'], ['queue', 'modeQueue']].forEach(function (m) {
      var b = el('button', null, T(m[1])); b.type = 'button'; b.setAttribute('role', 'radio');
      b.addEventListener('click', function () { S.mode = m[0]; paint(); });
      modeSeg.appendChild(b); modeBtns[m[0]] = b;
    });
    var c2 = el('div', 'ctl'); c2.style.marginBottom = '0'; var h2 = el('div', 'ctl-head');
    var wl = el('label', null, T('wLabel')); wl.htmlFor = uid + 'w'; var wVal = el('span', 'num');
    h2.appendChild(wl); h2.appendChild(wVal);
    var rng = document.createElement('input'); rng.type = 'range'; rng.id = uid + 'w'; rng.min = 1; rng.max = 16; rng.step = 1; rng.value = S.workers;
    c2.appendChild(h2); c2.appendChild(rng); c2.appendChild(el('span', 'note', T('wNote', { p: Q.PER_WORKER, b: Q.BUDGET }))); cCard.appendChild(c2);
    rng.addEventListener('input', function () { S.workers = +rng.value; paint(); });
    body.appendChild(cCard);

    var tCard = el('div', 'card'); var score = el('div', 'score'); var tests = el('ul', 'tests');
    tCard.appendChild(score); tCard.appendChild(tests);
    var tn = el('p', 'note', T('testsNote')); tn.style.margin = '10px 0 0'; tCard.appendChild(tn);
    body.appendChild(tCard);

    function paint() {
      Object.keys(modeBtns).forEach(function (k) { modeBtns[k].setAttribute('aria-checked', S.mode === k ? 'true' : 'false'); });
      var c = S.workers * Q.PER_WORKER;
      wVal.textContent = S.workers + T('wUnit', { c: c });
      var r = queueSim(S);
      tlHost.innerHTML = '';
      tlHost.appendChild(timeline(T('tlOrders', { s: Q.SECONDS }), r.rows.map(function (x) { return { a: x.done, b: x.lost }; }), Q.SPIKE, 'ok', 'rej'));
      if (S.mode === 'queue') tlHost.appendChild(timeline(T('tlBacklog'), r.rows.map(function (x) { return { a: x.backlog, b: 0 }; }), Q.QMAX, 'abuse', 'rej'));
      var pct = Math.round(Q.MAX_LOST * 1000) / 10;
      var labels = { lost: T('lLost', { n: pct }), wait: T('lWait', { n: Q.MAX_WAIT }), budget: T('lBudget', { n: Q.BUDGET }) };
      var vals = {
        lost: T('vLost', { a: fmt(r.lost), b: fmt(r.total), p: (r.lost / r.total * 100).toFixed(1).replace('.0', '') }),
        wait: T('vWait', { n: r.maxWait.toFixed(1).replace('.0', '') }),
        budget: T('vBudget', { n: S.workers })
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
      live.textContent = T('live', { a: fmt(r.lost), b: r.maxWait.toFixed(1).replace('.0', ''), n: r.passed });

      coach.className = 'coach'; var msg;
      if (r.passed === 3) { coach.classList.add('good'); msg = T('cPass', { b: fmt(r.maxBacklog), w: S.workers }); }
      else if (S.mode === 'direct') {
        if (!r.tests[0].pass) { coach.classList.add('bad'); msg = T('cDirectLost', { s: Q.SPIKE, c: c, a: fmt(r.lost) }); }
        else msg = T('cDirectBudget', { w: S.workers, d: Q.SPIKE_TO - Q.SPIKE_FROM });
      } else {
        if (!r.tests[0].pass) { coach.classList.add('bad'); msg = T('cQueueLost', { q: fmt(Q.QMAX), a: fmt(r.lost) }); }
        else if (!r.tests[1].pass) msg = T('cQueueWait', { x: Math.round(r.maxWait) });
        else msg = T('cQueueBudget', { w: S.workers });
      }
      coach.textContent = msg;
      if (r.passed === 3 && !ctx.isDone()) ctx.done();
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
      predOut.textContent = (i === 1 ? T('right') : T('notQuite')) + T('predExplain', { x: Q.SPIKE - cap0, s: Q.SPIKE, d: Q.SPIKE_TO - Q.SPIKE_FROM, n: fmt(lost0) });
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
    return 'var Q = ' + JSON.stringify(Q) + ';\n' + queueSim.toString();
  }
  Shell.activities['queue-sim'] = { mount: mount, engineText: engineText };
})();
