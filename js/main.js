/* MYSense healthcare landing page: motion + interactions (no libraries) */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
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

  /* ---------- header ---------- */
  var hdr = $('.hdr'), burger = $('.hdr__burger'), menu = $('#menu'), lastY = window.scrollY;
  function setMenu(open) {
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    menu.hidden = !open;
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  burger.addEventListener('click', function () { setMenu(menu.hidden); });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  // active section in the nav
  var navLinks = $$('.hdr__nav a');
  if ('IntersectionObserver' in window) {
    var secIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.toggle('is-on', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['about', 'services', 'funnel', 'results', 'faq'].forEach(function (id) { var s = doc.getElementById(id); if (s) secIO.observe(s); });
  }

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

  /* ---------- pinned steps ---------- */
  var pin = $('[data-pin]'), track = pin && $('.pin__track', pin), stepNo = $('.js-step'), pinBar = pin && $('.pin__bar i', pin);
  var steps = pin ? $$('.step', pin) : [], pinTop = 0, pinDist = 0, pinScroll = 0;
  function measurePin() {
    if (!pin || reduce) return;
    track.style.transform = 'none';
    var vw = root.clientWidth, vh = root.clientHeight;
    pinDist = Math.max(0, track.scrollWidth - vw);
    pinScroll = (steps.length - 1) * vh * 0.75;
    pin.style.setProperty('--pin-h', (vh + pinScroll) + 'px');
    pinTop = pin.getBoundingClientRect().top + window.scrollY;
  }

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
    // header
    hdr.classList.toggle('is-solid', y > 8);
    if (menu.hidden) hdr.classList.toggle('is-hidden', y > lastY && y > 480);
    lastY = y;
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
    // pinned steps
    if (pin && !reduce && pinScroll > 0) {
      var p = clamp((y - pinTop) / pinScroll, 0, 1);
      var n = steps.length - 1, seg = p * n, i = Math.min(Math.floor(seg), n - 1), f = seg - i;
      var eased = 0.5 - 0.5 * Math.cos(Math.PI * clamp((f - 0.15) / 0.7, 0, 1));
      var pos = (i + eased) / n;
      track.style.transform = 'translate3d(' + (-pos * pinDist).toFixed(1) + 'px,0,0)';
      var cur = Math.round(i + eased);
      if (stepNo.textContent !== String(cur + 1)) stepNo.textContent = cur + 1;
      pinBar.style.setProperty('--p', ((1 + pos * n) / steps.length).toFixed(3));
      steps.forEach(function (s, k) { s.style.opacity = Math.abs(k - (i + eased)) > 0.95 ? 0.45 : 1; });
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { measurePin(); onScroll(); });
  window.addEventListener('load', function () { measurePin(); onScroll(); });
  measurePin(); frame();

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

  /* ---------- services slider ---------- */
  $$('[data-slider]').forEach(function (sl) {
    var tr = $('.slider__track', sl), cards = $$('.svc', tr), bar = $('.slider__bar i', sl), dotsBox = $('.slider__dots', sl);
    var prev = $('.js-prev'), next = $('.js-next');
    var step = function () { return cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : tr.clientWidth; };
    cards.forEach(function (c, i) {
      var b = doc.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Show service ' + (i + 1));
      b.addEventListener('click', function () { tr.scrollTo({ left: i * step(), behavior: 'smooth' }); });
      dotsBox.appendChild(b);
    });
    var dots = $$('button', dotsBox);
    function update() {
      var max = tr.scrollWidth - tr.clientWidth;
      var w = tr.clientWidth / tr.scrollWidth;
      bar.style.setProperty('--w', (w * 100) + '%');
      bar.style.setProperty('--x', (max > 0 ? tr.scrollLeft / max * (1 - w) * bar.parentNode.clientWidth : 0) + 'px');
      if (prev) prev.disabled = tr.scrollLeft < 4;
      if (next) next.disabled = tr.scrollLeft > max - 4;
      var a = Math.round(tr.scrollLeft / step());
      if (tr.scrollLeft > max - 4) a = dots.length - 1;
      dots.forEach(function (d, i) { d.classList.toggle('on', i === a); });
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

  /* ---------- funnel accordion + its little product UIs ---------- */
  function typeText(el) {
    if (!el || el._typing) return;
    var text = el.getAttribute('data-type'); el._typing = true; el.textContent = '';
    if (reduce) { el.textContent = text; el._typing = false; return; }
    var k = 0;
    (function t() { el.textContent = text.slice(0, ++k); if (k < text.length) setTimeout(t, 38 + Math.random() * 40); else el._typing = false; })();
  }
  function playUI(item) {
    typeText($('.ui__type', item));
    $$('[data-tick]', item).forEach(function (t) { countUp(t); });
  }
  $$('[data-acc]').forEach(function (acc) {
    var items = $$('.acc__item', acc);
    items.forEach(function (it) {
      $('.acc__head', it).addEventListener('click', function () {
        var open = it.classList.contains('is-open');
        items.forEach(function (o) { o.classList.remove('is-open'); $('.acc__head', o).setAttribute('aria-expanded', 'false'); });
        if (!open) {
          it.classList.add('is-open'); $('.acc__head', it).setAttribute('aria-expanded', 'true'); playUI(it);
          setTimeout(function () {
            var r = it.getBoundingClientRect();
            if (r.top < 80 || r.top > window.innerHeight * 0.7) window.scrollTo({ top: window.scrollY + r.top - 110, behavior: reduce ? 'auto' : 'smooth' });
          }, 380);
        }
      });
    });
    if ('IntersectionObserver' in window) {
      var aio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { var o = $('.acc__item.is-open', acc); if (o) playUI(o); aio.disconnect(); } });
      }, { threshold: 0.25 });
      aio.observe(acc);
    } else { var o = $('.acc__item.is-open', acc); if (o) playUI(o); }
  });

  /* ---------- videos ---------- */
  var feat = $('.feature'), fImg = feat && $('.feature__img', feat), fPlay = feat && $('.js-play', feat);
  var vrows = $$('.vrow');
  vrows.forEach(function (row, i) {
    row.addEventListener('click', function () {
      if (row.classList.contains('is-on')) { openVideo(row.getAttribute('data-yt')); return; }
      vrows.forEach(function (r) { r.classList.remove('is-on'); });
      row.classList.add('is-on');
      var id = row.getAttribute('data-yt');
      fImg.classList.add('is-swap');
      setTimeout(function () {
        fImg.src = 'assets/img/video-' + id + '.webp';
        fImg.alt = row.getAttribute('data-name') + ' team with MYSense';
        fImg.onload = function () { fImg.classList.remove('is-swap'); };
        if (fImg.complete) fImg.classList.remove('is-swap');
      }, 220);
      fPlay.setAttribute('data-yt', id);
      fPlay.setAttribute('aria-label', 'Play video: ' + row.getAttribute('data-name'));
      $('.js-fname').textContent = row.getAttribute('data-name');
      $('.js-ftype').textContent = row.getAttribute('data-type');
      $('.js-flink').href = 'https://www.youtube.com/watch?v=' + id;
      $('.feature__bar i').style.width = ((i + 1) / vrows.length * 100) + '%';
      if (window.innerWidth < 1025) feat.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    });
  });
  var lb = $('#lightbox'), lbFrame = lb && $('.lightbox__frame', lb);
  function openVideo(id) {
    lbFrame.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0" title="Client video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
  }
  function closeVideo() { lbFrame.innerHTML = ''; if (lb.close) lb.close(); else lb.removeAttribute('open'); }
  if (fPlay) fPlay.addEventListener('click', function () { openVideo(fPlay.getAttribute('data-yt')); });
  if (lb) {
    $('.lightbox__x', lb).addEventListener('click', closeVideo);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeVideo(); });
    lb.addEventListener('close', function () { lbFrame.innerHTML = ''; });
  }
  if ($('.feature__bar i')) $('.feature__bar i').style.width = (1 / vrows.length * 100) + '%';

  /* ---------- sectors: image follows the cursor ---------- */
  var table = $('[data-table]');
  if (table && finePointer && !reduce) {
    var fl = $('.table__float', table), flImg = $('img', fl), rows = $$('.row', table);
    var tx = 0, ty = 0, cx = 0, cy = 0, vx = 0, raf = 0, active = false;
    function loop() {
      var nx = cx + (tx - cx) * 0.14, ny = cy + (ty - cy) * 0.14;
      vx = nx - cx; cx = nx; cy = ny;
      fl.style.setProperty('--fx', cx.toFixed(1) + 'px');
      fl.style.setProperty('--fy', cy.toFixed(1) + 'px');
      fl.style.setProperty('--fr', (clamp(vx * 0.35, -9, 9) - 4).toFixed(2) + 'deg');
      if (active || Math.abs(tx - cx) > 0.5) raf = requestAnimationFrame(loop); else raf = 0;
    }
    table.addEventListener('pointermove', function (e) {
      var r = table.getBoundingClientRect();
      tx = e.clientX - r.left - fl.offsetWidth * 0.5;
      ty = e.clientY - r.top - fl.offsetHeight * 0.62;
      if (!raf) raf = requestAnimationFrame(loop);
    });
    rows.forEach(function (row) {
      row.addEventListener('pointerenter', function () {
        var src = row.getAttribute('data-img');
        if (flImg.getAttribute('src') !== src) flImg.setAttribute('src', src);
        if (!active) { cx = tx; cy = ty; }
        active = true; fl.classList.add('on');
        if (!raf) raf = requestAnimationFrame(loop);
      });
    });
    table.addEventListener('pointerleave', function () { active = false; fl.classList.remove('on'); });
  }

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
  var word = $('[data-word]');
  if (word && !reduce) {
    word.innerHTML = word.textContent.split('').map(function (c, i) { return '<span class="ch" style="--i:' + i + '">' + c + '</span>'; }).join('');
  }

  /* ---------- proposal form ---------- */
  var form = $('#proposalForm');
  if (form) {
    $$('select', form).forEach(function (s) {
      var f = function () { s.classList.toggle('is-empty', !s.value); }; f(); s.addEventListener('change', f);
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = [];
      $$('[required]', form).forEach(function (i) {
        var ok = i.value.trim() && (i.type !== 'email' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(i.value.trim()));
        i.closest('.f').classList.toggle('is-bad', !ok); if (!ok) bad.push(i);
      });
      if (bad.length) { $('.form__err', form).textContent = 'Please add your name, organisation and a valid work email.'; bad[0].focus(); return; }
      $('.form__err', form).textContent = '';
      /* TODO before publishing: send the form data to SenseBeat CRM / the enquiry inbox, with UTM and GCLID fields */
      $('.form__done', form).hidden = false;
    });
  }

  /* ---------- brand health screening (logic carried over from the marketing draft) ---------- */
  var quiz = $('#quiz');
  if (quiz) {
    var q = function (id) { return doc.getElementById(id); };
    var SITE = 'https://mysense.com.my/digital-marketing-agency-petaling-jaya-services';
    var STAGES = [
      { k: 'found', n: 'Visibility leak', fix: 'Strengthen multi-location SEO and Google Business Profiles, and start GEO so AI search names your specialists.', svc: 'SEO and GEO', url: SITE + '/seo-services-malaysia/' },
      { k: 'trust', n: 'Content leak', fix: 'Post consistently (13+ times a month) with doctor-led content, and add KOL campaigns for reach.', svc: 'Social media marketing', url: SITE + '/social-media-marketing-malaysia/' },
      { k: 'enq', n: 'Creative leak', fix: 'Run Google and Meta ads by specialty, with a landing page per service and full conversion tracking.', svc: 'Google Ads', url: SITE + '/search-engine-marketing/' },
      { k: 'book', n: 'Lead leak', fix: 'Bring every enquiry into one CRM inbox, route it to the right branch and reply within the hour.', svc: 'SenseBeat CRM', url: 'https://mysense.com.my/what-is-a-crm-system-why-it-matters-mysense/' },
      { k: 'ret', n: 'Conversion leak', fix: 'Add reminders, re-engagement campaigns and review requests after each visit.', svc: 'SenseBeat CRM', url: 'https://mysense.com.my/what-is-a-crm-system-why-it-matters-mysense/' },
      { k: 'rep', n: 'Strategy leak', fix: 'Track cost per lead and per appointment by branch and channel, in one monthly management report.', svc: 'Analytics and reporting', url: SITE + '/web-analytic-services/' }
    ];
    var last = null;
    var openQuiz = function (e) { if (e) e.preventDefault(); if (quiz.showModal) quiz.showModal(); else quiz.setAttribute('open', ''); };
    $$('.js-screen').forEach(function (b) { b.addEventListener('click', openQuiz); });
    $('.quiz__x', quiz).addEventListener('click', function () { quiz.close(); });
    quiz.addEventListener('click', function (e) { if (e.target === quiz) quiz.close(); });
    var val = function (id) { var v = q(id).value; return v === '' ? null : +v; };
    var txt = function (id) { return q(id).selectedOptions[0].text; };
    function compute() {
      var req = ['qType', 'qBranch', 'qYears', 'qPosts', 'qLeads', 'qResp', 'qCpl'];
      for (var i = 0; i < req.length; i++) if (val(req[i]) === null) return null;
      var d = {}; $$('[data-svc]', quiz).forEach(function (el) { d[el.getAttribute('data-svc')] = +el.value; });
      var posts = val('qPosts'), years = val('qYears'), resp = val('qResp'), cpl = val('qCpl');
      var c = function (x) { return Math.max(0, Math.min(100, Math.round(x))); };
      var sc = {
        found: c(d.seo * 14 + d.geo * 8 + years * 4),
        trust: c(posts * 18 + d.smm * 7 + d.kol * 5),
        enq: c(d.gads * 12 + d.meta * 8 + d.web * 5),
        book: c([50, 35, 15, 0][resp] + d.crm * 12.5),
        ret: c(d.crm * 15 + d.meta * 5 + (posts >= 2 ? 20 : 0)),
        rep: c([60, 30, 0][cpl] + d.crm * 5 + ((d.gads > 0 || d.meta > 0) ? 20 : 0))
      };
      var overall = Math.round(STAGES.reduce(function (a, s) { return a + sc[s.k]; }, 0) / STAGES.length);
      var lm = [25, 125, 350, 600][val('qLeads')], bm = [1, 3, 12, 25][val('qBranch')];
      return { sc: sc, overall: overall, perBranch: Math.round(lm / bm), answers: {
        type: txt('qType'), branch: txt('qBranch'), years: txt('qYears'), posts: txt('qPosts'), leads: txt('qLeads'), resp: txt('qResp'), cpl: txt('qCpl'),
        svc: $$('[data-svc]', quiz).map(function (el) { return [el.parentNode.querySelector('span').textContent, el.selectedOptions[0].text]; }) } };
    }
    var status = function (v) { return v >= 70 ? ['Healthy', 'st-good', '#12b76a'] : v >= 40 ? ['Needs attention', 'st-mid', '#f5a300'] : ['At risk', 'st-bad', '#e5395f']; };
    var priorities = function (r) { return STAGES.slice().sort(function (a, b) { return r.sc[a.k] - r.sc[b.k]; }).filter(function (s) { return r.sc[s.k] < 70; }).slice(0, 3); };
    var verdict = function (o) { return o >= 70 ? 'Strong foundation, ready to scale' : o >= 40 ? 'Solid base with clear gaps to fix' : 'Significant gaps across your funnel'; };
    q('qRun').addEventListener('click', function () {
      var r = compute();
      if (!r) { q('qErr').textContent = 'Please answer every question in sections 1 and 2.'; return; }
      q('qErr').textContent = ''; last = r;
      q('qVerdict').textContent = verdict(r.overall);
      q('qInsight').textContent = 'About ' + r.perBranch + ' enquiries per facility per month, based on your answers.';
      q('qBars').innerHTML = STAGES.map(function (s) {
        var v = r.sc[s.k], st = status(v);
        return '<div class="sbar"><b>' + s.n + '</b><div class="sbar__track"><div class="sbar__fill" data-w="' + v + '" style="background:' + st[2] + '"></div></div><span class="sbar__st ' + st[1] + '">' + st[0] + ' · ' + v + '</span></div>';
      }).join('');
      var pr = priorities(r);
      q('qPri').innerHTML = pr.length ? pr.map(function (s) { return '<li><b>' + s.n + ':</b> ' + s.fix + ' <a href="' + s.url + '" target="_blank" rel="noopener">' + s.svc + ' &rarr;</a></li>'; }).join('') : '<li>Every stage is healthy. The next step is scaling: more branches, specialties and channels.</li>';
      q('qQuiz').hidden = true; q('qResult').hidden = false; $('.quiz__body', quiz).scrollTop = 0;
      var dial = q('qDial'); dial.style.setProperty('--c', status(r.overall)[2]);
      countUp(q('qOverall'), r.overall);
      var t0 = null;
      (function anim(t) { if (!t0) t0 = t; var p = reduce ? 1 : clamp((t - t0) / 1400, 0, 1); dial.style.setProperty('--v', (r.overall * (1 - Math.pow(1 - p, 3))).toFixed(1)); if (p < 1) requestAnimationFrame(anim); })(performance.now());
      setTimeout(function () { $$('.sbar__fill', quiz).forEach(function (f) { f.style.width = f.getAttribute('data-w') + '%'; }); }, 120);
    });
    q('qRedo').addEventListener('click', function () { q('qResult').hidden = true; q('qQuiz').hidden = false; $('.quiz__body', quiz).scrollTop = 0; });
    q('qDl').addEventListener('click', function () {
      var n = q('qName').value.trim(), e = q('qEmail').value.trim(), o = q('qOrg').value.trim();
      if (!n || !o || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { q('qGateErr').textContent = 'Please enter your name, a valid work email and your organisation.'; return; }
      q('qGateErr').textContent = '';
      /* TODO before publishing: send {n,e,o,last} to SenseBeat CRM / HubSpot here, with UTM and GCLID fields */
      var r = last, esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
      var date = new Date().toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' });
      var rows = STAGES.map(function (s) { var v = r.sc[s.k], st = status(v); return '<tr><td><b>' + s.n + '</b></td><td>' + v + '/100</td><td style="color:' + st[2] + ';font-weight:700">' + st[0] + '</td><td>' + (v < 70 ? s.fix : 'Keep current approach and scale.') + '</td></tr>'; }).join('');
      var pri = priorities(r).map(function (s) { return '<li><b>' + s.n + '</b>: ' + s.fix + ' (Recommended service: ' + s.svc + ')</li>'; }).join('') || '<li>Every stage is healthy. Focus on scaling.</li>';
      var svc = r.answers.svc.map(function (x) { return '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td></tr>'; }).join('');
      var html = '<!doctype html><html><head><meta charset="utf-8"><title>Brand Health Screening Report, ' + esc(o) + '</title><style>body{font-family:Poppins,Arial,sans-serif;color:#0F1F45;margin:40px;font-size:12pt}h1{font-family:Montserrat,Arial,sans-serif;color:#6C00D7;margin:0}h2{font-family:Montserrat,Arial,sans-serif;font-size:15pt;margin:28px 0 10px}.score{display:inline-block;margin:18px 0;padding:16px 24px;border-radius:14px;background:#6C00D7;color:#fff;font-size:28pt;font-weight:700}table{border-collapse:collapse;width:100%}td,th{border:1px solid #E2E0DA;padding:8px;text-align:left;vertical-align:top;font-size:11pt}th{background:#F6F5F2}.muted{color:#7C859A;font-size:10pt}</style></head><body>' +
        '<p class="muted">MYSense · Healthcare marketing</p><h1>Brand Health Screening Report</h1><p>' + esc(o) + ' · Prepared for ' + esc(n) + ' · ' + date + '</p>' +
        '<div class="score">' + r.overall + ' / 100</div><p><b>' + verdict(r.overall) + '.</b> About ' + r.perBranch + ' enquiries per facility per month, based on your answers.</p>' +
        '<h2>Your six funnel leaks</h2><table><tr><th>Leak</th><th>Score</th><th>Status</th><th>Recommendation</th></tr>' + rows + '</table>' +
        '<h2>Top priorities</h2><ol>' + pri + '</ol>' +
        '<h2>Your answers</h2><table><tr><td>Organisation type</td><td>' + esc(r.answers.type) + '</td></tr><tr><td>Facilities or branches</td><td>' + r.answers.branch + '</td></tr><tr><td>Years in the market</td><td>' + r.answers.years + '</td></tr><tr><td>Social posts per month</td><td>' + r.answers.posts + '</td></tr><tr><td>Average enquiries per month</td><td>' + r.answers.leads + '</td></tr><tr><td>Response time</td><td>' + r.answers.resp + '</td></tr><tr><td>Cost per lead tracked by branch</td><td>' + r.answers.cpl + '</td></tr></table>' +
        '<h2>Marketing services in practice</h2><table><tr><th>Service</th><th>How long</th></tr>' + svc + '</table>' +
        '<h2>Next step</h2><p>Book a full brand screening with MYSense Intel for a branch-by-branch audit of search, AI visibility, social, reviews, ads and enquiry handling. Contact contact@mysense.com.my or WhatsApp +60 19-354 1688.</p>' +
        '<p class="muted">This self-assessment is indicative and based only on your answers. MYSense Sdn Bhd · Jaya One, Petaling Jaya.</p></body></html>';
      var w = window.open('', '_blank');
      if (!w) { q('qGateErr').textContent = 'Please allow pop-ups to download your report.'; return; }
      w.document.open(); w.document.write(html); w.document.close(); w.focus(); setTimeout(function () { w.print(); }, 400);
    });
  }
})();
