// Home page: pick a reel, keep the raw shot in step with its reel, phone button bar. Runs before reels.js.
(() => {
  const wall = document.querySelector('.wall'), reels = [...wall.querySelectorAll('.reel')], chips = [...document.querySelectorAll('.chips button')];
  const wide = matchMedia('(min-width:760px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const vid = r => r.querySelector('video');
  const pick = r => {
    if (r.classList.contains('on')) return;
    reels.forEach(o => o.classList.toggle('on', o === r)); hold();
    if (!calm.matches) vid(r).play().catch(() => {});
  };
  // wide screens: a closed slice opens on click, only the open one plays
  wall.addEventListener('click', e => {
    const r = e.target.closest('.reel'); if (!r) return;
    if (wide.matches && !r.classList.contains('on')) { e.stopPropagation(); pick(r); }
    else if (e.target.closest('.pick')) r.querySelector('.frame').click();
  }, true);
  // closed slices keep their still and download nothing (reels.js skips a video marked data-hold)
  const hold = () => reels.forEach(r => { const shut = wide.matches && !r.classList.contains('on'); vid(r).toggleAttribute('data-hold', shut); if (shut) vid(r).pause(); });
  hold(); wide.addEventListener('change', hold);
  // phones: chips jump to a reel, and follow the swipe
  const left = r => r.offsetLeft - reels[0].offsetLeft;
  chips.forEach((c, i) => c.addEventListener('click', () => wall.scrollTo({ left: left(reels[i]), behavior: calm.matches ? 'auto' : 'smooth' })));
  let now = 0;
  wall.addEventListener('scroll', () => {
    if (wide.matches) return;
    const end = wall.scrollLeft + wall.clientWidth >= wall.scrollWidth - 4;
    const i = end ? reels.length - 1 : reels.reduce((b, r, k) => Math.abs(left(r) - wall.scrollLeft) < Math.abs(left(reels[b]) - wall.scrollLeft) ? k : b, 0);
    if (i === now) return; now = i;
    chips.forEach((c, k) => k === i ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current'));
    const row = chips[0].parentNode; row.scrollTo({ left: chips[i].offsetLeft - row.offsetLeft - 20, behavior: calm.matches ? 'auto' : 'smooth' });
  }, { passive: true });

  // the raw shot follows the finished reel, and the timeline slides with it
  const raw = document.getElementById('raw'), cut = document.getElementById('cut'), run = document.getElementById('run'), D = 12.16;
  cut.addEventListener('playing', () => { raw.currentTime = cut.currentTime; raw.play().catch(() => {}); });
  cut.addEventListener('pause', () => raw.pause());
  cut.addEventListener('timeupdate', () => { const d = Math.abs(raw.currentTime - cut.currentTime); if (d > .18 && d < 11.5 && !raw.seeking) raw.currentTime = cut.currentTime; });
  for (let i = 0; i < 2; i++) run.append(run.firstElementChild.cloneNode(true));
  let at = 0, was = 0;
  // the strip runs whenever it is on screen, and locks to the hero reel while that one plays
  const desk = document.querySelector('.desk'); let on = false; new IntersectionObserver(es => { on = es[es.length - 1].isIntersecting; }).observe(desk);
  (function slide(t) {
    if (on && !calm.matches) {
      at += Math.min(.1, (t - was) / 1000 || 0); if (!cut.paused) { const d = cut.currentTime - at % D; at += Math.abs(d) > .25 ? d : d * .06; }
      run.style.transform = `translateX(calc(50vw - var(--s)*${(D + at % D).toFixed(4)}))`;
    }
    was = t; requestAnimationFrame(slide);
  })(0);

  // the bar shows between the first button and the plans, and hides wherever another button is on screen
  const bar = document.getElementById('bar'), seen = new Set(), marks = [document.getElementById('ask'), document.querySelector('.choose'), document.getElementById('free')];
  const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); const up = !seen.size; bar.classList.toggle('up', up); bar.inert = !up; });
  marks.forEach(m => io.observe(m));
})();
