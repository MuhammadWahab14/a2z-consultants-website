/* A to Z Consultants: MM2H Programme 2026 flipbook. StPageFlip (lib/page-flip.browser.js) provides the 3D page turn.
   The 16 pages are live HTML (src/pages.html -> index.html), designed at 600 x 848 and scaled to fit, so text stays sharp at any zoom. */
(function () {
  'use strict';

  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sources = Array.from(document.querySelectorAll('#bank .pg'));
  const TOTAL = sources.length;
  const PG_W = 600, PG_H = 848;
  const OUTLINE = [['About us', 2], ['Malaysia', 3], ['History', 6], ['Categories', 7], ['Compare', 12], ['Package', 13], ['Documents', 14], ['Process', 15], ['Contact', 16]];
  const ZOOMS = [1, 1.25, 1.5, 2, 2.5, 3];

  /* print / PDF mode: all pages stacked, no viewer (used to create the downloadable PDF) */
  if (/[?&]print=1\b/.test(location.search)) {
    root.classList.add('print');
    // PDF build only: JPEG copies of the page images (a much smaller PDF than embedding WebP); see README
    if (/[?&]jpg=1\b/.test(location.search)) {
      document.querySelectorAll('#bank img').forEach((im) => { im.src = im.getAttribute('src').replace(/^assets\/pages\/(p\d+)\.webp$/, 'source/print/$1.jpg'); });
    }
    return;
  }
  if (/[?&]embed=1\b/.test(location.search)) root.classList.add('embed');   // inside another page: no header

  const el = { viewer: $('viewer'), stage: $('stage'), zoomwrap: $('zoomwrap'), book: $('book'), bookbox: $('bookbox'), pan: $('pan'), loading: $('loading'), input: $('pageInput'), thumbs: $('thumbs'), list: $('thumbList'), outline: $('outline'), zoomVal: $('zoomVal') };
  $('pageTotal').textContent = `/ ${TOTAL}`;

  /* ---------- pages ---------- */
  sources.forEach((s) => s.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }));
  const pages = sources.map((pg, i) => {
    const page = document.createElement('div');
    page.className = 'page';
    if (i === 0 || i === TOTAL - 1) page.dataset.density = 'hard';          // covers are stiff
    page.appendChild(pg.cloneNode(true));                                  // the originals stay in the bank for thumbnails and print
    el.book.appendChild(page);
    return page;
  });

  /* ---------- sizing: fit the book to the stage at the page ratio; pages are scaled with --k ---------- */
  function layout() {
    const r = PG_W / PG_H, aw = el.zoomwrap.clientWidth - 24, ah = el.zoomwrap.clientHeight - 24;
    let pw = Math.min(aw / 2, ah * r), w, h;
    if (pw >= 330) { w = pw * 2; h = pw / r; } else { pw = Math.min(aw, ah * r); w = pw; h = pw / r; }
    el.bookbox.style.width = `${Math.floor(w)}px`;
    el.bookbox.style.height = `${Math.floor(h)}px`;
    el.bookbox.style.setProperty('--k', (pw / PG_W).toFixed(4));
  }
  layout();

  const flip = new St.PageFlip(el.book, {
    width: PG_W, height: PG_H, size: 'stretch', minWidth: 330, maxWidth: 4000, minHeight: 150, maxHeight: 5600,
    showCover: true, usePortrait: true, mobileScrollSupport: false, drawShadow: true, maxShadowOpacity: 0.45,
    flippingTime: reduced ? 250 : 900, startZIndex: 0, autoSize: true, clickEventForward: true
  });
  flip.loadFromHTML(pages);

  /* ---------- current page display ---------- */
  function spread() {
    const count = flip.getPageCount();
    let i = flip.getCurrentPageIndex();
    if (flip.getOrientation() === 'portrait') return [i];
    if (i === 0) return [0];
    if (i === count - 1) return [i];
    if (i % 2 === 0) i -= 1;                                // spreads are (2,3), (4,5) ... in page numbers
    return [i, i + 1];
  }
  function onPage() {
    const s = spread();
    if (document.activeElement !== el.input) el.input.value = s.length > 1 ? `${s[0] + 1}–${s[1] + 1}` : String(s[0] + 1);
    const first = s[0] === 0, last = s[s.length - 1] >= TOTAL - 1;
    ['btnFirst', 'btnPrev', 'edgePrev'].forEach((id) => { $(id).disabled = first; });
    ['btnLast', 'btnNext', 'edgeNext'].forEach((id) => { $(id).disabled = last; });
    el.bookbox.style.setProperty('--shift', flip.getOrientation() === 'landscape' && s.length === 1 ? `${s[0] === 0 ? -25 : 25}%` : '0px');
    el.list.querySelectorAll('.thumb').forEach((b, k) => b.classList.toggle('is-on', s.includes(k)));
    try { history.replaceState(null, '', `#page=${s[0] + 1}`); } catch (e) { /* file:// or sandboxed */ }
  }
  flip.on('flip', onPage);
  flip.on('changeOrientation', onPage);
  flip.on('init', () => { onPage(); el.loading.classList.add('is-done'); });
  const start = Math.min(TOTAL, Math.max(1, parseInt((location.hash.match(/page=(\d+)/) || [])[1], 10) || 1)) - 1;
  const boot = () => { flip.turnToPage(start); onPage(); el.loading.classList.add('is-done'); };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(boot, 60));
  setTimeout(() => el.loading.classList.add('is-done'), 4000);

  /* ---------- navigation ---------- */
  const go = (i) => {
    i = Math.min(TOTAL - 1, Math.max(0, i));
    const s = spread();
    if (i >= s[0] && i <= s[s.length - 1]) return;
    const near = i === s[0] - 1 || i === s[0] - 2 || i === s[s.length - 1] + 1 || i === s[s.length - 1] + 2;
    if (near) flip.flip(i); else flip.turnToPage(i);                      // animate neighbours, jump when far
  };
  $('btnFirst').onclick = () => go(0);
  $('btnLast').onclick = () => go(TOTAL - 1);
  $('btnPrev').onclick = $('edgePrev').onclick = () => flip.flipPrev();
  $('btnNext').onclick = $('edgeNext').onclick = () => flip.flipNext();
  $('pager').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = parseInt(el.input.value, 10);
    if (n >= 1 && n <= TOTAL) go(n - 1); else onPage();
    el.input.blur();
  });
  el.input.addEventListener('focus', () => el.input.select());
  el.input.addEventListener('blur', onPage);

  /* ---------- thumbnails (live miniatures of the pages) and contents ---------- */
  sources.forEach((pg, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'thumb'; b.setAttribute('aria-label', `Go to page ${i + 1}`);
    const box = document.createElement('div'); box.className = 'thumb__box';
    const copy = pg.cloneNode(true); copy.removeAttribute('id'); box.appendChild(copy);
    const n = document.createElement('span'); n.textContent = i + 1;
    b.append(box, n); li.appendChild(b); el.list.appendChild(li);
    b.onclick = () => { go(i); if (innerWidth <= 760) setThumbs(false); };
  });
  function scaleThumbs() {
    el.list.querySelectorAll('.thumb__box').forEach((box) => { box.style.setProperty('--k', (box.clientWidth / PG_W).toFixed(4)); });
  }
  OUTLINE.forEach(([name, p]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = name;
    b.onclick = () => { go(p - 1); if (innerWidth <= 760) setThumbs(false); };
    el.outline.appendChild(b);
  });
  function setThumbs(open) {
    el.thumbs.hidden = !open;
    $('btnThumbs').setAttribute('aria-expanded', String(open));
    if (open) { scaleThumbs(); const on = el.list.querySelector('.is-on'); if (on) on.scrollIntoView({ block: 'nearest' }); }
  }
  $('btnThumbs').onclick = () => setThumbs(el.thumbs.hidden);
  $('thumbsClose').onclick = () => setThumbs(false);

  /* ---------- zoom (pages are vector, so text stays sharp; drag to move around when zoomed) ---------- */
  let zi = 0;
  function setZoom(next) {
    const s = el.stage;
    const cx = (s.scrollLeft + s.clientWidth / 2) / (s.scrollWidth || 1), cy = (s.scrollTop + s.clientHeight / 2) / (s.scrollHeight || 1);
    zi = Math.min(ZOOMS.length - 1, Math.max(0, next));
    const z = ZOOMS[zi];
    el.zoomwrap.style.width = el.zoomwrap.style.height = `${z * 100}%`;
    s.classList.toggle('is-zoomed', z > 1);
    el.zoomVal.textContent = `${Math.round(z * 100)}%`;
    $('btnZoomOut').disabled = zi === 0; $('btnZoomIn').disabled = zi === ZOOMS.length - 1;
    requestAnimationFrame(() => {
      layout(); flip.update();
      s.scrollLeft = cx * s.scrollWidth - s.clientWidth / 2;
      s.scrollTop = cy * s.scrollHeight - s.clientHeight / 2;
    });
  }
  $('btnZoomIn').onclick = () => setZoom(zi + 1);
  $('btnZoomOut').onclick = () => setZoom(zi - 1);
  el.zoomVal.onclick = () => setZoom(0);
  setZoom(0);

  let drag = null;
  el.pan.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, l: el.stage.scrollLeft, t: el.stage.scrollTop }; el.pan.setPointerCapture(e.pointerId); el.stage.classList.add('is-panning'); });
  el.pan.addEventListener('pointermove', (e) => { if (drag) { el.stage.scrollLeft = drag.l - (e.clientX - drag.x); el.stage.scrollTop = drag.t - (e.clientY - drag.y); } });
  const endDrag = () => { drag = null; el.stage.classList.remove('is-panning'); };
  el.pan.addEventListener('pointerup', endDrag); el.pan.addEventListener('pointercancel', endDrag);
  el.stage.addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); setZoom(zi + (e.deltaY < 0 ? 1 : -1)); } }, { passive: false });

  /* ---------- fullscreen ---------- */
  const canFs = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  const fsOn = () => document.fullscreenElement || document.webkitFullscreenElement;
  if (!canFs) $('btnFull').hidden = true;
  $('btnFull').onclick = () => {
    if (fsOn()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else (el.viewer.requestFullscreen || el.viewer.webkitRequestFullscreen).call(el.viewer);
  };
  const fsChange = () => {
    $('btnFull').querySelector('use').setAttribute('href', fsOn() ? '#v-collapse' : '#v-expand');
    $('btnFull').setAttribute('aria-label', fsOn() ? 'Exit fullscreen' : 'Fullscreen');
    setTimeout(() => { layout(); flip.update(); }, 120);
  };
  document.addEventListener('fullscreenchange', fsChange); document.addEventListener('webkitfullscreenchange', fsChange);

  /* ---------- page-turn sound (off by default) ---------- */
  let audio = null, soundOn = false;
  $('btnSound').onclick = () => {
    soundOn = !soundOn;
    $('btnSound').setAttribute('aria-pressed', String(soundOn));
    $('btnSound').setAttribute('aria-label', `Page-turn sound: ${soundOn ? 'on' : 'off'}`);
    $('btnSound').querySelector('use').setAttribute('href', soundOn ? '#v-sound' : '#v-mute');
  };
  flip.on('changeState', (e) => {
    if (!soundOn || e.data !== 'flipping') return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const len = Math.floor(audio.sampleRate * 0.2), buf = audio.createBuffer(1, len, audio.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
      const src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
      src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 0.6; g.gain.value = 0.22;
      src.connect(f); f.connect(g); g.connect(audio.destination); src.start();
    } catch (err) { /* audio blocked */ }
  });

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); flip.flipNext(); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); flip.flipPrev(); }
    else if (k === 'Home') go(0);
    else if (k === 'End') go(TOTAL - 1);
    else if (k === '+' || k === '=') setZoom(zi + 1);
    else if (k === '-' || k === '_') setZoom(zi - 1);
    else if (k === '0') setZoom(0);
    else if (k === 'f' || k === 'F') $('btnFull').click();
    else if (k === 't' || k === 'T') $('btnThumbs').click();
    else if (k === 'Escape' && !el.thumbs.hidden) setThumbs(false);
  });

  let raf = 0;
  new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { layout(); flip.update(); if (!el.thumbs.hidden) scaleThumbs(); }); }).observe(el.stage);
  window.flipbook = flip;
})();
