// The light from version A: each reel lights the wall behind the page with its own moving colours.
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const phone = matchMedia('(max-width:899px)');   // phones: a smaller light, repainted about 8 times a second and never in the middle of a swipe
  const root = document.documentElement, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const shelf = $('.shelf'), show = $('#show');

  /* ---------- the light on the wall ---------- */
  const T = window.PBM_LIGHT || {}, lin = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2), tracks = {};
  for (const k in T) tracks[k] = Uint8Array.from(atob(T[k]), c => c.charCodeAt(0));
  const vivid = c => { const l = .3 * c[0] + .55 * c[1] + .15 * c[2], s = 2.5; return c.map(v => Math.max(0, l + (v - l) * s)); };
  const power = {};                           // every reel gets to be a proper lamp, dark footage too
  const WARM = [.62, .2, .035];               // the top reel lights the wall in PBM orange, with a little of its own colour
  const read = (k, t) => {                    // eight colours of a reel at a moment
    const d = tracks[k], n = d.length / 24, x = clamp(t * 4, 0, n - 1), a = x | 0, b = Math.min(n - 1, a + 1), m = x - a, out = [];
    for (let i = 0; i < 8; i++) out.push(vivid([0, 1, 2].map(q => (lin[d[a * 24 + i * 3 + q]] * (1 - m) + lin[d[b * 24 + i * 3 + q]] * m) * (power[k] || 1))));
    return k === 'cut' ? out.map(c => c.map((v, q) => v * .1 + WARM[q] * .9)) : out;
  };
  const mean = c => [0, 1, 2].map(q => c.reduce((s, v) => s + v[q], 0) / c.length);
  for (const k in tracks) { let s = 0, n = 0; for (let t = 0; t < tracks[k].length / 96; t += 1) { s += Math.max(...mean(read(k, t))); n++; } power[k] = clamp(.42 * n / s, .5, 3.5); }
  const names = ['food', 'salon', 'gym', 'listing', 'podcast', 'standup'];
  const MIX = [['gym', 'food', 'podcast'], ['food', 'salon', 'podcast'], ['listing', 'standup', 'salon']]; let nth = 0;   // the three plans are lit by the sample reels
  const lamps = $$('[data-light]').map(el => {
    const kind = el.dataset.light, v = $('video', el), L = { el, kind, v, gain: 0, want: 0, wide: kind === 'raw' || kind === 'strip' || kind === 'card' };
    if (kind === 'card') {
      const t = MIX[nth++ % 3].map(k => mean(read(k, 0)));
      L.col = Array.from({ length: 8 }, (_, i) => t[Math.floor((i % 4) * .75)]); L.fix = 1;
    } else if (kind === 'strip') {
      const t = [...el.children].map(i => mean(read(names[+i.className[1]], 0)));
      L.col = Array.from({ length: 8 }, (_, i) => t[Math.floor((i + .5) / 8 * t.length)]); L.fix = 1;
    } else L.col = read(kind, 0);
    if (!v || kind === 'raw') L.fix = 1;
    el.style.setProperty('--c', `rgb(${mean(L.col).map(x => Math.round(255 * x ** .45)).join()})`);
    return L;
  });
  // a lamp comes on once, the first time it is seen
  const turnOn = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; const l = lamps.find(l => l.el === e.target); l.want = l.kind === 'strip' || l.kind === 'card' ? .55 : l.el.tagName === 'IMG' ? .8 : 1; turnOn.unobserve(e.target);
  }), { threshold: .12 });
  lamps.forEach(l => turnOn.observe(l.el));

  const cv = $('#light'), MAX = 72; let gl, u, quick = 0, top = -1, H = 0, W = 0, scale = 1, seen = -1e9;
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;uniform vec2 o;uniform float k;uniform int n;uniform vec3 P[${MAX}];uniform vec3 C[${MAX}];uniform sampler2D w;
    float r(vec2 c){return fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec2 q=vec2(gl_FragCoord.x,o.x-gl_FragCoord.y)*k;q.y+=o.y;
      vec2 g=(texture2D(w,q/400.).rg-.502)*.3;vec3 e=vec3(0.);
      for(int i=0;i<${MAX};i++){if(i>=n)break;vec3 L=vec3(P[i].xy-q,P[i].z);float d=inversesqrt(dot(L,L));
        float f=max(L.z-dot(g,L.xy),0.)*d;float z=P[i].z*d;e+=C[i]*f*z*z;}
      float m=max(e.r,max(e.g,e.b));e*=m/(m+.045)*1.1;e=e/(1.+.7*max(e.r,max(e.g,e.b)));
      vec3 c=pow(e,vec3(.4545));c+=(r(gl_FragCoord.xy)-.5)/170.*step(.0012,m*m);gl_FragColor=vec4(c,1.);}`;
  const start = () => {
    gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return false;
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(pr, h); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    u = {}; for (const n of ['o', 'k', 'n', 'P', 'C']) u[n] = gl.getUniformLocation(pr, n);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128]));
    const im = new Image(); im.onload = () => { try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); quick = 2; } catch (e) {} }; im.src = 'home/img/wall.webp';
    return true;
  };
  const size = () => {
    if (!gl) return; W = root.clientWidth; H = Math.min(Math.ceil(innerHeight * 1.6), document.body.offsetHeight);
    scale = Math.max(1, Math.sqrt(W * H / (phone.matches ? 1.6e5 : 2.4e6))); cv.width = Math.round(W / scale); cv.height = Math.round(H / scale);
    cv.style.height = H + 'px'; gl.viewport(0, 0, cv.width, cv.height); top = -1; quick = 2;
  };
  const P = new Float32Array(MAX * 3), C = new Float32Array(MAX * 3);
  const tiles = e => { const a = e.firstElementChild.getBoundingClientRect(), z = e.lastElementChild.getBoundingClientRect(), m = e.children[Math.min(9, e.children.length - 1)].getBoundingClientRect(), right = Math.max(z.right, m.right); return { left: a.left, right, top: a.top, width: right - a.left, height: z.bottom - a.top }; };
  const flat = $('#flat');                   // while the raw clip is up, the light sits behind that instead
  const hero = e => { const a = e.getBoundingClientRect(), f = +flat.style.opacity || 0; if (!f) return a; const z = flat.getBoundingClientRect(), m = q => a[q] + (z[q] - a[q]) * f; return { left: m('left'), right: m('right'), top: m('top'), width: m('width'), height: m('height') }; };
  const draw = () => {
    const sy = scrollY, max = document.body.offsetHeight - H; top = clamp(Math.round(sy - (H - innerHeight) / 2), 0, Math.max(0, max)); seen = sy;
    let n = 0;
    for (const l of lamps) {
      if (l.gain < .004) continue;
      const b = l.kind === 'cut' ? hero(l.el) : l.kind === 'strip' ? tiles(l.el) : l.el.getBoundingClientRect(), y = b.top + sy, reach = Math.max(b.width, 200) * 2.6;
      if (y + b.height < top - reach || y > top + H + reach || b.right < -reach || b.left > W + reach || n + 8 > MAX) continue;
      const cx = l.kind === 'strip' ? 8 : l.wide ? 4 : 2, cy = 8 / cx, z = l.kind === 'strip' ? Math.max(b.width / 9, 30) : Math.max(b.width * (l.wide ? .15 : .23), l.kind === 'cut' ? b.height * .15 : 0), g = l.gain * (l.kind === 'strip' ? .75 : l.kind === 'cut' ? .6 : .62);
      for (let i = 0; i < 8; i++, n++) {
        P[n * 3] = b.left + b.width * ((i % cx) + .5) / cx; P[n * 3 + 1] = y + b.height * ((i / cx | 0) + .5) / cy; P[n * 3 + 2] = z;
        const c = l.col[i]; C[n * 3] = c[0] * g; C[n * 3 + 1] = c[1] * g; C[n * 3 + 2] = c[2] * g;
      }
    }
    cv.style.transform = `translateY(${top}px)`;
    gl.uniform2f(u.o, cv.height, top); gl.uniform1f(u.k, scale); gl.uniform1i(u.n, n); gl.uniform3fv(u.P, P); gl.uniform3fv(u.C, C); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  if (!start()) { gl = null; root.classList.add('nolight'); }
  cv.addEventListener('webglcontextlost', () => { gl = null; cv.remove(); root.classList.add('nolight'); });
  addEventListener('resize', () => { if (root.clientWidth !== W || innerHeight * 1.25 > H) size(); });
  if (window.ResizeObserver) new ResizeObserver(() => { quick = 2; }).observe(document.body);
  size();

  /* ---------- one clock ---------- */
  let last = 0, drawn = 0, was = -1, moving = -1e9;
  addEventListener('scroll', () => { moving = performance.now(); }, { passive: true });
  const tick = t => {
    requestAnimationFrame(tick);
    const dt = Math.min(.1, (t - last) / 1000); last = t;
    if (!gl) return;
    const hush = shelf.classList.contains('hush'), m = 1 - Math.exp(-dt / .3); let moved = 0;
    for (const l of lamps) {
      const want = l.want * (hush && shelf.contains(l.el) ? (l.el.classList.contains('loud') ? 1.3 : .12) : 1), g = (want - l.gain) * m; l.gain += g; moved = Math.max(moved, Math.abs(g) * 4);
      if (!l.fix && l.gain > .01 && !l.v.paused) { const c = read(l.kind, l.v.currentTime); for (let i = 0; i < 8; i++) for (let q = 0; q < 3; q++) l.col[i][q] += (c[i][q] - l.col[i][q]) * m; moved = 1; }
    }
    // the top reel is pinned and turns while you scroll, so its light has to follow it every frame
    const ph = phone.matches, pinned = !ph && scrollY !== was && show.getBoundingClientRect().bottom > 0; was = scrollY;
    const far = Math.abs(scrollY - seen) > innerHeight * (ph ? .2 : .12);
    if (pinned || far || quick > 0 || (moved > .002 && t - drawn > (ph ? 120 : 45) && !(ph && t - moving < 160))) { drawn = t; quick--; draw(); }
  };
  requestAnimationFrame(tick);
  $('#wall').addEventListener('scroll', () => { quick = phone.matches ? 1 : 6; }, { passive: true });
})();
