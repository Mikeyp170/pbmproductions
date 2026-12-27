// The send box: it writes the email for people, and always gives them another way if no email app opens.
(() => {
  const TO = 'michaelpachecoediting@gmail.com', f = document.getElementById('send'), link = f.elements.Video, biz = f.elements.Business, out = document.getElementById('after'), err = document.getElementById('verr');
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
  f.addEventListener('submit', e => {
    e.preventDefault(); const v = link.value.trim(); out.replaceChildren(); err.replaceChildren();
    if (!v) {
      link.setAttribute('aria-invalid', 'true'); link.focus();
      err.append('Paste a link here first. No link? ', el('a', { href: 'mailto:' + TO + '?subject=Free%20reel', textContent: 'Email us the clip' }), '.'); return;
    }
    link.removeAttribute('aria-invalid');
    const text = 'Hi Mike, here\u2019s my video: ' + v + (biz.value.trim() ? '\nMy business: ' + biz.value.trim() : '');
    const q = 'subject=' + encodeURIComponent('Free reel') + '&body=' + encodeURIComponent(text);
    const b1 = el('button', { type: 'button', textContent: 'Copy the message' }), b2 = el('button', { type: 'button', textContent: 'Copy the address' });
    b1.onclick = () => copy(b1, text); b2.onclick = () => copy(b2, TO);
    out.append(el('p', {}, el('b', { textContent: 'One more step: press send in your email.' })), el('p', { textContent: 'No email opened? Copy both of these into any email, or use Gmail.' }),
      el('div', { className: 'ways' }, b1, b2, el('a', { href: 'https://mail.google.com/mail/?view=cm&to=' + TO + '&su=' + encodeURIComponent('Free reel') + '&body=' + encodeURIComponent(text), target: '_blank', rel: 'noopener', textContent: 'Open Gmail' })));
    location.href = 'mailto:' + TO + '?' + q;
  });
  link.addEventListener('input', () => { link.removeAttribute('aria-invalid'); err.replaceChildren(); });
  // on a computer, any Send button also puts the cursor in the box
  if (matchMedia('(hover:hover) and (min-width:900px)').matches) document.querySelectorAll('a.cta[href="#free"]').forEach(a => a.addEventListener('click', () => setTimeout(() => link.focus({ preventScroll: true }), 80)));
})();
