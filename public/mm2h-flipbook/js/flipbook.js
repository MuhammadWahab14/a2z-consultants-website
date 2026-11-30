/* A to Z Consultants: MM2H flipbook. Uses StPageFlip (lib/page-flip.browser.js) for the 3D page turn. */
(function () {
  'use strict';

  if (/[?&]embed=1\b/.test(location.search)) document.documentElement.classList.add('embed'); // inside another page: no header
  const TOTAL = 18;                                  // pages in the original document
  const OUTLINE = [['Gold', 10], ['Silver', 11], ['Document required', 15]]; // from the original table of contents
  const ZOOMS = [1, 1.25, 1.5, 2, 2.5, 3];
  const pad = (n) => String(n).padStart(2, '0');
  const VERSION = '3';                                // bump when the page images change, so browsers fetch the new ones
  const full = (i) => `assets/pages/page-${pad(i + 1)}.webp?v=${VERSION}`;
  const thumb = (i) => `assets/thumbs/page-${pad(i + 1)}.webp?v=${VERSION}`;
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const el = { viewer: $('viewer'), stage: $('stage'), zoomwrap: $('zoomwrap'), book: $('book'), pan: $('pan'), loading: $('loading'), input: $('pageInput'), total: $('pageTotal'), thumbs: $('thumbs'), list: $('thumbList'), outline: $('outline'), zoomVal: $('zoomVal') };
  el.total.textContent = `/ ${TOTAL}`;

  /* ---------- pages (full images load as they come near the reader) ---------- */
  const pages = [];
  for (let i = 0; i < TOTAL; i++) {
    const page = document.createElement('div');
    page.className = 'page';
    if (i === 0 || i === TOTAL - 1) page.dataset.density = 'hard';   // front and back covers are stiff
    const img = document.createElement('img');
    img.alt = `Page ${i + 1} of ${TOTAL}`;
    img.draggable = false;
    img.src = i === 0 ? full(0) : thumb(i);
    img.dataset.full = full(i);
    // hosts sometimes refuse a request when many images load at once: try again a few times
    img.addEventListener('error', () => {
      const n = Number(img.dataset.retry || 0);
      if (n >= 4) return;
      img.dataset.retry = n + 1;
      setTimeout(() => { img.src = `${img.src.split('&r=')[0]}&r=${n + 1}`; }, 700 * (n + 1));
    });
    page.appendChild(img);
    el.book.appendChild(page);
    pages.push(page);
  }
  const upgrade = (i) => { const img = pages[i] && pages[i].firstChild; if (img && img.src.indexOf(img.dataset.full) === -1) img.src = img.dataset.full; };
  const ensure = (c) => { for (let i = Math.max(0, c - 2); i <= Math.min(TOTAL - 1, c + 5); i++) upgrade(i); };

  /* ---------- the book ---------- */
  const BASE_W = 700, BASE_H = Math.round(700 * 2695 / 1906);
  // Size the book to fit the stage at the page ratio: two pages side by side, or one page when space is tight.
  function layout() {
    const r = BASE_W / BASE_H, aw = el.zoomwrap.clientWidth - 24, ah = el.zoomwrap.clientHeight - 24;
    let pw = Math.min(aw / 2, ah * r), w, h;
    if (pw >= 330) { w = pw * 2; h = pw / r; } else { pw = Math.min(aw, ah * r); w = pw; h = pw / r; }
    const box = $('bookbox');                      // the library fills this box, so it is the box we size
    box.style.width = `${Math.floor(w)}px`; box.style.height = `${Math.floor(h)}px`;
  }
  layout();
  const flip = new St.PageFlip(el.book, {
    width: BASE_W, height: BASE_H, size: 'stretch',
    minWidth: 330, maxWidth: 4000, minHeight: 150, maxHeight: 5600,
    showCover: true, usePortrait: true, mobileScrollSupport: false,
    drawShadow: true, maxShadowOpacity: 0.45, flippingTime: reduced ? 250 : 900, startZIndex: 0, autoSize: true, clickEventForward: false
  });
  flip.loadFromHTML(pages);

  /* ---------- current page display ---------- */
  function spread() {
    const count = flip.getPageCount();
    let i = flip.getCurrentPageIndex();
    if (flip.getOrientation() === 'portrait') return [i];
    if (i === 0) return [0];
    if (i === count - 1) return [i];
    if (i % 2 === 0) i -= 1;                      // pairs are (1,2), (3,4) ... in zero-based indexes
    return [i, i + 1];
  }
  function onPage() {
    const s = spread();
    const label = s.length > 1 ? `${s[0] + 1}–${s[1] + 1}` : String(s[0] + 1);
    if (document.activeElement !== el.input) el.input.value = label;
    ensure(s[s.length - 1]);
    ensure(s[0]);
    const first = s[0] === 0, last = s[s.length - 1] >= TOTAL - 1;
    ['btnFirst', 'btnPrev', 'edgePrev'].forEach((id) => { $(id).disabled = first; });
    ['btnLast', 'btnNext', 'edgeNext'].forEach((id) => { $(id).disabled = last; });
    const landscape = flip.getOrientation() === 'landscape';          // a lone cover slides to the middle
    $('bookbox').style.setProperty('--shift', landscape && s.length === 1 ? `${s[0] === 0 ? -25 : 25}%` : '0px');
    el.list.querySelectorAll('.thumb').forEach((b, k) => b.classList.toggle('is-on', s.includes(k)));
    try { history.replaceState(null, '', `#page=${s[0] + 1}`); } catch (e) { /* file:// or sandboxed */ }
  }
  flip.on('flip', onPage);
  flip.on('changeOrientation', onPage);
  flip.on('init', () => { onPage(); el.loading.classList.add('is-done'); });

  const start = Math.min(TOTAL, Math.max(1, parseInt((location.hash.match(/page=(\d+)/) || [])[1], 10) || 1)) - 1;
  ensure(start);
  const first = pages[0].firstChild;
  const ready = () => { flip.turnToPage(start); };
  if (first.complete) ready(); else first.addEventListener('load', ready, { once: true });
  setTimeout(() => el.loading.classList.add('is-done'), 4000); // never leave the spinner up

  /* ---------- navigation ---------- */
  // animate when the target is the neighbouring spread, jump straight there when it is further away
  const go = (i) => {
    i = Math.min(TOTAL - 1, Math.max(0, i)); ensure(i);
    const s = spread();
    if (i >= s[0] && i <= s[s.length - 1]) return;
    const near = i === s[0] - 1 || i === s[0] - 2 || i === s[s.length - 1] + 1 || i === s[s.length - 1] + 2;
    if (near) flip.flip(i); else flip.turnToPage(i);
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

  /* ---------- thumbnails and contents ---------- */
  for (let i = 0; i < TOTAL; i++) {
    const li = document.createElement('li');
    li.innerHTML = `<button class="thumb" type="button" aria-label="Go to page ${i + 1}"><img src="${thumb(i)}" alt="" width="220" height="311" loading="lazy" decoding="async"><span>${i + 1}</span></button>`;
    li.firstChild.onclick = () => { go(i); if (innerWidth <= 760) setThumbs(false); };
    el.list.appendChild(li);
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
    if (open) { const on = el.list.querySelector('.is-on'); if (on) on.scrollIntoView({ block: 'nearest' }); }
  }
  $('btnThumbs').onclick = () => setThumbs(el.thumbs.hidden);
  $('thumbsClose').onclick = () => setThumbs(false);

  /* ---------- zoom (the book is enlarged inside a scrollable stage; drag to move around) ---------- */
  let zi = 0;
  function setZoom(next) {
    const s = el.stage;
    const cx = (s.scrollLeft + s.clientWidth / 2) / (s.scrollWidth || 1);
    const cy = (s.scrollTop + s.clientHeight / 2) / (s.scrollHeight || 1);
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
  const fsEl = el.viewer, canFs = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  const fsOn = () => document.fullscreenElement || document.webkitFullscreenElement;
  if (!canFs) $('btnFull').hidden = true;
  $('btnFull').onclick = () => {
    if (fsOn()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else (fsEl.requestFullscreen || fsEl.webkitRequestFullscreen).call(fsEl);
  };
  const fsChange = () => {
    $('btnFull').querySelector('use').setAttribute('href', fsOn() ? '#i-collapse' : '#i-expand');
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
    $('btnSound').querySelector('use').setAttribute('href', soundOn ? '#i-sound' : '#i-mute');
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
    } catch (err) { /* audio blocked: ignore */ }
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

  /* keep the book fitted when the stage changes size */
  let raf = 0;
  new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { layout(); flip.update(); }); }).observe(el.stage);
  window.flipbook = flip;
})();
