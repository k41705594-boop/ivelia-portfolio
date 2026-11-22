(function () {
  'use strict';

  var body = document.body;
  var topBar = document.getElementById('top-bar');
  var chapters = Array.prototype.slice.call(document.querySelectorAll('.chapter'));
  var routeLinks = Array.prototype.slice.call(document.querySelectorAll('[data-go]'));
  var railStops = Array.prototype.slice.call(document.querySelectorAll('.rail-stop'));
  var railFill = document.getElementById('railFill');
  var order = ['nsk', 'ekb', 'msk'];
  var wide = window.matchMedia('(min-width: 1100px)');

  /* ---------- Current chapter: colours + navigation ---------- */
  function update() {
    var y = window.scrollY;
    var vh = window.innerHeight;
    var probe = y + vh * 0.4;
    topBar.classList.toggle('is-scrolled', y > 10);

    var current = 'home';
    chapters.forEach(function (ch) {
      if (probe >= ch.offsetTop) current = ch.dataset.city;
    });
    var last = chapters[chapters.length - 1];
    if (probe > last.offsetTop + last.offsetHeight + vh * 0.3) current = 'msk';

    if (body.dataset.city !== current) body.dataset.city = current;

    var idx = order.indexOf(current);
    routeLinks.forEach(function (a) { a.classList.toggle('is-on', a.dataset.go === current); });
    railStops.forEach(function (a, i) {
      a.classList.toggle('is-on', i === idx);
      a.classList.toggle('is-past', idx > -1 && i < idx);
    });

    // progress along the line, 0 at station I, 1 at station III
    var p = 0;
    if (idx > -1) {
      var ch = chapters[idx];
      var within = Math.min(1, Math.max(0, (probe - ch.offsetTop) / ch.offsetHeight));
      p = idx === 2 ? 1 : (idx + within) / 2;
    }
    if (wide.matches) { railFill.style.height = (p * 100) + '%'; railFill.style.width = ''; }
    else { railFill.style.width = (p * 100) + '%'; railFill.style.height = ''; }
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { update(); ticking = false; });
  }, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('load', update);
  update();

  /* ---------- Reveal on scroll ---------- */
  var revealTargets = document.querySelectorAll(
    '.route-head, .station, .ch-head, .block-title, .first, .horse-media .ph, .horse-text, .strip .ph, .scatter .ph, .place-grid > *, .blog-grid > *, .book, .shelf-intro, .socials li, .aside-note'
  );
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    revealTargets.forEach(function (el, i) {
      el.classList.add('rv');
      el.style.transitionDelay = ((i % 4) * 70) + 'ms';
      io.observe(el);
    });
  }

  /* ---------- Photo viewer with prev / next and swipe ---------- */
  var lb = document.getElementById('lb');
  var lbImg = document.getElementById('lbImg');
  var lbCap = document.getElementById('lbCap');
  var zooms = Array.prototype.slice.call(document.querySelectorAll('.zoom'));
  var at = 0;
  var lastFocus = null;

  function show(i) {
    at = (i + zooms.length) % zooms.length;
    var fig = zooms[at];
    var img = fig.querySelector('img');
    var cap = fig.querySelector('figcaption');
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
    fig.setAttribute('aria-label', 'Open photo: ' + (img ? img.alt : 'photo'));
    fig.addEventListener('click', function () { open(i); });
    fig.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); }
    });
  });
  document.getElementById('lbClose').addEventListener('click', close);
  document.getElementById('lbPrev').addEventListener('click', function () { show(at - 1); });
  document.getElementById('lbNext').addEventListener('click', function () { show(at + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });

  var startX = null;
  lb.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1));
    startX = null;
  });

  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') show(at + 1);
    else if (e.key === 'ArrowLeft') show(at - 1);
  });

  /* ---------- Book reviews ---------- */
  var reader = document.getElementById('reader');
  var rTitle = document.getElementById('readerTitle');
  var rAuthor = document.getElementById('readerAuthor');
  var rBody = document.getElementById('readerBody');

  document.querySelectorAll('.book-open').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var book = btn.closest('.book');
      rTitle.textContent = book.querySelector('.book-title').textContent;
      rAuthor.textContent = book.querySelector('.book-author').textContent;
      rBody.innerHTML = book.querySelector('.review').innerHTML;
      if (typeof reader.showModal === 'function') reader.showModal();
      else reader.setAttribute('open', '');
    });
  });
  function closeReader() { if (reader.close) reader.close(); else reader.removeAttribute('open'); }
  document.getElementById('readerClose').addEventListener('click', closeReader);
  reader.addEventListener('click', function (e) { if (e.target === reader) closeReader(); });

  /* ---------- Placeholder links don't jump to top ---------- */
  document.querySelectorAll('a[data-todo]').forEach(function (a) {
    a.addEventListener('click', function (e) { if (a.getAttribute('href') === '#') e.preventDefault(); });
  });
})();
