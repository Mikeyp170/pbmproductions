// Shared by the three mockups: reels autoplay muted in view, tap for sound (one at a time),
// progress bar, and an optional per-frame hook (used by the glow mockup and the timeline).
(function(){
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ON  = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>';
  const OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/></svg>';
  const reels = [...document.querySelectorAll('[data-reel]')].map(f => ({
    f, v: f.querySelector('video'), b: f.querySelector('.snd'), bar: f.querySelector('.track i'),
    name: f.getAttribute('data-reel')
  }));
  function label(r){
    if (!r.b) return;
    const m = r.v.muted;
    r.b.innerHTML = (m ? OFF : ON) + '<span>' + (m ? 'Sound off' : 'Sound on') + '</span>';
    r.b.setAttribute('aria-pressed', String(!m));
    r.b.setAttribute('aria-label', (m ? 'Turn sound on, ' : 'Turn sound off, ') + r.name);
  }
  function toggle(r){
    const turnOn = r.v.muted;
    reels.forEach(o => { if (o !== r && !o.v.muted) { o.v.muted = true; label(o); o.f.classList.remove('loud'); } });
    r.v.muted = !turnOn;
    r.f.classList.toggle('loud', turnOn);
    if (turnOn) { r.v.preload = 'auto'; r.v.play().catch(()=>{}); }
    label(r);
  }
  reels.forEach(r => {
    label(r);
    if (r.b) r.b.addEventListener('click', e => { e.stopPropagation(); toggle(r); });
    r.f.addEventListener('click', () => toggle(r));
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target;
      if (e.isIntersecting && !reduce) { v.preload = 'auto'; v.play().catch(()=>{}); }
      else if (!e.isIntersecting) v.pause();
    }), { threshold: .3 });
    reels.forEach(r => io.observe(r.v));
  }
  const hooks = [];
  window.PBM = { reels, reduce, onFrame: fn => hooks.push(fn) };
  (function tick(){
    reels.forEach(r => { if (r.bar && r.v.duration) r.bar.style.transform = 'scaleX(' + (r.v.currentTime / r.v.duration) + ')'; });
    hooks.forEach(fn => fn());
    requestAnimationFrame(tick);
  })();
  // load sequence trigger
  const root = document.documentElement;
  const go = () => requestAnimationFrame(() => root.classList.add('ready'));
  if (reduce) root.classList.add('ready');
  else if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2000))]).then(go);
  else go();
  setTimeout(() => root.classList.add('ready'), 3000);   // never stay hidden
  // reveal-on-scroll for [data-rv]
  const rvs = document.querySelectorAll('[data-rv]');
  if (reduce || !('IntersectionObserver' in window)) rvs.forEach(s => s.classList.add('in'));
  else {
    const ro = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('in'); ro.unobserve(e.target); } }), { threshold: .15 });
    rvs.forEach(s => ro.observe(s));
  }
})();
