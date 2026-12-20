/* artemdesign.ru — анимации: прелоадер, разбивка заголовка, «скрамбл» подписей,
   растущий макет, загорающиеся слова, свой курсор, магнитные кнопки.
   При prefers-reduced-motion всё показывается сразу, без движения. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hero = document.querySelector('.hero');
  var h1 = document.querySelector('[data-split]');
  var pre = document.getElementById('pre');

  /* ---------- 1. Разбивка заголовка на слова (и буквы в прямой части) ---------- */
  function splitWords(el, letters) {
    var out = document.createDocumentFragment();
    el.childNodes.forEach(function (node) {
      if (node.nodeType === 3) {
        node.textContent.split(/([ \t\n\r]+)/).forEach(function (part) {
          if (!part) return;
          if (/^[ \t\n\r]+$/.test(part)) { out.appendChild(document.createTextNode(' ')); return; }
          out.appendChild(wrapWord(part, letters));
        });
      } else if (node.nodeType === 1) {
        var clone = node.cloneNode(false);
        var inner = node.textContent.split(/([ \t\n\r]+)/);
        inner.forEach(function (part) {
          if (!part) return;
          if (/^[ \t\n\r]+$/.test(part)) { clone.appendChild(document.createTextNode(' ')); return; }
          clone.appendChild(wrapWord(part, false));
        });
        out.appendChild(clone);
      }
    });
    el.textContent = '';
    el.appendChild(out);
  }
  function wrapWord(text, letters) {
    var w = document.createElement('span'); w.className = 'w';
    var inn = document.createElement('span'); inn.className = 'w__in';
    if (letters) {
      text.split('').forEach(function (c) { var s = document.createElement('span'); s.className = 'ch'; s.textContent = c; inn.appendChild(s); });
    } else { inn.textContent = text.replace(/\u00a0/g, '\u00a0'); }
    w.appendChild(inn); return w;
  }

  if (h1 && !reduce) {
    h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
    splitWords(h1, true);
    h1.querySelectorAll('.w__in').forEach(function (el, i) { el.style.transitionDelay = (0.06 * i) + 's'; el.setAttribute('aria-hidden', 'true'); });
  }

  /* ---------- 2. «Скрамбл» моноширинных подписей ---------- */
  var glyphs = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ0123456789/·-#';
  function scramble(el) {
    if (el.dataset.done) return; el.dataset.done = '1';
    var final = el.textContent, len = final.length, frame = 0, total = 22;
    el.setAttribute('aria-label', final);
    (function step() {
      var out = '';
      for (var i = 0; i < len; i++) {
        var ch = final[i];
        if (ch === ' ' || i < (frame / total) * len) out += ch;
        else out += glyphs[(Math.random() * glyphs.length) | 0];
      }
      el.textContent = out;
      if (frame++ < total) requestAnimationFrame(step); else el.textContent = final;
    })();
  }
  var scr = document.querySelectorAll('[data-scramble]');
  if (!reduce && 'IntersectionObserver' in window) {
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && (e.target.closest('.hero') ? started : true)) { scramble(e.target); sio.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
  }

  /* ---------- 3. Прелоадер: счётчик 000 → 100, потом шторка вверх ---------- */
  var started = false;
  function startHero() {
    if (started) return; started = true;
    if (hero) hero.classList.add('is-on');
    if (h1) requestAnimationFrame(function () { h1.classList.add('is-split'); });
    var k = document.querySelector('.hero [data-scramble]'); if (k && !reduce) scramble(k);
    if (sio) scr.forEach(function (el) { sio.observe(el); });
  }
  var seen = false;
  try { seen = sessionStorage.getItem('pre') === '1'; } catch (e) {}
  if (!pre || reduce || seen) {
    if (pre) pre.classList.add('is-gone');
    startHero();
  } else {
    var n = document.getElementById('pre-n'), frame = document.getElementById('pre-frame');
    var bar = document.getElementById('pre-bar'), track = document.getElementById('pre-track');
    var fit = function () {               // рамка по краю экрана, отступ 14px
      var W = window.innerWidth, H = window.innerHeight, m = 14;
      frame.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      [bar, track].forEach(function (r) {
        r.setAttribute('x', m); r.setAttribute('y', m); r.setAttribute('width', W - 2 * m); r.setAttribute('height', H - 2 * m);
        r.setAttribute('rx', 10);
      });
    };
    if (frame && bar) { fit(); window.addEventListener('resize', fit); }
    var t0 = performance.now(), dur = 1400;
    (function count(now) {
      var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      n.textContent = ('00' + Math.round(e * 100)).slice(-3);
      if (bar) bar.style.strokeDashoffset = (1 - e).toFixed(4);
      if (p < 1) return requestAnimationFrame(count);
      setTimeout(function () {
        pre.classList.add('is-done');
        setTimeout(startHero, 350);
        setTimeout(function () { pre.classList.add('is-gone'); }, 1100);
      }, 250);
      try { sessionStorage.setItem('pre', '1'); } catch (e) {}
    })(t0);
  }

  if (reduce) return;

  /* ---------- 4. Слова загораются по мере прокрутки ---------- */
  var wordsEls = [];
  document.querySelectorAll('[data-words]').forEach(function (el) {
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.textContent.split(/([ \t\n\r]+)/).forEach(function (part) {
            if (!part) return;
            if (/^[ \t\n\r]+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var s = document.createElement('span'); s.className = 'wd'; s.setAttribute('aria-hidden', 'true'); s.textContent = part; frag.appendChild(s);
          });
          c.parentNode.replaceChild(frag, c);
        } else if (c.nodeType === 1) walk(c);
      });
    };
    walk(el);
    wordsEls.push({ el: el, words: el.querySelectorAll('.wd') });
  });

  /* ---------- 5. Макет первого экрана: растёт и выпрямляется при прокрутке ---------- */
  var stage = document.querySelector('.stage');
  var sb = stage && stage.querySelector('.browser'), sp = stage && stage.querySelector('.phone'), st = stage && stage.querySelector('.tag');

  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var vh = window.innerHeight;
      if (stage) {
        var r = stage.getBoundingClientRect();
        var p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.9)));      // 0 → 1 пока макет въезжает
        if (sb) sb.style.transform = 'perspective(1400px) rotateX(' + (14 * (1 - p)).toFixed(2) + 'deg) scale(' + (0.9 + 0.1 * p).toFixed(3) + ')';
        if (sp) sp.style.transform = 'translateY(' + (90 * (1 - p)).toFixed(1) + 'px) rotate(' + (6 * (1 - p)).toFixed(2) + 'deg)';
        if (st) st.style.transform = 'translateY(' + (50 * (1 - p)).toFixed(1) + 'px)';
      }
      wordsEls.forEach(function (o) {
        var r = o.el.getBoundingClientRect();
        var p = (vh * 0.85 - r.top) / (vh * 0.5);
        var lit = Math.round(Math.max(0, Math.min(1, p)) * o.words.length);
        o.words.forEach(function (w, i) { w.classList.toggle('on', i < lit); });
      });
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  if (!fine) return;

  /* ---------- 6. Свой курсор с подписью ---------- */
  var cur = document.getElementById('cur'), label = document.getElementById('cur-label');
  if (cur) {
    document.documentElement.classList.add('has-cur');
    var x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
    window.addEventListener('mousemove', function (e) { x = e.clientX; y = e.clientY; }, { passive: true });
    (function loop() {
      cx += (x - cx) * 0.2; cy += (y - cy) * 0.2;
      cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      requestAnimationFrame(loop);
    })();
    document.addEventListener('mouseover', function (e) {
      var t = e.target.closest('[data-cursor]');
      var dark = e.target.closest('.contacts, .foot, .cell--dark');
      cur.classList.toggle('is-big', !!t);
      cur.classList.toggle('is-light', !!dark);
      label.textContent = t ? t.getAttribute('data-cursor') : '';
      cur.classList.toggle('is-hide', !t && !!e.target.closest('a, button, summary'));
    });
    document.addEventListener('mouseleave', function () { cur.classList.add('is-hide'); });
    document.addEventListener('mouseenter', function () { cur.classList.remove('is-hide'); });
  }

  /* ---------- 7. Магнитные кнопки ---------- */
  document.querySelectorAll('.btn').forEach(function (b) {
    b.addEventListener('mousemove', function (e) {
      var r = b.getBoundingClientRect();
      var dx = (e.clientX - r.left - r.width / 2) * 0.18, dy = (e.clientY - r.top - r.height / 2) * 0.3;
      b.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
    });
    b.addEventListener('mouseleave', function () { b.style.transform = ''; });
  });
})();
