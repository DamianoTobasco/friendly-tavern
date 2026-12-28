/* The menu (one day on the Gulf, top to bottom) and the story (a walk along the shore). */
(function () {
  'use strict';
  var K = window.KIT, SKY = window.SKY, ART = window.ART, $ = K.$, $$ = K.$$, el = K.el, sv = K.sv, calm = K.calm, set = K.set, body = document.body;
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function ease(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function chase(from, to, dt, ms) { return from == null ? to : Math.abs(to - from) < 4e-4 ? to : from + (to - from) * (1 - Math.exp(-dt / ms)); }
  function keyed(ks, x) { for (var i = 1; i < ks.length - 1 && x > ks[i][0]; i++); var a = ks[i - 1], b = ks[i]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); }
  function through(sec) { var r = sec.getBoundingClientRect(), span = r.height - innerHeight; return span > 0 ? clamp(-r.top / span, 0, 1) : 0; }
  function orb(node, hour) { // the little sun: pale by day, gold at dusk, a moon after dark
    var li = SKY.light(hour), night = ease(-2, -7, li.alt); node.style.setProperty('--orb', night > .5 ? '#e4fbf5' : SKY.css(li.core.map(function (v, i) { return v * .35 + [1, .8, .42][i] * .65; }))); node.style.setProperty('--glow', night > .5 ? '#7fd8cc' : SKY.css(li.sun)); node.style.setProperty('--moon', night.toFixed(2));
  }
  var dawn = 5; while (SKY.sunAt(dawn).alt < 1.500) dawn += .05;
  document.documentElement.classList.add('js'); if (calm) body.classList.add('still');
  if (K.query.has('still')) calm = true;

  /* ================= menu ================= */
  var day = $('#day');
  if (day) (function () {
    var words = ['The menu', 'Breakfast', 'Lunch and dinner', 'Little friends', 'Late night'];
    var scene = new Gulf(day, {
      hour: dawn,
      layout: function (w, h) {
        var flat = w > h && h < 500, m = w <= 860 && !flat, birdH = m ? Math.min(h * .35, w * .86) : Math.min(h * .6, w * .46), k = birdH / 1322, line = m ? .585 : flat ? .5 : .615, x = Math.max(w * .05, 20);
        document.documentElement.style.setProperty('--line', line * 100 + '%');
        return {
          horizon: m ? .415 : flat ? .4 : .5, feet: m ? .496 : .7, dark: m ? [.02, .62] : [.06, .72], birdH: birdH, wordY: line, sunX: m ? .36 : .56, sunR: m ? .046 : .07, moonX: m ? .2 : .52, moonY: m ? .7 : .66, legX: m ? w - 470 * k : w * .855,
          signs: words.map(function (t) { return { text: t, x: x - 4, room: m ? w - x * 2 : w * .64, max: m ? w * .235 : Math.min(h * (flat ? .27 : .33), w * .2) }; })
        };
      }
    });
    if (scene.dead) body.classList.add('no-gl'); else K.touchWater(scene, body);
    var gaps = $$('.gap'), dock = $('.dock'), sun = $('.orb', dock), links = $$('.dock a'), sheets = links.map(function (a) { return $(a.getAttribute('href')); }), only = $('#only-favs'), foot = $('.foot');
    var hours = { breakfast: 9.250, lunch: 13.500, kids: set - .95, late: 21.750 }, start = { lunch: 10.750, kids: 14.500, late: set - .62 }, sinks = {}, hour = dawn;

    /* the sky between the sheets */
    function hero(q, dt) { // "The menu" slips under and Breakfast comes up in its place
      sinks.top = chase(sinks.top, q, dt, 110); q = sinks.top; var first = q < .4, says = $$('.gap-say', gaps[0]);
      scene.sign = first ? 0 : 1; scene.sink = first ? ease(.1, .4, q) : 1 - ease(.4, .74, q); go(lerp(dawn, hours.breakfast, ease(.05, .9, q)));
      says[0].classList.toggle('open', q < .2); says[1].classList.toggle('open', q > .62);
    }
    function go(h) { hour = K.query.has('hour') ? +K.query.get('hour') : h; scene.setHour(hour, calm); }
    function between(g, i, dt) {
      var k = g.dataset.gap, r = g.getBoundingClientRect(), H = innerHeight, span = r.height - H, p = clamp((H - r.top) / (H + span), 0, 1), up, late = k === 'late';
      go(lerp(start[k], hours[k], late ? ease(.36, .92, p) : p));
      up = late ? ease(.5, .7, p) : ease(H * .5, H * .02, r.top); if (calm) up = up > .3 ? 1 : 0;
      sinks[k] = chase(sinks[k], up, dt, 90); scene.sign = i + 1; scene.sink = 1 - sinks[k]; $('.gap-say', g).classList.toggle('open', sinks[k] > .7);
    }
    function look(t, dt) { // only one window onto the water is ever open at a time
      var H = innerHeight, seen = false;
      gaps.forEach(function (g, i) { var r = g.getBoundingClientRect(); if (r.bottom <= -20 || r.top >= H + 20) { delete sinks[g.dataset.gap]; return; } seen = true; if (!i) hero(clamp(-r.top / (r.height - H), 0, 1), dt); else between(g, i, dt); });
      if (scene.hold === seen) { scene.hold = !seen; if (seen) scene.kick(); }
    }
    scene.hold = false;
    if (calm) { addEventListener('scroll', function () { look(0, 1e5); }, { passive: true }); addEventListener('resize', function () { look(0, 1e5); }); look(0, 1e5); }
    else { gaps.forEach(function (g) { K.whileSeen(g, look); }); addEventListener('scroll', function () { if (!scene.hold) look(0, 0); }, { passive: true }); }

    /* the dock */
    var mids = [], tops = [], now = -1, ox = null, want = 0, raf = 0;
    function measure() { var b = dock.getBoundingClientRect(); mids = links.map(function (a) { var r = a.getBoundingClientRect(); return r.left - b.left + r.width / 2; }); tops = sheets.map(function (s) { var g = s.previousElementSibling; return g && g.dataset.gap && g.dataset.gap !== 'top' ? g.getBoundingClientRect().top + scrollY + innerHeight * (g.dataset.gap === 'late' ? 1.100 : .3) : s.getBoundingClientRect().top + scrollY; }); track(); }
    function track() {
      var H = innerHeight, y = scrollY + H * .5, i = 0; while (i < 4 && y >= tops[i]) i++; var cur = i - 1;
      var a = cur < 0 ? 0 : tops[cur], b = i > 3 ? 1 : tops[i], f = i > 3 ? 0 : ease(cur < 0 ? 0 : .72, 1, (y - a) / (b - a)); want = lerp(cur < 0 ? 26 : mids[cur], i > 3 ? mids[3] : mids[i], f);
      if (cur !== now) { now = cur; links.forEach(function (l, j) { l.classList.toggle('on', j === cur); if (j === cur) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); }); }
      if (cur >= 0 && scene.hold) hour = hours[links[cur].dataset.menu];
      orb(sun, hour); dock.classList.toggle('off', foot.getBoundingClientRect().top < H - 40); if (!raf) raf = requestAnimationFrame(slide); rails();
    }
    function slide() { raf = 0; ox = calm ? want : chase(ox, want, 16, 90); sun.style.setProperty('--ox', ox.toFixed(1) + 'px'); if (Math.abs(ox - want) > .3) raf = requestAnimationFrame(slide); }

    /* each sheet's own list, with a flamingo wading down it */
    var lists = sheets.map(function (s) { var n = $('.rail nav', s); if (!n) return null; return { sheet: s, nav: n, bird: $('.wader', n), a: $$('a', n).map(function (a) { return { a: a, to: $(a.getAttribute('href')) }; }), cur: -1 }; }).filter(Boolean);
    function rails() {
      lists.forEach(function (l) {
        var r = l.sheet.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; var c = 0; l.a.forEach(function (x, i) { if (x.to.offsetParent && x.to.getBoundingClientRect().top < innerHeight * .42) c = i; });
        if (!l.a[c].to.offsetParent) for (c = 0; c < l.a.length - 1 && !l.a[c].to.offsetParent; c++);
        if (c === l.cur) return; l.cur = c; l.a.forEach(function (x, i) { x.a.parentNode.classList.toggle('on', i === c); });
        var li = l.a[c].a.parentNode, ol = li.parentNode; l.bird.style.setProperty('--y', li.offsetTop + (li.offsetHeight - 38) / 2 + 'px'); l.bird.classList.remove('step'); void l.bird.offsetWidth; l.bird.classList.add('step');
        if (ol.scrollWidth > ol.clientWidth + 2) ol.scrollTo({ left: li.offsetLeft - (ol.clientWidth - li.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
      });
    }
    $$('.sec').forEach(function (s) { $$('.items li', s).forEach(function (li, i) { li.style.setProperty('--i', i); }); K.once(s, function () { s.classList.add('in'); }, .08); });
    addEventListener('scroll', track, { passive: true }); new ResizeObserver(measure).observe($('.menu')); new ResizeObserver(measure).observe(dock); measure();

    /* favorites only: stay on the menu you were reading */
    lists.forEach(function (l) { l.a.forEach(function (x) { x.a.parentNode.classList.toggle('none', !$('.is-fav', x.to)); }); });
    only.addEventListener('change', function () {
      var s = now >= 0 && now !== 2 ? sheets[now] : null; body.classList.toggle('favs-only', only.checked); lists.forEach(function (l) { l.cur = -1; });
      if (s) scrollTo({ top: s.getBoundingClientRect().top + scrollY - 4, behavior: 'instant' }); K.say(only.checked ? 'Showing Friendly Favorites only' : 'Showing the whole menu'); measure();
    });
    var st = K.status(), on = K.kitchen(K.clock().h);
    if (st.open) links.forEach(function (l) { if (l.dataset.menu === on) { l.classList.add('live'); l.append(el('span', 'vh', ' (serving now)')); var b = $('#serving'); b.href = l.getAttribute('href'); b.textContent = 'Serving now: ' + $('b', l).textContent; } });

    /* ---------- the coloring sheet ---------- */
    var pick = 0, colors = $$('.crayon').map(function (b) { return b.style.getPropertyValue('--c'); }), fills = [], paper = $('.paper'), defs = sv('svg', { width: 0, height: 0, class: 'vh', 'aria-hidden': 'true' });
    colors.forEach(function (c, i) { // waxy strokes, one tile per crayon
      var p = sv('pattern', { id: 'wax' + i, width: 96, height: 30, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(-34)' }); p.append(sv('rect', { width: 96, height: 30, fill: c, opacity: .74 }));
      [[4, 5.500, .8], [11, 4, .55], [17.500, 6, .85], [25, 4.500, .6]].forEach(function (s) { p.append(sv('path', { d: 'M-4 ' + s[0] + 'q14 -2.500 27 0t27 0t27 0t27 0', fill: 'none', stroke: c, 'stroke-width': s[1], opacity: s[2] })); }); defs.append(p);
    });
    body.append(defs);
    $$('[data-pal]').forEach(function (s) {
      var k = s.dataset.pal, art = ART[k], me = PALS[k], shapes = sv('g'), paint = sv('g', { class: 'paint' }); s.setAttribute('viewBox', '-6 -6 ' + (art.w + 12) + ' ' + (art.h + 12));
      s.append(sv('path', { d: me.sil, class: 'sil' }), shapes, paint);
      me.s.forEach(function (d, i) { var p = sv('path', { d: d[0], class: 'shape', 'fill-rule': 'evenodd' }); shapes.append(p); var f = { d: d[0], auto: d[1], g: paint, c: -1, svg: s }; fills.push(f); p.addEventListener('click', function (e) { var pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.getScreenCTM().inverse()); color(f, pick, pt.x, pt.y); stop(); }); });
      s.append(sv('path', { d: art.d, class: 'ink', 'fill-rule': 'evenodd' }));
    });
    function color(f, c, x, y) { // the color spreads out from where you touched
      if (f.c === c || c < 0) return; f.c = c; var old = f.n, p = sv('path', { d: f.d, fill: 'url(#wax' + c + ')', 'fill-rule': 'evenodd' }), id = 'c' + Math.random().toString(36).slice(2), cp = sv('clipPath', { id: id }), ci = sv('circle', { cx: x, cy: y, r: calm ? 2e3 : 0 });
      f.n = p; f.g.append(p); if (calm) { old && old.remove(); return; }
      cp.append(ci); f.g.append(cp); p.setAttribute('clip-path', 'url(#' + id + ')'); var t0 = 0;
      requestAnimationFrame(function go(t) { t0 = t0 || t; var k = Math.min(1, (t - t0) / 620); ci.setAttribute('r', 460 * k * k); if (k < 1) return requestAnimationFrame(go); p.removeAttribute('clip-path'); cp.remove(); old && old.remove(); });
    }
    function centre(f) { var n = f.n || f.svg.querySelectorAll('.shape')[fills.filter(function (q) { return q.svg === f.svg; }).indexOf(f)], b = n.getBBox(); return [b.x + b.width / 2, b.y + b.height / 2]; }
    var all = $('#fill-in'), demo = 0;
    function stop() { clearTimeout(demo); demo = -1; paper.classList.add('busy'); all.textContent = 'Start over'; }
    all.addEventListener('click', function () {
      if (all.textContent === 'Start over') { fills.forEach(function (f) { if (f.n) f.n.remove(); f.n = null; f.c = -1; }); paper.classList.remove('busy'); all.textContent = 'Color it for me'; return; }
      fills.forEach(function (f, i) { setTimeout(function () { var m = centre(f); color(f, f.auto, m[0], m[1]); }, calm ? 0 : i * 45); }); stop(); paper.classList.remove('busy');
    });
    $$('.crayon').forEach(function (b, i) { b.addEventListener('click', function () { pick = i; paper.style.setProperty('--pick', colors[i]); $$('.crayon').forEach(function (o, j) { o.setAttribute('aria-pressed', i === j); }); }); }); paper.style.setProperty('--pick', colors[0]);
    K.once($('.pal>svg'), function () { [[7, 0], [6, 350], [24, 1100], [22, 1500]].forEach(function (d) { setTimeout(function () { var f = fills[d[0]]; if (demo < 0 || !f) return; var m = centre(f); color(f, f.auto, m[0], m[1]); }, calm ? 0 : 500 + d[1]); }); }, .5);

    /* arriving from a link such as menu.html#late */
    if (location.hash && document.fonts) document.fonts.ready.then(function () { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView({ behavior: 'instant' }); });
  })();

  /* ================= story ================= */
  var walk = $('.walk');
  if (walk) (function () {
    var pin = $('.walk-pin'), cv = $('#shore'), W = 1, H = 1, STEP = 1, X = null, cur = -1, says = [$('.walk-say header')].concat($$('.tale li')), jumps = $$('.years button'), dot = $('.years i'), props = $$('.sign, .afloat').map(function (n) { return { n: n, at: +n.dataset.at, boat: /net|sail/.test(n.className) }; });
    var small = false, hours = [[0, 9.300], [1, 10.400], [2, 13], [3, set - 2.150], [4, set - .3], [4.500, set + .22]];
    var scene = new Gulf(cv, {
      hour: hours[0][1],
      layout: function (w, h) {
        var m = small = w <= 860 && !(w > h && h < 500), birdH = m ? Math.min(h * .3, w * .8) : Math.min(h * .56, w * .46), k = birdH / 1322, x = Math.max(w * .05, 20), hz = m ? .335 : .5, line = m ? .385 : .605;
        pin.style.setProperty('--hz', hz * 100 + '%'); pin.style.setProperty('--wl', line * 100 + '%');
        return {
          horizon: hz, feet: m ? .41 : .69, dark: m ? [.1, .6] : [.12, .72], birdH: birdH, wordY: line, legX: m ? w - 470 * k : w * .835, sunX: m ? .3 : .55, sunR: m ? .042 : .07, moonX: .5, moonY: .6,
          signs: ['Our story', '1947', '1955', 'Early 1980s', 'Today'].map(function (t, i) { return { text: t, y: m && (i === 4 || !i) ? .5 : 0, x: x - 6, room: m ? w - x * 2 : w * (i && i < 4 ? .47 : .56), max: m ? h * (i === 4 || !i ? .12 : .17) : Math.min(h * .36, w * .21) }; })
        };
      }
    });
    if (scene.dead) body.classList.add('no-gl'); else K.touchWater(scene, pin);
    function size() { W = pin.clientWidth; H = pin.clientHeight; STEP = W * 1.900; }
    new ResizeObserver(size).observe(pin); size();
    // rests at each year, glides between them
    function place(p) { var n = 4, u = clamp((p - .02) / .93, 0, 1) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i; return i + ease(.2, .86, f); }
    function show(t, p) {
      var x = X * STEP, i = Math.round(X), off = i * STEP - x; scene.pan = x; scene.sign = i; scene.signX = off; scene.birdX = X < 2 ? -x : 4 * STEP - x;
      var h = keyed(hours, X + ease(.955, 1, p) * .5); if (K.query.has('hour')) h = +K.query.get('hour'); scene.setHour(h, calm);
      props.forEach(function (s, j) { // everything standing in the near water goes by a touch faster than the years
        var d = (s.at * STEP - x) * 1.140, vis = Math.abs(d) < W * 1.500; if (!vis && s.vis === false) return; s.vis = vis; s.n.style.visibility = vis ? 'visible' : 'hidden';
        s.n.style.transform = 'translate3d(' + d.toFixed(1) + 'px,' + (Math.sin(t * .9 + j) * (s.boat ? 5 : 1.500)).toFixed(1) + 'px,0) rotate(' + (Math.sin(t * .7 + j * 2) * (s.boat ? 1.800 : .25)).toFixed(2) + 'deg)';
      });
      var n = Math.abs(X - i) < .3 ? i : -2; if (n !== cur) { cur = n; says.forEach(function (s, j) { s.classList.toggle('on', j === n); }); jumps.forEach(function (b, j) { b.classList.toggle('on', j + 1 === n); }); }
      var bw = $('.years').clientWidth, a = X < 1 ? lerp(-.06, 0, X) : (X - 1) / 4; dot.style.transform = 'translateX(' + (Math.max(0, a) * bw).toFixed(1) + 'px)'; dot.style.opacity = X < .5 ? 0 : 1; orb(dot, h);
    }
    jumps.forEach(function (b) { b.addEventListener('click', function () { var u = (+b.dataset.go + .05) / 4, p = .02 + Math.min(1, u) * .93; scrollTo({ top: walk.offsetTop + p * (walk.offsetHeight - innerHeight), behavior: calm ? 'auto' : 'smooth' }); }); });
    if (calm) { scene.sign = 4; scene.setHour(set - .3, true); says.forEach(function (s) { s.classList.add('on'); }); }
    else K.whileSeen(pin, function (t, dt) { var p = through(walk); X = chase(X, place(p), dt, 120); show(t, p); });

    /* then and now: the picture opens up and the years sweep across it; grab the handle any time */
    var reel = $('.reel'), box = $('.thennow', reel), r = $('input', box), mine = false, sw = null;
    function put(v) { r.value = v; box.style.setProperty('--x', v + '%'); $('.tn-a', box).classList.toggle('gone', v < 14); $('.tn-b', box).classList.toggle('gone', v > 86); }
    r.addEventListener('input', function () { mine = true; put(+r.value); });
    if (calm) put(50); else K.whileSeen(reel, function (t, dt) {
      var b = reel.getBoundingClientRect(), p = through(reel), open = ease(innerHeight * .55, -innerHeight * .18, b.top); sw = chase(sw, p, dt, 90); if (b.top > innerHeight * .5 || b.bottom < innerHeight * .4) mine = false;
      var s = box.style; s.setProperty('--ix', ((1 - open) * W * .09).toFixed(1) + 'px'); s.setProperty('--iy', ((1 - open) * H * .12).toFixed(1) + 'px'); s.setProperty('--ir', ((1 - open) * 34).toFixed(1) + 'px'); s.setProperty('--zoom', (1.120 - .12 * ease(0, 1, sw)).toFixed(4));
      if (!mine) put(+lerp(97, 7, ease(.14, .82, sw)).toFixed(2));
    });

    /* the house belief, switched on word by word */
    var q = $('.creed blockquote'), ws = [];
    (function split(n) { [].slice.call(n.childNodes).forEach(function (c) { if (c.nodeType !== 3) return split(c); var f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(function (w) { if (!w.trim()) return f.append(w); var s = el('span', 'w', w); ws.push(s); f.append(s); }); c.replaceWith(f); }); })(q);
    if (calm) ws.forEach(function (w) { w.classList.add('lit'); }); else K.whileSeen(q, function () { var b = q.getBoundingClientRect(), n = clamp((innerHeight * .84 - b.top) / (b.height + innerHeight * .2), 0, 1) * (ws.length + .5); ws.forEach(function (w, i) { w.classList.toggle('lit', i < n); }); });
    K.once($('.card'), function () { $('.card').classList.add('in'); }, .2);
  })();
})();
