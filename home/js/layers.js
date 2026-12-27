(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = document.documentElement.classList.contains('still');
  const show = $('#show'), stage = $('#stage'), scene = $('#scene'), mark = $('#mark'), notes = $('#notes');
  const cut = $('#cut'), raw = $('#raw'), pic = $('#pic'), ctx = pic.getContext('2d');
  const sub = $('#sub'), roll = $('#roll'), cutsHead = $('#cutsHead'), crop = $('#crop'), lead = $('#lead');
  const L = {}; $$('.ly', scene).forEach(e => L[e.dataset.k || 'fin'] = e);
  const flat = $('#flat'), flatc = $('#flatc'), fctx = flatc.getContext('2d'), flatCrop = $('.crop', flat);
  const rows = $$('.row', notes), ticks = $$('.ticks i', notes);
  const DUR = 14.2917;
  const phone = matchMedia('(max-width:899px)');   /* phones and small tablets: one upright reel, nothing pinned, one video */

  /* ---- sound: one loud at a time ---- */
  const vids = $$('.frame video');
  function loud(v) {
    vids.forEach(o => { const on = o === v; o.muted = !on; o.closest('.frame').classList.toggle('loud', on); o.closest('.frame').querySelector('.snd').setAttribute('aria-label', (on ? 'Turn sound off: ' : 'Turn sound on: ') + o.closest('.frame').dataset.reel); });
    $('.shelf').classList.toggle('hush', !!v && !!v.closest('.shelf'));
  }
  loud(null);
  vids.forEach(v => { if (!v.getAttribute('aria-label')) v.setAttribute('aria-label', 'Sample edit: ' + v.closest('.frame').dataset.reel); });

  /* a pause button on every reel; a reel someone paused stays paused */
  const go = v => { if (!v.held && !(still && !v.asked)) v.play().catch(() => {}); };
  vids.forEach(v => {
    const fr = v.closest('.frame'), b = document.createElement('button'); b.type = 'button'; b.className = 'ps';
    const paint = () => { fr.classList.toggle('held', v.paused); b.setAttribute('aria-label', (v.paused ? 'Play: ' : 'Pause: ') + fr.dataset.reel); };
    b.addEventListener('click', () => { if (v.paused) { v.held = false; v.asked = true; go(v); } else { v.held = true; v.pause(); } });
    const dim = () => { if (!v.muted && v.closest('.shelf')) $('.shelf').classList.toggle('hush', !v.paused); };   /* the others light up again while the loud one is paused */
    v.addEventListener('play', paint); v.addEventListener('pause', paint); v.addEventListener('play', dim); v.addEventListener('pause', dim); paint(); fr.insertBefore(b, $('.snd', fr));
  });

  /* ---- the reel's own data: captions as cut, the crop of every shot ---- */
  const SAYS = [[0, 'Standalone tub,', 'his and her sinks.'], [3.402, 'This is', 'Christopher Homes'], [5.295, 'Here is your kitchen,', 'packed with built-ins.'], [9.753, 'Love the', 'light fixture here.'], [11.437, 'Standalone tub,', 'his and her sinks.']];
  const KIT = [.72599, .65682, .60164, .56043, .5332, .51996, .52069, .53348];
  const ease = (a, b, x) => a + (b - a) * (.5 - .5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x))));
  const cropAt = t => {                       // x, y, width, height inside the 960 x 540 wide shot
    let c = .45, lb = false;
    if (t >= 11.4167) { const s = t - 11.4167; c = s < .4 ? .2 : ease(.2, .66, (s - .4) / 2.3); lb = true; }
    else if (t >= 8.3333) { const s = t - 8.3333; c = s < .9 ? ease(.67, .665, s / .9) : ease(.665, .53, (s - .9) / 2.183); lb = true; }
    else if (t >= 5.125) { const s = Math.min(6.99, (t - 5.125) * 24 / 11), i = s | 0; c = KIT[i] + (KIT[i + 1] - KIT[i]) * (s - i); lb = true; }
    else if (t >= 3.2917) c = .41;
    const w = lb ? 284 : 303.75, h = lb ? 505 : 540;
    return [Math.min(960 - w, Math.max(0, c * 960 - w / 2)), lb ? 17.5 : 0, w, h];
  };
  const wideStill = new Image(); wideStill.src = raw.poster;
  let said = -1, lastSeek = -9999;
  function clock() {
    const t = cut.currentTime % DUR;
    let i = 0; while (i < SAYS.length - 1 && SAYS[i + 1][0] <= t) i++;
    if (i !== said) { said = i; sub.firstElementChild.textContent = SAYS[i][1]; sub.lastElementChild.textContent = SAYS[i][2]; }
    roll.style.transform = 'translate3d(' + (-t / DUR * 50) + '%,0,0)';
    cutsHead.style.left = (t / DUR * 100) + '%';
    const c = cropAt(raw.readyState >= 2 ? raw.currentTime % DUR : .9);   /* the box always matches the wide picture under it */
    crop.style.cssText = flatCrop.style.cssText = 'left:' + c[0] / 9.6 + '%;top:' + c[1] / 5.4 + '%;width:' + c[2] / 9.6 + '%;height:' + c[3] / 5.4 + '%';
    const live = raw.readyState >= 2, im = live ? raw : wideStill;
    if (live) {
      let d = raw.currentTime - t; if (Math.abs(d) > 7) d -= Math.sign(d) * DUR;
      if (Math.abs(d) > .14 && !raw.seeking && performance.now() - lastSeek > 1500) { lastSeek = performance.now(); raw.currentTime = Math.min(t + .03, DUR - .05); }
    } else if (!wideStill.complete || !wideStill.naturalWidth) return;
    const r = cropAt(live ? raw.currentTime % DUR : .9);
    ctx.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, pic.width, pic.height);
    if (flatOn) fctx.drawImage(im, 0, 0, 960, 540);
  }
  let flatOn = false;

  if (still) {
    /* reduced motion: the finished reel stands still until it is tapped */
    cut.removeAttribute('autoplay'); cut.pause();
    scene.classList.add('layers-off');
    if (!phone.matches) stage.style.setProperty('--w', 'min(62vw,300px)');
  }

  /* ---- poses ---- */
  const cl = x => Math.min(1, Math.max(0, x)), mix = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const band = (a, b, x, r = .025) => ss(a - r, a + r, x) * (1 - ss(b - r, b + r, x));
  const STEPS = [['wide', .11, .37], ['hook', .37, .50], ['cap', .50, .62], ['sound', .62, .74], ['pace', .74, .86], ['fin', .94, 1.1]];
  const Z = { hook: 1.5, cap: .5, sound: -.5, pace: -1.5, wide: -3.1 };
  let M = null, P = -1, layersOn = null, activeK = '';
  function measure() {
    const sw = stage.clientWidth, sh = stage.clientHeight, desk = matchMedia('(min-width:900px)').matches;
    let w, hero, open, done, d;
    if (desk) {
      w = Math.round(Math.min(sh * .74 * 9 / 16, sw * .265));
      /* the reel's near edge lands on the page's right margin, in line with the nav */
      const pad = $('h1').getBoundingClientRect().left - stage.getBoundingClientRect().left, ox = sw * .6, z = w * .171;
      hero = { x: ox + (sw - pad - ox) * (1900 - z) / 1900 - w * .495, y: sh * .5 + 14, ry: -20, rx: -5, s: 1 };
      open = { x: sw * .655, y: sh * .52, ry: -43, rx: -9, s: .8 };
      done = { x: sw * .7, y: sh * .5 + 14, ry: -12, rx: -4, s: .96 };
      d = w * .44;
    } else {
      w = Math.round(Math.min(sw * .6, sh * .54 * 9 / 16));
      const h = w * 16 / 9;
      hero = { x: sw * .5, y: 14 + h / 2, ry: -17, rx: -4, s: 1 };
      open = { x: sw * .47, y: (sh - 252 + 110) / 2 + 6, ry: -40, rx: -8, s: Math.min(.74, (sh - 252 - 150) / h) };
      done = { x: sw * .5, y: Math.max(sh * .33, h * .43 + 118), ry: -12, rx: -4, s: .86 };
      d = w * .4;
    }
    stage.style.setProperty('--w', w + 'px');
    /* the raw clip, flat and wide: "you send this" */
    const pw = desk ? Math.min(sw * .5, 860) : sw - 40, fx = desk ? sw - pw - Math.max(24, sw * .044) : 20, fy = desk ? sh * .5 - pw * 9 / 32 : (sh - 252 + 110) / 2 - pw * 9 / 32;
    flat.style.cssText = 'left:' + fx + 'px;top:' + fy + 'px;width:' + pw + 'px;height:' + pw * 9 / 16 + 'px;opacity:0';
    const top = mark.getBoundingClientRect().top + scrollY;
    M = { w, hero, open, done, d, desk, start: top, len: Math.max(1, show.getBoundingClientRect().bottom + scrollY - innerHeight - top) };
  }
  function draw() {
    if (!M) measure();
    let p = cl((scrollY - M.start) / M.len);
    if (M.desk) { const k = Math.min(.6, innerHeight * .62 / M.len); p = p < k ? p / k * .07 : .07 + (p - k) / (1 - k) * .93; }   /* computer: wait until the list is on screen */
    if (p === P) return; P = p;
    const a = ss(.02, .22, p), b = ss(.87, .97, p), e = ss(.335, .43, p) * (1 - ss(.86, .94, p)), fw = ss(.07, .1, p) * (1 - ss(.335, .372, p)), K = 1 - fw;
    const H = M.hero, O = M.open, D = M.done, f = k => mix(mix(H[k], O[k], a), D[k], b);
    scene.style.transform = 'translate3d(' + (f('x') - M.w / 2) + 'px,' + (f('y') - M.w * 8 / 9) + 'px,0) rotateX(' + f('rx') + 'deg) rotateY(' + f('ry') + 'deg) scale(' + f('s') + ')';
    scene.style.setProperty('--e', e.toFixed(3));
    const T = .68 * ss(.04, .6, e);
    const on = p > .02;
    if (on !== layersOn) { layersOn = on; if (on) wake(); else raw.pause(); }
    scene.classList.toggle('layers-off', e < .001);
    flatOn = fw > .001; flat.style.opacity = fw.toFixed(3); flat.style.transform = 'scale(' + (.94 + .06 * fw).toFixed(4) + ')';
    L.fin.style.setProperty('--o', (1 - ss(.004, .03, e)) * K);
    const away = e > .02 || fw > .4; L.fin.style.pointerEvents = away ? 'none' : ''; if (L.fin.inert !== away) L.fin.inert = away;
    const any = band(.37, .86, p, .02);
    let now = '';
    for (const [k, s0, s1] of STEPS) {
      const own = k === 'wide' ? 0 : band(s0, s1, p, .018);
      if (p >= s0 && p < s1) now = k;
      const el = L[k]; if (k === 'fin') continue;
      const lift = own * M.w * (k === 'wide' ? 0 : .075);
      el.style.transform = 'translate3d(0,' + (-lift) + 'px,' + (Z[k] * M.d * e) + 'px)';
      const g = any * (1 - own);
      if (k === 'wide') el.style.setProperty('--o', ss(.05, .5, e) * (1 - g * .2) * K);
      else if (k === 'pace') el.style.setProperty('--o', K);
      else { el.style.setProperty('--o', ss(0, .03, e) * K); el.style.setProperty('--tint', (T * (1 - g * .9)).toFixed(3)); el.style.setProperty('--c', (ss(0, .03, e) * (1 - g * .62)).toFixed(3)); }
    }
    if (now !== activeK) {
      if (now === 'fin' && activeK && cut.muted && !cut.held) cut.currentTime = 3.45;   /* the payoff opens on a shot with its title and caption up */
      activeK = now;
      rows.forEach(r => r.classList.toggle('on', r.dataset.k === now));
      for (const k in L) L[k].classList.toggle('on', k === now && k !== 'fin');
      const i = STEPS.findIndex(s => s[0] === now);
      ticks.forEach((t, j) => t.classList.toggle('on', j === i));
    }
    notes.classList.toggle('lit', p > .1);
    line(now);
  }
  function line(k) {
    if (!M.desk || !k || k === 'fin') { lead.style.opacity = 0; return; }
    const row = rows.find(r => r.dataset.k === k), el = $('.face', L[k]);
    const sr = stage.getBoundingClientRect(), rr = (row.querySelector('dt') || row).getBoundingClientRect(), fr = el.getBoundingClientRect();
    const tx = (row.querySelector('dt') || row.querySelector('p') || row), rg = document.createRange(); rg.selectNodeContents(tx); const tr = rg.getBoundingClientRect();
    const x1 = tr.right - sr.left + 14, y1 = tr.top + tr.height / 2 - sr.top;
    let x2 = fr.left - sr.left - 10, y2 = Math.min(Math.max(y1, fr.top - sr.top + 16), fr.bottom - sr.top - 16), dPath;
    if (k === 'wide') { const pr = flat.getBoundingClientRect(); x2 = pr.left - sr.left; dPath = 'M' + x1 + ' ' + y1 + 'H' + x2; y2 = y1; }
    else dPath = 'M' + x1 + ' ' + y1 + 'H' + Math.max(x1 + 12, x2 - Math.abs(y2 - y1) - 6) + 'L' + x2 + ' ' + y2;
    if (x2 < x1 + 20) { lead.style.opacity = 0; return; }
    lead.firstElementChild.setAttribute('d', dPath);
    lead.lastElementChild.setAttribute('x', x2 - 3.5); lead.lastElementChild.setAttribute('y', y2 - 3.5);
    lead.style.opacity = 1;
  }
  function wake() {
    if (raw.preload === 'none') { raw.preload = 'auto'; raw.load(); }
    if (showIn && !cut.held) raw.play().catch(() => {});
  }

  /* ---- running ---- */
  let showIn = true, tick = 0, upBar = null;
  function loop() {
    tick = 0;
    if (!showIn) return;
    if (phone.matches) return;
    if (!still) draw();
    if (layersOn) clock();
    tick = requestAnimationFrame(loop);
  }
  const kick = () => { if (!tick && showIn && !phone.matches) tick = requestAnimationFrame(loop); };
  if (!still) {
    addEventListener('resize', () => { M = null; P = -1; kick(); });
    addEventListener('load', () => { M = null; P = -1; kick(); });
    document.fonts && document.fonts.ready.then(() => { M = null; P = -1; kick(); });
    if (!phone.matches) { measure(); draw(); }
    phone.addEventListener('change', () => {       /* a tablet was turned: start clean */
      raw.pause(); [stage, scene, flat, ...Object.values(L)].forEach(e => e.removeAttribute('style')); L.fin.inert = false; layersOn = null; activeK = ''; M = null; P = -1; kick();
    });
  }
  new IntersectionObserver(es => {
    showIn = es[0].isIntersecting;
    scene.style.willChange = showIn && !still && !phone.matches ? 'transform' : '';
    if (showIn) { go(cut); if (layersOn && !cut.held) raw.play().catch(() => {}); kick(); }
    else { cut.pause(); raw.pause(); if (!cut.muted) loud(null); }
    if (typeof upBar === 'function') upBar();
  }, { rootMargin: '-40px 0px' }).observe(show);

  cut.addEventListener('pause', () => raw.pause());
  cut.addEventListener('play', () => { if (layersOn && showIn) raw.play().catch(() => {}); });
  $('#again').addEventListener('click', () => { cut.held = false; cut.asked = true; cut.currentTime = 0; go(cut); });

  /* computer: click a line to jump to it */
  rows.forEach(r => { const b = $('dt button', r), s = STEPS.find(s => s[0] === r.dataset.k); if (b) b.addEventListener('click', () => {
    if (!M) measure(); const k = Math.min(.6, innerHeight * .62 / M.len), p = (s[1] + s[2]) / 2;
    if (!still) scrollTo({ top: M.start + (k + (p - .07) / .93 * (1 - k)) * M.len, behavior: 'smooth' });
  }); });

  /* ---- phone: tap Hook, Captions, Sound or Pace and the reel shows you ---- */
  const tabs = $$('#how button'), says = $('#says'), fr = $('#fin .frame'), beats = $$('#beats b');
  const TELL = { hook: 'A title that says why to watch.', cap: 'Big words, readable on mute.', sound: 'Hum out, voices up.', pace: '12 minutes cut to 45 seconds.' };
  const WHEN = { hook: [[0, 2.3]], cap: [[5.4, 8.2], [9.9, 14.2]] }, CUTS = [0, 3.2917, 5.125, 8.3333, 11.4167, DUR];
  let shown = '';
  const paintTab = () => {
    if (!shown) return; const t = cut.currentTime % DUR;
    if (WHEN[shown]) fr.classList.toggle('lit', WHEN[shown].some(w => t >= w[0] && t <= w[1]));
    if (shown === 'pace') beats.forEach((b, i) => { b.style.transform = 'scaleX(' + cl((t - CUTS[i]) / (CUTS[i + 1] - CUTS[i])).toFixed(3) + ')'; });
  };
  cut.addEventListener('timeupdate', paintTab); cut.addEventListener('seeked', paintTab);
  tabs.forEach(b => b.addEventListener('click', () => {
    const k = shown === b.dataset.k ? '' : b.dataset.k; shown = k;         /* tap it again to clear it */
    tabs.forEach(t => t.setAttribute('aria-pressed', t.dataset.k === k)); says.textContent = TELL[k] || 'Tap one to see what we add.';
    fr.classList.remove('lit'); fr.dataset.show = k; if (!k) return;
    cut.held = false; cut.asked = true; if (WHEN[k]) cut.currentTime = WHEN[k][0][0] + .05; go(cut);
    if (k === 'sound') loud(cut);
    paintTab();
  }));

  /* ---- sample reels ---- */
  const wall = $('#wall'), reels = $$('.reel', wall), chips = $$('.chips button');
  let cur = 0, wallIn = false;
  const swipe = matchMedia('(max-width:899px)');
  function pick(i, move) {
    cur = i;
    reels.forEach((r, j) => {
      const v = $('video', r), on = j === i;
      r.classList.toggle('on', on);
      chips[j].setAttribute('aria-current', on);
      if (!swipe.matches) return;            /* computer: every reel in view plays, like version A */
      if (on && wallIn) go(v);
      else { v.pause(); if (!v.muted) loud(null); }
    });
    const row = chips[i].parentNode; if (row.scrollWidth > row.clientWidth + 4) row.scrollTo({ left: chips[i].offsetLeft - (row.clientWidth - chips[i].offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
    if (move && wall.scrollWidth > wall.clientWidth + 4) {
      const r = reels[i];
      wall.scrollTo({ left: r.offsetLeft - (wall.clientWidth - r.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
    }
  }
  chips.forEach((c, i) => c.addEventListener('click', () => { pick(i, true); if (!swipe.matches) $('.frame', reels[i]).scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); }));
  reels.forEach((r, i) => $('.pick', r).addEventListener('click', () => pick(i, true)));
  vids.forEach(v => {
    const fr = v.closest('.frame'), r = fr.closest('.reel');
    const tap = () => {
      if (v.paused && !v.muted) { v.held = false; v.asked = true; go(v); return; }   /* paused with sound on: a tap carries on */
      if (r && reels.includes(r) && reels.indexOf(r) !== cur) pick(reels.indexOf(r), true);
      const on = v.muted;
      if (on) { v.currentTime = 0; v.held = false; v.asked = true; }   /* sound starts the reel from the top */
      loud(on ? v : null);
      if (on) go(v);
    };
    v.addEventListener('click', tap);
    $('.snd', fr).addEventListener('click', tap);
  });
  new IntersectionObserver(es => {
    wallIn = es[0].isIntersecting;
    if (!swipe.matches) return;
    const v = $('video', reels[cur]);
    if (wallIn) go(v); else { v.pause(); if (!v.muted) loud(null); }
  }, { rootMargin: '-10% 0px' }).observe(wall);
  /* computer: a reel plays while at least half of it is on screen, so never more than a row or so at once */
  const seen = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target; if (swipe.matches && reels.includes(v.closest('.reel'))) return;
    if (e.intersectionRatio >= .5) go(v);
    else if (e.intersectionRatio < .3) { v.pause(); if (!v.muted) loud(null); }
  }), { threshold: [0, .3, .5] });
  vids.forEach(v => { if (v !== cut) seen.observe(v); });
  /* on a phone the row is swiped: the reel in the middle is the one that plays */
  let st = 0;
  wall.addEventListener('scroll', () => {
    clearTimeout(st);
    st = setTimeout(() => {
      if (wall.scrollWidth <= wall.clientWidth + 4) return;
      const mid = wall.scrollLeft + wall.clientWidth / 2;
      let best = 0, bd = 1e9;
      reels.forEach((r, i) => { const d = Math.abs(r.offsetLeft + r.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
      if (best !== cur) pick(best, false);
    }, 90);
  }, { passive: true });

  /* ---- phone button ---- */
  const bar = $('#bar'); let askIn = true, endIn = false, shelfIn = false;
  let back = false, lastY = scrollY;
  const setBar = () => { const up = !askIn && !endIn && !(swipe.matches && (showIn || !back)) && !(shelfIn && !swipe.matches); bar.classList.toggle('up', up); bar.inert = !up; };
  upBar = setBar;
  /* phone: the button stays out of the way while you read down, and comes when you scroll back up */
  addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - lastY) < 8) return; const b = y < lastY; lastY = y; if (b !== back) { back = b; setBar(); } }, { passive: true });

  /* phone: each quick answer opens when you tap its question */
  const qa = $('.quick dl');
  qa.classList.add('fold');
  $$('div', qa).forEach((d, i) => {
    const dt = $('dt', d), dd = $('dd', d), b = document.createElement('button'); dd.id = 'qa' + i;
    b.type = 'button'; b.textContent = dt.textContent; b.setAttribute('aria-controls', dd.id); dt.replaceChildren(b);
    const set = on => { d.classList.toggle('open', on); if (swipe.matches) b.setAttribute('aria-expanded', on); else b.removeAttribute('aria-expanded'); };
    b.addEventListener('click', () => { if (swipe.matches) set(!d.classList.contains('open')); });
    swipe.addEventListener('change', () => set(false)); set(false);
  });
  new IntersectionObserver(es => { askIn = es[0].isIntersecting; setBar(); }).observe($('#ask'));
  new IntersectionObserver(es => { shelfIn = es[0].isIntersecting; setBar(); }, { rootMargin: '0px 0px -75% 0px' }).observe($('#samples'));   /* computer: never cover the reels */
  new IntersectionObserver(es => { endIn = es[0].isIntersecting; setBar(); }).observe($('#free'));
})();
