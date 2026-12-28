/* The lower half of the home page: the tiki at dusk, the billboard, and the map of the strip. */
(function () {
  'use strict';
  var K = window.KIT, T = window.TAVERN, SKY = window.SKY, $ = K.$, $$ = K.$$, el = K.el, calm = K.calm, set = K.set;
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function ease(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function mix(a, b, t) { return a.map(function (v, i) { return v + (b[i] - v) * t; }); }
  function rgb(c, a) { return 'rgba(' + c.map(function (v) { return Math.round(clamp(v, 0, 1) * 255); }).join() + ',' + (a == null ? 1 : a) + ')'; }
  function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }
  function keyed(ks, x) { for (var i = 1; i < ks.length - 1 && x > ks[i][0]; i++); var a = ks[i - 1], b = ks[i]; return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0]), 0, 1); }
  function through(sec) { var r = sec.getBoundingClientRect(), span = r.height - innerHeight; return span > 0 ? -r.top / span : 0; }  // 0 when the section locks in place, 1 when it lets go
  function canvas(c, max) { var d = Math.min(devicePixelRatio || 1, max), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } return d; }

  /* ---------- the tiki: afternoon to last call, behind the real photo ---------- */
  var hut = $('.hut');
  if (hut) (function () {
    var pin = $('.hut-pin', hut), cv = $('.hut-sky', hut), x = cv.getContext('2d'), pic = $$('.hut-pic', hut), notes = $$('.hut-notes p', hut), time = $('.hut-time', hut);
    var W, H, k, now = null, note = 0, lit = null, clouds = new Image(), tint = el('canvas'), tx = tint.getContext('2d'), tinted = 99, label = '', back = '';
    var stars = []; for (var i = 0; i < 130; i++) stars.push([Math.random(), Math.pow(Math.random(), 1.5) * .62, Math.random() * 1.1 + .35, Math.random() * 6.3]);
    clouds.onload = function () { tinted = 99; }; clouds.src = 'assets/img/clouds.webp';
    function size() {
      W = pin.clientWidth; H = pin.clientHeight; var peak = calm ? .55 : W < 860 ? .43 : .36;
      k = Math.max(W / 1920, H * (1 - peak) / 1090);                          // photo pixels to screen pixels, always reaching the bottom edge
      pin.k = { x: W / 2 - (W / 1920 >= k ? 960 : 950) * k, y: H * peak - 160 * k }; pic.forEach(function (n) { n.style.width = 1920 * k + 'px'; });
    }
    function paintClouds(li) {
      if (!clouds.naturalWidth) return; var w = 1100, h = 367; tint.width = w * 2; tint.height = h;
      tx.drawImage(clouds, 0, 0, w, h); tx.save(); tx.translate(w * 2, 0); tx.scale(-1, 1); tx.drawImage(clouds, 0, 0, w, h); tx.restore();   // mirrored so it can drift forever
      var g = tx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, rgb(li.shade)); g.addColorStop(.75, rgb(li.lit)); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = g; tx.fillRect(0, 0, w * 2, h); tx.globalCompositeOperation = 'source-over';
    }
    function draw(h, t, p) {
      var d = canvas(cv, 1.5), li = SKY.light(h), night = ease(-1, -8, li.alt), low = 1 - ease(4, 20, Math.abs(li.alt)), hz = pin.k.y + 500 * k; x.setTransform(d, 0, 0, d, 0, 0);
      var g = x.createLinearGradient(0, 0, 0, hz), deep = mix(li.s3, [0, .16, .3], .2 * (1 - night)); g.addColorStop(0, rgb(deep)); g.addColorStop(.42, rgb(mix(li.s3, li.s2, .5))); g.addColorStop(.7, rgb(li.s2)); g.addColorStop(.88, rgb(li.s1)); g.addColorStop(1, rgb(li.s0));
      x.globalAlpha = 1; x.fillStyle = g; x.fillRect(0, 0, W, H);
      if (night > .02) stars.forEach(function (s) { x.globalAlpha = night * (.45 + .4 * Math.sin(t * 1.4 + s[3])); x.fillStyle = '#dffaf4'; x.beginPath(); x.arc(s[0] * W, s[1] * H, s[2], 0, 7); x.fill(); });
      if (Math.abs(tinted - h) > .03) { paintClouds(li); if (clouds.naturalWidth) tinted = h; }
      function drift(a) { var cw = Math.max(W * 1.5, H * 1.25), ch = cw * .3336, cx = ((t * 7 + p * 240) % (cw * 2)); x.globalAlpha = a; for (var q = -cx; q < W; q += cw * 2) x.drawImage(tint, q, -ch * .1, cw * 2, ch * 1.15); x.globalAlpha = 1; }
      drift(li.cloud * (1 - night * .72) * (.52 + .36 * low));
      x.globalAlpha = 1; var v = x.createLinearGradient(0, 0, W < 860 ? 0 : W * .62, W < 860 ? H * .5 : H * .16); var vc = mix([.01, .17, .3], [.3, .1, .3], low * (1 - night)); v.addColorStop(0, rgb(vc, .42 - .17 * night)); v.addColorStop(.6, rgb(vc, .3 - .2 * night)); v.addColorStop(1, rgb(vc, 0)); x.fillStyle = v; x.fillRect(0, 0, W, H);   // keeps the words readable
      var under = rgb(mix(li.s3, li.s2, .5)); if (under !== back) pin.style.background = back = under;                      // same colour behind the layers, so no seam can show
      var sx = pin.k.x + (W < 860 ? 1235 : 1350) * k + (set - h) * W * .022, r = Math.max(30, H * .062), sy = pin.k.y + 452 * k - (W < 860 ? H * .13 * (1 - Math.exp(-li.alt / 7)) : li.alt * H * .0265);   // on a phone it stays below the words
      if (sy > -r * 6 && li.alt > -9) {
        var gl = x.createRadialGradient(sx, sy, r * .5, sx, sy, H * .62); gl.addColorStop(0, rgb(li.sun, (.85 * low + .7 * (1 - low)) * ease(-9, -1, li.alt))); gl.addColorStop(.16, rgb(li.sun, .5 * low * ease(-9, -1, li.alt))); gl.addColorStop(.45, rgb(li.sun, .2 * low * ease(-9, -1, li.alt))); gl.addColorStop(1, rgb(li.sun, 0));
        x.globalAlpha = 1; x.fillStyle = gl; x.fillRect(0, 0, W, H); x.fillStyle = rgb(mix(li.core, [1, .985, .92], 1 - low * .55)); x.beginPath(); x.arc(sx, sy, r, 0, 7); x.fill(); drift(.16 * low * (1 - night));
      }
      if (night > .05) { // a slim moon
        var mx = W * (W < 860 ? .86 : .6), my = H * (W < 860 ? .13 : .2) + (1 - night) * 60, mr = Math.max(15, H * .027); x.globalAlpha = night; var mg = x.createRadialGradient(mx, my, mr, mx, my, mr * 7); mg.addColorStop(0, 'rgba(190,245,235,.2)'); mg.addColorStop(.3, 'rgba(190,245,235,.08)'); mg.addColorStop(.65, 'rgba(190,245,235,.02)'); mg.addColorStop(1, 'rgba(190,245,235,0)'); x.fillStyle = mg; x.fillRect(mx - mr * 8, my - mr * 8, mr * 16, mr * 16);
        x.fillStyle = '#f3fffb'; x.beginPath(); x.arc(mx, my, mr, .35, 3.5 + 1.1); x.arc(mx + mr * .42, my - mr * .28, mr * .84, 4.35, .72, true); x.fill();
      }
      hut.style.setProperty('--gold', ease(26, 7, li.alt)); hut.style.setProperty('--night', ease(1.5, -7, li.alt));
      var on = li.alt < -1.4; if (on !== lit) { lit = on; hut.classList.toggle('lit', on); }
      var n = h < set - 2.1 ? 0 : h < set + .22 ? 1 : 2; if (n !== note) { notes[note].classList.remove('on'); notes[n].classList.add('on'); note = n; }
      var lb = K.fmt(Math.round(h * 12) / 12); if (lb !== label) time.textContent = label = lb;
      var z = 1.07 - .07 * clamp(p, 0, 1); pic.forEach(function (n) { n.style.transform = 'translate3d(' + pin.k.x + 'px,' + pin.k.y + 'px,0) scale(' + z + ')'; });
    }
    new ResizeObserver(function () { size(); if (calm) draw(set + .7, 3, 1); }).observe(pin); size();
    var keys = [[0, 14], [.26, set - 1.7], [.6, set + .12], [.8, set + 1], [1, 22.25]];
    if (calm) { hut.classList.add('still'); clouds.onload = function () { tinted = 99; draw(set + .7, 3, 1); }; draw(set + .7, 3, 1); return; }
    K.whileSeen(pin, function (t, dt) {
      var p = through(hut), want = keyed(keys, p); now = now == null ? want : now + (want - now) * (1 - Math.exp(-dt / 130)); draw(now, t, p);
    });
  })();

  /* ---------- the billboard: three faces on turning slats, 1947 to today ---------- */
  var since = $('.since');
  if (since) (function () {
    var N = 12, faces = ['alibi', 'then', 'now'], box = $('.slats', since), slats = [], items = $$('.when li', since), year = $('.year', since), sets = $('.sunsets b', since), road = $('.road', since), thisYear = SKY.parts(new Date()).year, wheels = [], cur = -1, pos = null, hover = null, dial = null, W = 1;
    for (var i = 0; i < N; i++) {
      var s = el('i', 'slat'); s.style.setProperty('--i', i);
      faces.forEach(function (f, j) { var b = el('b'); b.style.backgroundImage = 'url(assets/img/' + f + '.webp)'; b.style.backgroundPosition = i / (N - 1) * 100 + '% 0'; b.style.setProperty('--f', j); s.append(b); });
      box.append(s); slats.push({ n: s, a: 1e9, tip: 0, f: [].slice.call(s.children) });
    }
    for (var w = 0; w < 4; w++) { var o = el('span'), c = el('i'); for (var n = 0; n <= 10; n++) c.append(el('b', '', n % 10)); o.append(c); year.append(o); wheels.push(c); }
    [[1947, '1947'], [1955, '1955'], [1981, 'Early 1980s'], [thisYear, 'Today']].forEach(function (m) { var t = el('span', '', m[1]); t.style.setProperty('--at', (m[0] - 1947) / (thisYear - 1947)); road.append(t); });
    var bird = el('i', 'walker'), im = new Image(); im.src = 'assets/img/flamingo.svg'; im.alt = ''; bird.append(im); road.append(bird);
    var opened = Date.UTC(1948, 0, 1), total = Math.floor((Date.now() - opened) / 864e5 / 100) * 100;           // counted from the end of 1947, so "more than" always holds
    var keys = [[0, 1947], [.1, 1947], [.27, 1955], [.36, 1955.9], [.55, 1981], [.68, 1984], [.93, thisYear], [1, thisYear]];
    function wheel(v) { // a real odometer: each wheel only moves while the one to its right rolls over
      var carry = v % 1; for (var i = 3; i >= 0; i--) { var u = Math.floor(v / Math.pow(10, 3 - i)), dg = u % 10; wheels[i].style.transform = 'translateY(' + -(dg + carry) * 100 / 11 + '%)'; carry = dg === 9 ? carry : 0; }
    }
    function turn(p, t, dt) {
      var sweep = ease(.42, .56, p) * 1.0001 + ease(.76, .93, p), base = Math.floor(sweep + 1e-4), fr = sweep - base, r = hover == null ? null : hover;
      slats.forEach(function (s, i) {
        var q = clamp(fr * 1.75 - i / (N - 1) * .75, 0, 1), e = q * q * q * (q * (6 * q - 15) + 10), tip = r == null ? 0 : Math.exp(-Math.pow((i + .5) / N - r, 2) * 60) * 16;
        s.tip += (tip - s.tip) * (1 - Math.exp(-dt / 160)); var a = (base + e) * 120 + (s.tip < .02 ? 0 : s.tip); if (Math.abs(a - s.a) < .01) return; s.a = a;
        s.n.style.transform = 'rotateY(' + -a + 'deg)';
        s.f.forEach(function (b, j) { var c = Math.cos((j * 120 - a) * Math.PI / 180); b.style.setProperty('--sh', clamp((1 - c) * .95, 0, .8).toFixed(3)); });
      });
    }
    function show(p, t, dt) {
      var y = keyed(keys, p), f = (y - 1947) / (thisYear - 1947), n = y < 1954.6 ? 0 : y < 1980 ? 1 : p < .86 ? 2 : 3; dial = dial == null ? Math.round(y) : dial + (Math.round(y) - dial) * (1 - Math.exp(-dt / 110)); if (Math.abs(dial - Math.round(y)) < .004) dial = Math.round(y); wheel(dial); turn(p, t, dt);
      if (n !== cur) { items.forEach(function (li, i) { li.classList.toggle('on', i === n); }); [].forEach.call(road.children, function (m, i) { if (m !== bird) m.classList.toggle('on', i === n); }); cur = n; }
      sets.textContent = y < 1947.01 ? '0' : (y >= thisYear ? total : Math.floor((y - 1947) / (thisYear - 1947) * total)).toLocaleString('en-US') + (y >= thisYear ? '+' : '');
      var step = f * W / 26; road.style.setProperty('--f', f); bird.style.transform = 'translate(' + f * W + 'px,' + -Math.abs(Math.sin(step)) * 5 + 'px) rotate(' + Math.sin(step) * 3.4 + 'deg)';
    }
    new ResizeObserver(function () { W = road.clientWidth; if (calm) show(1, 0, 1e4); }).observe(road); W = road.clientWidth;
    box.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { var b = box.getBoundingClientRect(); hover = (e.clientX - b.left) / b.width; } }); box.addEventListener('pointerleave', function () { hover = null; });
    if (calm) { since.classList.add('still'); show(1, 0, 1e4); return; }
    K.whileSeen($('.since-pin', since), function (t, dt) { var p = clamp(through(since), 0, 1); pos = pos == null ? p : pos + (p - pos) * (1 - Math.exp(-dt / 140)); if (Math.abs(p - pos) < 2e-4) pos = p; show(pos, t, dt); });
  })();

  /* ---------- the strip: a live map that flies in to the bar ---------- */
  var visit = $('.visit'), M = window.STRIP;
  if (visit && M) (function () {
    var box = $('.map', visit), sea = $('.map-sea', visit), land = $('.map-land', visit), S = sea.getContext('2d'), L = land.getContext('2d'), tags = $('.map-tags', visit), pin = $('.pin', visit), words = $('.visit-where', visit), say = $('.ways p', visit), ways = $$('.ways button', visit);
    var TURN = 31 * Math.PI / 180, cs = Math.cos(TURN), sn = Math.sin(TURN), W, H, ax, ay, near, far, cam = { x: 0, y: 0, m: 9 }, drawn = '', P = {}, fly = null, trip = null, q = null;
    ['land', 'beach', 'pond', 'gulf', 'res', 'mid', 'main', 'bld', 'us', 'pier'].forEach(function (n) { P[n] = new Path2D(M[n]); });
    // the map is lit by the real sky over the tavern right now
    var hour = K.query.has('hour') ? +K.query.get('hour') : K.clock().h, dark = ease(2, -6, SKY.sunAt(hour).alt);
    function c(day, night) { return mix(hex(day), hex(night), dark); }
    var C = { sea: c('#a4dfd9', '#06343b'), shoal: c('#f2fffa', '#2f9a96'), land: c('#f6ecd9', '#0f4149'), beach: c('#ffdfa6', '#3f6a5e'), pond: c('#b6e4dd', '#082e35'), res: c('#ffffff', '#256269'), main: c('#ffffff', '#ffd58a'), edge: c('#e2cfae', '#0a333a'), bld: c('#e6d2b2', '#1d5b62'), way: c('#d8392b', '#ff7f6e'), us: c('#d8392b', '#ffb1a8') };
    visit.style.setProperty('--sea', rgb(C.sea)); visit.classList.toggle('dark', dark > .5);
    // routes as measured points, so the car knows how far it has gone
    function route(d) { var pts = [], n = d.match(/-?\d+/g).map(Number), x = n[0], y = n[1], len = 0; pts.push([x, y, 0]); for (var i = 2; i < n.length; i += 2) { x += n[i]; y += n[i + 1]; len += Math.hypot(n[i], n[i + 1]); pts.push([x, y, len]); } return { p: pts, len: len }; }
    var R = {
      north: { r: route(M.north), text: 'Cross the bridge and turn left on Gulf Boulevard. We’re 0.8 miles down, on your left.' },
      south: { r: route(M.south), text: 'Cross the causeway and turn right on Gulf Boulevard. We’re 3 miles up, on your right.' }
    };
    function at(r, s) { for (var i = 1; i < r.p.length - 1 && r.p[i][2] < s; i++); var a = r.p[i - 1], b = r.p[i], t = clamp((s - a[2]) / (b[2] - a[2] || 1), 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, i]; }
    // names: [text, east, south, class, hidden above m/px, hidden below m/px]
    var names = [['The Gulf', -1900, 900, 'big', 99, 2.6], ['Indian Shores', -1500, -2450, '', 99, 2.6], ['Redington Shores', 560, 250, '', 99, 3.2], ['Madeira Beach', 1880, 2560, '', 99, 2.6], ['Park Boulevard', 640, -900, 'rd', 99, 1.9], ['Tom Stuart Causeway', 3300, 2920, 'rd', 99, 1.9], ['Gulf Boulevard', 0, 0, 'rd up', 1.95, 0], ['The beach', 0, 0, 'rd sand up', 1.95, 0]]
      .map(function (n) { var e = el('span', n[3], n[0]); tags.append(e); return { e: e, x: n[1], y: n[2], hi: n[4], lo: n[5] }; });
    names[6].x = 62; names[6].y = 180; names[7].x = -244; names[7].y = -12;
    function size() {
      W = box.clientWidth; H = box.clientHeight; var small = W < 861, r = words.getBoundingClientRect(), edge = small ? 0 : r.right - box.getBoundingClientRect().left;
      ax = W * (small ? .6 : .62); ay = H * (small ? .66 : .56); names[6].x = small ? -198 : 62; names[6].y = small ? -253 : 180; near = small ? 1.32 : clamp(300 / Math.max(120, ax - edge - 30), .72, 2.4); far = 6600 / Math.min(H, W * 1.5); drawn = '';
    }
    function to(x, y) { x -= cam.x; y -= cam.y; return [(x * cs - y * sn) / cam.m + ax, (x * sn + y * cs) / cam.m + ay]; }
    function world(ctx, d) { var k = d / cam.m; ctx.setTransform(k * cs, k * sn, -k * sn, k * cs, ax * d - (cam.x * cs - cam.y * sn) * k, ay * d - (cam.x * sn + cam.y * cs) * k); }
    function drawSea(t) {
      var d = canvas(sea, 1.25); S.setTransform(1, 0, 0, 1, 0, 0); S.fillStyle = rgb(C.sea); S.fillRect(0, 0, sea.width, sea.height); world(S, d); S.lineJoin = S.lineCap = 'round';
      var n = 7, gap = 40 * cam.m, ph = (t * .085) % 1;                        // each swell slides in from the Gulf and thins out on the sand
      for (var i = n; i >= 0; i--) { var u = i + 1 - ph, a = .15 * Math.min(1, (n + 1 - u) * .9); if (a <= 0) continue; S.strokeStyle = rgb(C.shoal, a * (1 - dark * .35)); S.lineWidth = 2 * gap * Math.pow(u, 1.22) * .62 * (1 + .04 * Math.sin(t * .6 + i * 1.7)); S.stroke(P.gulf); }
    }
    function drawLand() {
      var key = [cam.x, cam.y, cam.m, W, H, trip ? trip.s : -1].map(function (v) { return v.toFixed(2); }).join(); if (key === drawn) return; drawn = key;
      var d = canvas(land, 2), m = cam.m, px = function (metres, min) { return Math.max(metres, min * m); }; L.setTransform(1, 0, 0, 1, 0, 0); L.clearRect(0, 0, land.width, land.height); world(L, d); L.lineJoin = L.lineCap = 'round';
      L.strokeStyle = rgb(C.shoal, .28); L.lineWidth = px(26, 9); L.stroke(P.land); L.fillStyle = rgb(C.land); L.fill(P.land); L.save(); L.clip(P.land); L.fillStyle = rgb(C.beach); L.fill(P.beach); L.restore(); L.fillStyle = rgb(C.pond); L.fill(P.pond, 'evenodd');
      if (m < 4) { L.globalAlpha = ease(4, 2, m); L.fillStyle = rgb(C.bld); L.fill(P.bld); L.globalAlpha = 1; }
      L.globalAlpha = ease(13, 5, m) * .75 + .25; L.strokeStyle = rgb(C.res); L.lineWidth = px(6.5, .7); L.stroke(P.res); L.globalAlpha = 1; L.lineWidth = px(9, 1.2); L.stroke(P.mid); L.stroke(P.pier);
      L.strokeStyle = rgb(C.edge); L.lineWidth = px(16, 4.6); L.stroke(P.main); L.strokeStyle = rgb(C.main); L.lineWidth = px(12, 3); L.stroke(P.main);
      if (trip) {
        var r = trip.r, e = at(r, trip.s), pa = new Path2D(); pa.moveTo(r.p[0][0], r.p[0][1]); for (var i = 1; i < e[2]; i++) pa.lineTo(r.p[i][0], r.p[i][1]); pa.lineTo(e[0], e[1]);
        L.strokeStyle = rgb(C.way); L.lineWidth = px(9, 5); L.stroke(pa);
        if (trip.s < r.len) { L.fillStyle = '#fff'; L.beginPath(); L.arc(e[0], e[1], px(9, 9), 0, 7); L.fill(); L.fillStyle = rgb(C.way); L.beginPath(); L.arc(e[0], e[1], px(5, 5.5), 0, 7); L.fill(); }
      }
      L.fillStyle = rgb(C.us); L.fill(P.us);
      names.forEach(function (n) { var p = to(n.x, n.y), o = Math.min(ease(n.hi * 1.15, n.hi, m), n.lo ? ease(n.lo * .8, n.lo * 1.1, m) : 1); n.e.style.opacity = o; n.e.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)'; });
      var z = to(0, 0); pin.style.transform = 'translate(' + z[0].toFixed(1) + 'px,' + z[1].toFixed(1) + 'px)';
    }
    function landed(on) { visit.classList.toggle('landed', on); visit.classList.toggle('flying', !!fly); }
    ways.forEach(function (b) {
      b.addEventListener('click', function () {
        var w = R[b.dataset.way]; ways.forEach(function (o) { o.setAttribute('aria-pressed', o === b); }); say.hidden = false; say.textContent = w.text;
        trip = { r: w.r, s: calm ? w.r.len : 0 }; if (calm) { drawn = ''; frame(3, 16); return; }
        fly = { t: 0, from: { x: cam.x, y: cam.y, m: cam.m }, dur: 3.4 + w.r.len / 1500 }; landed(false);
        if (W < 861) box.scrollIntoView({ block: 'start', behavior: 'smooth' });
      });
    });
    function frame(t, dt) {
      if (fly) {                                                              // follow the car in from the bridge
        fly.t += dt / 1000; var lead = 1.1, u = clamp((fly.t - lead) / fly.dur, 0, 1), e = u * u * (3 - 2 * u), r = trip.r, wide = Math.max(near * 1.7, r.len > 4e3 ? 3.6 : 2.9), g = ease(0, lead, fly.t), s0 = at(r, r.len * .12);
        trip.s = r.len * e; var on = at(r, Math.max(trip.s, r.len * .12)); cam.x = fly.from.x + ((g < 1 ? s0[0] : on[0]) - fly.from.x) * g; cam.y = fly.from.y + ((g < 1 ? s0[1] : on[1]) - fly.from.y) * g;
        cam.m = g < 1 ? Math.exp(Math.log(fly.from.m) + (Math.log(wide) - Math.log(fly.from.m)) * g) : Math.exp(Math.log(wide) + (Math.log(near) - Math.log(wide)) * ease(.62, 1, u));
        if (u >= 1) { fly = null; cam.x = cam.y = 0; cam.m = near; q = 1; landed(true); }
      } else {
        var b = box.getBoundingClientRect(), small = W < 861, want = calm || visit.classList.contains('landed') ? 1 : ease(innerHeight * (small ? .7 : .62), small ? innerHeight * .12 : -innerHeight * .02, b.top); if (visit.classList.contains('landed') && b.top > innerHeight * .8) { landed(false); trip = null; }
        q = q == null ? want : q + (want - q) * (1 - Math.exp(-dt / 260)); if (Math.abs(want - q) < 5e-4) q = want; cam.x = cam.y = 0; cam.m = Math.exp(Math.log(far) + (Math.log(near) - Math.log(far)) * q); if (q > .93) landed(true);
      }
      drawSea(t); drawLand();
    }
    new ResizeObserver(function () { size(); if (calm) frame(3, 16); }).observe(box); size(); if (calm) { frame(3, 16); landed(true); return; }
    K.whileSeen(box, frame);
  })();
})();
