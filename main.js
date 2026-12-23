/* =========================================================================
   Tahira Jahan — Portfolio · shared behaviour + home rendering
   ========================================================================= */
(function () {
  'use strict';
  var P = window.PORTFOLIO || {};
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- helpers ---------- */
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* image with lazy-load + intrinsic size (prevents layout shift) */
  function imgTag(im, alt, eager) {
    return '<img src="' + im.src + '" width="' + im.w + '" height="' + im.h + '" alt="' + esc(alt) + '" ' +
      (eager ? 'loading="eager"' : 'loading="lazy"') + ' decoding="async" />';
  }

  /* ---------- nav: scroll state + progress + active link + burger ---------- */
  function initNav() {
    var nav = document.getElementById('nav');
    var bar = document.getElementById('progress');
    var onScroll = function () {
      if (nav) nav.classList.toggle('scrolled', window.scrollY > 24);
      if (bar) {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    var burger = document.getElementById('burger');
    var links = document.getElementById('navLinks');
    if (burger && links) {
      var toggle = function (open) {
        document.body.classList.toggle('menu-open', open);
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      burger.addEventListener('click', function () { toggle(!document.body.classList.contains('menu-open')); });
      links.addEventListener('click', function (e) { if (e.target.closest('a')) toggle(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggle(false); });
    }

    // scroll-spy for same-page anchors
    var spy = [].slice.call(document.querySelectorAll('.nav-links a[href^="#"]'));
    if (spy.length && 'IntersectionObserver' in window) {
      var map = {};
      spy.forEach(function (a) {
        var id = a.getAttribute('href').slice(1);
        var sec = document.getElementById(id);
        if (sec) map[id] = a;
      });
      var so = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            spy.forEach(function (a) { a.classList.remove('active'); });
            if (map[en.target.id]) map[en.target.id].classList.add('active');
          }
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      Object.keys(map).forEach(function (id) { so.observe(document.getElementById(id)); });
    }
  }

  /* ---------- scroll reveal (idempotent) ---------- */
  var revealObserver = null;
  function initReveal(root) {
    root = root || document;
    var nodes = [].slice.call(root.querySelectorAll('[data-reveal]')).filter(function (n) { return !n.__rev; });
    if (reduce || !('IntersectionObserver' in window)) {
      nodes.forEach(function (n) { n.classList.add('in'); n.__rev = 1; });
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('in'); revealObserver.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    }
    nodes.forEach(function (n) { n.__rev = 1; revealObserver.observe(n); });
    sweepReveal();
  }

  /* A belt for the braces: if the observer is asleep — a backgrounded tab, an
     old browser — anything already on screen still shows itself. */
  var sweeping = false;
  function sweepReveal() {
    if (sweeping) return;
    sweeping = true;
    function pass() {
      [].forEach.call(document.querySelectorAll('[data-reveal]:not(.in)'), function (n) {
        var r = n.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.95 && r.bottom > 0) n.classList.add('in');
      });
    }
    var queued = false;
    window.addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; pass(); });
    }, { passive: true });
    window.addEventListener('resize', pass);
    setTimeout(pass, 900);
    setTimeout(pass, 2200);
  }

  /* ---------- lightbox (event-delegated) ---------- */
  var LB = { list: [], i: 0 };
  function initLightbox() {
    var box = document.getElementById('lightbox');
    if (!box) return;
    var img = document.getElementById('lbImg');
    var count = document.getElementById('lbCount');

    function show() {
      var it = LB.list[LB.i];
      if (!it) return;
      img.src = it.src; img.alt = it.alt || '';
      count.textContent = (LB.i + 1) + ' / ' + LB.list.length;
    }
    function open(list, i) {
      LB.list = list; LB.i = i;
      box.classList.add('open');
      document.body.style.overflow = 'hidden';
      show();
    }
    function close() { box.classList.remove('open'); document.body.style.overflow = ''; }
    function next(d) { LB.i = (LB.i + d + LB.list.length) % LB.list.length; show(); }

    // delegate: any gallery item click opens its gallery group
    document.addEventListener('click', function (e) {
      var item = e.target.closest('.g-item, .s-item');
      if (!item) return;
      var group = item.closest('[data-gallery]') || document;
      var items = [].slice.call(group.querySelectorAll('.g-item, .s-item'));
      var list = items.map(function (n) { var im = n.querySelector('img'); return { src: im.getAttribute('src'), alt: im.getAttribute('alt') }; });
      open(list, items.indexOf(item));
    });

    document.getElementById('lbClose').addEventListener('click', close);
    document.getElementById('lbPrev').addEventListener('click', function () { next(-1); });
    document.getElementById('lbNext').addEventListener('click', function () { next(1); });
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) {
      if (!box.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') next(1);
      else if (e.key === 'ArrowLeft') next(-1);
    });
    // swipe
    var x0 = null;
    box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 45) next(dx < 0 ? 1 : -1);
      x0 = null;
    });
  }

  /* ---------- contact form (no backend: graceful mailto fallback) ---------- */
  function initForm() {
    var form = document.getElementById('contactForm');
    if (!form) return;
    var status = document.getElementById('formStatus');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.name.value.trim(), email = form.email.value.trim(), msg = form.message.value.trim();
      status.className = 'form-status';
      if (!name || !email || !msg) { status.textContent = 'Please fill in all fields.'; status.classList.add('err'); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { status.textContent = 'Please enter a valid email address.'; status.classList.add('err'); return; }
      var subject = encodeURIComponent('Portfolio enquiry from ' + name);
      var body = encodeURIComponent(msg + '\n\n— ' + name + ' (' + email + ')');
      window.location.href = 'mailto:tahirajahan148@gmail.com?subject=' + subject + '&body=' + body;
      status.textContent = 'Opening your email app… if nothing happens, email tahirajahan148@gmail.com directly.';
      status.classList.add('ok');
      form.reset();
    });
  }

  /* ---------- home: render work bands + arts ---------- */
  function countImages(pr) {
    var n = 0;
    (pr.galleries || []).forEach(function (g) { n += (g.images || []).length; });
    (pr.categories || []).forEach(function (g) { n += (g.images || []).length; });
    return n;
  }

  /* The order the work is shown in, everywhere: home grid, hero deck and the
     next-project link on a case study. Anything not named here follows after. */
  var ORDER = ['bahas', 'lpmeet', 'falcryx', 'discourse-2', 'dcu-social',
               'solvetech', 'hult-prize', 'logofolio', 'tcdc-2026', 'other-designs'];

  function orderedWork() {
    var list = [];
    (P.groups || []).forEach(function (g) {
      g.projects.forEach(function (pr) {
        list.push({ kind: 'project', org: g.short || g.org, data: pr });
      });
    });
    if (P.otherWorks) list.push({ kind: 'cats', org: 'Archive', data: P.otherWorks });
    return list.sort(function (a, b) {
      var i = ORDER.indexOf(a.data.slug), j = ORDER.indexOf(b.data.slug);
      return (i < 0 ? 99 : i) - (j < 0 ? 99 : j);
    });
  }

  /* Every page of a project, cover first — the strip the card scrolls through */
  function allPages(pr) {
    var pages = (pr.galleries && pr.galleries[0] && pr.galleries[0].images) ||
                (pr.categories && pr.categories[0] && pr.categories[0].images) || [];
    return (pr.cover ? [pr.cover] : []).concat(pages);
  }

  /* a card for one project: the whole project in a window, its name, who it was for */
  function featCard(pr, org) {
    var a = document.createElement('a');
    a.className = 'feat-card';
    a.href = 'case-study.html#' + encodeURIComponent(pr.slug);
    a.setAttribute('data-reveal', '');
    var pages = allPages(pr);
    /* the wall shows the work, not the cover: the strip starts at the first
       real page and only that one is in the markup, the rest built on hover */
    var shown = pages.length > 1 ? pages.slice(1) : pages;
    var strip = shown.length ? imgTag(shown[0], pr.title) : '';
    a.innerHTML =
      '<span class="feat-media">' +
        '<span class="feat-reel">' + strip + '</span>' +

      '</span>' +
      '<span class="feat-info">' +
        '<span class="feat-team">' + esc(org) + '</span>' +
        '<span class="feat-title">' + esc(pr.title) + '</span>' +
        '<span class="feat-sub">' + esc(pr.subtitle || '') +
          ' \u00b7 ' + pages.length + (pages.length === 1 ? ' page' : ' pages') + '</span>' +
        '<span class="feat-go">Open project <span aria-hidden="true">\u2192</span></span>' +
      '</span>';
    a.__pages = shown.length;
    a.__rest = shown.slice(1);
    a.__title = pr.title;
    return a;
  }

  /* The featured wall sits still until you point at a card; then that card
     scrolls its whole design past the window, and settles back when you leave. */
  function initReels() {
    var grid = document.getElementById('featGrid');
    if (!grid) return;
    var cards = [].slice.call(grid.querySelectorAll('.feat-card'));
    if (!cards.length) return;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var PER_PAGE = 900, MIN = 2600, MAX = 8000;

    function fill(card) {
      if (card.__filled) return;
      card.__filled = 1;
      var reel = card.querySelector('.feat-reel');
      (card.__rest || []).forEach(function (im, i) {
        var g = document.createElement('img');
        g.width = im.w; g.height = im.h;
        g.alt = card.__title + ' \u2014 page ' + (i + 2);
        g.decoding = 'async';
        g.src = im.src;
        reel.appendChild(g);
      });
    }

    function enter(card) {
      if (still) return;
      fill(card);
      card.classList.add('is-playing');
      clearTimeout(card.__t);
      card.__t = setTimeout(function () {
        var reel = card.querySelector('.feat-reel');
        var travel = reel.scrollHeight - card.querySelector('.feat-media').clientHeight;
        if (travel < 8) return;
        var ms = Math.min(MAX, Math.max(MIN, (card.__pages || 1) * PER_PAGE));
        reel.style.transition = 'transform ' + ms + 'ms linear';
        reel.style.transform = 'translate3d(0,' + (-travel) + 'px,0)';
      }, 120);
    }
    function leave(card) {
      clearTimeout(card.__t);
      card.classList.remove('is-playing');
      var reel = card.querySelector('.feat-reel');
      reel.style.transition = 'transform .55s cubic-bezier(.22,.61,.36,1)';
      reel.style.transform = 'translate3d(0,0,0)';
    }

    cards.forEach(function (c) {
      c.addEventListener('mouseenter', function () { enter(c); });
      c.addEventListener('mouseleave', function () { leave(c); });
      c.addEventListener('focusin', function () { enter(c); });
      c.addEventListener('focusout', function () { leave(c); });
    });
  }

  /* The two systems: their own page scrolling past, on a loop. */
  function initSysShots() {
    var shots = [].slice.call(document.querySelectorAll('.sys-shot'));
    if (!shots.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    shots.forEach(function (shot, i) {
      var reel = shot.querySelector('.sys-reel');
      var held = false, t = null, down = true, started = false;
      shot.addEventListener('mouseenter', function () { held = true; });
      shot.addEventListener('mouseleave', function () { held = false; });

      function cycle() {
        var r = shot.getBoundingClientRect();
        var seen = r.top < window.innerHeight && r.bottom > 0;
        if (!seen || held) { t = setTimeout(cycle, 900); return; }
        var travel = reel.scrollHeight - shot.clientHeight;
        if (travel < 8) { t = setTimeout(cycle, 1200); return; }
        var ms = down ? Math.min(26000, Math.max(9000, travel * 10)) : 1400;
        reel.style.transition = 'transform ' + ms + 'ms ' + (down ? 'linear' : 'ease');
        reel.style.transform = 'translate3d(0,' + (down ? -travel : 0) + 'px,0)';
        down = !down;
        t = setTimeout(cycle, ms + (down ? 900 : 1500));
      }

      function kick() {
        if (started) return;
        var r = shot.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) {
          started = true;
          t = setTimeout(cycle, 500 + i * 350);
        }
      }
      window.addEventListener('scroll', kick, { passive: true });
      kick();
      setTimeout(kick, 600);
    });
  }

  /* Her work, marked as hers: a repeating credit over every image, and the
     easy ways of lifting one taken away. */
  function protect() {
    var sel = '.feat-media, .deck-card, .cs-page, .art, .g-item, .sys-shot, .b-shot, .about-figure .glass-panel, .review-slide';
    [].forEach.call(document.querySelectorAll(sel), function (box) {
      if (box.querySelector(':scope > .wm')) return;
      var w = document.createElement('span');
      w.className = 'wm';
      w.setAttribute('aria-hidden', 'true');
      box.appendChild(w);
    });
    document.addEventListener('contextmenu', function (e) {
      if (e.target && e.target.tagName === 'IMG') e.preventDefault();
    });
    document.addEventListener('dragstart', function (e) {
      if (e.target && e.target.tagName === 'IMG') e.preventDefault();
    });
  }

  /* The hero deck: the ten projects as a stack of cards that turns over on its
     own, one at a time. Hovering, focusing or picking a dot pauses it. */
  /* The showcase in the hero. Every project orbits the middle as a cover, in
     depth: near ones large, far ones small, all facing you. The one at the
     front opens, fills the frame, and the work scrolls past slowly; then it
     folds back into the orbit and the ring turns to the next. Drawn frame by
     frame, so nothing ever snaps. */
  function initShowcase() {
    var stage = document.getElementById('deckStack');
    if (!stage) return;
    var work = orderedWork();
    if (!work.length) return;

    stage.className = 'show-stage';
    var deck = document.getElementById('heroDeck');
    var elCount = document.getElementById('deckCount');
    var elTeam = document.getElementById('deckTeam');
    var elTitle = document.getElementById('deckTitle');
    var dotWrap = document.getElementById('deckDots');
    var n = work.length, idx = 0, spun = 0, ringPrev = 36, held = false;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var orbit = document.createElement('div'); orbit.className = 'show-orbit';
    var reel = document.createElement('div'); reel.className = 'show-reel';
    stage.appendChild(orbit); stage.appendChild(reel);

    /* the beat. slower than it was, and every leg eased at both ends. */
    var RING = 2000,     // the orbit turns this project to the front
        OPEN = 900,      // the front cover grows into the frame
        WIDE = 0.72,     // a slide's share of the frame while the work scrolls
        PER = 680,       // one slide's worth of scrolling
        ZIN = 1000, SIDE = 1700, ZOUT = 950, CLOSE = 900;

    var ORB_W = 0.22, RADIUS = 0.40, FOCAL = 1.25;   // of the stage width
    var STEP = 360 / n;
    /* how wide the front cover sits, as a share of the frame. the reel opens
       at exactly this size, so the handover from cover to work is invisible
       and nothing is ever blown up past its own pixels. */
    function frontWf() { return ORB_W * wob(idx).sz * 0.92 * (FOCAL / (FOCAL - RADIUS)); }

    var slides = [], count = 0, star = 2, sideTo = 3;
    var tRing, tOpen, tRunA, tZin, tSide, tZout, tRunB, tEnd;
    var raf = null, last = 0, el = 0;

    var dots = work.map(function (it, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', it.data.title);
      b.addEventListener('click', function () { jump(i); });
      dotWrap.appendChild(b);
      return b;
    });

    /* one cover per project, always there, always facing you */
    var orbs = work.map(function (it, i) {
      var a = document.createElement('a');
      a.className = 'orb';
      a.href = 'case-study.html#' + encodeURIComponent(it.data.slug);
      a.setAttribute('aria-label', it.data.title);
      a.tabIndex = -1;
      a.innerHTML = imgTag(it.data.cover, it.data.title, i < 5) +
                    '<span class="wm" aria-hidden="true"></span>';
      orbit.appendChild(a);
      return a;
    });

    function easeIO(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    function lerp(a, b, u) { return a + (b - a) * u; }
    function seg(t, a, b) { var u = (t - a) / (b - a); return u < 0 ? 0 : u > 1 ? 1 : u; }
    /* a fixed wobble per card, so the ring reads as a drift and not a machine */
    function wob(i) {
      return { y: Math.sin(i * 2.399) * 0.17, sz: 1 + Math.sin(i * 1.73) * 0.16 };
    }

    function label() {
      var cur = work[idx];
      elCount.textContent = ('0' + (idx + 1)).slice(-2) + ' / ' + ('0' + n).slice(-2);
      elTeam.textContent = cur.org;
      elTitle.textContent = cur.data.title;
      dots.forEach(function (d, i) { d.className = i === idx ? 'on' : ''; });
    }
    function warm() {
      allPages(work[(idx + 1) % n].data).slice(0, 9).forEach(function (im) {
        var g = new Image(); g.src = im.src;
      });
    }

    function build() {
      reel.innerHTML = '';
      var cur = work[idx];
      var pages = allPages(cur.data).slice(0, 9);
      count = pages.length;
      /* the slide worth a closer look, and the one it scrolls on to: never the
         last, so there is always a whole page to arrive at */
      star = Math.min(2, Math.max(0, count - 2));
      sideTo = Math.min(star + 1, count - 1);
      tRing = RING;
      tOpen = tRing + OPEN;
      tRunA = tOpen + star * PER;
      tZin = tRunA + ZIN;
      tSide = tZin + SIDE;
      tZout = tSide + ZOUT;
      tRunB = tZout + Math.max(0, count - 1 - sideTo) * PER;
      tEnd = tRunB + CLOSE;
      slides = pages.map(function (im, i) {
        var a = document.createElement('a');
        a.className = 'show-slide';
        a.href = 'case-study.html#' + encodeURIComponent(cur.data.slug);
        a.setAttribute('aria-label', cur.data.title + ' \u2014 slide ' + (i + 1));
        a.tabIndex = i === 0 ? 0 : -1;
        a.innerHTML = imgTag(im, cur.data.title + ' \u2014 slide ' + (i + 1), true) +
                      '<span class="wm" aria-hidden="true"></span>';
        reel.appendChild(a);
        return a;
      });
      label();
      warm();
    }

    /* ring: how far round the orbit has turned. open: 0 orbiting, 1 opened. */
    function paintOrbit(ring, open) {
      if (open >= 1) { orbit.style.visibility = 'hidden'; return; }   // nothing to draw
      orbit.style.visibility = '';
      var W = stage.clientWidth || 1, H = stage.clientHeight || 1;
      var r = W * RADIUS, f = W * FOCAL;
      var grow = easeIO(open), wf = lerp(frontWf(), WIDE, grow);
      for (var i = 0; i < n; i++) {
        var th = (i * STEP + ring) * Math.PI / 180;
        var z = -Math.cos(th) * r;            // the front of the ring is nearest
        var s = f / (f + z);                  // and so the largest
        var w = wob(i);
        /* the circle is tilted towards you, so it reads as a ring in space
           and not a row: near cards sit low, far ones ride high. */
        var x = Math.sin(th) * r * s;
        var y = (Math.cos(th) * 0.15 + w.y * 0.6) * H * s;
        var sc = w.sz * s * 0.92, o = 1;
        if (i === idx) {                      // this one steps forward and opens
          x = lerp(x, 0, grow); y = lerp(y, 0, grow);
          sc = lerp(sc, wf / ORB_W, grow);
          o = 1 - seg(open, .72, 1);
        } else {                              // the rest drift out and go
          x *= 1 + grow * .5; y *= 1 + grow * .5;
          sc *= 1 - grow * .22;
          o = 1 - grow;
        }
        var el2 = orbs[i];
        el2.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) scale(' + sc.toFixed(4) + ')';
        el2.style.opacity = o.toFixed(3);
        el2.style.zIndex = Math.round(40 - z / r * 18);
      }
      orbit.style.pointerEvents = open > .9 ? 'none' : '';
    }

    /* k: how big a slide is, 1 = fills the frame. at: which one is centred. */
    function paintReel(k, at, alpha) {
      if (alpha <= 0) { reel.style.visibility = 'hidden'; return; }   // nothing to draw
      reel.style.visibility = '';
      var W = stage.clientWidth || 1;
      var pitch = W * k * 1.055;
      reel.style.opacity = alpha.toFixed(3);
      reel.style.pointerEvents = alpha > .5 ? '' : 'none';
      for (var i = 0; i < count; i++) {
        var off = i - at, d = Math.abs(off);
        var sl = slides[i];
        sl.style.transform = 'translate3d(' + (off * pitch).toFixed(2) + 'px,0,0) scale(' + k.toFixed(4) + ')';
        sl.style.opacity = (1 - Math.min(.5, d * .2)).toFixed(3);
        sl.style.zIndex = Math.round(60 - d * 6);
      }
    }

    function frame(now) {
      if (!last) last = now;
      var dt = now - last; last = now;
      if (!held) el += Math.min(dt, 64);     // a slow frame never jumps the story
      var ringTo = -spun * STEP, ring = ringTo, open = 0, k = WIDE, at = 0, ra = 0, u;

      if (el < tRing) {                      // the ring turns this one to the front
        ring = lerp(ringPrev, ringTo, easeIO(el / tRing));
      } else if (el < tOpen) {               // the front cover steps out and opens
        open = seg(el, tRing, tOpen);
        at = 0; k = lerp(frontWf(), WIDE, easeIO(open));
        ra = seg(open, .55, .85);
      } else if (el < tRunA) {               // scrolling through the work
        open = 1; ra = 1;
        at = lerp(0, star, easeIO(seg(el, tOpen, tRunA)));
      } else if (el < tZin) {                // this one, up close
        open = 1; ra = 1;
        k = lerp(WIDE, 1, easeIO(seg(el, tRunA, tZin))); at = star;
      } else if (el < tSide) {               // sideways, right on to the next page
        open = 1; ra = 1;
        k = 1; at = lerp(star, sideTo, easeIO(seg(el, tZin, tSide)));
      } else if (el < tZout) {               // and let go, with that page squared up
        open = 1; ra = 1;
        k = lerp(1, WIDE, easeIO(seg(el, tSide, tZout))); at = sideTo;
      } else if (el < tRunB) {               // on through the rest
        open = 1; ra = 1;
        at = lerp(sideTo, count - 1, easeIO(seg(el, tZout, tRunB)));
      } else if (el < tEnd) {                // then folded back into the orbit
        open = 1 - seg(el, tRunB, tEnd);
        at = count - 1; k = lerp(frontWf(), WIDE, easeIO(open));
        ra = seg(open, .55, .85);
      } else {
        ringPrev = -spun * STEP; spun += 1; idx = spun % n; build(); el = 0;
        raf = requestAnimationFrame(frame); return;
      }

      paintOrbit(ring, open);
      paintReel(k, at, ra);
      raf = requestAnimationFrame(frame);
    }

    function start() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }
    function jump(i) {
      stop();
      ringPrev = -spun * STEP;
      spun += ((i - idx) % n + n) % n || n;   // keep turning the same way round
      idx = spun % n; build(); el = 0; start();
    }

    deck.addEventListener('mouseenter', function () { held = true; });
    deck.addEventListener('mouseleave', function () { held = false; });
    deck.addEventListener('focusin', function () { held = true; });
    deck.addEventListener('focusout', function () { held = false; });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });

    build();
    if (still) {                             // no motion: the orbit, turning slowly
      paintOrbit(0, 0); paintReel(WIDE, star, 0);
      setInterval(function () {
        if (held) return;
        spun += 1; idx = spun % n; build(); paintOrbit(-spun * STEP, 0); paintReel(WIDE, star, 0);
      }, 5000);
      return;
    }
    start();
  }

  function renderHome() {
    var mount = document.getElementById('featGrid');
    if (mount && P.groups) {
      orderedWork().forEach(function (it) {
        mount.appendChild(featCard(it.data, it.org));
      });
    }

    // Arts
    var ac = document.getElementById('artsCats');
    if (ac && P.arts) {
      P.arts.categories.forEach(function (cat) {
        var h = el('h3', 'arts-cat'); h.setAttribute('data-reveal', ''); h.textContent = cat.title;
        ac.appendChild(h);
        var grid = el('div', 'arts-grid'); grid.setAttribute('data-gallery', '');
        cat.images.forEach(function (im) {
          var d = el('div', 'art g-item'); d.setAttribute('data-reveal', '');
          d.innerHTML = imgTag(im, cat.title);
          grid.appendChild(d);
        });
        ac.appendChild(grid);
      });
    }
  }

  /* ---------- reviews: smooth one-by-one rotation ---------- */
  function initReviews() {
    var stage = document.getElementById('reviewStage');
    var dotsWrap = document.getElementById('reviewDots');
    if (!stage || !dotsWrap) return;
    var slides = [].slice.call(stage.querySelectorAll('.review-slide'));
    if (slides.length < 2) return;
    var i = 0, timer = null;

    slides.forEach(function (_, di) {
      var b = document.createElement('button');
      b.className = 'review-dot' + (di === 0 ? ' is-active' : '');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', 'Review ' + (di + 1));
      b.addEventListener('click', function () { go(di); restart(); });
      dotsWrap.appendChild(b);
    });
    var dots = [].slice.call(dotsWrap.children);

    function go(n) {
      if (n === i) return;
      slides[i].classList.remove('is-active');
      slides[i].classList.add('is-leaving');
      (function (old) { setTimeout(function () { old.classList.remove('is-leaving'); }, 700); })(slides[i]);
      dots[i].classList.remove('is-active');
      i = n;
      slides[i].classList.add('is-active');
      dots[i].classList.add('is-active');
    }
    function next() { go((i + 1) % slides.length); }
    function restart() { if (timer) clearInterval(timer); if (!reduce) timer = setInterval(next, 3600); }

    // pause while hovered or off-screen
    stage.addEventListener('mouseenter', function () { if (timer) clearInterval(timer); timer = null; });
    stage.addEventListener('mouseleave', restart);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) restart();
        else if (timer) { clearInterval(timer); timer = null; }
      }, { threshold: .2 }).observe(stage);
    } else {
      restart();
    }
  }

  /* ---------- hero typing effect ---------- */
  function initTyped() {
    var elT = document.getElementById('typed');
    if (!elT) return;
    var words = ['Graphic Designer', 'Brand Identity Designer', 'Visual Storyteller', 'Editorial Designer'];
    if (reduce) { elT.textContent = words[0]; return; }
    var wi = 0, ci = words[0].length, deleting = false;
    (function tick() {
      var w = words[wi];
      elT.textContent = w.slice(0, ci);
      var delay;
      if (!deleting) {
        if (ci < w.length) { ci++; delay = 65; }
        else { deleting = true; delay = 2400; }
      } else {
        if (ci > 0) { ci--; delay = 32; }
        else { deleting = false; wi = (wi + 1) % words.length; delay = 350; }
      }
      setTimeout(tick, delay);
    })();
  }

  /* ---------- boot ---------- */
  function boot() {
    document.getElementById('year') && (document.getElementById('year').textContent = new Date().getFullYear());
    initNav();
    initLightbox();
    initForm();
    renderHome();
    initShowcase();
    initReels();
    initSysShots();
    initTyped();
    initReviews();
    if (window.__renderCaseStudy) window.__renderCaseStudy(P, { el: el, esc: esc, imgTag: imgTag, work: orderedWork });
    initReveal(document);
    protect();
  }

  window.SITE = { initReveal: initReveal, el: el, esc: esc, imgTag: imgTag };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
