// Shared by every page: reels autoplay muted in view, tap for sound (one at a time); where autoplay is
// blocked a play badge shows and a tap starts the reel,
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
    if (r.v.paused) {   // blocked autoplay (Instagram's in-app browser, low power mode): a tap starts it with sound
      reels.forEach(o => { if (o !== r && !o.v.muted) { o.v.muted = true; label(o); o.f.classList.remove('loud'); } });
      r.v.muted = false; r.f.classList.add('loud'); r.v.preload = 'auto';
      r.v.play().catch(() => { r.v.muted = true; r.f.classList.remove('loud'); r.v.play().catch(()=>{}); label(r); });
      label(r); return;
    }
    const turnOn = r.v.muted;
    reels.forEach(o => { if (o !== r && !o.v.muted) { o.v.muted = true; label(o); o.f.classList.remove('loud'); } });
    r.v.muted = !turnOn;
    r.f.classList.toggle('loud', turnOn);
    if (turnOn) { r.v.preload = 'auto'; r.v.play().catch(()=>{}); }
    label(r);
  }
  // play badge: shows on any reel that is not playing, so a still frame never looks broken
  const st = document.createElement('style');
  st.textContent = '.pbm-play{position:absolute;inset:0;margin:auto;width:72px;height:72px;border-radius:50%;background:rgba(0,0,0,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;opacity:0;pointer-events:none;transition:opacity .25s;z-index:2}'
    + '.pbm-play svg{width:30px;height:30px;margin-left:4px;fill:#fff}'
    + '.is-paused>.pbm-play{opacity:1;transition-delay:.6s}';
  document.head.appendChild(st);
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L7.5 3.64A1 1 0 0 0 6 4.5z"/></svg>';
  reels.forEach(r => {
    const pb = document.createElement('span'); pb.className = 'pbm-play'; pb.innerHTML = PLAY; r.f.appendChild(pb);
    r.f.classList.add('is-paused');
    r.v.addEventListener('playing', () => r.f.classList.remove('is-paused'));
    r.v.addEventListener('pause', () => r.f.classList.add('is-paused'));
    r.v.addEventListener('ended', () => r.f.classList.add('is-paused'));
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
// "Send my video" / "Email me": a phone with no email app does nothing on tap, so show the address
document.querySelectorAll('a.cta[href^="mailto:"]').forEach(a => a.addEventListener('click', () => setTimeout(() => {
  if (document.hidden || (a.nextElementSibling && a.nextElementSibling.className === 'nomail')) return;
  const p = document.createElement('p'); p.className = 'nomail'; p.setAttribute('role', 'status');
  p.style.cssText = 'margin-top:14px;font-size:16px;line-height:1.45;user-select:text;-webkit-user-select:text';
  p.append('Email didn\u2019t open? Write to me at ', Object.assign(document.createElement('b'), { textContent: a.href.slice(7).split('?')[0] }));
  a.after(p);
}, 1200)));

// Cross-site download links open the video player. Fetch those files so they can be saved.
(function(){
  const links = document.querySelectorAll('a.dl[href]');
  if (!links.length || !window.fetch || !window.AbortController || !window.File || !URL.createObjectURL) return;
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const inApp = /Instagram|FBAN|FBAV|FB_IAB|Barcelona|TikTok|musical_ly|BytedanceWebview|Snapchat|LinkedInApp|Twitter|; wv\)/i.test(ua);
  const canShare = file => {
    try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [file] })); }
    catch { return false; }
  };
  const style = document.createElement('style');
  style.textContent = '.dl[aria-busy=true]{opacity:.7;font-variant-numeric:tabular-nums}'
    + '.dlnote{align-self:center;max-width:32ch;margin:14px auto 0;text-align:center;font-size:16px;line-height:1.45}'
    + '.dlnote:empty{margin:0}.dlnote a{color:inherit}';
  document.head.appendChild(style);

  async function fetchVideo(url, progress){
    const controller = new AbortController();
    let timer;
    const resetTimeout = () => {
      clearTimeout(timer);
      timer = setTimeout(() => controller.abort(), 20000);
    };
    resetTimeout();
    try {
      const response = await fetch(url, { signal: controller.signal });
      const type = response.headers.get('content-type')?.split(';')[0].trim();
      if (response.status !== 200 || (type && !/^(video\/mp4|application\/octet-stream)$/i.test(type))) {
        controller.abort();
        throw new Error('Video unavailable');
      }
      const total = Number(response.headers.get('content-length'));
      if (!response.body?.getReader) return await response.blob();

      const reader = response.body.getReader();
      const chunks = [];
      let received = 0;
      let percent = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        resetTimeout();
        chunks.push(value);
        received += value.byteLength;
        const next = total > 0 ? Math.min(99, Math.floor(received / total * 100)) : 0;
        if (next > percent) progress(percent = next);
      }
      return new Blob(chunks, { type: 'video/mp4' });
    } finally {
      clearTimeout(timer);
    }
  }

  links.forEach(link => {
    if (!ios && !inApp && link.origin === location.origin && link.hasAttribute('download')) return;
    const label = link.textContent;
    const name = link.getAttribute('download') || 'reel.mp4';
    const note = document.createElement('p');
    note.className = 'dlnote';
    note.setAttribute('role', 'status');
    link.after(note);
    let file, busy = false, shareBlocked = false;

    function openInBrowser(){
      link.textContent = label;
      note.textContent = 'Tap the app menu (⋯), choose Open in browser, then tap ' + label.trim() + '.';
    }

    function saveFile(){
      const url = URL.createObjectURL(file);
      const download = Object.assign(document.createElement('a'), { href: url, download: name, hidden: true });
      document.body.append(download);
      download.click();
      download.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      file = null;
      link.textContent = label;
      note.textContent = ios ? 'Check Downloads in the Files app.' : 'Check your Downloads folder.';
    }

    link.addEventListener('click', async event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (busy) return;
      if (inApp && (shareBlocked || !navigator.share || !navigator.canShare)) return openInBrowser();

      busy = true;
      const wasReady = !!file;
      try {
        if (!file) {
          link.setAttribute('aria-busy', 'true');
          link.textContent = 'Getting video ready';
          note.textContent = '';
          const blob = await fetchVideo(link.href, percent => {
            link.textContent = 'Getting video ready ' + percent + '%';
          });
          if (!blob.size) throw new Error('Empty video');
          file = new File([blob], name, { type: 'video/mp4' });
          link.removeAttribute('aria-busy');
        }

        const share = (ios || inApp) && !shareBlocked && canShare(file);
        if (inApp && !share) {
          file = null;
          shareBlocked = true;
          return openInBrowser();
        }

        const choose = ios ? 'Choose Save Video.' : 'Choose where to save the video.';
        if ((share || ios) && navigator.userActivation?.isActive === false) {
          link.textContent = share ? 'Save video' : 'Download video';
          note.textContent = share ? 'Tap again. ' + choose : 'Tap again to download.';
          return;
        }
        if (!share) return saveFile();

        link.textContent = 'Save video';
        note.textContent = choose;
        try {
          await navigator.share({ files: [file] });
          file = null;
          link.textContent = label;
          note.textContent = '';
        } catch (error) {
          if (error.name === 'AbortError') {
            note.textContent = 'Tap again to reopen the menu. ' + choose;
            if (inApp) note.append(' If it won’t open, use the app menu (⋯) to open this page in your browser.');
          } else if (error.name === 'NotAllowedError' && !wasReady) {
            note.textContent = 'Tap again. ' + choose;
          } else {
            shareBlocked = true;
            if (inApp) {
              file = null;
              openInBrowser();
            } else {
              link.textContent = 'Download video';
              note.textContent = 'Tap to save to the Files app.';
            }
          }
        }
      } catch {
        file = null;
        link.textContent = label;
        if (inApp) openInBrowser();
        else note.textContent = 'Download failed. Try again.';
      } finally {
        link.removeAttribute('aria-busy');
        busy = false;
      }
    });
  });
})();

// Cloudflare Web Analytics beacon for every reel page that loads reels.js (avoids duplicate load)
(function(){
  if (document.querySelector('script[src*="cloudflareinsights.com/beacon.min.js"]')) return;
  const s = document.createElement('script');
  s.type = 'module';
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  s.setAttribute('data-cf-beacon', '{"token": "0ca1bf934b574da8b30ba94840935f16"}');
  document.body.appendChild(s);
})();
