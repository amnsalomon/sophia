/* =============================================================
   SophIA — cultura.js
   - Assinatura Cultural: alterna Candidato A / B, anima o gráfico
     e atualiza a leitura (aderências e evidências).
   - Animação discreta da conversa via MCP.
   Sem bibliotecas. Funciona sem JavaScript com o estado inicial.
   ============================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
