/* System Design Lab shell: router, storage, language, views, step renderers, prompt cards. */
(function () {
  var Shell = window.Shell = { activities: {}, widgets: {}, course: null, lang: 'en' };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  Shell.$ = $; Shell.$$ = $$;
  var nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  Shell.fmt = function (n) { return nf.format(Math.round(n)); };

  /* ---------- strings and language ---------- */
  function fill(s, vars) {
    return String(s).replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] != null ? vars[k] : m; });
  }
  Shell.fill = fill;
  Shell.t = function (key, vars) {
    var T = window.UI_STRINGS || { en: {} };
    var s = (T[Shell.lang] && T[Shell.lang][key] != null) ? T[Shell.lang][key] : (T.en[key] != null ? T.en[key] : key);
    return fill(s, vars);
  };
  /* Activities and widgets keep their own { en: {...}, ta: {...} } tables. */
  Shell.makeT = function (table) {
    return function (key, vars) {
      var s = (table[Shell.lang] && table[Shell.lang][key] != null) ? table[Shell.lang][key] : table.en[key];
      return fill(s == null ? key : s, vars);
    };
  };
  var t = Shell.t;

  /* Lay a translation over the English data. Only strings are replaced, so numbers,
     answers and structure always come from the English file. */
  function overlay(base, o) {
    if (o === undefined || o === null) return base;
    if (Array.isArray(base)) return base.map(function (b, i) { return overlay(b, Array.isArray(o) ? o[i] : undefined); });
    if (base && typeof base === 'object') {
      var r = {};
      for (var k in base) r[k] = overlay(base[k], (o && typeof o === 'object') ? o[k] : undefined);
      return r;
    }
    return (typeof base === 'string' && typeof o === 'string') ? o : base;
  }
  Shell.overlay = overlay;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) Shell.rich(n, text);
    return n;
  }
  Shell.el = el;

  /* **bold** mini markup, built with text nodes only (no innerHTML) */
  Shell.rich = function (node, text) {
    node.textContent = '';
    String(text).split('**').forEach(function (chunk, i) {
      if (!chunk) return;
      if (i % 2) { var s = document.createElement('strong'); s.textContent = chunk; node.appendChild(s); }
      else node.appendChild(document.createTextNode(chunk));
    });
    return node;
  };

  /* ---------- storage ---------- */
  var KEY = 'sdl-v1';
  var P = { streak: 0, last: '', lastPart: '', lang: 'en', parts: {} };
  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { var o = JSON.parse(raw); for (var k in o) P[k] = o[k]; } } catch (e) {}
    Shell.lang = (P.lang === 'ta') ? 'ta' : 'en';
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} }
  function dstr(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function touchStreak() {
    var today = dstr(new Date());
    if (P.last === today) return;
    var y = new Date(); y.setDate(y.getDate() - 1);
    P.streak = (P.last === dstr(y)) ? (P.streak || 0) + 1 : 1;
    P.last = today; save();
  }
  function streakText() {
    return P.streak > 1 ? t('streakN', { n: P.streak }) : (P.streak === 1 ? t('streak1') : '');
  }
  function pstate(pid) {
    if (!P.parts[pid]) P.parts[pid] = { done: {}, data: {} };
    return P.parts[pid];
  }
  function isDone(pid, sid) { var p = P.parts[pid]; return !!(p && p.done && p.done[sid]); }

  /* ---------- data ---------- */
  var cache = {};
  function getJSON(url) {
    if (!cache[url]) {
      cache[url] = fetch(url).then(function (r) {
        if (!r.ok) throw new Error(url + ' returned ' + r.status);
        return r.json();
      });
      cache[url].catch(function () { delete cache[url]; });
    }
    return cache[url];
  }
  var merged = {};
  function loadMerged(file) {
    var lang = Shell.lang, key = lang + ':' + file;
    if (merged[key]) return merged[key];
    var p = getJSON('data/' + file).then(function (en) {
      if (lang === 'en') return en;
      return getJSON('data/' + file.replace(/\.json$/, '.ta.json')).then(function (ta) {
        return overlay(en, ta);
      }, function () {
        var copy = JSON.parse(JSON.stringify(en)); copy._noTranslation = true; return copy;
      });
    });
    merged[key] = p;
    p.catch(function () { delete merged[key]; });
    return p;
  }
  function findPart(pid) {
    var c = Shell.course;
    for (var i = 0; i < c.stages.length; i++) {
      var topics = c.stages[i].topics || [];
      for (var j = 0; j < topics.length; j++) {
        var ps = topics[j].parts || [];
        for (var k = 0; k < ps.length; k++) if (ps[k].id === pid) return { stage: c.stages[i], topic: topics[j], part: ps[k], index: k };
      }
    }
    return null;
  }
  function findTopic(tid) {
    var c = Shell.course;
    for (var i = 0; i < c.stages.length; i++) {
      var topics = c.stages[i].topics || [];
      for (var j = 0; j < topics.length; j++) if (topics[j].id === tid) return { stage: c.stages[i], topic: topics[j] };
    }
    return null;
  }

  /* ---------- language toggle ---------- */
  function langBar() {
    var bar = el('div', 'langbar'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', t('langLabel'));
    [['en', 'English'], ['ta', 'தமிழ்']].forEach(function (l) {
      var b = el('button', null, l[1]); b.type = 'button';
      b.setAttribute('aria-pressed', Shell.lang === l[0] ? 'true' : 'false');
      if (l[0] === 'ta') b.lang = 'ta';
      b.addEventListener('click', function () { Shell.setLang(l[0]); });
      bar.appendChild(b);
    });
    return bar;
  }
  Shell.setLang = function (l) {
    if (l === Shell.lang) return;
    Shell.lang = l; P.lang = l; save();
    leavePart();
    route();
  };
  function applyLangAttr() {
    var app = $('#app'); if (app) app.setAttribute('lang', Shell.lang === 'ta' ? 'ta' : 'en');
    document.documentElement.setAttribute('data-lang', Shell.lang);
  }

  /* ---------- routing ---------- */
  var current = { part: null, panels: {}, built: {}, tab: null };
  function leavePart() { current = { part: null, panels: {}, built: {}, tab: null }; }
  function route() {
    var name = location.hash.slice(1);
    var app = $('#app');
    $('#tabbar').hidden = true;
    applyLangAttr();
    var lang = Shell.lang;
    var go = loadMerged('course.json').then(function (c) {
      if (lang !== Shell.lang) return;
      Shell.course = c;
      if (name.indexOf('topic-') === 0) return viewTopic(name.slice(6));
      if (name && name !== 'home') { var bits = name.split('--'); return viewPart(bits[0], bits[1]); }
      return viewHome();
    });
    go.catch(function (e) {
      app.innerHTML = '';
      var c = el('div', 'card err'); c.appendChild(el('h2', null, t('errTitle')));
      c.appendChild(el('p', null, e.message || String(e)));
      var a = el('a', 'back', t('errBack')); a.href = '#home'; c.appendChild(a);
      app.appendChild(c);
    });
  }
  Shell.goto = function (name) { if (location.hash === '#' + name) route(); else location.hash = name; };

  /* ---------- home ---------- */
  function partProgress(pid, steps) {
    var n = 0; steps.forEach(function (s) { if (isDone(pid, s)) n++; });
    return n;
  }
  function viewHome() {
    leavePart();
    var app = $('#app'); app.innerHTML = '';
    var c = Shell.course;
    app.appendChild(langBar());
    app.appendChild(el('p', 'brand', t('brand')));
    app.appendChild(el('h1', null, c.title));
    app.appendChild(el('p', 'sub', c.tagline));
    var st = streakText(); if (st) app.appendChild(el('p', 'streak', st));
    c.stages.forEach(function (stage, si) {
      var sec = el('section', 'stage');
      sec.appendChild(el('p', 'eyebrow', t('stage', { n: si + 1 }) + (stage.later ? ' · ' + t('comingLater') : '')));
      sec.appendChild(el('h2', null, stage.title));
      if (stage.blurb) sec.appendChild(el('p', 'sub', stage.blurb));
      if (stage.later) {
        var ul = el('ul', 'later');
        (stage.items || []).forEach(function (x) { ul.appendChild(el('li', null, x)); });
        sec.appendChild(ul);
      } else {
        (stage.topics || []).forEach(function (tp) { sec.appendChild(topicCard(tp)); });
      }
      app.appendChild(sec);
    });
    app.appendChild(el('p', 'note', t('footerNote')));
    window.scrollTo(0, 0);
  }
  function topicCard(tp) {
    var built = (tp.parts || []).length > 0;
    var node = built ? el('a', 'card topic') : el('div', 'card topic planned');
    if (built) node.href = '#topic-' + tp.id;
    node.appendChild(el('h3', null, tp.title));
    if (tp.outcome) node.appendChild(el('p', 'goal', tp.outcome));
    var meta;
    if (built) {
      var doneParts = 0;
      tp.parts.forEach(function (p) { if (partProgress(p.id, p.steps) === p.steps.length) doneParts++; });
      meta = t('partsDone', { d: doneParts, t: tp.total, r: tp.parts.length });
    } else meta = t('partsPlanned', { t: tp.total });
    node.appendChild(el('p', 'meta', meta));
    return node;
  }

  /* ---------- topic ---------- */
  function viewTopic(tid) {
    var f = findTopic(tid);
    if (!f) throw new Error('No topic called "' + tid + '".');
    leavePart();
    var tp = f.topic, app = $('#app'); app.innerHTML = '';
    app.appendChild(langBar());
    var back = el('a', 'back', t('allTopics')); back.href = '#home'; app.appendChild(back);
    app.appendChild(el('p', 'eyebrow', f.stage.title));
    app.appendChild(el('h1', null, tp.title));
    if (tp.outcome) app.appendChild(el('p', 'sub', tp.outcome));
    var st = streakText(); if (st) app.appendChild(el('p', 'streak', st));
    (tp.parts || []).forEach(function (p) {
      var a = el('a', 'card topic'); a.href = '#' + p.id;
      a.appendChild(el('p', 'eyebrow', t('partEyebrow', { n: p.number, t: tp.total, m: p.minutes })));
      a.appendChild(el('h3', null, p.title));
      a.appendChild(el('p', 'goal', p.summary));
      var mini = el('div', 'mini');
      p.steps.forEach(function (s) { mini.appendChild(el('i', isDone(p.id, s) ? 'done' : '')); });
      a.appendChild(mini);
      app.appendChild(a);
    });
    var planned = tp.total - (tp.parts || []).length;
    if (planned > 0) {
      var card = el('div', 'card topic planned');
      card.appendChild(el('h3', null, planned === 1 ? t('morePlanned1') : t('morePlannedN', { n: planned })));
      card.appendChild(el('p', 'meta', t('notBuilt')));
      app.appendChild(card);
    }
    window.scrollTo(0, 0);
  }

  /* ---------- part ---------- */
  function viewPart(pid, tab) {
    var f = findPart(pid);
    if (!f) throw new Error('No part called "' + pid + '".');
    var lang = Shell.lang;
    return loadMerged(f.part.file).then(function (def) {
      if (lang !== Shell.lang) return;
      if (location.hash.slice(1).split('--')[0] !== pid) return; /* user navigated away while loading */
      var ids = def.steps.map(function (s) { return s.id; });
      if (ids.indexOf(tab) < 0) tab = ids[0];
      if (current.part !== pid) { current = { part: pid, def: def, panels: {}, built: {}, tab: null }; buildPartShell(f, def); }
      showTab(tab);
    });
  }
  function buildPartShell(f, def) {
    var app = $('#app'); app.innerHTML = '';
    app.appendChild(langBar());
    var back = el('a', 'back', t('back', { topic: f.topic.title })); back.href = '#topic-' + f.topic.id; app.appendChild(back);
    var eyebrow = el('p', 'eyebrow', t('partHead', { topic: f.topic.title, n: f.part.number, t: f.topic.total, m: f.part.minutes }));
    eyebrow.appendChild(el('span', 'pill', t('beta')));
    app.appendChild(eyebrow);
    app.appendChild(el('h1', null, def.title));
    app.appendChild(el('p', 'sub', def.subtitle));
    if (def._noTranslation) app.appendChild(el('p', 'coach', t('noTa')));
    var strip = el('ol', 'steps'); strip.id = 'strip';
    strip.style.gridTemplateColumns = 'repeat(' + def.steps.length + ', 1fr)';
    def.steps.forEach(function (s) { var li = el('li', null, s.label); li.dataset.step = s.id; strip.appendChild(li); });
    app.appendChild(strip);
    var sk = el('p', 'streak'); sk.id = 'streak'; sk.textContent = streakText(); app.appendChild(sk);
    var main = el('main'); app.appendChild(main);
    current.panels = {};
    def.steps.forEach(function (s) {
      var sec = el('section', 'panel'); sec.id = 'p-' + s.id; main.appendChild(sec);
      current.panels[s.id] = sec;
    });
    var tl = $('#tablist'); tl.innerHTML = '';
    $('#tabbar div').style.setProperty('--n', def.steps.length);
    def.steps.forEach(function (s) {
      var b = el('button', null, s.label); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.tab = s.id;
      b.addEventListener('click', function () { Shell.goto(current.part + '--' + s.id); });
      tl.appendChild(b);
    });
    paintStrip();
  }
  function paintStrip() {
    if (!current.def) return;
    $$('#strip li').forEach(function (li) { li.classList.toggle('done', isDone(current.part, li.dataset.step)); });
  }
  function showTab(id) {
    $('#tabbar').hidden = false;
    var def = current.def;
    if (!current.built[id]) { current.built[id] = true; buildStep(def.steps.filter(function (s) { return s.id === id; })[0], current.panels[id]); }
    def.steps.forEach(function (s) { current.panels[s.id].classList.toggle('on', s.id === id); });
    $$('#tablist button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === id ? 'true' : 'false'); });
    current.tab = id;
    touchStreak(); P.lastPart = current.part; save();
    window.scrollTo(0, 0);
  }

  /* ---------- steps ---------- */
  function makeCtx(pid, step) {
    var ps = pstate(pid);
    if (!ps.data[step.id]) ps.data[step.id] = {};
    return {
      partId: pid, stepId: step.id,
      data: ps.data[step.id],
      save: save,
      done: function () { if (!ps.done[step.id]) { ps.done[step.id] = true; save(); paintStrip(); } },
      isDone: function () { return !!ps.done[step.id]; },
      goto: function (tabId) { Shell.goto(pid + '--' + tabId); }
    };
  }
  function buildStep(step, host) {
    var ctx = makeCtx(current.part, step);
    var r = RENDER[step.kind];
    if (!r) { host.appendChild(el('div', 'card err', 'Unknown step type: ' + step.kind)); return; }
    r(host, step, ctx);
    if (step.prompt) host.appendChild(promptCard(step.prompt, step, current.def));
  }
  var RENDER = {};

  /* article */
  RENDER.article = function (host, step, ctx) {
    step.blocks.forEach(function (b) {
      if (b.type === 'card' || b.type === 'soft') {
        var c = el('div', 'card' + (b.type === 'soft' ? ' soft' : ''));
        if (b.title) c.appendChild(el(b.type === 'soft' ? 'h3' : 'h2', null, b.title));
        (b.paras || []).forEach(function (x) { c.appendChild(el('p', null, x)); });
        (b.subs || []).forEach(function (s) { c.appendChild(el('h3', null, s.h)); c.appendChild(el('p', null, s.p)); });
        host.appendChild(c);
      } else if (b.type === 'widget') {
        var w = Shell.widgets[b.widget];
        var c2 = el('div', 'card');
        if (b.title) c2.appendChild(el('h2', null, b.title));
        if (b.intro) c2.appendChild(el('p', null, b.intro));
        host.appendChild(c2);
        if (w) w.mount(c2, b.config || {}, ctx); else c2.appendChild(el('p', 'note', 'Missing widget: ' + b.widget));
      } else if (b.type === 'note') {
        host.appendChild(el('p', 'note', b.text));
      } else if (b.type === 'next') {
        var btn = el('button', 'btn', b.label); btn.type = 'button';
        btn.addEventListener('click', function () { ctx.done(); ctx.goto(b.goto); });
        host.appendChild(btn);
      }
    });
  };

  /* activity */
  RENDER.activity = function (host, step, ctx) {
    var a = Shell.activities[step.activity];
    if (!a) { host.appendChild(el('div', 'card err', 'Missing activity: ' + step.activity)); return; }
    a.mount(host, step.config || {}, ctx);
  };

  /* quiz */
  RENDER.quiz = function (host, step, ctx) {
    var QS = step.questions;
    var card = el('div', 'card'); host.appendChild(card);
    var Q = { i: 0, score: 0, picked: null };
    function paint() {
      card.innerHTML = '';
      if (Q.i >= QS.length) {
        var best = ctx.data.best == null ? Q.score : Math.max(ctx.data.best, Q.score);
        ctx.data.best = best; ctx.save(); ctx.done();
        card.appendChild(el('h2', null, t('quizDone')));
        card.appendChild(el('p', 'score', t('youGot', { s: Q.score, n: QS.length })));
        card.appendChild(el('p', 'note', t('best', { b: best, n: QS.length })));
        var again = el('button', 'btn', t('tryAgain')); again.type = 'button';
        again.addEventListener('click', function () { Q = { i: 0, score: 0, picked: null }; paint(); });
        card.appendChild(again);
        return;
      }
      var q = QS[Q.i];
      var meta = el('div', 'qmeta'); meta.appendChild(el('span', null, t('qOf', { i: Q.i + 1, n: QS.length }))); meta.appendChild(el('span', null, t('score', { s: Q.score })));
      card.appendChild(meta);
      card.appendChild(el('h2', null, q.q));
      q.o.forEach(function (text, idx) {
        var b = el('button', 'opt', text); b.type = 'button';
        if (Q.picked !== null) {
          b.disabled = true;
          if (idx === q.a) b.classList.add('right'); else if (idx === Q.picked) b.classList.add('wrong');
        } else b.addEventListener('click', function () { Q.picked = idx; if (idx === q.a) Q.score++; paint(); });
        card.appendChild(b);
      });
      if (Q.picked !== null) {
        card.appendChild(el('p', 'why coach ' + (Q.picked === q.a ? 'good' : 'bad'), (Q.picked === q.a ? t('correct') : t('notQuite')) + q.why));
        var n = el('button', 'btn', Q.i + 1 < QS.length ? t('nextQ') : t('seeScore')); n.type = 'button'; n.style.marginTop = '12px';
        n.addEventListener('click', function () { Q.i++; Q.picked = null; paint(); window.scrollTo(0, 0); });
        card.appendChild(n);
      }
    }
    paint();
  };

  /* estimate */
  function parseNum(s) { var n = parseFloat(String(s).replace(/,/g, '').trim()); return isFinite(n) ? n : null; }
  RENDER.estimate = function (host, step, ctx) {
    var intro = el('div', 'card');
    intro.appendChild(el('h2', null, step.title));
    step.intro.forEach(function (x) { intro.appendChild(el('p', null, x)); });
    host.appendChild(intro);
    var card = el('div', 'card'); host.appendChild(card);
    var form = el('form'); form.noValidate = true; card.appendChild(form);
    var inputs = [], verdicts = [];
    step.items.forEach(function (it, i) {
      var q = el('div', 'q-est');
      var lab = el('label'); var id = 'est-' + step.id + '-' + i; lab.htmlFor = id;
      lab.appendChild(document.createTextNode((i + 1) + '. ' + it.label + ' '));
      lab.appendChild(el('span', 'unit', it.unit));
      lab.appendChild(el('span', 'unit', it.exact ? t('tagExact') : t('tagEst')));
      var inp = el('input'); inp.id = id; inp.type = 'text'; inp.inputMode = 'decimal'; inp.autocomplete = 'off';
      var v = el('div', 'verdict');
      q.appendChild(lab); q.appendChild(inp); q.appendChild(v); form.appendChild(q);
      inputs.push(inp); verdicts.push(v);
    });
    var row = el('div', 'row');
    var go = el('button', 'btn', t('estCheck')); go.type = 'submit';
    var clr = el('button', 'btn ghost', t('clear')); clr.type = 'button';
    row.appendChild(go); row.appendChild(clr); form.appendChild(row);
    var sum = el('p', 'coach'); sum.hidden = true; sum.setAttribute('aria-live', 'polite'); card.appendChild(sum);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var good = 0, answered = 0;
      step.items.forEach(function (it, i) {
        var v = verdicts[i], n = parseNum(inputs[i].value);
        v.innerHTML = '';
        if (n === null || n <= 0) { v.textContent = t('enterNum'); v.style.color = 'var(--ink-2)'; return; }
        answered++;
        var ratio = n / it.a, msg, col;
        if (it.exact) {
          if (ratio >= 0.95 && ratio <= 1.05) { msg = t('okExact'); col = 'var(--good)'; good++; }
          else { msg = t('wrongExact', { a: Shell.fmt(it.a) }); col = 'var(--bad)'; }
        } else if (ratio >= 0.8 && ratio <= 1.25) { msg = t('spotOn'); col = 'var(--good)'; good++; }
        else if (ratio >= 0.5 && ratio <= 2) { msg = t('within2'); col = 'var(--good)'; good++; }
        else { msg = t('offBy', { x: (ratio > 1 ? ratio : 1 / ratio).toFixed(1).replace('.0', ''), a: Shell.fmt(it.a) }); col = 'var(--bad)'; }
        var m = el('div', null, msg); m.style.color = col; m.style.fontWeight = '600';
        v.appendChild(m); v.appendChild(el('div', 'work', it.work));
      });
      sum.hidden = false;
      if (answered === 0) { sum.className = 'coach'; sum.textContent = t('typeOne'); return; }
      sum.className = 'coach ' + (good === step.items.length ? 'good' : '');
      sum.textContent = t('nRight', { g: good, n: step.items.length }) + (answered < step.items.length ? t('blank', { k: step.items.length - answered }) : '.');
      ctx.data.best = ctx.data.best == null ? good : Math.max(ctx.data.best, good); ctx.save(); ctx.done();
    });
    clr.addEventListener('click', function () {
      inputs.forEach(function (n, i) { n.value = ''; verdicts[i].innerHTML = ''; });
      sum.hidden = true;
    });
  };

  /* ---------- prompt card ---------- */
  Shell.copyText = function (text, box, note) {
    box.value = text; box.hidden = true;
    function fallback() { box.hidden = false; box.focus(); box.select(); note.textContent = t('copyFail'); }
    try {
      navigator.clipboard.writeText(text).then(function () { note.textContent = t('copied'); }, fallback);
    } catch (e) { fallback(); }
  };
  function promptCard(pr, step, def) {
    var card = el('div', 'card');
    card.appendChild(el('h3', null, pr.title));
    card.appendChild(el('p', 'note', pr.blurb));
    var row = el('div', 'row');
    var btn = el('button', 'btn ghost small', t('copyPrompt')); btn.type = 'button'; row.appendChild(btn);
    card.appendChild(row);
    var note = el('p', 'note'); note.setAttribute('aria-live', 'polite'); note.style.margin = '10px 0 0'; card.appendChild(note);
    var box = el('textarea', 'copybox'); box.readOnly = true; box.hidden = true; box.setAttribute('aria-label', t('promptText')); card.appendChild(box);
    btn.addEventListener('click', function () {
      var text = pr.template.split('{{FACTS}}').join(def.facts || '');
      if (text.indexOf('{{ENGINE}}') >= 0) {
        var a = Shell.activities[step.activity];
        text = text.split('{{ENGINE}}').join(a && a.engineText ? a.engineText(step.config || {}) : '');
      }
      var extra = t('promptLang');
      if (extra) text += '\n\n' + extra;
      Shell.copyText(text, box, note);
    });
    return card;
  }

  /* ---------- start ---------- */
  Shell.start = function () {
    load(); touchStreak();
    applyLangAttr();
    window.addEventListener('hashchange', route);
    return loadMerged('course.json').then(function (c) {
      Shell.course = c;
      route();
    }).catch(function (e) {
      var a = $('#app'); a.innerHTML = '';
      var c = el('div', 'card err'); c.appendChild(el('h2', null, t('courseFail')));
      c.appendChild(el('p', null, (e.message || String(e)) + t('blocked')));
      a.appendChild(c);
    });
  };
})();
