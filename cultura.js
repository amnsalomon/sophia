/* =============================================================
   SophIA — cultura.js
   - Assinatura Cultural: formas orgânicas animadas (empresa x pessoa),
     troca automática entre as pessoas do exemplo enquanto a seção
     está visível, chips das dimensões ligados às evidências e
     medidores de aderência.
   - Ecossistema SophIA: entrada escalonada das etapas.
   - Animação discreta da conversa via MCP.
   Sem bibliotecas. Funciona sem JavaScript com o estado inicial.
   ============================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  /* ---------- Assinatura Cultural ---------- */
  var dataEl = document.getElementById('signature-data');
  var chart = document.querySelector('[data-signature-chart]');
  var reading = document.querySelector('[data-signature-reading]');
  var card = chart ? chart.closest('.signature-card') : null;
  var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-candidate]'));

  if (dataEl && chart && reading && card && buttons.length) {
    var cfg;
    try { cfg = JSON.parse(dataEl.textContent); } catch (e) { cfg = null; }
    if (cfg && cfg.candidates) {
      var candPath = chart.querySelector('.sig-candidate');
      var glowPath = chart.querySelector('.sig-cand-glow');
      var dots = Array.prototype.slice.call(chart.querySelectorAll('.sig-dot'));
      var chips = Array.prototype.slice.call(card.querySelectorAll('.sig-chip'));
      var AUTO_MS = 6500;

      var currentKey = cfg.initial;
      var base = cfg.candidates[currentKey].values.slice();   // valores atuais (sem "respiração")
      var from = base.slice(), target = base.slice(), morphStart = null;
      var visible = false, rafId = null, autoTimer = null, autoOn = !reduceMotion;

      var points = function (vals) {
        return vals.map(function (v, i) {
          var a = (-90 + i * (360 / cfg.axes)) * Math.PI / 180;
          var r = cfg.radius * v / 100;
          return [cfg.cx + r * Math.cos(a), cfg.cy + r * Math.sin(a)];
        });
      };
      // Curva fechada Catmull-Rom → Bézier (mesmo algoritmo do HTML estático)
      var smooth = function (p) {
        var n = p.length, d = 'M' + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1);
        for (var i = 0; i < n; i++) {
          var p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
          d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) +
               ' ' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) +
               ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
        }
        return d + 'Z';
      };
      var draw = function (vals) {
        var p = points(vals), d = smooth(p);
        candPath.setAttribute('d', d);
        if (glowPath) glowPath.setAttribute('d', d);
        dots.forEach(function (dot, i) { dot.setAttribute('cx', p[i][0].toFixed(1)); dot.setAttribute('cy', p[i][1].toFixed(1)); });
      };
      var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

      // Laço único: transição entre pessoas + leve "respiração" da forma
      var frame = function (ts) {
        if (morphStart !== null) {
          var t = Math.min(1, (ts - morphStart) / 750), e = ease(t);
          base = from.map(function (f, i) { return f + (target[i] - f) * e; });
          if (t >= 1) morphStart = null;
        }
        var s = ts / 1000;
        draw(base.map(function (v, i) { return v + 1.8 * Math.sin(s * 1.1 + i * 1.7); }));
        rafId = visible ? requestAnimationFrame(frame) : null;
      };
      var startLoop = function () { if (!reduceMotion && rafId === null) rafId = requestAnimationFrame(frame); };

      var techEl = reading.querySelector('[data-fit="tech"]');
      var cultEl = reading.querySelector('[data-fit="culture"]');
      var techBar = reading.querySelector('[data-fit-bar="tech"]');
      var cultBar = reading.querySelector('[data-fit-bar="culture"]');
      var listEl = reading.querySelector('[data-evidence]');
      var confirmEl = reading.querySelector('[data-confirm]');
      var rName = reading.querySelector('[data-r-name]');
      var rRole = reading.querySelector('[data-r-role]');
      var rAvatar = reading.querySelector('[data-r-avatar]');
      var legend = card.querySelector('[data-r-legend]');

      var render = function (key) {
        var c = cfg.candidates[key];
        rName.textContent = c.name; rRole.textContent = c.role;
        rAvatar.textContent = c.initials; rAvatar.className = 'person-avatar av-' + key;
        if (legend) legend.textContent = c.name;
        techEl.textContent = c.tech; techEl.classList.toggle('is-medium', c.techLevel === 'medium');
        cultEl.textContent = c.culture; cultEl.classList.toggle('is-medium', c.cultureLevel === 'medium');
        techBar.style.setProperty('--v', c.techBar + '%'); techBar.classList.toggle('is-medium', c.techLevel === 'medium');
        cultBar.style.setProperty('--v', c.cultureBar + '%'); cultBar.classList.toggle('is-medium', c.cultureLevel === 'medium');
        while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
        c.evidence.forEach(function (ev, i) {
          var li = document.createElement('li');
          if (ev.alert) li.className = 'is-alert';
          li.style.setProperty('--d', (i * 90) + 'ms');
          var tag = document.createElement('span'); tag.className = 'evidence-tag'; tag.textContent = ev.tag;
          var q = document.createElement('q'); q.textContent = ev.quote;
          li.appendChild(tag); li.appendChild(q); listEl.appendChild(li);
        });
        confirmEl.textContent = c.confirm;
        chips.forEach(function (chip) {
          var i = parseInt(chip.getAttribute('data-axis'), 10);
          chip.classList.toggle('is-match', c.match.indexOf(i) > -1);
          chip.classList.toggle('is-attention', c.attention.indexOf(i) > -1);
        });
        reading.classList.remove('is-entering'); void reading.offsetWidth; reading.classList.add('is-entering');
      };

      var select = function (key) {
        if (!cfg.candidates[key] || key === currentKey) return;
        currentKey = key;
        buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-candidate') === key)); });
        if (reduceMotion) { base = cfg.candidates[key].values.slice(); draw(base); render(key); return; }
        from = base.slice(); target = cfg.candidates[key].values.slice(); morphStart = performance.now();
        startLoop();
        render(key);
      };

      // Troca automática (com barra de tempo no botão ativo) até a primeira interação
      var keys = Object.keys(cfg.candidates);
      var scheduleAuto = function () {
        clearTimeout(autoTimer);
        card.classList.remove('is-auto'); void card.offsetWidth;
        if (!autoOn || !visible) return;
        card.classList.add('is-auto');
        autoTimer = setTimeout(function () {
          select(keys[(keys.indexOf(currentKey) + 1) % keys.length]);
          scheduleAuto();
        }, AUTO_MS);
      };
      var stopAuto = function () { autoOn = false; clearTimeout(autoTimer); card.classList.remove('is-auto'); card.classList.add('is-manual'); };

      buttons.forEach(function (btn) {
        btn.addEventListener('click', function () { stopAuto(); select(btn.getAttribute('data-candidate')); });
      });

      if (reduceMotion) {
        card.classList.add('is-manual');
      } else if (hasIO) {
        card.classList.add('sig-anim');
        new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            visible = en.isIntersecting;
            if (visible) { card.classList.add('is-in'); startLoop(); scheduleAuto(); }
            else { clearTimeout(autoTimer); card.classList.remove('is-auto'); }
          });
        }, { threshold: 0.3 }).observe(card);
      } else {
        visible = true; startLoop();
      }
    }
  }

  /* ---------- Ecossistema SophIA: entrada escalonada ---------- */
  var eco = document.querySelector('.eco-stages');
  if (eco && !reduceMotion && hasIO) {
    eco.classList.add('eco-anim');
    var ioEco = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { eco.classList.add('is-in'); ioEco.disconnect(); } });
    }, { threshold: 0.12 });
    ioEco.observe(eco);
  }

  /* ---------- Conversa via MCP ---------- */
  var thread = document.querySelector('.mcp-thread');
  if (thread && !reduceMotion && hasIO) {
    thread.classList.add('mcp-animate');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { thread.classList.add('is-visible'); io.disconnect(); }
      });
    }, { threshold: 0.35 });
    io.observe(thread);
  }
})();
