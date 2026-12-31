// The send box: sends the link straight to PBM's inbox, no email app needed. If the sender is down, people get the words to copy instead.
(() => {
  const TO = 'michaelpachecoediting@gmail.com', POST = window.PBM_POST || 'https://api.web3forms.com/submit', KEY = '00123920-f86d-4b69-9caa-f2452d28603f';   // Mike's Web3Forms key, made to be public: it only says which inbox gets the message
  const f = document.getElementById('send'), link = f.elements.Video, who = f.elements.Contact, btn = f.querySelector('.cta'), out = document.getElementById('after');
  const el = (n, p, ...kids) => { const e = Object.assign(document.createElement(n), p); e.append(...kids); return e; };
  const copy = async (b, text) => {
    const was = b.dataset.was = b.dataset.was || b.textContent; let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; }
    catch (e) { const t = el('textarea', { value: text }); t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch (x) {} t.remove(); }
    if (!ok) {                                 // the phone said no: show the words so they can be copied by hand
      let h = out.querySelector('.byhand'); if (!h) { h = el('textarea', { className: 'byhand', readOnly: true }); h.setAttribute('aria-label', 'Press and hold to copy'); out.append(h); }
      h.value = text; h.focus(); h.select(); return;
    }
    b.textContent = 'Copied'; clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = was; }, 1800);
  };
  document.querySelectorAll('[data-copy]').forEach(b => { b.onclick = () => copy(b, TO); });
  const wrong = (i, say) => { const e = document.getElementById(i.id + '-err'); e.textContent = say; if (say) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); return !say; };
  [link, who].forEach(i => i.addEventListener('input', () => wrong(i, '')));
  let busy = false, lastInput = '', requestId = '';
  function videoURL(input) {
    if (!input || /\s/.test(input)) return '';
    try {
      const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(input) ? input : 'https://' + input);
      if (!/^https?:$/.test(u.protocol) || !/\.[a-z]{2,}$/i.test(u.hostname) ||
          u.username || u.password || (u.pathname === '/' && !u.search)) return '';
      return u.href;
    } catch { return ''; }
  }
  // Pass only PBM's campaign labels. Never copy a full URL, referrer or arbitrary query data.
  function campaignFields() {
    const params = new URLSearchParams(window.location.search);
    const source = params.get('utm_source');
    const medium = params.get('utm_medium');
    const campaign = params.get('utm_campaign');
    if (!source && !medium && !campaign && document.referrer) {
      // Only a recognized network name leaves the browser. No cookies or persistent IDs.
      try {
        const host = new URL(document.referrer).hostname;
        const networks = {'instagram.com':'instagram','facebook.com':'facebook','t.co':'x','x.com':'x','twitter.com':'x','reddit.com':'reddit','threads.net':'threads','threads.com':'threads','youtube.com':'youtube','linkedin.com':'linkedin','tiktok.com':'tiktok'};
        const domain = Object.keys(networks).find(d => host === d || host.endsWith('.' + d));
        if (domain) return { 'PBM campaign': networks[domain] + '/referral/unknown' };
      } catch { /* Unknown referrer. Keep the form usable. */ }
      return {};
    }
    if (!['instagram','x','email','reddit','threads','tiktok','youtube','linkedin','facebook','referral'].includes(source) ||
        !['bio','dm','story','social','outreach','signature','referral'].includes(medium) ||
        !['first_reel','samples','portfolio','pricing'].includes(campaign)) return {};
    return { 'PBM campaign': [source, medium, campaign].join('/') };
  }
  const emailOK = w => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(w);
  const handleOK = w => /^@[a-z0-9_](?:[a-z0-9_.]{0,28}[a-z0-9_])?$/i.test(w);
  f.addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return; out.replaceChildren();
    const v = videoURL(link.value.trim()), w = who.value.trim();
    const a = wrong(link, v ? '' : 'Paste a public link to your video.'), b = wrong(who, emailOK(w) || handleOK(w) ? '' : 'Enter your email or Instagram @handle.');
    if (!a || !b) { (a ? who : link).focus(); return; }
    if (f.elements._honey.value) return;       // only a robot fills the hidden box
    const currentInput = JSON.stringify([v, w.toLowerCase()]);
    if (currentInput !== lastInput) {
      lastInput = currentInput;
      requestId = crypto.randomUUID();
    }
    busy = true; btn.setAttribute('aria-disabled', 'true'); btn.textContent = 'Sending…';
    let ok = false; const stop = new AbortController(), late = setTimeout(() => stop.abort(), 20000);
    try {
      const r = await fetch(POST, { method: 'POST', signal: stop.signal, headers: { Accept: 'application/json' },   // a plain form post: one trip, no permission check first
        body: new URLSearchParams({ access_key: KEY, subject: 'Free reel request ' + requestId, from_name: 'pbmedit.com', Video: v, 'Send it to': w, 'Request ID': requestId, ...campaignFields(), ...(emailOK(w) ? { email: w } : {}) }) });
      const j = await r.json(); ok = r.ok && String(j.success) === 'true';
    } catch (x) {}
    clearTimeout(late); busy = false; btn.removeAttribute('aria-disabled'); btn.textContent = 'Send it';
    if (ok) {
      const done = el('div', { className: 'done', tabIndex: -1 }, el('h3', { textContent: 'Got it.' }), el('p', { textContent: 'We’ll check the footage and reply to ' + w + ' with the next step.' }));
      done.setAttribute('role', 'status'); f.replaceWith(done); done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center' }); return;
    }
    const text = 'Hi Mike, here’s my video: ' + v + '\nSend it to: ' + w + '\nRequest ID: ' + requestId;
    const b1 = el('button', { type: 'button', textContent: 'Copy my message' }), b2 = el('button', { type: 'button', textContent: 'Copy our email' });
    b1.onclick = () => copy(b1, text); b2.onclick = () => copy(b2, TO);
    out.append(el('p', {}, el('b', { textContent: 'That didn’t send.' }), ' Try again, or send it yourself:'), el('div', { className: 'ways' }, b1, b2,
      el('a', { href: 'https://mail.google.com/mail/?view=cm&to=' + TO + '&su=' + encodeURIComponent('Free reel') + '&body=' + encodeURIComponent(text), target: '_blank', rel: 'noopener', textContent: 'Open Gmail' })));
  });
  // on a computer, any Send button also puts the cursor in the box
  if (matchMedia('(hover:hover) and (min-width:900px)').matches) document.querySelectorAll('a.cta[href="#free"]').forEach(a => a.addEventListener('click', () => setTimeout(() => link.focus({ preventScroll: true }), 80)));
})();
