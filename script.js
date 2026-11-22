(function () {
  'use strict';

  var body = document.body;
  var main = document.getElementById('main');
  var topBar = document.getElementById('topBar');
  var chapters = [].slice.call(document.querySelectorAll('.chapter'));
  var goLinks = [].slice.call(document.querySelectorAll('[data-go]'));
  var railLinks = [].slice.call(document.querySelectorAll('.rail a'));
  var railFill = document.getElementById('railFill');
  var order = ['nsk', 'ekb', 'msk'];
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =========================================================
     The line: one continuous railway through the whole page.
     It runs in the side lanes, crosses the page at every stop
     (passing through the stamp) and ends at "next stop".
     ========================================================= */
  var svg = document.getElementById('line');
  var pTies = svg.querySelector('.l-ties');
  var pRail = svg.querySelector('.l-rail');
  var pDraw = svg.querySelector('.l-draw');
  var train = svg.querySelector('.l-train');
  var samples = [];   // {x, y, len, key}
  var total = 0;

  function rand(i) { var s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); }

  function build() {
    svg.setAttribute('height', 0);
    var W = main.clientWidth;
    var H = main.scrollHeight;
    var mainTop = main.getBoundingClientRect().top + window.scrollY;
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);

    var ref = document.querySelector('.about').getBoundingClientRect();
    var gut = parseFloat(getComputedStyle(main).paddingLeft) || 30;
    var leftX = Math.max(gut / 2, ref.left - gut / 2);
    var rightX = Math.min(W - gut / 2, ref.right + gut / 2);
    var amp = Math.max(5, gut * 0.24);
    var R = Math.min(70, Math.max(22, gut * 0.6));

    function yOf(el) { var r = el.getBoundingClientRect(); return r.top + window.scrollY - mainTop; }
    function midOf(el) { var r = el.getBoundingClientRect(); return r.top + r.height / 2 + window.scrollY - mainTop; }

    var d = '';
    var sweeps = [];
    var seg = 0;
    var x = leftX;
    var y = yOf(document.querySelector('.about')) + 20;
    d += 'M' + x.toFixed(1) + ' ' + y.toFixed(1);

    function down(toY) {           // wavy run along a side lane
      var span = toY - y;
      if (span <= 0) return;
      var n = Math.max(1, Math.round(span / 280));
      var h = span / n;
      var base = x;
      for (var k = 1; k <= n; k++) {
        var ny = y + h;
        var nx = k === n ? base : base + (k % 2 ? 1 : -1) * amp * (0.6 + rand(++seg) * 0.6);
        d += ' C' + x.toFixed(1) + ' ' + (y + h * 0.5).toFixed(1) + ' ' + nx.toFixed(1) + ' ' + (ny - h * 0.5).toFixed(1) + ' ' + nx.toFixed(1) + ' ' + ny.toFixed(1);
        x = nx; y = ny;
      }
    }

    var junctions = [].slice.call(document.querySelectorAll('.junction'));
    var side = 'L';
    junctions.forEach(function (j) {
      var Y = midOf(j);
      var isEnd = j.classList.contains('junction--end');
      down(Y - R);
      var s = side === 'L' ? 1 : -1;
      var fromX = x;
      var toX = isEnd ? W / 2 : (side === 'L' ? rightX : leftX);
      var startPath = d.length;
      sweeps.push({ start: startPath, yA: Y - R, yB: isEnd ? Y : Y + R, fromLen: null, toLen: null });
      // bend into the crossing
      d += ' C' + x.toFixed(1) + ' ' + (Y - R * 0.25).toFixed(1) + ' ' + (x + s * R * 0.25).toFixed(1) + ' ' + Y.toFixed(1) + ' ' + (x + s * R).toFixed(1) + ' ' + Y.toFixed(1);
      x = x + s * R; y = Y;
      // the crossing itself, slightly uneven
      var endX = isEnd ? toX : toX - s * R;
      var parts = 3;
      var step = (endX - x) / parts;
      for (var k = 1; k <= parts; k++) {
        var nx = x + step;
        var wob = (rand(++seg) - 0.5) * 8;
        d += ' C' + (x + step * 0.4).toFixed(1) + ' ' + (Y + wob).toFixed(1) + ' ' + (nx - step * 0.4).toFixed(1) + ' ' + (Y - wob).toFixed(1) + ' ' + nx.toFixed(1) + ' ' + Y.toFixed(1);
        x = nx;
      }
      if (!isEnd) {
        d += ' C' + (toX - s * R * 0.25).toFixed(1) + ' ' + Y.toFixed(1) + ' ' + toX.toFixed(1) + ' ' + (Y + R * 0.25).toFixed(1) + ' ' + toX.toFixed(1) + ' ' + (Y + R).toFixed(1);
        x = toX; y = Y + R;
        side = side === 'L' ? 'R' : 'L';
      }
      sweeps[sweeps.length - 1].end = d.length;
    });

    pTies.setAttribute('d', d);
    pRail.setAttribute('d', d);
    pDraw.setAttribute('d', d);
    total = pDraw.getTotalLength();
    pDraw.style.strokeDasharray = total + ' ' + total;

    // Sample the path. While the line crosses the page, progress is spread
    // over a short stretch of scrolling instead of jumping across at once.
    var crossings = sweeps.map(function (sw) {
      var tmp = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      tmp.setAttribute('d', d.slice(0, sw.start));
      var a = tmp.getTotalLength();
      tmp.setAttribute('d', d.slice(0, sw.end));
      var b = tmp.getTotalLength();
      return { a: a, b: b, yA: sw.yA, yB: sw.yB };
    });

    samples = [];
    var stepLen = 10;
    var keyMax = -Infinity;
    for (var L = 0; L <= total; L += stepLen) {
      var p = pDraw.getPointAtLength(L);
      var key = p.y;
      for (var c = 0; c < crossings.length; c++) {
        var cr = crossings[c];
        if (L >= cr.a && L <= cr.b) { key = cr.yA + (L - cr.a) / (cr.b - cr.a) * (cr.yB - cr.yA); break; }
      }
      keyMax = Math.max(keyMax, key);
      samples.push({ x: p.x, y: p.y, len: L, key: keyMax });
    }
    var last = pDraw.getPointAtLength(total);
    samples.push({ x: last.x, y: last.y, len: total, key: Math.max(keyMax, last.y) });
    main.dataset.top = mainTop;
    draw();
  }

  function draw() {
    if (!samples.length) return;
    if (still) { pDraw.style.strokeDashoffset = 0; return; }
    var target = window.scrollY + window.innerHeight * 0.55 - parseFloat(main.dataset.top || 0);
    var lo = 0, hi = samples.length - 1;
    if (target <= samples[0].key) hi = 0;
    else if (target >= samples[hi].key) lo = hi;
    else {
      while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (samples[mid].key < target) lo = mid; else hi = mid; }
    }
    var s = samples[hi];
    var len = s.len;
    if (target < samples[0].key) len = 0;
    pDraw.style.strokeDashoffset = Math.max(0, total - len);
    train.setAttribute('transform', 'translate(' + s.x.toFixed(1) + ' ' + s.y.toFixed(1) + ')');
    train.style.opacity = len <= 0 ? 0 : 1;
  }

  /* =========================================================
     Current chapter: colours, header, stamps, phone bar
     ========================================================= */
  function update() {
    var y = window.scrollY;
    var probe = y + window.innerHeight * 0.45;
    topBar.classList.toggle('is-scrolled', y > 8);

    var current = 'home';
    chapters.forEach(function (ch) {
      var top = ch.getBoundingClientRect().top + y - 160;
      if (probe >= top) current = ch.dataset.city;
    });
    if (body.dataset.city !== current) body.dataset.city = current;

    var idx = order.indexOf(current);
    goLinks.forEach(function (a) { a.classList.toggle('is-on', a.dataset.go === current); });
    railLinks.forEach(function (a, i) {
      a.classList.toggle('is-past', idx > -1 && i < idx);
    });

    var p = 0;
    if (idx > -1) {
      var ch = chapters[idx];
      var r = ch.getBoundingClientRect();
      var within = Math.min(1, Math.max(0, (window.innerHeight * 0.45 - r.top) / r.height));
      p = idx === 2 ? 1 : (idx + within) / 2;
    }
    railFill.style.width = (p * 100) + '%';
    draw();
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { update(); ticking = false; });
  }, { passive: true });

  var timer;
  function rebuild() { clearTimeout(timer); timer = setTimeout(function () { build(); update(); }, 120); }
  window.addEventListener('resize', rebuild);
  window.addEventListener('load', rebuild);
  if ('ResizeObserver' in window) new ResizeObserver(rebuild).observe(main);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rebuild);
  build();
  update();

  /* =========================================================
     Reveal on scroll (soft, once)
     ========================================================= */
  if ('IntersectionObserver' in window && !still) {
    var targets = document.querySelectorAll('.about > *, .ch-head, .block-title, .gallery > *, .place > *, .start, .rank, .horse-media, .horse-text, .book, .project, .gave, .blog > *, .shelf > *, .socials li');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -20px 0px' });
    targets.forEach(function (el, i) {
      el.classList.add('rv');
      el.style.transitionDelay = ((i % 4) * 60) + 'ms';
      io.observe(el);
    });
  }

  /* =========================================================
     Photo viewer: click, arrows, swipe, Esc
     ========================================================= */
  var lb = document.getElementById('lb');
  var lbImg = document.getElementById('lbImg');
  var lbCap = document.getElementById('lbCap');
  var zooms = [].slice.call(document.querySelectorAll('.zoom'));
  var at = 0, lastFocus = null;

  function show(i) {
    at = (i + zooms.length) % zooms.length;
    var img = zooms[at].querySelector('img');
    var cap = zooms[at].querySelector('figcaption');
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt;
    lbCap.textContent = cap ? cap.textContent : '';
  }
  function open(i) {
    lastFocus = document.activeElement;
    show(i);
    lb.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    document.getElementById('lbClose').focus();
  }
  function close() {
    lb.hidden = true;
    lbImg.removeAttribute('src');
    document.documentElement.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  zooms.forEach(function (fig, i) {
    var img = fig.querySelector('img');
    fig.tabIndex = 0;
    fig.setAttribute('role', 'button');
    fig.setAttribute('aria-label', 'Open photo: ' + img.alt);
    fig.addEventListener('click', function () { open(i); });
    fig.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); } });
  });
  document.getElementById('lbClose').addEventListener('click', close);
  document.getElementById('lbPrev').addEventListener('click', function () { show(at - 1); });
  document.getElementById('lbNext').addEventListener('click', function () { show(at + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  var sx = null;
  lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1));
    sx = null;
  });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') show(at + 1);
    else if (e.key === 'ArrowLeft') show(at - 1);
  });

  /* =========================================================
     Horse stories & reviews: a button appears only when
     the matching <template> exists on the page.
     ========================================================= */
  var reader = document.getElementById('reader');
  [].slice.call(document.querySelectorAll('[data-story]')).forEach(function (btn) {
    var tpl = document.getElementById(btn.dataset.story);
    if (!tpl) return;
    btn.hidden = false;
    btn.addEventListener('click', function () {
      document.getElementById('readerTitle').textContent = tpl.dataset.title || btn.closest('article').querySelector('h3').textContent;
      var bodyEl = document.getElementById('readerBody');
      bodyEl.innerHTML = '';
      bodyEl.appendChild(tpl.content.cloneNode(true));
      reader.showModal ? reader.showModal() : reader.setAttribute('open', '');
    });
  });
  document.getElementById('readerClose').addEventListener('click', function () { reader.close ? reader.close() : reader.removeAttribute('open'); });
  reader.addEventListener('click', function (e) { if (e.target === reader) reader.close(); });
})();
