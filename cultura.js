/* =============================================================
   SophIA — cultura.js
   - Assinatura Cultural: alterna Candidato A / B, anima o gráfico
     e atualiza a leitura (aderências e evidências).
   - Simulador de rotatividade com os números do visitante.
   - Animação discreta da conversa via MCP.
   Sem bibliotecas. Funciona sem JavaScript com o estado inicial.
   ============================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isEN = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;

  /* ---------- Assinatura Cultural ---------- */
  var dataEl = document.getElementById('signature-data');
  var chart = document.querySelector('[data-signature-chart]');
  var reading = document.querySelector('[data-signature-reading]');
  var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-candidate]'));

  if (dataEl && chart && reading && buttons.length) {
    var cfg;
    try { cfg = JSON.parse(dataEl.textContent); } catch (e) { cfg = null; }
    if (cfg) {
      var poly = chart.querySelector('.sig-candidate');
      var dots = Array.prototype.slice.call(chart.querySelectorAll('.sig-dot'));
      var current = cfg.candidates[cfg.initial].values.slice();
      var animId = null;

      var pointFor = function (i, v) {
        var ang = (-90 + i * (360 / cfg.axes)) * Math.PI / 180;
        var r = cfg.radius * v / 100;
        return [cfg.cx + r * Math.cos(ang), cfg.cy + r * Math.sin(ang)];
      };
      var draw = function (vals) {
        var pts = vals.map(function (v, i) { return pointFor(i, v); });
        poly.setAttribute('points', pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '));
        dots.forEach(function (d, i) { d.setAttribute('cx', pts[i][0].toFixed(1)); d.setAttribute('cy', pts[i][1].toFixed(1)); });
      };
      var animateTo = function (target) {
        if (animId) cancelAnimationFrame(animId);
        if (reduceMotion) { current = target.slice(); draw(current); return; }
        var from = current.slice();
        var start = null;
        var step = function (ts) {
          if (start === null) start = ts;
          var t = Math.min(1, (ts - start) / 520);
          var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          current = from.map(function (f, i) { return f + (target[i] - f) * e; });
          draw(current);
          if (t < 1) animId = requestAnimationFrame(step); else animId = null;
        };
        animId = requestAnimationFrame(step);
      };

      var techEl = reading.querySelector('[data-fit="tech"]');
      var cultEl = reading.querySelector('[data-fit="culture"]');
      var listEl = reading.querySelector('[data-evidence]');
      var confirmEl = reading.querySelector('[data-confirm]');

      var render = function (c) {
        techEl.textContent = c.tech;
        techEl.classList.toggle('is-medium', c.techLevel === 'medium');
        cultEl.textContent = c.culture;
        cultEl.classList.toggle('is-medium', c.cultureLevel === 'medium');
        while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
        c.evidence.forEach(function (ev) {
          var li = document.createElement('li');
          if (ev.alert) li.className = 'is-alert';
          var tag = document.createElement('span');
          tag.className = 'evidence-tag';
          tag.textContent = ev.tag;
          var q = document.createElement('q');
          q.textContent = ev.quote;
          li.appendChild(tag);
          li.appendChild(q);
          listEl.appendChild(li);
        });
        confirmEl.textContent = c.confirm;
      };

      var select = function (btn) {
        var key = btn.getAttribute('data-candidate');
        var c = cfg.candidates[key];
        if (!c || btn.getAttribute('aria-pressed') === 'true') return;
        buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        chart.setAttribute('data-current', key);
        animateTo(c.values);
        if (reduceMotion) { render(c); return; }
        reading.classList.add('is-switching');
        window.setTimeout(function () { render(c); reading.classList.remove('is-switching'); }, 220);
      };

      buttons.forEach(function (btn) {
        btn.addEventListener('click', function () { select(btn); });
      });
    }
  }

  /* ---------- Simulador de rotatividade ---------- */
  var sim = document.querySelector('[data-turnover]');
  if (sim) {
    var locale = sim.getAttribute('data-locale') || (isEN ? 'en-US' : 'pt-BR');
    var currency = sim.getAttribute('data-currency') || (isEN ? 'USD' : 'BRL');
    var money;
    try { money = new Intl.NumberFormat(locale, { style: 'currency', currency: currency, maximumFractionDigits: 0 }); }
    catch (e) { money = { format: function (n) { return String(Math.round(n)); } }; }
    var int = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });

    var hires = sim.querySelector('#tv-hires');
    var rate = sim.querySelector('#tv-rate');
    var cost = sim.querySelector('#tv-cost');
    var cut = sim.querySelector('#tv-cut');
    var out = function (name) { return sim.querySelector('[data-out="' + name + '"]'); };
    var T = isEN
      ? { person: 'person', people: 'people', point: 'point', points: 'points' }
      : { person: 'pessoa', people: 'pessoas', point: 'ponto', points: 'pontos' };

    var num = function (el, min, max) {
      var v = parseFloat(String(el.value).replace(',', '.'));
      if (!isFinite(v)) v = 0;
      return Math.min(max, Math.max(min, v));
    };

    var update = function () {
      var h = num(hires, 0, 1000000);
      var r = num(rate, 0, 100);
      var c = num(cost, 0, 100000000);
      var k = Math.min(num(cut, 0, 100), r);
      var exits = h * r / 100;
      var exitsRounded = Math.round(exits);
      out('rate').textContent = int.format(r) + '%';
      out('cut').textContent = int.format(k) + ' ' + (k === 1 ? T.point : T.points);
      out('exits').textContent = int.format(exitsRounded) + ' ' + (exitsRounded === 1 ? T.person : T.people);
      out('cost').textContent = money.format(exits * c);
      out('save').textContent = money.format(h * k / 100 * c);
    };
    [hires, rate, cost, cut].forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', update);
      el.addEventListener('change', update);
    });
    if (hires && rate && cost && cut) update();
  }

  /* ---------- Conversa via MCP ---------- */
  var thread = document.querySelector('.mcp-thread');
  if (thread && !reduceMotion && 'IntersectionObserver' in window) {
    thread.classList.add('mcp-animate');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { thread.classList.add('is-visible'); io.disconnect(); }
      });
    }, { threshold: 0.35 });
    io.observe(thread);
  }
})();
