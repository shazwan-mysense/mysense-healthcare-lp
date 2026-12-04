/* MYSense healthcare landing page: motion + interactions (no libraries) */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------- hero: split the headline into words, then play the load sequence ---------- */
  function splitWords(el) {
    var words = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/);
          var frag = doc.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(doc.createTextNode(' ')); return; }
            var o = doc.createElement('span'); o.className = 'wd';
            var i = doc.createElement('span'); i.textContent = p;
            o.appendChild(i); frag.appendChild(o); words.push(i);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.classList.contains('hero__arrow')) {
          var o = doc.createElement('span'); o.className = 'wd';
          var i = doc.createElement('span');
          n.parentNode.replaceChild(o, n); i.appendChild(n); o.appendChild(i); words.push(i);
        } else if (n.nodeType === 1 && n.tagName !== 'svg') { walk(n); }
      });
    })(el);
    words.forEach(function (w, k) { w.style.transitionDelay = (0.25 + k * 0.055) + 's'; });
  }
  var h1 = $('[data-split]');
  if (h1 && !reduce) splitWords(h1);
  var loaded = false;
  function go() { if (loaded) return; loaded = true; root.classList.add('is-loaded'); }
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { requestAnimationFrame(go); });
  setTimeout(go, 900);

  // smooth anchor scrolling
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var t = doc.querySelector(id);
      if (!t) return;
      e.preventDefault();
      var y = t.getBoundingClientRect().top + window.scrollY - (id === '#top' ? 0 : 12);
      window.scrollTo({ top: id === '#top' ? 0 : y, behavior: reduce ? 'auto' : 'smooth' });
      if (history.replaceState) history.replaceState(null, '', id);
    });
  });

  /* ---------- reveal on scroll ---------- */
  $$('[data-reveal-group]').forEach(function (g) { Array.prototype.forEach.call(g.children, function (c, i) { c.style.setProperty('--i', i); }); });
  var revealEls = $$('[data-reveal],[data-reveal-group],[data-word],[data-count]');
  function onShow(el) {
    if (el.hasAttribute('data-count')) countUp(el);
    else el.classList.add('in');
  }
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { onShow(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else revealEls.forEach(function (el) { el.classList.add('in'); });

  /* ---------- counters ---------- */
  function fmt(v, dec, sep) {
    var s = v.toFixed(dec);
    if (sep) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return s;
  }
  function countUp(el, target) {
    var to = target != null ? target : parseFloat(el.getAttribute('data-count') || el.getAttribute('data-tick'));
    var dec = +(el.getAttribute('data-dec') || 0), sep = el.hasAttribute('data-sep') || to >= 1000, pre = el.getAttribute('data-prefix') || '';
    if (reduce) { el.textContent = pre + fmt(to, dec, sep); return; }
    var t0 = null, dur = 1600;
    function f(t) {
      if (!t0) t0 = t;
      var p = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + fmt(to * e, dec, sep);
      if (p < 1) requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  }

  /* ---------- two-tone statements fill as you scroll ---------- */
  var fills = $$('[data-fill]').map(function (el) {
    var words = [];
    (function walk(node, tone) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = doc.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(doc.createTextNode(' ')); return; }
            var s = doc.createElement('span'); s.className = 'w' + (tone ? ' w--b' : ''); s.textContent = p;
            frag.appendChild(s); words.push(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n, true);
      });
    })(el, false);
    return { el: el, words: words, n: -1 };
  });
  var fillStyle = doc.createElement('style');
  fillStyle.textContent = '[data-fill] span{color:inherit}[data-fill] .w{color:var(--ghost)}[data-fill] .w.on{color:var(--ink)}[data-fill] .w--b.on{color:var(--muted)}';
  doc.head.appendChild(fillStyle);

  /* ---------- parallax ---------- */
  var par = $$('[data-parallax]');

  /* ---------- the scroll loop: read everything, then write ---------- */
  var ticking = false;
  function frame() {
    ticking = false;
    var y = window.scrollY, vh = root.clientHeight;
    // reads
    var fillReads = fills.map(function (f) { return f.el.getBoundingClientRect(); });
    var parReads = par.map(function (p) { return p.parentNode.getBoundingClientRect(); });
    // fills
    fills.forEach(function (f, i) {
      var r = fillReads[i];
      var p = clamp((vh * 0.88 - r.top) / (vh * 0.5), 0, 1);
      var n = Math.round(p * f.words.length);
      if (n === f.n) return;
      f.n = n;
      f.words.forEach(function (w, k) { w.classList.toggle('on', k < n); });
    });
    // parallax
    if (!reduce) par.forEach(function (p, i) {
      var r = parReads[i];
      if (r.bottom < -200 || r.top > vh + 200) return;
      var prog = (r.top + r.height / 2 - vh / 2) / vh;
      p.style.translate = '0 ' + (prog * +p.getAttribute('data-parallax')).toFixed(1) + 'px';
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', onScroll);
  frame();

  /* ---------- challenge photo caption bar fills while in view ---------- */
  var capBar = $('.photo-card__bar i');
  if (capBar) {
    var capRun = function () {
      var r = capBar.getBoundingClientRect(), vh = root.clientHeight;
      capBar.style.setProperty('--p', clamp((vh - r.top) / (vh * 0.9), 0, 1).toFixed(3));
    };
    window.addEventListener('scroll', function () { requestAnimationFrame(capRun); }, { passive: true });
    capRun();
  }

  /* ---------- Kopi reels: swipe row with dots on a phone ---------- */
  $$('.kopi__vids').forEach(function (row) {
    var vids = $$('.kvid', row); if (vids.length < 2) return;
    var box = doc.createElement('div'); box.className = 'kopi__dots';
    vids.forEach(function (v, i) {
      var b = doc.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Show video ' + (i + 1));
      b.addEventListener('click', function () { row.scrollTo({ left: v.offsetLeft - vids[0].offsetLeft, behavior: 'smooth' }); });
      box.appendChild(b);
    });
    row.parentNode.insertBefore(box, row.nextSibling);
    var dots = $$('button', box);
    function on() {
      var a = 0, best = 1e9;
      vids.forEach(function (v, i) { var d = Math.abs(v.offsetLeft - vids[0].offsetLeft - row.scrollLeft); if (d < best) { best = d; a = i; } });
      dots.forEach(function (d, i) { d.classList.toggle('on', i === a); });
    }
    row.addEventListener('scroll', function () { requestAnimationFrame(on); }, { passive: true });
    on();
  });

  /* ---------- slider: the four steps ---------- */
  $$('[data-slider]').forEach(function (sl) {
    var sec = sl.closest('section') || sl;
    var tr = $('.slider__track', sl), cards = $$('.svc, .step', tr), bar = $('.slider__bar i', sl), dotsBox = $('.slider__dots', sl);
    var prev = $('.js-prev', sec), next = $('.js-next', sec), stepNo = $('.js-step', sl), stepBar = $('.stepper__bar i', sl);
    var step = function () { return cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : tr.clientWidth; };
    if (dotsBox) cards.forEach(function (c, i) {
      var b = doc.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Show service ' + (i + 1));
      b.addEventListener('click', function () { tr.scrollTo({ left: i * step(), behavior: 'smooth' }); });
      dotsBox.appendChild(b);
    });
    var dots = dotsBox ? $$('button', dotsBox) : [];
    function update() {
      var max = tr.scrollWidth - tr.clientWidth;
      var w = tr.clientWidth / tr.scrollWidth;
      if (bar) {
        bar.style.setProperty('--w', (w * 100) + '%');
        bar.style.setProperty('--x', (max > 0 ? tr.scrollLeft / max * (1 - w) * bar.parentNode.clientWidth : 0) + 'px');
      }
      if (prev) prev.disabled = tr.scrollLeft < 4;
      if (next) next.disabled = tr.scrollLeft > max - 4;
      var a = Math.round(tr.scrollLeft / step());
      if (tr.scrollLeft > max - 4) a = cards.length - 1;
      dots.forEach(function (d, i) { d.classList.toggle('on', i === a); });
      if (stepNo) {
        if (stepNo.textContent !== String(a + 1)) stepNo.textContent = a + 1;
        stepBar.style.setProperty('--p', ((1 + (max > 0 ? tr.scrollLeft / max : 0) * (cards.length - 1)) / cards.length).toFixed(3));
        cards.forEach(function (c, i) { c.classList.toggle('is-off', i !== a); });
      }
    }
    tr.addEventListener('scroll', function () { requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update);
    if (prev) prev.addEventListener('click', function () { tr.scrollBy({ left: -step(), behavior: 'smooth' }); });
    if (next) next.addEventListener('click', function () { tr.scrollBy({ left: step(), behavior: 'smooth' }); });
    // drag to scroll with a mouse
    var down = false, sx = 0, sl0 = 0, moved = false;
    tr.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; sx = e.clientX; sl0 = tr.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 6) { moved = true; tr.classList.add('is-drag'); }
      if (moved) tr.scrollLeft = sl0 - dx;
    });
    window.addEventListener('pointerup', function () {
      if (!down) return; down = false;
      if (moved) {
        tr.classList.remove('is-drag');
        var i = Math.round(tr.scrollLeft / step());
        tr.scrollTo({ left: i * step(), behavior: 'smooth' });
      }
    });
    tr.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    update();
  });

  /* ---------- FAQ ---------- */
  $$('.ftab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      $$('.ftab').forEach(function (t) { t.classList.toggle('is-on', t === tab); t.setAttribute('aria-selected', t === tab ? 'true' : 'false'); });
      $$('.faq__panel').forEach(function (p) {
        var on = p.getAttribute('data-panel') === tab.getAttribute('data-tab');
        p.hidden = !on; p.classList.toggle('is-on', on);
      });
    });
  });
  $$('.qa__q').forEach(function (q) {
    q.addEventListener('click', function () {
      var qa = q.parentNode, open = qa.classList.contains('is-open');
      $$('.qa', qa.parentNode).forEach(function (o) { o.classList.remove('is-open'); $('.qa__q', o).setAttribute('aria-expanded', 'false'); });
      if (!open) { qa.classList.add('is-open'); q.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* ---------- footer wordmark letters ---------- */
  /* ---------- proposal form: the site's HubSpot lead form, loaded as it nears the screen ---------- */
  var hsSlot = $('#hc-hubspot-form');
  if (hsSlot) {
    var hsLoad = function () {
      if (hsSlot.getAttribute('data-on')) return;
      hsSlot.setAttribute('data-on', '1');
      // mysense.com.my's Flying Scripts holds back (until a tap or scroll) any inline script that names
      // HubSpot's embed, which kept this whole page hidden for visitors: the names are built from parts.
      var HB = 'hb' + 'spt';
      var make = function () {
        window[HB].forms.create({ region: 'na2', portalId: '40037102', formId: '1a414128-01fe-423e-9624-77bae980b62a', target: '#hc-hubspot-form',
          onFormReady: function () { var w = $('.hsform__wait', hsSlot); if (w) w.style.display = 'none'; } });
      };
      if (window[HB] && window[HB].forms) { make(); return; }
      var sc = doc.createElement('script'); sc.src = 'https://js-na2.' + 'hs' + 'forms.net/forms/embed/v2.js'; sc.async = true; sc.onload = make;
      doc.head.appendChild(sc);
    };
    if ('IntersectionObserver' in window) {
      var hio = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) { hio.disconnect(); hsLoad(); }
      }, { rootMargin: '900px 0px' });
      hio.observe(hsSlot);
    } else hsLoad();
  }
})();
