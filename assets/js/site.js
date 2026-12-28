(function () {
  'use strict';
  var T = window.TAVERN, ART = window.ART, SKY = window.SKY, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var NS = 'http://www.w3.org/2000/svg', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function sv(tag, at) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); return e; }

  /* ---------- time helpers ---------- */
  function fmt(h, short) {
    var m = Math.round(h * 60), H = Math.floor(m / 60) % 24, M = m % 60, ap = H < 12 ? 'AM' : 'PM', h12 = H % 12 || 12;
    if (short && !M && H === 0) return 'midnight'; if (short && !M && H === 12) return 'noon';
    return h12 + (M || !short ? ':' + (M < 10 ? '0' : '') + M : '') + ' ' + ap;
  }
  function clock() { // tavern time; after midnight it is still "last night" until closing
    var p = SKY.parts(new Date()), d = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay(), h = p.hour + p.minute / 60, y = (d + 6) % 7;
    if (h + 24 < T.hours[y][1]) return { day: y, h: h + 24 };
    return { day: d, h: h };
  }
  var query = new URLSearchParams(location.search), c0 = clock(), today = c0.day, set = SKY.sunset();
  if (query.has('day')) today = +query.get('day') % 7;                      // preview any day: ?day=5&hour=21
  function eventsOn(day) { return T.events.filter(function (e) { return e.days.indexOf(day) > -1; }); }
  function status() {
    var c = clock(), o = T.hours[c.day];
    if (c.h >= o[0] && c.h < o[1]) return { open: true, text: 'Open until ' + fmt(o[1], true) };
    if (c.h < o[0]) return { open: false, text: 'Opens at ' + fmt(o[0], true) };
    return { open: false, text: 'Opens tomorrow at ' + fmt(T.hours[(c.day + 1) % 7][0], true) };
  }
  function kitchen(h) { return h < 11 ? 'breakfast' : h < 21 ? 'lunch' : 'late'; }

  /* ---------- logo art drawn inline ---------- */
  $$('[data-art]').forEach(function (s) {
    var a = ART[s.dataset.art]; s.setAttribute('viewBox', '0 0 ' + a.w + ' ' + a.h);
    if (a.body) s.appendChild(sv('path', { d: a.body, class: 'art-body', 'fill-rule': 'evenodd' }));
    s.appendChild(sv('path', { d: a.d || a.line, class: 'art-line', 'fill-rule': 'evenodd' }));
  });

  /* ---------- nav, status, notes ---------- */
  var nav = $('.nav'), burger = $('.nav-toggle');
  var lastY = scrollY;
  function stick() {
    var y = scrollY, d = y - lastY; nav.classList.toggle('stuck', y > (innerHeight * (document.body.dataset.page === 'home' ? .82 : .3)));
    if (Math.abs(d) < 5) return; lastY = y;                                  // slides away going down, comes back going up
    nav.classList.toggle('away', d > 0 && y > innerHeight * .5 && !document.body.classList.contains('nav-open'));
  }
  addEventListener('scroll', stick, { passive: true }); stick();
  function menu(open) { if (open) nav.classList.remove('away'); document.body.classList.toggle('nav-open', open); burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Close site links' : 'Open site links'); }
  burger.addEventListener('click', function () { menu(!document.body.classList.contains('nav-open')); });
  $$('.nav-links a').forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('nav-open')) { menu(false); burger.focus(); } });
  function showStatus() { var s = status(); $$('[data-status]').forEach(function (n) { n.textContent = s.text; n.classList.toggle('open', s.open); }); }
  showStatus(); setInterval(showStatus, 3e4);
  var toast = $('.toast'), tt;
  function say(m) { toast.textContent = m; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('on'); }, 5200); }
  $$('[data-soon]').forEach(function (b) { b.addEventListener(b.tagName === 'FORM' ? 'submit' : 'click', function (e) { e.preventDefault(); say(b.dataset.soon); }); });
  $$('[data-year]').forEach(function (n) { n.textContent = SKY.parts(new Date()).year; });
  $$('[data-hours]').forEach(function (dl) {
    [1, 2, 3, 4, 5, 6, 0].forEach(function (d) {
      var r = el('div', d === today ? 'today' : ''); r.append(el('dt', '', T.days[d]), el('dd', '', fmt(T.hours[d][0], true) + ' to ' + fmt(T.hours[d][1], true))); dl.append(r);
    });
  });

  function once(node, fn, at) { // run when it first scrolls into view
    if (!node) return; if (calm || !window.IntersectionObserver) return fn();
    new IntersectionObserver(function (e, o) { if (e.some(function (x) { return x.isIntersecting; })) { o.disconnect(); fn(); } }, { threshold: at || .25 }).observe(node);
  }
  function whileSeen(node, frame) { // rAF loop that only runs on screen
    var on = false, raf = 0, last = 0;
    function loop(t) { raf = 0; if (!on) return; var dt = Math.min(64, t - (last || t)); last = t; frame(t / 1000, dt); if (!calm) raf = requestAnimationFrame(loop); }
    new IntersectionObserver(function (e) { on = e[e.length - 1].isIntersecting; if (on && !raf) { last = 0; raf = requestAnimationFrame(loop); } }, { rootMargin: '80px' }).observe(node);
    if (calm) addEventListener('resize', function () { on && requestAnimationFrame(loop); });
  }

  /* ---------- the tide: moving waterline between sections ---------- */
  $$('[data-tide]').forEach(function (s) {
    var W = 0, H = 0, paths = [0, 1, 2].map(function (i) { var p = sv('path', { class: 't' + i }); s.append(p); return p; }), rises = s.dataset.tide === 'rise', swell = 0, ly = scrollY;
    function size() { W = s.clientWidth; H = s.clientHeight; }
    new ResizeObserver(size).observe(s); size();
    whileSeen(s, function (t, dt) {
      if (!W) return; if (calm) t = 2;
      var v = Math.abs(scrollY - ly); ly = scrollY; swell += (Math.min(1, v / 34) - swell) * (1 - Math.exp(-dt / (v > 1 ? 120 : 900)));
      var up = rises ? Math.min(1, .12 + scrollY / (innerHeight * .42)) : 1, k = Math.PI * 2 / (W < 700 ? 280 : 470);
      paths.forEach(function (p, i) {
        // crest height always stays inside the drawing: base minus the full swing is never above 6% of its height
        var base = H * (1 - up * [.66, .5, .34][i]), A = H * .26 * up * (.62 + .38 * swell) * [1, .92, .8][i], d = 'M-16 ' + (H - 9), a = [.58, .77, 1][i], ph = [1.9, 4.1, 0][i], sp = [.5, .72, 1][i];
        for (var x = -16; x <= W + 16; x += 11) { // water, not hills: tight crests, long flat troughs, and a slower set rolling through
          var q = x * k * a - t * sp + ph, set2 = .72 + .28 * Math.sin(x * k * a * .31 - t * sp * .42 + ph);
          d += 'L' + x + ' ' + (base - A * ((Math.cos(q) + .3 * Math.cos(2 * q) + .08 * Math.cos(3 * q)) * .66 * set2 + .09 * Math.sin(x * k * 3.3 + t * 1.7 + ph))).toFixed(1);
        }
        p.setAttribute('d', d + 'V' + (i < 2 ? H - 9 : H + 6) + 'H-16Z');  // back layers stop short so nothing bleeds at the seam
      });
    });
  });

  /* ---------- scenes ---------- */
  function touchWater(scene, host) { // the pointer leaves a wake
    var lx = 0, ly = 0, lt = 0;
    host.addEventListener('pointermove', function (e) {
      var b = scene.c.getBoundingClientRect(), x = e.clientX - b.left, y = b.bottom - e.clientY, t = performance.now();
      if (e.pointerType === 'mouse') scene.look = Math.max(-1, Math.min(1, (y / scene.h - .62) * 2.4)) * .075;   // the bird keeps an eye on you
      if (y > (1 - scene.L.horizon) * scene.h - 6 || y < 0) return;
      if (t - lt > 110 && Math.hypot(x - lx, y - ly) > 26) { scene.ripple(x, y, .55); lx = x; ly = y; lt = t; }
    }, { passive: true });
    host.addEventListener('pointerdown', function (e) { var b = scene.c.getBoundingClientRect(); var y = b.bottom - e.clientY; if (y < (1 - scene.L.horizon) * scene.h) scene.ripple(e.clientX - b.left, y, 1.5); });
  }
  function homeLayout(w, h) {
    var m = w <= 860, birdH = m ? Math.min(h * .375, w * .98) : Math.min(h * .565, w * .5), k = birdH / 1322;
    var words = Math.min(w * (m ? .93 : .9), h * (m ? .66 : 1.62)), feet = m ? .47 : .645;
    return { horizon: m ? .37 : .525, feet: feet, birdH: birdH, wordY: m ? .428 : .59, words: words, wordX: (w - words) / 2, gap: 262 * k + (m ? 6 : 26), sunX: m ? .86 : .8, sunR: m ? .046 : .064, moonX: m ? .13 : .19, moonY: m ? .74 : .66, dark: m ? [.04, .5] : [.2, .82] };
  }
  function footLayout(w, h) {
    var m = w < 760, birdH = Math.min(h * .56, w * .8), k = birdH / 1322, words = Math.min(w * .9, h * 1.7);
    return { horizon: .56, feet: .7, birdH: birdH, wordY: .635, words: words, wordX: (w - words) / 2, gap: 262 * k + (m ? 6 : 24), sunX: .7, sunR: .06, moonX: .16, moonY: .72 };
  }

  var gulf = $('#gulf');
  if (gulf) (function () {
    var hero = $('.hero'), range = $('#hour'), out = $('#hour-time'), what = $('#hour-what'), nowB = $('#hour-now'), open = 8, close = 25;
    var start = query.has('hour') ? +query.get('hour') : set - .72, live = false;
    var scene = new Gulf(gulf, {
      hour: start, layout: homeLayout,
      onlight: function (li) {
        var s = hero.style; s.setProperty('--frond', SKY.css(li.s3.map(function (v, i) { return v * .34 + [.0, .06, .07][i]; })));
        s.setProperty('--thumb', li.neon > .75 ? '#fff4e4' : SKY.css(li.core)); hero.classList.toggle('night', li.neon > .75);
      }
    });
    if (scene.dead) hero.classList.add('no-gl'); else touchWater(scene, hero);
    // the slider track is painted with the day's own sky
    var stops = []; for (var i = 0; i <= 34; i++) { var li = SKY.light(open + i / 2), c = i / 2 + open < set - 1.6 ? li.s2 : li.s1; stops.push(SKY.css(c) + ' ' + (i / 34 * 100).toFixed(1) + '%'); }
    range.style.setProperty('--track', 'linear-gradient(90deg,' + stops.join(',') + ')');
    $('#mark-set').style.left = (set - open) / (close - open) * 100 + '%';
    $('#mark-set').textContent = 'Sunset ' + fmt(set);
    function tell(h) {
      var ev = eventsOn(today), o = T.hours[today], on = ev.filter(function (e) { return h >= e.from && h < e.to; }), nx = ev.filter(function (e) { return e.from > h; }).sort(function (a, b) { return a.from - b.from; })[0], bits = [];
      if (h < o[0]) return 'Doors open at ' + fmt(o[0], true) + ' on ' + T.days[today] + 's.';
      if (h >= o[1]) return 'Closed for the night. See you tomorrow.';
      var m = set - h;
      if (m > 0 && m <= 1.01) bits.push('Sunset in ' + Math.max(1, Math.round(m * 60)) + ' minutes.'); else if (m <= 0 && m > -.12) bits.push('There it goes.');
      if (on.length) bits.push(on.map(function (e, i) { return i ? e.name.toLowerCase() : e.name; }).join(' and ') + (on.length > 1 ? ' are on.' : ' until ' + (e2(on[0])) + '.'));
      else if (nx && !(bits.length && nx.from - h > 3)) bits.push(nx.name + ' starts at ' + fmt(nx.from, true) + '.');
      if (bits.length < 2) bits.push({ breakfast: 'The kitchen is on breakfast.', lunch: 'The kitchen is on lunch and dinner.', late: 'The late night menu is on.' }[kitchen(h)]);
      return bits.join(' ');
      function e2(e) { return e.time ? 'late' : fmt(e.to, true); }
    }
    function show(h) {
      out.textContent = fmt(h); what.textContent = tell(h);
      range.style.setProperty('--p', (h - open) / (close - open)); range.setAttribute('aria-valuetext', fmt(h) + '. ' + what.textContent);
      nowB.setAttribute('aria-pressed', live);
    }
    var base = start, intro = 0, shut = false;
    function drift() { return calm ? 0 : Math.min(1, Math.max(0, scrollY / hero.offsetHeight)) * 1.7; }
    function go(h, jump) { base = +h; h = Math.min(close, base + drift()); range.value = h; show(h); scene.dead || scene.setHour(h, jump); }
    function stopIntro() { if (intro) { cancelAnimationFrame(intro); intro = 0; hero.classList.remove('playing'); } }
    range.addEventListener('input', function () { stopIntro(); live = shut = false; base = +range.value - drift(); show(+range.value); scene.dead || scene.setHour(+range.value); });
    addEventListener('scroll', function () {
      scene.hold = scrollY > hero.offsetHeight + 40; if (scene.hold || shut) return;
      if (intro) { stopIntro(); base = start; } go(base); scene.kick && scene.kick();
    }, { passive: true });
    hero.addEventListener('focusin', function (e) { if (scrollY > hero.offsetHeight * .3 && e.target.matches(':focus-visible')) scrollTo({ top: 0 }); });
    nowB.addEventListener('click', function () {
      var c = clock(), h = c.h; stopIntro(); shut = false;
      if (h < open) { live = false; shut = true; go(close); what.textContent = 'It’s ' + fmt(h) + ' in Redington Shores. Doors open at ' + fmt(T.hours[c.day][0], true) + '.'; out.textContent = fmt(h); return; }
      live = true; go(Math.min(close, h));
    });
    setInterval(function () { if (live) go(Math.min(close, clock().h)); }, 2e4);
    go(start, true);
    if (!calm && !scene.dead && !query.has('hour') && scrollY < 40) (function () { // sunrise to golden hour in three seconds
      var t0 = 0, from = open + .3; hero.classList.add('playing');
      function step(t) {
        t0 = t0 || t; var p = Math.min(1, (t - t0) / 3000), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, h = from + (start - from) * e;
        range.value = h; show(h); scene.setHour(h, true);
        if (p < 1) intro = requestAnimationFrame(step); else { intro = 0; hero.classList.remove('playing'); go(start); }
      }
      go(from, true); base = start; intro = requestAnimationFrame(step);
    })();
    // a few of the locals fly over now and then
    if (!calm) {
      var fl = $('.flock');
      for (var j = 0; j < 7; j++) {
        var s = sv('svg', { viewBox: '0 -24 122 84' }), side = j % 2 ? 1 : -1, rank = Math.ceil(j / 2);
        s.innerHTML = '<path d="M118 31c-2-3-7-4-9-2-9 1-21-2-31-3-8-5-20-5-28 0L4 31l46-1c8 4 20 4 28 0 10 1 22 3 30 3 3 1 5 3 7 6 3-2 4-5 3-8z"/><path class="wing" d="M56 27C50 10 44 0 32-10 54-4 70 10 76 26z"/>';
        s.style.cssText = 'left:' + (-rank * 46 - rank * 7) + 'px;top:' + (rank * side * 19 + rank * 3) + 'px;--d:' + (j * -.13).toFixed(2) + 's'; fl.append(s);
      }
    }
  })();

  $$('canvas[data-scene=foot]').forEach(function (c) {
    var host = c.parentElement, s = new Gulf(c, { hour: 21.5, layout: footLayout });
    if (s.dead) host.classList.add('no-gl'); else touchWater(s, host);
    c.scene = s;
  });

  /* ---------- the week: seven windows on the Gulf, time running down ---------- */
  var days = $('#days');
  if (days) (function () {
    var A = 8, Z = 25, row = $('.days-row', days), view = $('.days-view', days), axis = $('.days-axis', days), evs = [], cols = [];
    function mix(a, b, t) { return a.map(function (v, i) { return v + (b[i] - v) * t; }); }
    function ease(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
    var stops = [], sea = [.016, .16, .19], last = SKY.light(set - .1);
    for (var h = A; h < set; h += .25) { var li = SKY.light(h); stops.push(SKY.css(mix(mix(li.s3, li.s2, ease(A - 1, 13, h) * .75 + .25), mix(li.s1, li.s0, ease(set - 1.1, set, h)), ease(set - 4.2, set - .5, h))) + ' ' + ((h - A) / (set - A) * 100).toFixed(1) + '%'); }
    days.style.setProperty('--air', 'linear-gradient(' + stops.join(',') + ')');
    days.style.setProperty('--sea', 'linear-gradient(' + [SKY.css(mix(last.s1, sea, .42)), SKY.css(mix(last.s2, sea, .62)) + ' 9%', SKY.css(mix(last.s2, sea, .86)) + ' 24%', '#04262d 52%'].join(',') + ')');
    days.style.setProperty('--set', set - A);
    [9, 12, 15, 18, 21, 24].forEach(function (h) { if (Math.abs(h - set) < .8) return; var t = el('span', '', fmt(h, true)); t.style.setProperty('--t', h - A); t.at = h; axis.append(t); });
    var sl = el('span', 'at-set', 'Sunset'); sl.style.setProperty('--t', set - A); sl.at = set; axis.append(sl);
    var now = el('b', 'days-now'); axis.append(now);
    [1, 2, 3, 4, 5, 6, 0].forEach(function (d, n) {
      var col = el('li', 'col' + (d === today ? ' today' : '')), head = el('div', 'col-head'), h3 = el('h3', '', T.days[d]), sky = el('div', 'sky'), ul = el('ul'), kin = [];
      head.append(h3); if (T.allDay[d]) head.append(el('p', '', T.allDay[d]));
      col.style.setProperty('--n', n);
      var air = el('div', 'air'), wet = el('div', 'sea'); air.append(el('i', 'orb')); wet.append(el('i', 'gleam')); sky.append(air, wet, el('i', 'beam'), ul); if (d === today) sky.prepend(el('span', 'tag', 'Today'));
      eventsOn(d).sort(function (a, b) { return a.from - b.from || b.to - a.to; }).forEach(function (e) {
        var to = Math.min(e.to, T.hours[d][1]), li = el('li', 'ev ' + e.kind + (to - e.from <= 1 ? ' short' : '')), s = li.style, over = kin.filter(function (k) { return k.to > e.from; }), lv = over.length;
        s.setProperty('--f', e.from - A); s.setProperty('--d', to - e.from); s.setProperty('--lv', lv);
        over.forEach(function (k) { k.text = Math.max(k.text, to); k.li.style.setProperty('--skip', k.text - k.from); }); // an event inside a longer one sits on top of it
        li.append(el('b', '', e.name), el('span', '', e.time || fmt(e.from, true).replace(/ (AM|PM)$/, function (m) { return e.from < 12 && e.to >= 12 ? m : ''; }) + '–' + fmt(e.to, true)));
        if (e.note) li.append(el('em', '', e.note));
        if (e.kind === 'music' && to - e.from > 2) { var q = el('i', 'eq'); for (var b = 0; b < 5; b++) { var bi = el('i'); bi.style.setProperty('--e', b + n); q.append(bi); } li.append(q); }
        ul.append(li); kin.push({ from: e.from, to: to, text: e.from, li: li }); evs.push({ li: li, from: e.from, on: null });
      });
      col.append(head, sky); row.append(col); cols.push(col);
    });
    var H = 1, cur = null, hover = null;
    function size() {
      H = $('.sky', row).offsetHeight; cols.forEach(function (c) { c.style.setProperty('--cx', c.offsetLeft + 'px'); });
      var lead = cols[0].offsetLeft, step = cols[1].offsetLeft - lead, wide = cols[0].offsetWidth, room = view.clientWidth - lead; // on a phone the last swipe also lands on whole days
      row.style.paddingRight = matchMedia('(max-width:860px)').matches ? Math.max(0, room - Math.max(1, Math.floor((room + step - wide) / step)) * step + step - wide) + 'px' : '';
    }
    function fit() { evs.forEach(function (e) { var li = e.li, t = $$('b,span,em', li).pop(); li.classList.remove('tight'); if (t.getBoundingClientRect().bottom > li.getBoundingClientRect().bottom - 2) li.classList.add('tight'); }); } // nothing in a block may run past its edge
    new ResizeObserver(function () { size(); fit(); }).observe(row); size(); if (document.fonts) document.fonts.ready.then(fit);
    function paint(h) {
      var y = (h - A) / (Z - A) * H, s = days.style, li = SKY.light(Math.min(h, set + .2));
      s.setProperty('--ly', y.toFixed(1) + 'px'); s.setProperty('--sx', (view.scrollLeft + view.clientWidth * (view.scrollWidth > view.clientWidth + 2 ? .5 : 3.5 / 7)).toFixed(1) + 'px');
      var sunk = Math.max(0, h - set); s.setProperty('--oy', (y + sunk * H / (Z - A) * 1.6).toFixed(1) + 'px'); s.setProperty('--os', (.6 + .4 * ease(set - 5, set - .3, h)).toFixed(3)); s.setProperty('--up', (1 - ease(set + .3, set + 1.2, h)).toFixed(2));
      s.setProperty('--core', SKY.css(li.core)); s.setProperty('--warm', SKY.css(li.sun)); s.setProperty('--low', (ease(set - 3.4, set - .2, h) * (1 - ease(set + .4, set + 2.4, h))).toFixed(3)); s.setProperty('--dusk', (ease(set - .2, set + 3.4, h) * .85).toFixed(3));
      now.textContent = fmt(Math.round(h * 12) / 12); now.classList.toggle('night', h > set + .3); days.classList.toggle('ends', h < A + .04 || h > Z - .04);
      [].forEach.call(axis.children, function (n) { if (n.at) n.classList.toggle('hid', Math.abs(n.at - h) < .72); });
      evs.forEach(function (e) { var on = h >= e.from; if (on !== e.on) { e.li.classList.toggle('lit', on); if (on && e.on === false && e.from > set - .6) e.li.classList.add('strike'); if (!on) e.li.classList.remove('strike'); e.on = on; } });
    }
    row.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') hover = e.clientY; });
    row.addEventListener('pointerleave', function () { hover = null; });
    once(row, function () { days.classList.add('open'); }, .12);
    if (calm) { paint(Z); days.style.setProperty('--dusk', 0); days.classList.add('still'); return; }
    whileSeen(row, function (t, dt) {
      var r = $('.sky', row).getBoundingClientRect(), to = A + Math.max(0, Math.min(1, ((hover === null ? innerHeight * .6 : hover) - r.top) / H)) * (Z - A);
      cur = cur === null ? to : cur + (to - cur) * (1 - Math.exp(-dt / 130)); paint(cur);
    });
    if (view.scrollWidth > view.clientWidth + 2) { var tc = cols.filter(function (c) { return c.classList.contains('today'); })[0]; view.scrollLeft = tc.offsetLeft - cols[0].offsetLeft; }
  })();

  /* ---------- favorites under the patio umbrella ---------- */
  var fav = $('#fav-list');
  if (fav) (function () {
    var um = $('#umbrella'), price = $('#fav-price'), note = $('#fav-note'), spin = sv('g', { class: 'spin' }), pole = sv('g', { class: 'pole' }), n = 8, R = 300, turn = 0, cur = -1, rows = [];
    function pt(a, r) { return (Math.sin(a) * r).toFixed(1) + ' ' + (-Math.cos(a) * r).toFixed(1); }
    var fr = '', half = Math.PI / n; // fringe follows each panel's curved hem
    for (var f = 0; f < n * 22; f++) {
      var mid = Math.floor(f / 22) / n * Math.PI * 2, t = (f % 22 + .5) / 22, x = (2 * t - 1) * Math.sin(half) * R, y = ((1 - t) * (1 - t) + t * t) * Math.cos(half) * R + 2 * t * (1 - t) * .885 * R;
      var r0 = Math.hypot(x, y), a = mid + Math.atan2(x, y); fr += 'M' + pt(a, r0 - 6) + 'L' + pt(a, r0 + 21);
    }
    spin.append(sv('path', { d: fr, class: 'fringe' }));
    for (var i = 0; i < n; i++) {
      var a0 = (i - .5) / n * Math.PI * 2, a1 = (i + .5) / n * Math.PI * 2, am = i / n * Math.PI * 2;
      spin.append(sv('path', { d: 'M0 0L' + pt(a0, R) + 'Q' + pt(am, R * .885) + ' ' + pt(a1, R) + 'Z', class: i % 2 ? 'pk' : 'wt' }));
      spin.append(sv('path', { d: 'M0 0L' + pt(a0, R) + 'Q' + pt(am - .1, R * .9) + ' ' + pt(am, R * .942) + 'Z', class: 'fold' }));
    }
    pole.append(spin); um.append(pole); once(um, function () { um.parentNode.classList.add('open'); }, .35);
    T.favorites.forEach(function (d, i) {
      var li = el('li'), b = el('button', 'fav'), id = 'fav-' + i, p = el('p', '', d.text); b.type = 'button'; b.append(el('span', 'fav-name', d.name), el('span', 'fav-cost', d.price)); b.setAttribute('aria-controls', id); p.id = id;
      var w = el('div', 'fav-more'); w.append(p); li.append(b, w); fav.append(li); rows.push([li, b]);
      b.addEventListener('click', function () { pick(i); }); b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') pick(i); }); b.addEventListener('focus', function () { if (b.matches(':focus-visible')) pick(i); });
    });
    function pick(i) {
      if (i === cur) return; var step = cur < 0 ? 0 : i - cur; cur = i; turn -= step * 45;
      rows.forEach(function (r, j) { r[0].classList.toggle('on', j === i); r[1].setAttribute('aria-expanded', j === i); });
      spin.style.transform = 'rotate(' + turn + 'deg)'; tick(T.favorites[i].price); note.textContent = T.favorites[i].text;
    }
    var pv = 0, pr = 0;
    function tick(p) { // the price rolls to the new number as the umbrella turns
      var to = +p.replace('$', ''), from = pv || to, t0 = performance.now(); pv = to; cancelAnimationFrame(pr);
      if (calm || from === to) { price.textContent = p; return; }
      (function f(t) { var k = Math.min(1, Math.max(0, (t - t0) / 420)); price.textContent = '$' + Math.round(from + (to - from) * k); if (k < 1) pr = requestAnimationFrame(f); })(t0);
    }
    pick(0);
  })();

  /* ---------- the awning over the tiki, with a breeze running along it ---------- */
  $$('.awning').forEach(function (s) {
    var fringe = ''; for (var x = 4; x < 72; x += 5.8) fringe += 'M' + x.toFixed(1) + ' ' + (36 + 14 * (1 - Math.pow((x - 36) / 36, 2))).toFixed(1) + 'v20';
    function fill() {
      var n = Math.ceil(s.clientWidth / 72) + 1; if (s.children.length >= n) return;
      for (var i = s.children.length; i < n; i++) {
        var g = sv('g', { transform: 'translate(' + i * 72 + ' 0)' }), f = sv('g', { class: 'flap' }); f.style.setProperty('--i', i);
        f.append(sv('path', { d: fringe, class: 'fr' }), sv('path', { d: 'M-.5 0h73v38q-36.500 28-73 0z', class: i % 2 ? 'v-w' : 'v-p' })); g.append(f); s.append(g);
      }
    }
    new ResizeObserver(fill).observe(s); fill();
  });

  window.KIT = { $: $, $$: $$, el: el, sv: sv, fmt: fmt, clock: clock, once: once, whileSeen: whileSeen, calm: calm, set: set, query: query, status: status, kitchen: kitchen, touchWater: touchWater, say: say };   // shared with lower.js and pages.js
})();
