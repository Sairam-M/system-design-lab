/* Widget: 100-square hit-rate grid with a slider. */
(function () {
  var T = Shell.makeT({
    en: {
      label: 'Hit rate',
      base: 'Out of 100 reads, {h} come from the cache and the database sees {m}.',
      at90: ' Drop to 80% and it sees 20, twice the load, from a change that sounds small.',
      below: ' That is {x}× the load it would see at 90%.'
    },
    ta: {
      label: 'Hit rate',
      base: '100 reads ல {h} cache ல இருந்தே answer ஆகுது, database க்கு {m} தான் வருது.',
      at90: ' 80% ஆ குறைஞ்சா database க்கு 20 வரும். சின்ன மாற்றம் மாதிரி தெரிஞ்சாலும் load ரெண்டு மடங்கு.',
      below: ' 90% ல பாக்கற load ஐ விட இது {x}× அதிகம்.'
    }
  });
  Shell.widgets['hit-grid'] = {
    mount: function (host, config) {
      var start = config.start == null ? 90 : config.start;
      var ctl = Shell.el('div', 'ctl');
      var head = Shell.el('div', 'ctl-head');
      var lab = Shell.el('label', null, T('label')); var uid = 'hg-' + Math.random().toString(36).slice(2, 7); lab.htmlFor = uid;
      var val = Shell.el('span', 'num', start + '%');
      head.appendChild(lab); head.appendChild(val);
      var rng = document.createElement('input'); rng.type = 'range'; rng.id = uid; rng.min = 0; rng.max = 99; rng.value = start;
      ctl.appendChild(head); ctl.appendChild(rng);
      var grid = Shell.el('div', 'grid100'); grid.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < 100; i++) grid.appendChild(document.createElement('i'));
      var txt = Shell.el('p', 'coach'); txt.setAttribute('aria-live', 'polite');
      host.appendChild(ctl); host.appendChild(grid); host.appendChild(txt);
      function paint() {
        var h = +rng.value, miss = 100 - h;
        val.textContent = h + '%';
        Array.prototype.forEach.call(grid.children, function (c, idx) { c.className = idx < h ? '' : 'miss'; });
        var s = T('base', { h: h, m: miss });
        if (h === 90) s += T('at90');
        else if (h < 90 && h > 0) s += T('below', { x: (miss / 10).toFixed(1).replace('.0', '') });
        txt.textContent = s;
      }
      rng.addEventListener('input', paint);
      paint();
    }
  };
})();
