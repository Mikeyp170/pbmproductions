// Hero: the raw wide shot breaks into points, and most of them land as the finished vertical reel.
// Colours come from the two real videos while it happens, so the footage keeps playing inside the points.
// No WebGL2, reduced motion or any error: the page keeps its still layout (raw shot with the reel on top).
(() => {
  const root = document.documentElement, hero = document.querySelector('.hero'), stage = document.getElementById('stage');
  const raw = document.getElementById('raw'), cut = document.getElementById('cut'), frame = stage.querySelector('.frame'), wide = stage.querySelector('.wide'), again = document.getElementById('again');
  const quit = () => { root.classList.remove('pts', 'flying'); };
  if (!root.classList.contains('pts')) return;
  const phone = matchMedia('(max-width:759px)').matches || (navigator.deviceMemory && navigator.deviceMemory < 4);
  const MOVE = phone ? 44000 : 130000, STAY = phone ? 8000 : 30000, CROP = [.536, .316], FLY = 3.3, HOLD = .85, UP = 90, DOWN = 150;   // UP and DOWN: how far the points may leave the hero
  const cv = document.createElement('canvas'); cv.className = 'dots'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return quit();
  hero.prepend(cv);

  const VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec4 uv;      // xy: place in the raw shot, zw: place in the reel
  layout(location=1) in vec4 rnd;     // three random numbers, and 1 when this point stays behind
  uniform vec4 A, B;                  // raw and reel boxes, in css px
  uniform vec2 res, mouse;
  uniform vec4 no1, no2;               // words the points must stay off, in css px
  uniform float bend, floor0;         // corner: 2 round, 4 eased; and where the reels below begin
  uniform vec4 dot4;                  // sizes: raw, reel, left behind; corner radius
  uniform float T, now, push, dpr, reelR;
  uniform sampler2D texA, texB;
  out vec4 col; out float soft, edge;
  float corner(vec2 p, vec4 r, float k){ vec2 h = r.zw*.5, q = abs(p - r.xy - h) - h + k; q = max(q,0.); return pow(pow(q.x,bend) + pow(q.y,bend), 1./bend) - k; }
  float off(vec2 p, vec4 r){ vec2 q = abs(p - r.xy - r.zw*.5) - r.zw*.5; return smoothstep(4., 30., length(max(q,0.))); }
  void main(){
    float stay = rnd.w;
    float wait = .30*(uv.x*.75 + uv.y*.25) + .17*rnd.x;
    float p = clamp((T - wait)/.53, 0., 1.);
    float e = p*p*p*(p*(p*6.-15.)+10.);
    float f = sin(3.14159*pow(p,.86)); f *= f;
    vec2 a = A.xy + uv.xy*A.zw, b = B.xy + uv.zw*B.zw;
    vec3 P = vec3(mix(a, stay > .5 ? a : b, e), 0.);
    vec3 r = rnd.xyz*2. - 1.;
    vec2 q = P.xy*.0075;
    vec3 flow = vec3(sin(q.y*1.9 + now*1.1 + r.y), cos(q.x*1.6 - now*.9 + r.x), sin(q.x*1.2 + q.y*1.5 + now*.8));
    float reach = min(A.z/800., 1.);
    P += f*(1. - stay*.86)*reach*(flow*vec3(54.,62.,120.) + r*abs(r)*vec3(120.,150.,430.) + vec3(0.,-26.,60.));
    vec2 c = B.xy + B.zw*.5;                      // turn the cloud a little so its depth shows
    float y = f*(1.-stay)*.55; vec3 o = vec3(P.xy - c, P.z);
    P = vec3(o.x*cos(y) + o.z*sin(y) + c.x, o.y + c.y, o.z*cos(y) - o.x*sin(y));
    vec2 d = P.xy - mouse; float m = push*exp(-dot(d,d)/(2.*62.*62.))*max(stay*smoothstep(.2,.8,e), f);
    P.xy += normalize(d + .001)*m*(46. + 40.*rnd.y); P.z += m*160.*rnd.z;
    float s = 900./(900. - min(P.z, 620.));
    vec2 S = c + (P.xy - c)*s;
    gl_Position = vec4(S/res*vec2(2.,-2.) + vec2(-1.,1.), 0., 1.);
    float size = mix(dot4.x, stay > .5 ? dot4.z : dot4.y, e)*(1. + .22*sqrt(f)*(1.-stay) - .40*f*(1.-stay))*s;
    if (p <= 0. && corner(a, A, dot4.w) > 0.) size = 0.;
    if (p >= 1. && (stay > .5 ? corner(a, A, dot4.w) : corner(b, B, reelR)) > 0.) size = 0.;
    if (size <= 0.) gl_Position = vec4(3.,3.,0.,1.);
    gl_PointSize = size*dpr;
    vec3 ca = texture(texA, uv.xy).rgb, cb = texture(texB, uv.zw).rgb;
    vec3 k = stay > .5 ? mix(ca, ca*.86 + vec3(.03,.06,.09), e) : mix(ca, cb, e);
    float loose = smoothstep(0., .2, f);           // only points in flight fade, landed ones stay whole
    float top = smoothstep(70., 128., S.y)*(1. - loose*smoothstep(floor0 - 70., floor0 + 6., S.y));         // thin out before they reach the menu
    col = vec4(k, (stay > .5 ? mix(1., .74, e) : 1.)*top*mix(1., off(S, no1)*off(S, no2), loose));
    edge = gl_PointSize;
    soft = stay > .5 ? e : min(1., f*1.6);
  }`;
  const FS = `#version 300 es
  precision mediump float;
  in vec4 col; in float soft, edge; out vec4 o;
  void main(){
    vec2 q = gl_PointCoord*2. - 1.;
    float a = soft < .02 ? 1. : 1. - smoothstep(max(.2, 1. - 2.4/edge), 1., mix(max(abs(q.x),abs(q.y))*.7, length(q), soft));
    if (a < .02) discard;
    o = vec4(col.rgb, 1.)*col.a*a;
  }`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };

  const still = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const local = location.protocol === 'file:' ? new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/stills-local.js'; s.onload = ok; s.onerror = no; document.head.append(s); }) : Promise.resolve();
  const light = (img, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, l = new Uint8Array(w * h); for (let i = 0; i < l.length; i++) l[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10; return (u, v) => l[Math.min(h - 1, v * h | 0) * w + Math.min(w - 1, u * w | 0)]; };

  // Who goes where: points on the speaker fly to the same spot in the reel, the rest go wherever the picture is as dark or as bright as they are.
  function deal(imgA, imgB) {
    const ca = Math.round(Math.sqrt(MOVE * 16 / 9)), ra = Math.floor(MOVE / ca), n = ca * ra, cb = Math.round(Math.sqrt(n * 9 / 16)), rb = Math.ceil(n / cb);
    const box = wide.getBoundingClientRect(), dw = box.width * Math.min(devicePixelRatio || 1, 2), dh = dw * box.height / box.width, sp = Math.max(3, Math.round(dw / Math.sqrt(STAY * 16 / 9))), cs = Math.floor(dw / sp), rs = Math.floor(dh / sp), k = cs * rs, uv = new Float32Array((n + k) * 4), rnd = new Float32Array((n + k) * 4);
    const la = light(imgA, 160, 90), lb = light(imgB, 90, 160), taken = new Uint8Array(cb * rb), left = [], bins = () => Array.from({ length: 256 }, () => []);
    let j = 0;
    for (let i = 0; i < k; i++, j++) { uv[j * 4] = (i % cs + .5) * sp / dw; uv[j * 4 + 1] = ((i / cs | 0) + .5) * sp / dh; rnd[j * 4 + 3] = 1; }
    const put = (i, t) => { const o = (k + i) * 4; uv[o + 2] = (t % cb + .5) / cb; uv[o + 3] = ((t / cb | 0) + .5) / rb; };
    for (let i = 0; i < n; i++) {
      const u = (i % ca + .5) / ca, v = ((i / ca | 0) + .5) / ra, o = (k + i) * 4, x = (u - CROP[0]) / CROP[1]; uv[o] = u; uv[o + 1] = v;
      if (x >= 0 && x < 1) { const t = Math.floor(v * rb) * cb + Math.floor(x * cb); if (!taken[t]) { taken[t] = 1; put(i, t); continue; } }
      left.push(i);
    }
    const src = bins(), dst = bins();
    left.forEach(i => src[la(uv[(k + i) * 4], uv[(k + i) * 4 + 1])].push(i));
    for (let t = 0; t < cb * rb; t++) if (!taken[t]) dst[lb((t % cb + .5) / cb, ((t / cb | 0) + .5) / rb)].push(t);
    const mix = b => { for (let i = b.length - 1; i > 0; i--) { const r = Math.random() * (i + 1) | 0;[b[i], b[r]] = [b[r], b[i]]; } return b; };
    const S = [].concat(...src.map(mix)), D = [].concat(...dst.map(mix));
    S.forEach((i, q) => put(i, D[Math.floor(q * D.length / S.length)]));
    for (let i = 0; i < n + k; i++) { rnd[i * 4] = Math.random(); rnd[i * 4 + 1] = Math.random(); rnd[i * 4 + 2] = Math.random(); }
    return { uv, rnd, n, k };
  }

  local.then(() => Promise.all([still(window.PBM_STILLS ? PBM_STILLS.raw : 'img/banner-raw.jpg'), still(window.PBM_STILLS ? PBM_STILLS.reel : 'img/banner-reel.jpg')])).then(([ia, ib]) => {
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    const U = {}; ['A', 'B', 'res', 'mouse', 'dot4', 'T', 'now', 'push', 'dpr', 'reelR', 'no1', 'no2', 'bend', 'floor0', 'texA', 'texB'].forEach(n => U[n] = gl.getUniformLocation(pr, n));
    const { uv, rnd, n, k } = deal(ia, ib);
    [uv, rnd].forEach((a, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0); });
    const tex = [ia, ib].map((img, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);[gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(w => gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE));[gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(w => gl.texParameteri(gl.TEXTURE_2D, w, gl.LINEAR)); return t; });
    gl.uniform1i(U.texA, 0); gl.uniform1i(U.texB, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // a playing video replaces its still, one upload per new frame
    let feeds = true; const last = [-1, -1];
    const feed = (v, i) => { if (!feeds || v.paused || v.readyState < 2 || v.currentTime === last[i]) return false; last[i] = v.currentTime; gl.activeTexture(gl.TEXTURE0 + i); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v); return true; } catch (e) { feeds = false; return false; } };

    let dpr = 1, W = 0, H = 0;
    const size = () => {
      const h = hero.getBoundingClientRect(), a = wide.getBoundingClientRect(), b = frame.getBoundingClientRect(); W = h.width; H = h.height + UP + DOWN; dpr = Math.min(devicePixelRatio || 1, 2);
      cv.style.height = H + 'px'; cv.style.top = -UP + 'px'; const w = Math.round(W * dpr), q = Math.round(H * dpr); if (cv.width !== w || cv.height !== q) { cv.width = w; cv.height = q; }
      gl.viewport(0, 0, w, q); gl.uniform2f(U.res, W, H); gl.uniform1f(U.dpr, dpr);
      gl.uniform4f(U.A, a.left - h.left, a.top - h.top + UP, a.width, a.height); gl.uniform4f(U.B, b.left - h.left, b.top - h.top + UP, b.width, b.height);
      const pa = Math.sqrt(a.width * a.height / n), pb = Math.sqrt(b.width * b.height / n), ps = Math.sqrt(a.width * a.height / k);
      gl.uniform4f(U.dot4, pa * 1.25, pb * 1.42, ps * .8, parseFloat(getComputedStyle(wide).borderTopLeftRadius) || 0); gl.uniform1f(U.reelR, parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 0);
      [[U.no1, stage.querySelector('.send')], [U.no2, document.getElementById('ask')]].forEach(([u, el]) => { const c = el.getBoundingClientRect(); gl.uniform4f(u, c.left - h.left, c.top - h.top + UP, c.width, c.height); });
      gl.uniform1f(U.bend, CSS.supports('corner-shape', 'squircle') ? 4 : 2); gl.uniform1f(U.floor0, H - DOWN);
      dirty = true;
    };

    let t = -1, state = 'wait', was = 0, dirty = true, seen = false, push = 0, want = 0, mx = -999, my = -999, tx = -999, ty = -999, moved = 0, landedAt = 0;
    // a second video on screen pulls the whole page down to 30 frames a second, so the samples below wait until the reel has landed
    const waiting = new Set(), others = [...document.querySelectorAll('.wall video')];
    others.forEach(v => v.addEventListener('play', () => { if (state === 'fly') { v.pause(); waiting.add(v); } }));
    const pauseOthers = () => others.forEach(v => { if (!v.paused) { v.pause(); waiting.add(v); } });
    const resume = () => { waiting.forEach(v => { const b = v.getBoundingClientRect(); if (b.top < innerHeight * .9 && b.bottom > 0 && !v.hasAttribute('data-hold')) v.play().catch(() => {}); }); waiting.clear(); };
    const start = () => { pauseOthers(); t = -HOLD; state = 'fly'; stage.classList.remove('landed', 'gone'); root.classList.add('flying'); };
    const draw = now => {
      requestAnimationFrame(draw);
      const dt = Math.min(.05, (now - was) / 1000 || 0); was = now;
      if (!seen) { if (state === 'fly') { state = 'done'; landedAt = now; stage.classList.add('gone', 'landed'); root.classList.remove('flying'); resume(); } return; }
      if (state === 'fly') {
        t += dt; if (t > 0) stage.classList.add('gone');
        if (t >= FLY) { state = 'done'; landedAt = now; stage.classList.add('landed'); root.classList.remove('flying'); resume(); }
        feed(cut, 1); feed(raw, 0); dirty = true;
      } else if (state === 'done' && (!phone || now - landedAt < 600)) dirty = feed(raw, 0) || dirty;
      want = now - moved < 90 ? 1 : 0; push += (want - push) * Math.min(1, dt * (want ? 9 : 2.6)); if (push < .002) push = 0;
      mx += (tx - mx) * Math.min(1, dt * 14); my += (ty - my) * Math.min(1, dt * 14);
      if (push) dirty = true;
      if (!dirty) return; dirty = false;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(U.T, state === 'wait' ? 0 : Math.min(1, Math.max(0, t / FLY))); gl.uniform1f(U.now, (now / 1000) % 1000); gl.uniform1f(U.push, push); gl.uniform2f(U.mouse, mx, my);
      gl.drawArrays(gl.POINTS, 0, state === 'done' && now - landedAt > 500 ? k : n + k);
      if (state === 'done' && now - landedAt <= 520) dirty = true;
    };
    hero.addEventListener('pointermove', e => { const h = hero.getBoundingClientRect(); tx = e.clientX - h.left; ty = e.clientY - h.top + UP; if (performance.now() - moved > 1200) { mx = tx; my = ty; } moved = performance.now(); }, { passive: true });
    new ResizeObserver(size).observe(hero); size(); document.fonts && document.fonts.ready.then(size);
    new IntersectionObserver(es => { const r = es[es.length - 1]; seen = r.isIntersecting; if (state === 'wait' && r.intersectionRatio >= .35) start(); dirty = true; }, { threshold: [0, .35] }).observe(stage);
    again.addEventListener('click', () => { if (!cut.muted) frame.querySelector('.snd').click(); start(); });
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); quit(); cv.remove(); });
    window.PBM_DOTS = { go: v => { t = v * FLY; state = 'fly'; }, get t() { return t / FLY; }, get state() { return state; }, count: n + k };
    root.classList.add('dotted');
    requestAnimationFrame(draw);
  }).catch(e => { console.warn('dots off:', e && e.message); quit(); cv.remove(); });
})();
