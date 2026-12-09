// The Stables Wedding Farm, shared behaviour. No dependencies.
(function () {
  var d = document, root = d.documentElement;
  root.classList.add('js');

  // Header: solid once the page has moved, menu drawer on small screens
  var header = d.querySelector('.site-header');
  function onScroll() { if (header) header.classList.toggle('scrolled', window.scrollY > 40); }
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
  var burger = d.querySelector('.burger');
  if (burger) burger.addEventListener('click', function () {
    var open = root.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', open);
    d.body.style.overflow = open ? 'hidden' : '';
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
  });
  var drawer = d.getElementById('drawer');
  if (drawer) drawer.addEventListener('click', function (e) { if (e.target.closest('a') && root.classList.contains('menu-open')) burger.click(); });

  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && root.classList.contains('menu-open')) { burger.click(); burger.focus(); }
  });

  // Reveal on scroll
  var items = d.querySelectorAll('[data-r]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var t = e.target, im = t.classList.contains('ph') && t.querySelector('img');
        // a photo opens only once it has loaded, so the curtain never lifts on an empty frame
        if (im && !im.complete) {
          var go = function () { t.classList.add('in'); };
          im.addEventListener('load', go, { once: true }); im.addEventListener('error', go, { once: true });
          im.loading = 'eager';
        } else t.classList.add('in');
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
    // start fetching photos well before they scroll into view
    var pre = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.loading = 'eager'; pre.unobserve(e.target); } });
    }, { rootMargin: '1400px 0px' });
    d.querySelectorAll('img[loading="lazy"]').forEach(function (im) { pre.observe(im); });
    // once the page itself has loaded, quietly fetch the rest in page order (as the Tithe Barn does), so nothing is still blank when it is scrolled to
    var saver = navigator.connection && navigator.connection.saveData;
    if (!saver) window.addEventListener('load', function () {
      setTimeout(function () { d.querySelectorAll('img[loading="lazy"]').forEach(function (im) { im.loading = 'eager'; }); }, 600);
    });
  } else items.forEach(function (el) { el.classList.add('in'); });

  // Home hero film: plays on a loop so the hero never goes blank; the pause button stops it
  var hero = d.querySelector('.hero'), film = hero && hero.querySelector('video');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (film) {
    var wide = window.matchMedia('(min-width: 761px)').matches;
    film.loop = true;
    if (wide && !calm) { film.src = film.dataset.src; film.play().catch(function () {}); }
    film.addEventListener('ended', function () { hero.classList.add('ended'); });
    var replay = hero.querySelector('.replay');
    if (replay) replay.addEventListener('click', function () {
      if (!film.src) film.src = film.dataset.src;
      hero.classList.remove('ended'); film.currentTime = 0; film.play();
    });
    if (calm) hero.classList.add('ended');
    var tog = hero.querySelector('.film-toggle');
    if (tog) tog.addEventListener('click', function () {
      var paused = !film.paused; if (paused) film.pause(); else film.play();
      tog.setAttribute('aria-pressed', paused); tog.textContent = paused ? 'Play film' : 'Pause film';
    });
  }
  var dlg = d.querySelector('dialog.film'), opener = d.querySelector('.play-reveal');
  if (dlg && opener) {
    var dv = dlg.querySelector('video');
    opener.addEventListener('click', function () { if (!dv.src) dv.src = dv.dataset.src; dlg.showModal(); dv.currentTime = 0; dv.play(); });
    dlg.addEventListener('close', function () { dv.pause(); });
  }


  // Slow drift on a few large images as the page moves
  var drift = d.querySelectorAll('.drift');
  if (drift.length && !calm) {
    var tick = false;
    function move() {
      tick = false; var vh = window.innerHeight;
      drift.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var t = ((r.top + r.height / 2) - vh / 2) / vh;
        var im = el.querySelector('img');
        if (im) im.style.transform = 'translate3d(0,' + (t * -5).toFixed(2) + '%,0) scale(1.1)';
      });
    }
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(move); } }, { passive: true });
    move();
  }


  // Two states of one view (day and dusk, plan and room)
  d.querySelectorAll('[data-swap]').forEach(function (box) {
    var btns = box.querySelectorAll('[data-to]');
    function set(v) {
      box.dataset.state = v;
      btns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.to === v); });
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { box.dataset.touched = '1'; set(b.dataset.to); }); });
    set('a');
    if (box.hasAttribute('data-auto') && !calm && 'IntersectionObserver' in window) {
      var stage = box.querySelector('.swap-stage');
      var once = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { once.disconnect(); setTimeout(function () { if (!box.dataset.touched) set('b'); }, 1400); }
      }, { threshold: 0.6 });
      once.observe(stage);
    }
  });

  // Gallery films: load the player only when asked
  d.querySelectorAll('.film-card').forEach(function (card) {
    card.addEventListener('click', function () {
      var f = d.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + card.dataset.id + '?autoplay=1&rel=0';
      f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.title = 'Wedding film';
      card.appendChild(f);
    }, { once: true });
  });

  // Gallery: the day turns to dusk at Evening, the rail keeps your place
  var day = d.querySelector('[data-day]');
  if (day) {
    var chaps = [].slice.call(day.querySelectorAll('.chap')), rail = day.querySelector('.day-rail'), evening = d.getElementById('evening');
    var railLinks = rail ? [].slice.call(rail.querySelectorAll('a')) : [];
    function setHeader() { if (header) root.style.setProperty('--header-h', header.offsetHeight + 'px'); }
    setHeader(); window.addEventListener('resize', setHeader);
    var dayTick = false;
    function dayMove() {
      dayTick = false; if (day.classList.contains('is-solo')) return; var vh = window.innerHeight, cur = null;
      if (evening) day.classList.toggle('is-dusk', evening.getBoundingClientRect().top < vh * 0.55);
      chaps.forEach(function (c) { if (c.getBoundingClientRect().top < vh * 0.45) cur = c.id; });
      railLinks.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + cur;
        if (on && a.getAttribute('aria-current') !== 'true' && rail.querySelector('.wrap').scrollWidth > rail.clientWidth) a.scrollIntoView({ block: 'nearest', inline: 'center' });
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }
    window.addEventListener('scroll', function () { if (!dayTick) { dayTick = true; requestAnimationFrame(dayMove); } }, { passive: true });
    dayMove();

    // Viewer: any photograph, full size, then on through the day
    var shots = [].slice.call(day.querySelectorAll('a.g')), at = 0, from = null;
    var v = d.createElement('dialog'); v.className = 'viewer'; v.setAttribute('aria-label', 'Photograph viewer');
    var CH_L = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var CH_R = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M9.5 5.5 16 12l-6.5 6.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var X_IC = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>';
    v.innerHTML = '<div class="viewer-in"><div class="viewer-top"><p class="viewer-chapter"></p><button type="button" class="round viewer-close" aria-label="Close">' + X_IC + '</button></div>' +
      '<div class="viewer-stage"><button type="button" class="round viewer-prev" aria-label="Previous photograph">' + CH_L + '</button><img alt=""><button type="button" class="round viewer-next" aria-label="Next photograph">' + CH_R + '</button></div>' +
      '<div class="viewer-foot"><p class="viewer-cap" aria-live="polite"></p><p class="viewer-count"></p></div></div>';
    d.body.appendChild(v);
    var vImg = v.querySelector('img'), vCap = v.querySelector('.viewer-cap'), vCount = v.querySelector('.viewer-count'), vChap = v.querySelector('.viewer-chapter');
    function show(i) {
      at = (i + shots.length) % shots.length; var a = shots[at], cap = a.getAttribute('data-cap');
      vImg.classList.add('out');
      var next = new Image();
      var quick = a.href.replace(/\.webp$/, '-1100.webp');
      next.onload = next.onerror = function () {
        if (shots[at] !== a) return; vImg.src = quick; vImg.alt = cap; vImg.classList.remove('out');
        var full = new Image(); full.onload = function () { if (shots[at] === a) vImg.src = a.href; }; full.src = a.href;
      };
      next.src = quick;
      vCap.textContent = cap; vCount.textContent = (at + 1) + ' of ' + shots.length;
      vChap.textContent = a.closest('.chap').getAttribute('data-chapter');
      var pre = shots[(at + 1) % shots.length]; if (pre) (new Image()).src = pre.href.replace(/\.webp$/, '-1100.webp');
    }
    shots.forEach(function (a, i) {
      a.setAttribute('aria-label', 'View full size: ' + a.getAttribute('data-cap'));
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || !v.showModal) return;
        e.preventDefault(); from = a; vImg.removeAttribute('src'); show(i); v.showModal();
      });
    });
    v.querySelector('.viewer-prev').addEventListener('click', function () { show(at - 1); });
    v.querySelector('.viewer-next').addEventListener('click', function () { show(at + 1); });
    v.querySelector('.viewer-close').addEventListener('click', function () { v.close(); });
    v.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') show(at + 1); else if (e.key === 'ArrowLeft') show(at - 1); });
    v.addEventListener('close', function () { if (day.classList.contains('is-solo')) return; var t = shots[at] || from; if (t) { t.scrollIntoView({ block: 'center' }); t.focus({ preventScroll: true }); } });
    var x0 = null, stage = v.querySelector('.viewer-stage');
    stage.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1)); });

    // Single view: one photograph at a time, a strip to jump about, and the day played as a slow slideshow
    var sw = day.querySelector('.view-switch'), solo = day.querySelector('.solo');
    if (sw && solo) {
      sw.hidden = false;
      var small = window.matchMedia('(max-width: 800px)').matches, si = 0, timer = null, flip = 0;
      function half(a) { return a.href.replace(/\.webp$/, '-1100.webp'); }
      solo.innerHTML = '<div class="solo-stage"><button type="button" class="round solo-prev" aria-label="Previous photograph">' + CH_L + '</button>' +
        '<button type="button" class="solo-frame" aria-label="See this photograph full size"><img alt=""><img alt=""></button>' +
        '<button type="button" class="round solo-next" aria-label="Next photograph">' + CH_R + '</button><p class="solo-count" aria-live="off"></p></div>' +
        '<div class="solo-meta"><p class="solo-chapter"></p><p class="solo-cap" aria-live="polite"></p><button type="button" class="solo-play" aria-pressed="false">Play the day</button></div>' +
        '<div class="solo-strip" role="group" aria-label="All photographs">' + shots.map(function (a, i) {
          return '<button type="button" data-i="' + i + '" aria-label="' + a.getAttribute('data-cap').replace(/"/g, '&quot;') + '"><img src="' + a.href.replace(/\.webp$/, '-240.webp') + '" alt="" loading="lazy" decoding="async"></button>';
        }).join('') + '</div>';
      var frame = solo.querySelector('.solo-frame'), fims = frame.querySelectorAll('img'), sCount = solo.querySelector('.solo-count'), sChap = solo.querySelector('.solo-chapter'),
          sCap = solo.querySelector('.solo-cap'), play = solo.querySelector('.solo-play'), strip = solo.querySelector('.solo-strip'), thumbs = [].slice.call(strip.children);
      function soloShow(i, quiet) {
        si = (i + shots.length) % shots.length; var a = shots[si], src = half(a), chap = a.closest('.chap');
        var inc = fims[flip = 1 - flip], out = fims[1 - flip], pre = new Image();
        pre.onload = pre.onerror = function () {
          if (shots[si] !== a) return; inc.src = src; inc.classList.add('on'); out.classList.remove('on');
          if (!small) { var full = new Image(); full.onload = function () { if (shots[si] === a) inc.src = a.href; }; full.src = a.href; }
        };
        pre.src = src;
        sCap.textContent = a.getAttribute('data-cap'); sCount.textContent = (si + 1) + ' of ' + shots.length; sChap.textContent = chap.getAttribute('data-chapter');
        day.classList.toggle('is-dusk', chap.id === 'evening');
        railLinks.forEach(function (l) { if (l.getAttribute('href') === '#' + chap.id) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); });
        thumbs.forEach(function (t, n) { if (n === si) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
        if (!quiet) strip.scrollTo({ left: thumbs[si].offsetLeft - strip.clientWidth / 2 + thumbs[si].offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' });
        (new Image()).src = half(shots[(si + 1) % shots.length]);
      }
      function stop() { if (timer) { clearInterval(timer); timer = null; } play.setAttribute('aria-pressed', 'false'); play.textContent = 'Play the day'; solo.classList.remove('playing'); }
      function start() { stop(); timer = setInterval(function () { soloShow(si + 1); }, 4800); play.setAttribute('aria-pressed', 'true'); play.textContent = 'Pause'; solo.classList.add('playing'); }
      play.addEventListener('click', function () { if (timer) stop(); else { start(); } });
      solo.querySelector('.solo-prev').addEventListener('click', function () { stop(); soloShow(si - 1); });
      solo.querySelector('.solo-next').addEventListener('click', function () { stop(); soloShow(si + 1); });
      strip.addEventListener('click', function (e) { var t = e.target.closest('button'); if (t) { stop(); soloShow(+t.dataset.i); } });
      frame.addEventListener('click', function () { stop(); from = frame; vImg.removeAttribute('src'); show(si); v.showModal(); });
      solo.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { stop(); soloShow(si + 1); } else if (e.key === 'ArrowLeft') { stop(); soloShow(si - 1); } });
      var sx = null;
      frame.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
      frame.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) { stop(); soloShow(si + (dx < 0 ? 1 : -1)); } });
      d.addEventListener('visibilitychange', function () { if (d.hidden) stop(); });
      function view(name) {
        var one = name === 'solo';
        day.classList.toggle('is-solo', one); solo.hidden = !one;
        sw.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.view === name); });
        if (one) { soloShow(si, true); window.scrollTo({ top: rail.getBoundingClientRect().top + window.scrollY - (header ? header.offsetHeight : 0), behavior: calm ? 'auto' : 'smooth' }); } else { stop(); dayMove(); }
      }
      sw.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) view(b.dataset.view); });
      // in single view the chapter links jump to that chapter's first photograph
      rail.addEventListener('click', function (e) {
        var l = e.target.closest('a'); if (!l || !day.classList.contains('is-solo')) return;
        var c = d.getElementById(l.getAttribute('href').slice(1)); if (!c || !c.classList.contains('chap')) return;
        e.preventDefault(); stop(); soloShow(shots.indexOf(c.querySelector('a.g')));
      });
      // closing the full size viewer in single view keeps your place
      v.addEventListener('close', function () { if (day.classList.contains('is-solo')) { soloShow(at, true); frame.focus(); } });
    }
  }

  // Home card: details, map and the farm share one card; the photograph changes with them
  d.querySelectorAll('[data-vcard]').forEach(function (card) {
    var tabs = [].slice.call(card.querySelectorAll('[role="tab"]')), panels = card.querySelectorAll('.vcard-panel'), pics = card.querySelectorAll('.vcard-pic img');
    function face(name, focus) {
      card.setAttribute('data-face', name);
      tabs.forEach(function (t) { var on = t.dataset.face === name; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
      panels.forEach(function (p) { p.classList.toggle('on', p.dataset.face === name); });
      pics.forEach(function (im) { var on = im.dataset.face === name; if (on) im.loading = 'eager'; im.classList.toggle('on', on); });
      if (name === 'map') { var m = card.querySelector('.vcard-map'); if (m && m.dataset.src) { m.innerHTML = '<iframe title="Map showing the Stables Wedding Farm car park" loading="lazy" src="' + m.dataset.src + '"></iframe>'; m.removeAttribute('data-src'); } }
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { face(t.dataset.face); });
      t.addEventListener('keydown', function (e) {
        var n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
        if (n === null) return; e.preventDefault(); face(tabs[(n + tabs.length) % tabs.length].dataset.face, true);
      });
    });
    face(tabs[0].dataset.face);
    // a link to a part of the card opens the matching face (for example Map and directions)
    var map = {}; (card.getAttribute('data-hash') || '').split(' ').forEach(function (pair) { var kv = pair.split(':'); if (kv[1]) map['#' + kv[0]] = kv[1]; });
    function fromHash() { if (map[location.hash]) { face(map[location.hash]); card.scrollIntoView({ block: 'center' }); } }
    fromHash(); window.addEventListener('hashchange', fromHash);
  });

  // Kind words: one review at a time, read sideways
  var kw = d.getElementById('kw-track');
  if (kw) {
    var band = kw.closest('.kw-band'), kslides = [].slice.call(kw.children), kPrev = band.querySelector('.kw-prev'), kNext = band.querySelector('.kw-next');
    var kCount = band.querySelector('.kw-count'), kBar = band.querySelector('.kw-bar span'), kAt = -1, kTick = false;
    function kPad() { return parseFloat(getComputedStyle(kw).paddingLeft) || 0; }
    function kSet() {
      kTick = false; var x = kw.scrollLeft + kPad(), best = 0, gap = Infinity;
      kslides.forEach(function (li, i) { var g = Math.abs(li.offsetLeft - x); if (g < gap) { gap = g; best = i; } });
      if (kw.scrollLeft + kw.clientWidth >= kw.scrollWidth - 2) best = kslides.length - 1;
      if (best === kAt) return; kAt = best;
      kslides.forEach(function (li, i) { li.classList.toggle('on', i === kAt); });
      kCount.textContent = (kAt + 1) + ' of ' + kslides.length;
      kBar.style.width = ((kAt + 1) / kslides.length * 100) + '%';
      kPrev.setAttribute('aria-disabled', kAt === 0); kNext.setAttribute('aria-disabled', kAt === kslides.length - 1);
    }
    function kGo(i) { i = Math.max(0, Math.min(kslides.length - 1, i)); kw.scrollTo({ left: kslides[i].offsetLeft - kPad(), behavior: calm ? 'auto' : 'smooth' }); }
    kPrev.addEventListener('click', function () { kGo(kAt - 1); });
    kNext.addEventListener('click', function () { kGo(kAt + 1); });
    kw.addEventListener('keydown', function (e) { if (e.target !== kw) return; if (e.key === 'ArrowRight') { e.preventDefault(); kGo(kAt + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); kGo(kAt - 1); } });
    kw.addEventListener('scroll', function () { if (!kTick) { kTick = true; requestAnimationFrame(kSet); } }, { passive: true });
    window.addEventListener('resize', kSet); kSet();

    // The whole review opens as a letter over the page; the card itself never changes size
    var letter = d.createElement('dialog'); letter.className = 'letter'; letter.setAttribute('aria-label', 'The whole review');
    letter.innerHTML = '<div class="letter-in"><button type="button" class="letter-close" aria-label="Close review"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg></button><blockquote></blockquote><cite></cite><div class="letter-rule"></div><div class="letter-body"></div></div>';
    d.body.appendChild(letter);
    var lOpen = null;
    if (letter.showModal) kw.addEventListener('click', function (e) {
      var sum = e.target.closest('summary'); if (!sum) return;
      e.preventDefault();
      var card = sum.closest('.kw-card'), c = card.querySelector('cite');
      letter.querySelector('blockquote').textContent = card.querySelector('blockquote').textContent;
      letter.querySelector('cite').textContent = c ? c.textContent : ''; letter.querySelector('cite').hidden = !c;
      letter.querySelector('.letter-body').innerHTML = card.querySelector('details .a').innerHTML;
      lOpen = sum; letter.showModal(); letter.querySelector('.letter-in').scrollTop = 0;
    });
    letter.querySelector('.letter-close').addEventListener('click', function () { letter.close(); });
    letter.addEventListener('click', function (e) { if (e.target === letter) letter.close(); });
    letter.addEventListener('close', function () { if (lOpen) lOpen.focus(); });
  }

  // Reels: a row of photographs moved sideways with the round arrows, a swipe or the keyboard
  d.querySelectorAll('[data-reel]').forEach(function (reel) {
    var track = reel.querySelector('.reel-track'), prev = reel.querySelector('.reel-prev'), next = reel.querySelector('.reel-next');
    function step() { var li = track.children[0]; return li ? li.offsetWidth + parseFloat(getComputedStyle(track).columnGap || 0) : track.clientWidth; }
    function ends() { prev.setAttribute('aria-disabled', track.scrollLeft < 4); next.setAttribute('aria-disabled', track.scrollLeft + track.clientWidth > track.scrollWidth - 4); }
    function go(dir) { track.scrollBy({ left: dir * step(), behavior: calm ? 'auto' : 'smooth' }); }
    prev.addEventListener('click', function () { go(-1); }); next.addEventListener('click', function () { go(1); });
    track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
    track.addEventListener('scroll', ends, { passive: true }); window.addEventListener('resize', ends); ends();
  });

  // FAQ search: show only the questions that mention the words typed
  var q = d.getElementById('faq-q');
  if (q) {
    var groups = d.querySelectorAll('.faq-list .faq-group'), count = d.querySelector('.faq-count'), none = d.querySelector('.faq-none');
    q.addEventListener('input', function () {
      var words = q.value.toLowerCase().split(/\s+/).filter(function (w) { return w.length > 1; }), n = 0;
      groups.forEach(function (g) {
        var any = false;
        g.querySelectorAll('details').forEach(function (dt) {
          var text = dt.textContent.toLowerCase();
          var hit = words.every(function (w) { return text.indexOf(w) > -1; });
          dt.hidden = !hit; if (words.length) dt.open = hit; else dt.open = false;
          if (hit) { any = true; n++; }
        });
        g.hidden = !any;
      });
      if (none) none.hidden = n > 0;
      if (count) count.textContent = words.length ? (n + (n === 1 ? ' question matches' : ' questions match')) : '';
    });
  }

  // FAQ: open the answer a link points at
  function openHash() {
    var t = location.hash && d.getElementById(location.hash.slice(1));
    if (t && t.tagName === 'DETAILS') t.open = true;
  }
  openHash(); window.addEventListener('hashchange', openHash);
})();
