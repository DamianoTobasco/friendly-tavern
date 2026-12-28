/* The Gulf: a live WebGL scene of the Friendly Tavern logo standing in the water.
   Sky, sun and light follow the real sun position over Redington Shores for any hour you give it. */
(function () {
  'use strict';
  var T = window.TAVERN, ART = window.ART, RAD = Math.PI / 180;

  /* ---------- time and sun ---------- */
  function parts(d) {
    var o = {};
    new Intl.DateTimeFormat('en-US', { timeZone: T.zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(d).forEach(function (p) { o[p.type] = +p.value; });
    return o;
  }
  var now = new Date(), np = parts(now);
  var tz = Math.round((Date.UTC(np.year, np.month - 1, np.day, np.hour, np.minute, np.second) - now.getTime()) / 6e4) / 60;
  function solar(hour, dayShift) {
    var start = Date.UTC(np.year, 0, 0), n = (Date.UTC(np.year, np.month - 1, np.day) - start) / 864e5 + (dayShift || 0);
    var g = 2 * Math.PI / 365 * (n - 1 + (hour - 12) / 24);
    var eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    var dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    return { eq: eq, dec: dec };
  }
  function sunAt(hour) {
    var s = solar(hour), lat = T.lat * RAD, ha = ((hour * 60 + s.eq + 4 * T.lon - 60 * tz) / 4 - 180) * RAD;
    var sa = Math.sin(lat) * Math.sin(s.dec) + Math.cos(lat) * Math.cos(s.dec) * Math.cos(ha), alt = Math.asin(sa);
    var az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(lat) - Math.tan(s.dec) * Math.cos(lat)) / RAD + 180;
    return { alt: alt / RAD, az: az };
  }
  function sunset() {
    var s = solar(18), lat = T.lat * RAD;
    var ha = Math.acos(Math.cos(90.833 * RAD) / (Math.cos(lat) * Math.cos(s.dec)) - Math.tan(lat) * Math.tan(s.dec)) / RAD;
    return (720 - 4 * (T.lon - ha) - s.eq) / 60 + tz;
  }

  /* ---------- light, keyed by sun altitude ---------- */
  function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }
  var KEYS = ['s0', 's1', 's2', 's3', 'far', 'near', 'sun', 'core', 'lit', 'shade', 'amb'];
  function key(alt, cols, neon, cloud) { var k = { alt: alt, neon: neon, cloud: cloud }; KEYS.forEach(function (n, i) { k[n] = hex(cols[i]); }); return k; }
  var DAY = ['#e2f6ee', '#a5e0e4', '#54b4dc', '#1c7cbd', '#3fb8b8', '#0a7580', '#fff0c4', '#fffdf4', '#ffffff', '#bfdde8', '#ffffff'];
  var EVE = [
    key(-15, ['#14606a', '#0c414d', '#072b36', '#03181f', '#0a3a44', '#052a32', '#12505a', '#12505a', '#14505a', '#0a3640', '#2b5a66'], 1, .35),
    key(-6, ['#ff9a72', '#c2607f', '#43537f', '#12304a', '#3a4d68', '#07323b', '#ff8a5a', '#ffc79a', '#e87d7c', '#5a4a72', '#a98f9c'], .95, .8),
    key(-.8, ['#ffb35c', '#ff7d5e', '#c85c80', '#2f5480', '#c66a68', '#0a3f49', '#ff7a3c', '#ffd98c', '#ffa06e', '#a2557c', '#e8b6a8'], .5, 1),
    key(8, ['#ffcf8f', '#ffa07a', '#f07f8a', '#3d7096', '#e2917e', '#0b4b56', '#ff9a4a', '#fff4d6', '#ffd9a8', '#d9798a', '#ffe0cc'], 0, 1),
    key(18, ['#fff0c8', '#cfe6d8', '#7cc0d2', '#2f82b2', '#7fc4bd', '#0a6470', '#ffdf9c', '#fffae6', '#fff6e2', '#c9d3d6', '#fff6ea'], 0, .95),
    key(30, DAY, 0, .9)
  ];
  var MORN = [
    key(-15, ['#14606a', '#0c414d', '#072b36', '#03181f', '#0a3a44', '#052a32', '#12505a', '#12505a', '#14505a', '#0a3640', '#2b5a66'], 1, .35),
    key(-4, ['#f3b9ac', '#a894b8', '#5b7ba3', '#28506f', '#8c8ca6', '#0b4a55', '#f7c4b0', '#f7c4b0', '#f5c0b4', '#8a86ac', '#cdbcc6'], .4, .8),
    key(7, ['#ffdccb', '#dfd5dc', '#95c8dd', '#3a86b3', '#a9cfcd', '#0b6470', '#ffe4d0', '#ffe4d0', '#fff1ea', '#c5c8da', '#fff0e8'], 0, .9),
    key(26, DAY, 0, .9)
  ];
  function light(hour) {
    var s = sunAt(hour), set = s.az < 180 ? MORN : EVE, a = Math.max(set[0].alt, Math.min(set[set.length - 1].alt, s.alt)), i = 0;
    while (i < set.length - 2 && a > set[i + 1].alt) i++;
    var A = set[i], B = set[i + 1], t = (a - A.alt) / (B.alt - A.alt), o = { alt: s.alt, az: s.az, neon: A.neon + (B.neon - A.neon) * t, cloud: A.cloud + (B.cloud - A.cloud) * t };
    KEYS.forEach(function (k) { o[k] = A[k].map(function (v, j) { return v + (B[k][j] - v) * t; }); });
    return o;
  }
  function css(c) { return 'rgb(' + c.map(function (v) { return Math.round(v * 255); }).join(',') + ')'; }

  /* ---------- shader ---------- */
  var VS = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FS = `#version 300 es
precision highp float;
uniform vec2 R;uniform float T,H,Pan,Night,Neon,WNeon,Cloud,Low,SunV,BLod,WLod,Px;
uniform vec3 S0,S1,S2,S3,Far,Near,SunC,Core,Lit,Shade,Amb,Floor;
uniform vec3 Sun,Moon;uniform vec4 B,W;uniform vec2 BPad,WBase,Dk,Look;uniform vec4 Rip[14];
uniform sampler2D BT,WT;out vec4 o;
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 sky(vec2 p){
  float h=(p.y-H)/(R.y-H);
  vec3 c=mix(S0,S1,smoothstep(0.,.26,h));c=mix(c,S2,smoothstep(.14,.62,h));c=mix(c,S3,smoothstep(.48,1.15,h));
  vec2 d=(p-Sun.xy)/R.y;float r=length(d);
  vec3 gl=SunC*(SunV*(.4*exp(-r*7.)+.16*exp(-r*2.4))+Low*.16*exp(-abs(h)*7.)*exp(-d.x*d.x*2.2));
  c=1.-(1.-c)*(1.-clamp(gl,0.,1.));
  if(Night>.01){
    vec2 g=(p+vec2(Pan*R.y*.03,0.))/(R.y/46.);vec2 id=floor(g);float s=hs(id);vec2 q=fract(g)-.5-(vec2(hs(id+3.1),hs(id+7.7))-.5)*.7;
    c+=Night*step(.86,s)*smoothstep(.055,.0,length(q))*(.5+.5*sin(T*(.6+s*2.)+s*40.))*smoothstep(.06,.4,h)*vec3(.85,1.,.98);
    vec2 m=(p-Moon.xy)/Moon.z;float ml=length(m);
    float disc=smoothstep(1.03,.97,ml)*smoothstep(.80,.92,length(m-vec2(.46,.2)));
    c+=Night*(disc*vec3(1.,.95,.86)+.2*exp(-ml*.42)*vec3(.5,.85,.85));
  }
  float ps=1./(h+.26);
  vec2 q=vec2((p.x-R.x*.5)/R.y*ps*1.05+T*.004+Pan*.045,ps*2.1-T*.002);
  float n=fbm(q*vec2(1.15,2.6)+4.),n2=fbm(q*vec2(1.15,2.6)+4.+vec2((Sun.x-p.x)/R.y,-.6)*.16);
  float cl=smoothstep(.47,.82,n)*smoothstep(.0,.16,h)*Cloud;
  c=mix(c,mix(Shade,Lit,clamp(.55+(n-n2)*4.5,0.,1.)),cl*.8);
  float disc=smoothstep(Sun.z+Px,Sun.z-Px,length(p-Sun.xy));
  c=mix(c,mix(Core,SunC,.28*smoothstep(.2,-1.,(p.y-Sun.y)/Sun.z)),disc*SunV*(1.-cl*.45));
  return c;
}
vec3 bt(vec2 p,float blur){
  vec2 u=(p-B.xy)/B.zw;float k=smoothstep(.3,1.,u.y);
  u.x+=k*k*.007*sin(T*.8);u.y+=.004*sin(T*1.5)*smoothstep(.35,.6,u.y);              // breathing
  u.y+=.0055*sin(T*2.3+u.x*17.)*smoothstep(.6,1.,u.x)*smoothstep(.36,.5,u.y);        // tail feathers in the breeze
  float nw=smoothstep(.52,.84,u.y)*(1.-smoothstep(.29,.47,u.x));                     // the neck and head turn on the chest
  float an=nw*(.03*sin(T*.55)+.014*sin(T*1.3+1.)+Look.x),cs=cos(an),sn=sin(an);
  vec2 pv=vec2(.2,.56),ar=vec2(B.z/B.w,1.),v=(u-pv)*ar;u=vec2(v.x*cs-v.y*sn,v.x*sn+v.y*cs)/ar+pv;
  vec2 t=vec2(BPad.x+u.x*(1.-2.*BPad.x),1.-(BPad.y+u.y*(1.-2.*BPad.y)));
  if(t.x<0.||t.x>1.||t.y<0.||t.y>1.)return vec3(0.);
  return textureLod(BT,t,BLod+blur).rgb;
}
vec3 wt(vec2 p,float blur){
  vec2 u=(p-W.xy)/W.zw;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec3(0.);
  return textureLod(WT,vec2(u.x,1.-u.y),WLod+blur).rgb;
}
void bird(inout vec3 c,vec2 p,float blur,float a){
  vec3 t=bt(p,blur);if(t.r+t.g+t.b<.002)return;
  float y=(p.y-B.y)/B.w,x=(p.x-B.x)/B.z;
  vec3 fill=mix(vec3(1.,.55,.52),vec3(1.,.76,.72),smoothstep(.45,1.,y+.18*(1.-x)))*Amb;
  fill+=SunC*Low*.16*smoothstep(.3,1.,x)*smoothstep(.3,.6,y);
  vec3 line=vec3(.87,.24,.2)*mix(vec3(1.),Amb,.75);
  vec3 nf=mix(vec3(.03,.17,.2),S2,.25),nl=mix(vec3(1.,.36,.42),vec3(1.,.8,.79),smoothstep(.7,1.,t.r));
  c=mix(c,mix(fill,nf,Neon),t.g*mix(1.,.72,Neon)*a);
  c=1.-(1.-c)*(1.-clamp(vec3(1.,.25,.36)*t.b*Neon*1.05*a,0.,1.));
  c=mix(c,mix(line,nl,Neon),t.r*a);
}
void words(inout vec3 c,vec2 p,float blur,float a){
  vec3 t=wt(p,blur);if(t.r+t.b<.002)return;
  vec3 day=mix(vec3(.03,.24,.28),Near,.15)*mix(vec3(1.),Amb,.6);
  vec3 nl=mix(vec3(.5,.96,.9),vec3(.93,1.,.98),smoothstep(.6,1.,t.r));
  c=1.-(1.-c)*(1.-clamp(vec3(.12,.8,.72)*t.b*WNeon*.9*a,0.,1.));
  c=mix(c,mix(day,nl,WNeon),t.r*a);
}
void main(){
  vec2 p=gl_FragCoord.xy;vec3 c;
  if(p.y>=H)c=sky(p);
  else{
    float d=(H-p.y)/H,z=1./(d+.035);
    vec2 w=vec2((p.x-R.x*.5)/R.y*z+Pan,z*1.4);                             // Pan walks the camera along the shore
    float grad=1.4*z*z/H*Px;
    vec2 q=w+.32*vec2(vn(w*.8+T*.12),vn(w*.8+9.-T*.1));
    vec2 n=vec2(0.);float f=2.6,am=.5;vec2 dir=vec2(.25,.97);
    for(int i=0;i<6;i++){
      float ph=dot(q,dir)*f-T*(.7+f*.09);
      n+=dir*cos(ph)*am*(1.-smoothstep(.5,1.7,f*grad));
      dir=mat2(.76,-.65,.65,.76)*dir;dir=normalize(dir*vec2(.8,1.15));f*=1.72;am*=.74;
    }
    for(int i=0;i<14;i++){
      if(Rip[i].w<=0.)continue;
      float cz=1./((H-Rip[i].y)/H+.035);vec2 wc=vec2((Rip[i].x-R.x*.5)/R.y*cz+Pan,cz*1.4);
      vec2 dv=w-wc;float l=length(dv)+1e-4,ag=Rip[i].z,fr=ag*.42;
      float e=exp(-pow((l-fr)/(.09+ag*.05),2.))*exp(-ag*.85)*Rip[i].w;
      n+=dv/l*cos((l-fr)*44.)*e*2.1*(1.-smoothstep(.6,1.8,44.*grad));
    }
    float k=.3+d*1.15;
    vec2 off=vec2(n.x*.011,n.y*.026)*R.y*k;
    vec2 sp=vec2(p.x+off.x*2.,max(H+1.,2.*H-p.y+off.y*1.7));
    vec3 rf=sky(sp);
    vec3 base=mix(Far,Near,smoothstep(0.,.62,d));
    float fr=clamp(mix(.9,.3,smoothstep(0.,.8,d))+n.y*.13,0.,1.);
    float gx=(p.x-Sun.x+n.x*R.y*.05)/R.y,wd=.035+.24*d,pa=exp(-gx*gx/(wd*wd));
    fr=mix(fr,.96,pa*SunV*max(Low,.7)*(1.-d*.5));
    float ds=smoothstep(Sun.z*1.14,Sun.z*1.03,length(sp-Sun.xy))*SunV;   // the sun's own reflection stays warm, then sinks
    if(ds>0.)rf=mix(rf,mix(mix(rf,SunC,.45),sky(sp+vec2(Sun.z*2.4,0.)),smoothstep(Dk.x,mix(Dk.x,Dk.y,.6),d)),ds);
    c=mix(base,rf,fr);
    float day=(1.-Neon)*(1.-Low);
    float cv=vn(w*3.1+n*.35+T*.18),cv2=vn(w*4.3-n*.3-T*.15+5.);
    float ca=pow(1.-abs(2.*cv-1.),9.)+pow(1.-abs(2.*cv2-1.),9.);
    c+=vec3(.75,1.,.92)*ca*day*.17*smoothstep(.12,.5,d)*(1.-smoothstep(.72,1.,d));
    vec3 keep=c;
    float bl=1.1+d*2.2;
    if(p.y<WBase.y)words(c,vec2(p.x+off.x,2.*WBase.y-p.y+off.y),bl,WBase.x>0.?.62:.8);
    if(p.y<B.y)bird(c,vec2(p.x+off.x,2.*B.y-p.y+off.y),bl,.82);
    c=mix(keep,c,1.-smoothstep(.5,1.,d)*.55);
    if(WBase.x>0.&&p.y<WBase.y)words(c,p+off*vec2(.3,.22),.3,1.-smoothstep(.62,1.,(WBase.y-p.y)/WBase.x));   // clear shallows: the tail of a y or g shows under the surface
    float sk=smoothstep(.25,1.15,n.y*.75+vn(w*vec2(5.,2.4)+vec2(0.,T*.5))*.75);
    c+=mix(SunC,Core,.55)*pa*sk*SunV*(.35+.55*Low)*(1.-d*.55);
    float mx=(p.x-Moon.x+n.x*R.y*.05)/R.y,mw=.025+.14*d;
    c+=vec3(.75,.95,.92)*exp(-mx*mx/(mw*mw))*sk*Night*.4*(1.-d*.6);
    c=mix(c,S0+SunC*Low*.12,.5*exp(-d*60.));
    c=mix(c,Floor,min(1.,smoothstep(Dk.x,Dk.y,d)*.93+smoothstep(.9,.995,d)*.07));
  }
  if(p.y>=WBase.y-1.)words(c,p,0.,smoothstep(WBase.y-1.,WBase.y+1.,p.y));
  if(p.y>=B.y-1.){bird(c,p,0.,smoothstep(B.y-1.,B.y+1.,p.y));}
  c+=(hs(p+fract(T))-.5)/160.;
  o=vec4(c,1.);
}`;

  /* ---------- textures from the traced logo ---------- */
  function cnv(w, h) { var c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }
  function glow(x, path, col, blurs, w) { // shadow only: draw the shape off-canvas
    x.save(); x.globalCompositeOperation = 'lighter';
    blurs.forEach(function (b) { x.shadowColor = 'rgba(0,0,255,' + b[1] + ')'; x.shadowBlur = b[0]; x.shadowOffsetX = w * 3; path(-w * 3); });
    x.restore();
  }
  var PADX = 170, PADY = 90;
  function birdTex(scale) {
    var b = ART.bird, w = (b.w + PADX * 2) * scale, h = (1322 + PADY * 2) * scale, c = cnv(w, h), x = c.getContext('2d');
    var L = new Path2D(b.line), Bd = new Path2D(b.body);
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter';
    function at(dx, fn) { x.save(); x.setTransform(scale, 0, 0, scale, PADX * scale + dx, PADY * scale); fn(); x.restore(); }
    glow(x, function (dx) { at(dx, function () { x.fillStyle = '#fff'; x.fill(L, 'evenodd'); }); }, 0, [[14 * scale, .6], [54 * scale, .55], [130 * scale, .5]], w);
    at(0, function () { x.fillStyle = '#0f0'; x.fill(Bd, 'evenodd'); x.fillStyle = '#f00'; x.fill(L, 'evenodd'); });
    return c;
  }
  function wordTex(g, dpr) {
    var c = cnv(g.w * dpr, g.h * dpr), x = c.getContext('2d'), F = new Path2D(ART.friendly.d), V = new Path2D(ART.tavern.d), s = g.scale * dpr;
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter';
    function both(dx, col) {
      x.fillStyle = col;
      x.save(); x.setTransform(s, 0, 0, s, g.pad * dpr + dx, g.pad * dpr); x.fill(F, 'evenodd'); x.restore();
      x.save(); x.setTransform(s, 0, 0, s, (g.pad + g.tx) * dpr + dx, g.pad * dpr); x.fill(V, 'evenodd'); x.restore();
    }
    glow(x, function (dx) { both(dx, '#fff'); }, 0, [[8 * dpr * g.k, .55], [30 * dpr * g.k, .55], [70 * dpr * g.k, .4]], c.width);
    both(0, '#f00');
    return c;
  }

  function signTex(g, dpr) { // any word, set in the site's own rounded type so it can light up like a tube
    var c = cnv(g.w * dpr, g.h * dpr), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter';
    x.font = '320 ' + g.px * dpr + 'px Nunito, sans-serif'; if ('letterSpacing' in x) x.letterSpacing = -.035 * g.px * dpr + 'px'; x.textBaseline = 'alphabetic';
    function put(dx, col) { x.fillStyle = col; x.fillText(g.text, g.pad * dpr + dx, (g.h - g.low) * dpr); }
    var k = g.px / 150; glow(x, function (dx) { put(dx, '#fff'); }, 0, [[7 * dpr * k, .55], [26 * dpr * k, .55], [62 * dpr * k, .4]], c.width);
    put(0, '#f00'); return c;
  }
  var ruler = cnv(1, 1).getContext('2d');
  function textWidth(text) { ruler.font = '320 100px Nunito, sans-serif'; if ('letterSpacing' in ruler) ruler.letterSpacing = '-3.5px'; return ruler.measureText(text).width / 100; }

  /* ---------- scene ---------- */
  function Gulf(canvas, opt) {
    this.c = canvas; this.o = opt || {}; this.rip = []; this.hour = this.shown = opt.hour; this.t0 = performance.now(); this.legs = 0;
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches; this.look = this.lookNow = 0; this.sign = 0; this.sink = 0; this.pan = 0; this.signX = 0; this.birdX = 0; this.q = 1; this.slow = 0;
    var gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) { this.dead = true; return; }
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
    try {
      var p = this.p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    } catch (e) { console.warn('Gulf scene unavailable:', e.message); this.dead = true; return; }
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
    this.u = {}; var n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), self = this;
    for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(p, i).name.replace('[0]', ''); this.u[nm] = gl.getUniformLocation(p, nm); }
    this.bt = this.tex(0); this.wt = this.tex(1); gl.uniform1i(this.u.BT, 0); gl.uniform1i(this.u.WT, 1);
    this.size();
    if (this.L && this.L.signs && document.fonts) document.fonts.load('320 40px Nunito').then(function () { self.size(); self.kick(); });   // the lettering needs the real typeface
    new ResizeObserver(function () { self.size(); self.kick(); }).observe(canvas);
    new IntersectionObserver(function (e) { self.vis = e[e.length - 1].isIntersecting; self.kick(); }).observe(canvas);
    document.addEventListener('visibilitychange', function () { self.kick(); });
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); self.dead = true; canvas.classList.add('lost'); });
  }
  Gulf.prototype = {
    tex: function (unit) {
      var gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t;
    },
    up: function (unit, src) { var gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); },
    size: function () {
      if (this.dead) return;
      var w = this.c.clientWidth, h = this.c.clientHeight; if (!w || !h) return;
      var d = Math.min(window.devicePixelRatio || 1, 1.6, Math.sqrt(2.9e6 / (w * h))) * this.q;
      this.d = d; this.w = w; this.h = h; this.c.width = Math.round(w * d); this.c.height = Math.round(h * d);
      var L = this.L = this.o.layout(w, h), k = L.birdH / 1322;           // css px per logo unit
      if (!this.birdScale) { this.birdScale = Math.min(1, Math.max(.35, k * d * 1.25)); this.up(0, birdTex(this.birdScale)); }
      this.k = k;
      if (L.signs) {                                                      // one texture per word, so changing words mid-scroll costs nothing
        var self = this; this.words = this.words || [];
        L.signs.forEach(function (s, i) {
          var tw = textWidth(s.text), px = Math.min(s.max, s.room / tw), pad = Math.max(14, px * .42), low = pad + px * .26, sg = self.words[i] || (self.words[i] = { t: self.tex(1) });
          sg.g = { text: s.text, px: px, pad: pad, low: low, w: tw * px + pad * 2, h: low + px * .8 + pad, x: s.x, y: s.y }; self.gl.bindTexture(self.gl.TEXTURE_2D, sg.t); self.up(1, signTex(sg.g, d));
        });
        this.g = null; this.bound = -1;
      } else if (L.words) {
        var gap = L.gap, s = (L.words - gap) / (860 + 688), pad = Math.max(16, 60 * s);
        var g = { scale: s, k: s / .7, pad: pad, tx: 860 * s + gap, w: L.words + pad * 2, h: 196 * s + pad * 2 };
        this.g = g; this.up(1, wordTex(g, d)); L.legX = L.wordX + 860 * s + gap * .5;
      } else { this.g = null; this.up(1, cnv(2, 2)); }
    },
    ripple: function (x, y, s) { this.rip.push({ x: x, y: y, t: performance.now(), s: s }); if (this.rip.length > 14) this.rip.shift(); if (this.still) this.rip.length = 0; },
    setHour: function (h, jump) { this.hour = h; if (jump || this.still) this.shown = h; this.kick(); },
    kick: function () { var s = this; if (!this.dead && !this.raf && this.vis !== false && !this.hold && !document.hidden) this.raf = requestAnimationFrame(function (t) { s.raf = 0; s.draw(t); }); },
    draw: function (t) {
      if (this.dead || !this.L) return;
      var gl = this.gl, u = this.u, d = this.d, L = this.L, H = this.h, raw = t - (this.last || t), dt = Math.min(100, raw); this.last = t;
      if (!this.still) {                                                  // shed pixels if this machine struggles
        if (raw > 90) this.slow = 0;                                      // tab was in the background, not a slow machine
        else if (raw > 30) { if (++this.slow > 60 && this.q > .6) { this.q *= .82; this.slow = 0; this.size(); } }
        else if (this.slow > 0) this.slow -= .5;
      }
      this.shown += (this.hour - this.shown) * (1 - Math.exp(-dt / 260)); if (Math.abs(this.hour - this.shown) < .002) this.shown = this.hour;
      var li = this.li = light(this.shown), hz = (1 - L.horizon) * H, sky = H - hz, f1 = function (n, v) { gl.uniform1f(u[n], v); };
      var set = sunAt(sunset()).az, sx = (L.sunX + (li.az - set) * .0088) * this.w, sy = hz + li.alt * sky / 23, r = Math.max(26, H * L.sunR);
      var sv = li.az > 180 ? Math.max(0, Math.min(1, (li.alt + 9) / 4)) : 0, low = li.az > 180 ? Math.max(0, 1 - Math.abs(li.alt - 1) / 13) : 0;
      var night = Math.max(0, Math.min(1, (-li.alt - 5) / 8)), sec = (t - this.t0) / 1000; if (this.still) sec = 3;
      // neon strikes with a short flicker when it comes on
      var on = Math.max(0, Math.min(1, (-1.6 - li.alt) / .7)); li.neon = on; var was = this.neonWas || 0; if (on > .3 && was <= .3) this.strike = t; this.neonWas = on;
      var fl = 1; if (this.strike && !this.still) { var a = t - this.strike; fl = a > 1100 ? 1 : (Math.sin(a * .06) + Math.sin(a * .023) > (a / 1100) * -2 + .6 ? 1 : .12); }
      if (!this.still && sec - this.legs > 2.1) { this.legs = sec; var by = H - L.feet * H, bx = L.legX + this.birdX; if (bx > -80 && bx < this.w + 80) { this.ripple(bx - 62 * this.k * 1.3, by, .5); var self = this; setTimeout(function () { self.ripple(L.legX + self.birdX + 98 * self.k, by + 1, .42); }, 700); } }
      this.lookNow += (this.look - this.lookNow) * (1 - Math.exp(-dt / 420));
      var cyc = (sec + 4) % 13, dip = cyc < 2.8 ? Math.pow(Math.sin(cyc / 2.8 * Math.PI), 2) * .2 : 0;   // every so often it checks the water
      gl.uniform2f(u.Look, this.still ? 0 : this.lookNow - dip, 0);
      gl.viewport(0, 0, this.c.width, this.c.height);
      gl.uniform2f(u.R, this.c.width, this.c.height); f1('T', sec); f1('H', hz * d); f1('Px', Math.max(1, d)); f1('Night', night); f1('Neon', on * fl); f1('WNeon', on * (fl < 1 ? 1 - fl * .3 : 1)); f1('Cloud', li.cloud); f1('Low', low); f1('SunV', sv);
      [['S0', 's0'], ['S1', 's1'], ['S2', 's2'], ['S3', 's3'], ['Far', 'far'], ['Near', 'near'], ['SunC', 'sun'], ['Core', 'core'], ['Lit', 'lit'], ['Shade', 'shade'], ['Amb', 'amb']].forEach(function (k) { gl.uniform3fv(u[k[0]], li[k[1]]); });
      gl.uniform2fv(u.Dk, L.dark || [.22, .88]); gl.uniform3fv(u.Floor, this.o.floor || hex('#06343b'));
      gl.uniform3f(u.Sun, sx * d, sy * d, r * d); gl.uniform3f(u.Moon, L.moonX * this.w * d, (hz + sky * L.moonY) * d, Math.max(18, H * .034) * d);
      var k = this.k, bw = 980 * k, by2 = (1 - L.feet) * H;
      gl.uniform4f(u.B, (L.legX + this.birdX - 498 * k) * d, by2 * d, bw * d, L.birdH * d);
      gl.uniform2f(u.BPad, PADX / (980 + PADX * 2), PADY / (1322 + PADY * 2)); f1('BLod', Math.max(0, Math.log2(this.birdScale / (k * d))));
      var wy = (1 - (this.words && this.words[this.sign].g.y || L.wordY)) * H, g = this.g; f1('Pan', this.pan / H / ((hz - wy) / hz + .035));             // the water moves exactly as fast as the words standing in it
      if (this.words) {
        var sg = this.words[this.sign]; if (this.bound !== this.sign) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sg.t); this.bound = this.sign; }
        sg = sg.g; gl.uniform4f(u.W, (sg.x + this.signX - sg.pad) * d, (wy - sg.low - this.sink * sg.px * 1.05) * d, sg.w * d, sg.h * d); gl.uniform2f(u.WBase, sg.px * .4 * d, wy * d); f1('WLod', 0);
      } else
      if (g) { gl.uniform4f(u.W, (L.wordX - g.pad) * d, (wy - g.pad - 4 * g.scale) * d, g.w * d, g.h * d); gl.uniform2f(u.WBase, 0, wy * d); f1('WLod', 0); }
      else { gl.uniform4f(u.W, -9, -9, 1, 1); gl.uniform2f(u.WBase, 0, -9); }
      var rp = new Float32Array(56); this.rip = this.rip.filter(function (q) { return t - q.t < 5200; });
      this.rip.forEach(function (q, i) { rp.set([q.x * d, q.y * d, (t - q.t) / 1000, q.s], i * 4); }); gl.uniform4fv(u.Rip, rp);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (this.o.onlight) this.o.onlight(li, this.shown);
      this.painted = true;
      if (!this.still || this.shown !== this.hour) this.kick();
    }
  };

  window.Gulf = Gulf;
  window.SKY = { parts: parts, sunset: sunset, sunAt: sunAt, light: light, css: css };
})();
