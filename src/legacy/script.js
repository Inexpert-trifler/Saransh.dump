/* =========================================================
   UTTKARSH CHAMBIYAL — PORTFOLIO
   GSAP + ScrollTrigger for motion, Lenis for smooth scroll,
   raw WebGL for the contour-line backgrounds.
   ========================================================= */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import snapshot from '../../data/codolio.json';
import { CODOLIO_API, summarize } from './codolio.js';

gsap.registerPlugin(ScrollTrigger);

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const DESKTOP = '(min-width: 901px)';
const MOBILE = '(max-width: 900px)';

let lenis = null;

/* =========================================================
   BOOT
   ========================================================= */
let legacyBooted = false;

export function initLegacyPortfolio() {
  if (legacyBooted) return;
  legacyBooted = true;

  const safe = (name, fn) => {
    try { fn(); } catch (err) { console.warn(`[legacy:${name}]`, err); }
  };

  safe('lenis', initLenis);
  safe('signatures', mountSignatures);
  safe('statement', splitStatement);
  safe('fitStatement', fitStatement);
  safe('practice', bootPractice);
  safe('workRepos', initWorkRepos);
  safe('graph', buildGraph);
  safe('clock', initClock);
  safe('ui', initUI);
  safe('links', initLinks);
  safe('background', initThemeTracker);
  safe('scroll', initScroll);
  document.body.classList.remove('is-loading');
  safe('refresh', () => ScrollTrigger.refresh());
  lenis?.start();
  loadLiveNumbers().catch(() => { });
  if (document.readyState === 'complete') {
    setTimeout(() => ScrollTrigger.refresh(), 150);
  } else {
    window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
  }
  document.fonts?.ready?.then(() => ScrollTrigger.refresh());
  if (typeof ResizeObserver !== 'undefined') {
    let refreshTimer;
    const ro = new ResizeObserver(() => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 120);
    });
    ['#orbit-slot', '.note', '#work'].forEach((sel) => {
      const el = $(sel);
      if (el) ro.observe(el);
    });
  }
  $$('.legacy-portfolio img').forEach((img) => {
    if (!img.complete) img.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
  });
}

/* =========================================================
   SIGNATURE — hand-drawn strokes, animated with dash offset
   ========================================================= */
const SIGNATURE = `
<svg viewBox="40 10 680 300" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <g transform="skewX(-16) translate(56 0)">
    <path pathLength="1" d="M234 46 C 166 22, 100 66, 118 114 C 136 160, 224 154, 206 206 C 188 248, 106 242, 88 202 C 122 182, 178 188, 228 172 C 266 160, 312 156, 356 170 C 402 184, 446 154, 476 172 C 498 184, 514 96, 536 52 C 520 116, 502 174, 524 186 C 542 196, 560 176, 574 166"/>
    <path pathLength="1" d="M608 110 L 634 176 L 682 104 C 662 174, 636 248, 608 276 C 590 294, 568 282, 582 256 C 596 230, 648 202, 700 184"/>
    <path pathLength="1" d="M102 258 C 254 236, 422 222, 582 216"/>
  </g>
</svg>`;

function mountSignatures() {
  $$('[data-signature]').forEach((el) => {
    el.innerHTML = SIGNATURE;
    // dash 1 + gap 2, parked just past the start, so no round pen-tip shows before drawing
    $$('path', el).forEach((p) => { p.style.strokeDasharray = '1 2'; p.style.strokeDashoffset = REDUCED ? '0' : '1.02'; });
  });
}

function drawSignature(el, { duration = 1.6, delay = 0 } = {}) {
  const lens = [1, .34, .22];
  const total = lens.reduce((a, b) => a + b, 0);
  const tl = gsap.timeline({ delay });
  $$('path', el).forEach((p, i) => {
    tl.to(p, { autoRound: false, strokeDashoffset: 0, duration: duration * (lens[i] / total), ease: i === 0 ? 'power1.inOut' : 'power2.out' });
  });
  return tl;
}

/* =========================================================
   TEXT HELPERS
   ========================================================= */
// wrap each word of the statement so it can light up on scroll
function splitStatement() {
  $$('[data-words]').forEach((root) => {
    const walk = (node) => [...node.childNodes].forEach((child) => {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(' '); return; }
          const w = document.createElement('span');
          w.className = 'w';
          w.textContent = part;
          frag.append(w);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1) walk(child);
    });
    walk(root);
  });
}

function fitStatement() {
  const note = $('.note');
  const wrap = $('.statement-wrap');
  const st = $('.statement.statement-grid');
  if (!note || !wrap || !st) return;

  const fit = () => {
    if (window.innerWidth <= 780) {
      st.style.fontSize = '';
      return;
    }
    const maxW = note.clientWidth - 20;
    const maxH = window.innerHeight - 20;
    if (maxW <= 0 || maxH <= 0) return;

    const prevMax = st.style.maxWidth;
    st.style.maxWidth = 'none';
    st.style.fontSize = '100px';

    const cap = $('.statement-cap');
    const capH = cap ? cap.offsetHeight + parseFloat(getComputedStyle(wrap).rowGap || '10') : 0;
    const w = st.scrollWidth;
    const h = st.scrollHeight;
    st.style.maxWidth = prevMax;

    if (!w || !h) return;
    const scaleW = maxW / w;
    const scaleH = (maxH - capH) / h;
    const size = Math.max(16, Math.floor(100 * Math.min(scaleW, scaleH) * 10) / 10);
    st.style.fontSize = `${size}px`;
  };

  fit();
  document.fonts?.ready?.then(fit);
  window.addEventListener('resize', fit);
}

// Highlight reveal: a block of colour sweeps across each line, then
// uncovers the text. Titles use their own line spans; paragraphs
// marked data-hl are split into measured lines first.
function splitLines(p) {
  const tokens = [];
  [...p.childNodes].forEach((n) => {
    if (n.nodeType !== 3) { tokens.push(n); return; }
    n.textContent.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) { tokens.push(document.createTextNode(' ')); return; }
      const s = document.createElement('span');
      s.textContent = part;
      tokens.push(s);
    });
  });
  p.replaceChildren(...tokens);
  const lines = [];
  let top = null;
  tokens.forEach((t) => {
    if (t.nodeType === 3) { lines[lines.length - 1]?.push(t); return; }
    if (top === null || Math.abs(t.offsetTop - top) > 4) { lines.push([]); top = t.offsetTop; }
    lines[lines.length - 1].push(t);
  });
  p.replaceChildren();
  lines.forEach((ln, i) => {
    while (ln.length && ln[ln.length - 1].nodeType === 3) ln.pop();
    const span = document.createElement('span');
    span.className = 'hl hl-p';
    span.append(...ln);
    p.append(span);
    if (i < lines.length - 1) p.append(document.createElement('br'));
  });
  return $$(':scope > .hl', p);
}

function sweep(lines, trigger, { dir = 'right', start = 'top 88%', delay = 0 } = {}) {
  if (!lines.length) return;
  const ins = []; const boxes = [];
  lines.forEach((ln) => {
    ln.classList.add('hl');
    const inner = document.createElement('span');
    inner.className = 'hl-in';
    inner.append(...ln.childNodes);
    const box = document.createElement('span');
    box.className = 'hl-box';
    ln.append(inner, box);
    ins.push(inner); boxes.push(box);
  });
  const a = dir === 'right' ? 'left' : 'right';
  const b = dir === 'right' ? 'right' : 'left';
  gsap.set(ins, { opacity: 0 });
  gsap.timeline({ delay, scrollTrigger: { trigger, start } })
    .fromTo(boxes, { scaleX: 0, transformOrigin: `${a} center` }, { scaleX: 1, duration: .55, ease: 'expo.inOut', stagger: .09 })
    .to(ins, { opacity: 1, duration: .01, stagger: .09 }, .55)
    .to(boxes, { scaleX: 0, transformOrigin: `${b} center`, duration: .55, ease: 'expo.inOut', stagger: .09, immediateRender: false }, .56);
}

function revealTitles() {
  $$('.title, .split-title, .footer-title').forEach((title) => {
    if (title.closest('#shutter-transition')) return;
    const lines = [...title.children].filter((c) => c.tagName === 'SPAN');
    const dir = title.closest('.split-col-r') ? 'left' : 'right';
    sweep(lines, title, { dir });
  });
  $$('[data-hl]').forEach((p) => {
    if (p.closest('#shutter-transition')) return;
    const dir = p.closest('.split-col-r') ? 'left' : 'right';
    sweep(splitLines(p), p, { dir, delay: .2 });
  });
}

function fadeUp(sel, stagger = 0) {
  $$(sel).forEach((el, i) => {
    gsap.from(el, { y: 40, opacity: 0, duration: 1.3, ease: 'expo.out', delay: stagger ? (i % 4) * stagger : 0, scrollTrigger: { trigger: el, start: 'top 90%' } });
  });
}

/* =========================================================
   LOADER + INTRO
   ========================================================= */
// The SVG mark has no font dependency. Setup happens during its still hold;
// only the two composited curtains move during the transition to the hero.
async function runLoader(assets, prepare, reveal) {
  const loader = $('.loader');
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  let timeout;
  const ready = Promise.race([
    Promise.resolve(assets).catch(() => { }),
    new Promise((r) => { timeout = setTimeout(r, 1800); }),
  ]).finally(() => clearTimeout(timeout));
  if (!loader || REDUCED) {
    await ready;
    prepare();
    loader?.remove();
    reveal();
    return;
  }

  // the U writes itself on like a signature
  const build = gsap.timeline({ paused: true })
    .fromTo('.loader-mark', { scale: .96 }, { scale: 1, duration: 1.6, ease: 'power3.out' }, 0)
    .to('.loader-pen', { autoRound: false, strokeDashoffset: 0, duration: 1.4, ease: 'power1.inOut' }, .05)
    // then the pen sweeps a fine flourish underneath, as it would to finish a signature
    .to('.loader-swash', { autoRound: false, strokeDashoffset: 0, duration: .5, ease: 'power2.out' }, 1.35)
    .to({}, { duration: .25 });
  const built = new Promise((resolve) => build.eventCallback('onComplete', resolve));
  // start writing only once the first paint behind the cover has settled (max 0.4s)
  await Promise.race([ready, new Promise((r) => setTimeout(r, 400))]);
  await frames();
  build.play();

  await Promise.all([ready, built]);
  prepare();
  await frames();

  // exit: the U floats up and fades, then the cover slides up off the page
  const exit = gsap.timeline({ paused: true })
    .to('.loader-mark', { y: -30, opacity: 0, duration: .5, ease: 'power2.in' }, 0)
    .add(reveal, .45)
    .to(loader, { yPercent: -100, duration: 1, ease: 'expo.inOut', force3D: true }, .15);
  await new Promise((resolve) => {
    exit.eventCallback('onComplete', resolve);
    exit.play();
  });
  loader.remove();
}

function intro(paused = false) {
  if (REDUCED) return null;
  return gsap.timeline({ paused, defaults: { ease: 'expo.out' } })
    .from('.hp-media', { yPercent: 14, opacity: 0, duration: 1.9 }, .1)
    .from('.hero-card', { y: 40, opacity: 0, duration: 1.2 }, .75)
    .from('.hero-card-outline path', { strokeDasharray: '0 1200', duration: 1.6, ease: 'power2.inOut' }, .8)
    .from('.hero-name span', { yPercent: 105, duration: 1.5 }, 0)
    .from('.hero-side > *', { y: 30, opacity: 0, duration: 1.1, stagger: .08 }, .8)
    .from('.header > *', { y: -24, opacity: 0, duration: 1.2, stagger: .08 }, .7);
}

/* =========================================================
   SMOOTH SCROLL, LINKS, MENU, CLOCK
   ========================================================= */
function initLenis() {
  if (REDUCED) return;
  lenis = new Lenis({ lerp: .085, smoothWheel: true });
  lenis.stop();
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

function scrollToTarget(target) {
  if (lenis) lenis.scrollTo(target, { duration: 1.6, offset: target === 0 ? 0 : -20, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else if (target === 0) window.scrollTo({ top: 0, behavior: 'smooth' });
  else $(target)?.scrollIntoView({ behavior: 'smooth' });
}

function initLinks() {
  $$('[data-scroll-to]').forEach((a) => a.addEventListener('click', (e) => {
    const href = a.getAttribute('href');
    if (!href?.startsWith('#')) return;
    e.preventDefault();
    closeMenu();
    scrollToTarget(href === '#top' ? 0 : href);
  }));
}

function initMenu() {
  const btn = $('.menu-btn');
  btn.addEventListener('click', () => {
    const open = !document.body.classList.contains('menu-open');
    document.body.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    $('.menu').setAttribute('aria-hidden', !open);
    if (open) {
      lenis?.stop();
      gsap.fromTo('.menu-links li', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1, stagger: .06, ease: 'expo.out', delay: .3 });
      gsap.fromTo('.menu-foot', { opacity: 0 }, { opacity: 1, duration: .8, delay: .7 });
    } else lenis?.start();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
}

function closeMenu() {
  if (!document.body.classList.contains('menu-open')) return;
  document.body.classList.remove('menu-open');
  $('.menu-btn').setAttribute('aria-expanded', 'false');
  $('.menu-btn').setAttribute('aria-label', 'Open menu');
  $('.menu').setAttribute('aria-hidden', 'true');
  lenis?.start();
}

function initClock() {
  const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
  const tick = () => $$('[data-clock]').forEach((el) => { el.textContent = fmt.format(new Date()); });
  tick();
  setInterval(tick, 15000);
}

/* =========================================================
   UI LAYER — smart header, progress line, rolling button
   labels, magnetic buttons, a small custom cursor
   ========================================================= */
function initUI() {
  const header = $('.header');
  const bar = document.createElement('div');
  bar.className = 'progress';
  bar.innerHTML = '<span></span>';
  document.body.append(bar);
  const fill = $('span', bar);
  let last = 0;
  const onScroll = (y) => {
    const max = document.documentElement.scrollHeight - innerHeight;
    fill.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    if (header) {
      header.classList.toggle('is-scrolled', y > innerHeight * .8);
      if (!document.body.classList.contains('menu-open')) {
        if (y > innerHeight && y > last + 4) header.classList.add('is-hidden');
        else if (y < last - 4 || y < innerHeight) header.classList.remove('is-hidden');
      }
    }
    last = y;
  };
  if (lenis) lenis.on('scroll', ({ scroll }) => onScroll(scroll));
  else addEventListener('scroll', () => onScroll(scrollY), { passive: true });

  rollLabels(document);
  if (!FINE) return;

  if (!REDUCED) {
    $$('.btn-lime, .btn-ghost, .btn-outline, .menu-btn').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: .6, ease: 'power3' });
      const yTo = gsap.quickTo(el, 'y', { duration: .6, ease: 'power3' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * .22);
        yTo((e.clientY - r.top - r.height / 2) * .3);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  // Only mount legacy cursor when the Elias hero isn't already driving the cursor
  if ($('.ea-hero')) return;

  const cursor = document.createElement('div');
  cursor.className = 'cursor is-hidden';
  cursor.innerHTML = '<div class="cursor-ring"></div><div class="cursor-dot"></div>';
  document.body.append(cursor);
  document.documentElement.classList.add('has-cursor');
  const ring = $('.cursor-ring', cursor);
  const dot = $('.cursor-dot', cursor);
  const dx = gsap.quickTo(dot, 'x', { duration: .08, ease: 'power3' });
  const dy = gsap.quickTo(dot, 'y', { duration: .08, ease: 'power3' });
  const rx = gsap.quickTo(ring, 'x', { duration: .45, ease: 'power3' });
  const ry = gsap.quickTo(ring, 'y', { duration: .45, ease: 'power3' });
  addEventListener('pointermove', (e) => {
    cursor.classList.remove('is-hidden');
    dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
  });
  document.addEventListener('pointerover', (e) => cursor.classList.toggle('is-link', !!e.target.closest('a, button')));
  document.documentElement.addEventListener('pointerleave', () => cursor.classList.add('is-hidden'));
}

// the text rolls up and a fresh copy rolls in from below on hover
function rollLabels(root) {
  $$('.btn-lime, .btn-ghost, .btn-outline', root).forEach((btn) => {
    const label = [...btn.children].find((c) => c.tagName === 'SPAN' && !c.hasAttribute('aria-hidden') && c.textContent.trim().length > 1);
    if (!label || label.classList.contains('roll')) return;
    const text = label.textContent;
    label.classList.add('roll');
    label.innerHTML = '';
    const inner = document.createElement('span');
    inner.className = 'roll-in';
    inner.dataset.text = text;
    inner.textContent = text;
    label.append(inner);
  });
}

/* =========================================================
   SCROLL CHOREOGRAPHY
   ========================================================= */
function initScroll() {
  if (REDUCED) {
    $$('.statement .w').forEach((w) => w.classList.add('on'));
    renderPractice(1);
    $$('.ps-card').forEach(revealCard);
    return;
  }

  const mm = gsap.matchMedia();

  // Hero: pins, clears away, and the photo shrinks into the note frame (only when legacy .hero is present)
  if ($('.hero')) {
    heroScene();
    if (FINE) {
      const px = gsap.quickTo('.hp-media', 'x', { duration: 1.2, ease: 'power3' });
      const py = gsap.quickTo('.hp-media', 'y', { duration: 1.2, ease: 'power3' });
      const nameX = gsap.quickTo('.hero-name span', 'x', { duration: 1.6, ease: 'power3' });
      $('.hero').addEventListener('pointermove', (e) => {
        const nx = e.clientX / innerWidth - .5;
        const ny = e.clientY / innerHeight - .5;
        const live = scrollY < innerHeight * .1 ? 1 : 0; // keep the framed photo still
        px(nx * 18 * live); py(ny * 8 * live); nameX(nx * -40);
      });
      ScrollTrigger.create({ start: () => innerHeight * .1, onEnter: () => { px(0); py(0); } });
    }
  }

  // Marquees drift slowly and follow the scroll direction
  $$('[data-marquee]').forEach((row) => {
    const dir = +row.dataset.marquee;
    const tween = gsap.fromTo(row, { xPercent: dir > 0 ? 0 : -50 }, { xPercent: dir > 0 ? -50 : 0, duration: 40, ease: 'none', repeat: -1 });
    lenis?.on('scroll', ({ direction }) => gsap.to(tween, { timeScale: direction < 0 ? -1 : 1, duration: .6, overwrite: true }));
  });

  // Statement: words light up as you read
  const words = $$('.statement .w');
  ScrollTrigger.create({
    trigger: '.statement', start: 'top 78%', end: 'bottom 62%', scrub: true,
    onUpdate: (s) => { const n = Math.round(s.progress * words.length); words.forEach((w, i) => w.classList.toggle('on', i < n)); },
  });
  fadeUp('.statement-cap');

  // Journey: pinned horizontal gallery
  // Journey (only when the old horizontal section is mounted)
  if ($('.journey')) journeyScroll();
  revealTitles();

  // Build / Solve (only when legacy .split section is present)
  if ($('.split')) splitScene();

  // Work
  workGrid(mm);
  fadeUp('.work-more > *', .08);

  // Practice
  mm.add(DESKTOP, () => practiceScroll(true));
  mm.add(MOBILE, () => practiceScroll(false));
  fadeUp('.practice-cap, .practice-aside', .08);
  gsap.from('.heat-card', { y: 70, opacity: 0, rotateX: 14, transformPerspective: 1400, duration: 1.5, ease: 'expo.out', scrollTrigger: { trigger: '.heat-card', start: 'top 96%' } });
  practiceCards();
  gsap.from('.numbers li', { y: 40, opacity: 0, duration: 1.2, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: '.numbers', start: 'top 90%' } });
  fadeUp('.numbers-cap');

  // Stack: the brush word writes itself over the title
  gsap.fromTo('.stack-script', { clipPath: 'inset(-30% 100% -30% -10%)' }, { clipPath: 'inset(-30% -10% -30% -10%)', duration: 1.7, ease: 'power2.inOut', scrollTrigger: { trigger: '.stack-head', start: 'top 72%' } });
  gsap.from('.logo-rows', { y: 60, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.logo-rows', start: 'top 92%' } });

  // Hire -> Beyond: Slat Shutter vertical split transition (removes old card-by-card & ink-wave animations)
  shutterTransition();

  // Connect: the hand of cards fans out
  fanCards();

  // Numbers count up the first time they come into view
  $$('[data-count]').forEach((el) => {
    el.textContent = '0';
    ScrollTrigger.create({
      trigger: el, start: 'top 92%', once: true,
      onEnter: () => {
        const o = { v: 0 };
        gsap.to(o, {
          v: +el.dataset.count, duration: 2, ease: 'expo.out',
          onUpdate: () => { el.textContent = Math.round(o.v); },
          onComplete: () => { el.textContent = el.dataset.count; el.dataset.done = '1'; },
        });
      },
    });
  });

  // pins were created out of page order; refresh them top to bottom
  ScrollTrigger.sort();
}

/* =========================================================
   HERO SCENE — the hero pins while the photo "minimises" into
   a framed portrait; the dark field melts into olive, the
   marquee rises behind it and the signature writes across.
   ========================================================= */
function heroScene() {
  const hero = $('.hero');
  const frame = $('.scene-frame');
  const photo = $('.hero-photo');
  // point of the photo that ends up in the frame's centre: between head and shoulders, on the head's axis
  const FX = .485; const FY = .36;

  const size = () => {
    const fw = Math.min(560, innerWidth * (innerWidth < 600 ? .84 : .76));
    const fh = fw * 360 / 560;
    hero.style.setProperty('--fw', `${fw}px`);
    hero.style.setProperty('--fh', `${fh}px`);
    return { x: (innerWidth - fw) / 2, y: (hero.clientHeight - fh) / 2, fh };
  };
  size();
  ScrollTrigger.addEventListener('refreshInit', size);

  const sig = $$('.scene-sig path');
  gsap.set(photo, { transformOrigin: `${FX * 100}% ${FY * 100}%` });
  gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: hero, start: 'top top', end: () => `+=${innerHeight * 1.6}`, pin: true, scrub: 1, anticipatePin: 1, invalidateOnRefresh: true,
      // the light hero turns olive as the photo leaves
      onUpdate: (s) => { const t = s.progress > .1 ? 'olive' : 'paper'; if (hero.dataset.theme !== t) hero.dataset.theme = t; },
    },
  })
    .to('.hero-card, .hero-side', { y: 40, opacity: 0, duration: .18 }, 0)
    .to('.hero-name', { yPercent: -60, opacity: 0, duration: .3 }, 0)
    .to('.hero-gl', { opacity: 0, duration: .3 }, .05)
    .to(frame, {
      '--ix': () => `${size().x}px`, '--iy': () => `${size().y}px`,
      backgroundColor: 'rgba(200, 201, 192, 1)', duration: .45, ease: 'power2.inOut',
    }, .12)
    .to(photo, {
      scale: () => size().fh / (photo.offsetHeight * .8),
      x: () => photo.offsetWidth * (.5 - FX),
      y: () => hero.clientHeight / 2 - (photo.offsetTop + photo.offsetHeight * FY),
      duration: .45, ease: 'power2.inOut',
    }, .12)
    .to('.note-marquee', { opacity: 1, duration: .2 }, .38)
    .fromTo('.note-marquee', { y: 60 }, { y: 0, duration: .3, ease: 'power2.out' }, .38)
    .to('.scene-caption', { opacity: 1, duration: .1 }, .55)
    .to(sig[0], { autoRound: false, strokeDashoffset: 0, duration: .22 }, .6)
    .to(sig[1], { autoRound: false, strokeDashoffset: 0, duration: .08 }, .82)
    .to(sig[2], { autoRound: false, strokeDashoffset: 0, duration: .06 }, .9)
    .to({}, { duration: .08 });
}

/* =========================================================
   WORK — directional scroll-linked convergence per row:
   Top row:    left ←  |  center ↓  |  right →
   Lower row:  left ←  |  center ↑  |  right →
   Plus existing 3-column scroll drift, media parallax depth,
   staggered inner details, and cursor spotlight.
   ========================================================= */
function workGrid(mm) {
  const grid = $('.pgrid');
  if (!grid) return;

  // Clean up any previous work ScrollTriggers (safe under Vite HMR)
  if (typeof window.__workGridCleanup === 'function') {
    try { window.__workGridCleanup(); } catch {}
    window.__workGridCleanup = null;
  }

  const cols = $$('.pcol', grid);
  const allCards = $$('.pcard', grid);

  // Subtle cursor-tracking spotlight using each card's own accent color
  const cleanListeners = [];
  if (FINE) {
    allCards.forEach((card) => {
      const onMove = (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
      };
      card.addEventListener('pointermove', onMove, { passive: true });
      cleanListeners.push(() => card.removeEventListener('pointermove', onMove));
    });
  }

  // Keep existing 3-column scroll drift parallax on desktop
  mm.add(DESKTOP, () => {
    const triggers = [];

    [[1, 40], [2, -90], [3, -30]].forEach(([n, y]) => {
      const tw = gsap.to(`.pcol:nth-child(${n})`, {
        y,
        ease: 'none',
        scrollTrigger: {
          id: `saransh-work-drift-${n}`,
          trigger: grid,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      });
      if (tw.scrollTrigger) triggers.push(tw.scrollTrigger);
    });

    // Build directional convergence timelines for each row
    // Row 0: left from left, center from top, right from right
    // Row 1: left from left, center from bottom, right from right
    const rowConfigs = [
      {
        start: 'top 90%',
        end: 'top 18%',
        slots: [
          { col: 0, row: 0, x: -240, y: 24, rot: -6, at: 0.0 },
          { col: 2, row: 0, x: 240, y: 24, rot: 6, at: 0.04 },
          { col: 1, row: 0, x: 0, y: -210, rot: 0, at: 0.08 },
        ],
      },
      {
        start: 'top 28%',
        end: 'bottom 86%',
        slots: [
          { col: 0, row: 1, x: -240, y: 24, rot: -6, at: 0.0 },
          { col: 2, row: 1, x: 240, y: 24, rot: 6, at: 0.04 },
          { col: 1, row: 1, x: 0, y: 220, rot: 0, at: 0.08 },
        ],
      },
    ];

    rowConfigs.forEach((rowCfg, rIdx) => {
      const tl = gsap.timeline({
        defaults: { ease: 'power1.out' },
        scrollTrigger: {
          id: `saransh-work-row-${rIdx}`,
          trigger: grid,
          start: rowCfg.start,
          end: rowCfg.end,
          scrub: 0.65,
          invalidateOnRefresh: true,
        },
      });
      if (tl.scrollTrigger) triggers.push(tl.scrollTrigger);

      rowCfg.slots.forEach(({ col, row, x, y, rot, at }) => {
        const card = cols[col] ? $$('.pcard', cols[col])[row] : null;
        if (!card) return;
        const img = $('.pcard-media img, .pcard-media video', card);
        const details = $$('.pcard-kind, .pcard-desc, .pcard-tags, .pcard-foot', card);

        tl.fromTo(
          card,
          { x, y, rotation: rot, scale: 0.88, opacity: 0, filter: 'blur(6px)' },
          { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.88 },
          at,
        );

        // Counter-parallax image settle inside the card's clipped media frame
        if (img) {
          tl.fromTo(
            img,
            { scale: 1.28, x: -x * 0.14, y: -y * 0.14 },
            { scale: 1, x: 0, y: 0, duration: 0.92, ease: 'power2.out' },
            at,
          );
        }

        // Crisp inner detail glide trailing slightly behind the card frame
        if (details.length) {
          tl.fromTo(
            details,
            { y: 16, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.56, stagger: 0.05, ease: 'power2.out' },
            at + 0.22,
          );
        }
      });
    });

    return () => {
      triggers.forEach((t) => t.kill());
      gsap.set(allCards, { clearProps: 'transform,opacity,filter' });
      allCards.forEach((card) => {
        const img = $('.pcard-media img, .pcard-media video', card);
        if (img) gsap.set(img, { clearProps: 'transform' });
        gsap.set($$('.pcard-kind, .pcard-desc, .pcard-tags, .pcard-foot', card), { clearProps: 'transform,opacity' });
      });
    };
  });

  // Mobile single-column fallback: alternating subtle left/right scroll entrance
  mm.add(MOBILE, () => {
    const triggers = [];
    allCards.forEach((card, i) => {
      const fromX = i % 2 === 0 ? -56 : 56;
      const img = $('.pcard-media img, .pcard-media video', card);
      const tl = gsap.timeline({
        scrollTrigger: {
          id: `saransh-work-m-${i}`,
          trigger: card,
          start: 'top 92%',
          end: 'top 58%',
          scrub: 0.5,
        },
      });
      if (tl.scrollTrigger) triggers.push(tl.scrollTrigger);
      tl.fromTo(
        card,
        { x: fromX, opacity: 0, scale: 0.95 },
        { x: 0, opacity: 1, scale: 1, ease: 'power3.out', duration: 0.85 },
        0,
      );
      if (img) {
        tl.fromTo(img, { scale: 1.2 }, { scale: 1, ease: 'power3.out', duration: 0.9 }, 0);
      }
    });
    return () => {
      triggers.forEach((t) => t.kill());
      gsap.set(allCards, { clearProps: 'transform,opacity' });
    };
  });

  window.__workGridCleanup = () => {
    cleanListeners.forEach((fn) => fn());
    ScrollTrigger.getAll().forEach((st) => {
      if (typeof st.vars.id === 'string' && st.vars.id.startsWith('saransh-work-')) st.kill();
    });
  };
}

/* =========================================================
   JOURNEY — the section pins and the track slides sideways.
   Halfway along, the surface turns from olive to paper.
   ========================================================= */
function buildGraph(calendarOverride) {
  const graph = $('.graph');
  if (!graph) return;
  const cal = calendarOverride || practice.data?.calendar || {};
  const cols = 26;
  const rows = 7;
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const start = today - (((new Date(today).getUTCDay() + 6) % 7) + (cols - 1) * 7) * DAY;

  const seen = [];
  let sum26 = 0;
  let active26 = 0;
  for (let t = start; t <= today; t += DAY) {
    const cnt = cal[isoDay(t)] || 0;
    if (cnt > 0) { seen.push(cnt); sum26 += cnt; active26++; }
  }
  seen.sort((a, b) => a - b);
  const q = (f) => seen[Math.min(seen.length - 1, Math.floor(f * seen.length))] || 0;
  const cut = [q(.25), q(.5), q(.75)];
  const level = (cnt) => (!cnt ? 0 : cnt <= cut[0] ? 1 : cnt <= cut[1] ? 2 : cnt <= cut[2] ? 3 : 4);

  const metaEl = $('[data-jr="range"]');
  if (metaEl) metaEl.textContent = `${active26} active days · last 26w`;
  const totalEl = $('[data-jr="total"]');
  if (totalEl && sum26 > 0) totalEl.textContent = `${sum26} contributions`;

  const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const cells = [];
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const t = start + (c * 7 + r) * DAY;
      const cnt = t <= today ? (cal[isoDay(t)] || 0) : 0;
      const l = t <= today ? level(cnt) : 0;
      const title = t <= today ? `${cnt} contribution${cnt === 1 ? '' : 's'} · ${fmt.format(t)}` : '';
      cells.push({ r, c, l, title });
    }
  }
  // grid flows row by row, so order cells row-major
  cells.sort((a, b) => a.r - b.r || a.c - b.c);
  graph.replaceChildren(...cells.map(({ c, l, title }) => {
    const i = document.createElement('i');
    if (l) i.dataset.l = l;
    if (title) i.title = title;
    i.style.setProperty('--c', c);
    return i;
  }));
}

function journeyScroll() {
  const sec = $('.journey');
  const track = $('.hz-track');
  if (!sec || !track) return;
  const dist = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
  const tween = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: {
      trigger: '.hz-pin', start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: .7, anticipatePin: 1, invalidateOnRefresh: true,
    },
  });

  // Opposite deck entrances & kinetic counter-parallax
  $$('.jr-item, .jr-quote', track).forEach((el) => {
    const onScreen = el.getBoundingClientRect().left < innerWidth * .9;
    const isTop = !!el.closest('.jr-deck-top');
    const st = onScreen ? { trigger: sec, start: 'top 62%' } : { trigger: el, containerAnimation: tween, start: 'left 94%' };
    gsap.from(el, { y: isTop ? -44 : 56, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: st });
  });

  // Subtle vertical drift while scrolling horizontally
  $$('.jr-deck-top', track).forEach((el) => {
    gsap.fromTo(el, { y: -12 }, { y: 12, ease: 'none', scrollTrigger: { trigger: el, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
  });
  $$('.jr-deck-bot', track).forEach((el) => {
    gsap.fromTo(el, { y: 14 }, { y: -10, ease: 'none', scrollTrigger: { trigger: el, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
  });

  // Staggered C code lines reveal
  const codeCard = $('.jr-code', track);
  if (codeCard) {
    gsap.from($$('.cl', codeCard), {
      x: -18, opacity: 0, duration: .65, stagger: .09, ease: 'power3.out',
      scrollTrigger: { trigger: codeCard, containerAnimation: tween, start: 'left 86%' },
    });
  }

  // Hand-drawn signatures
  $$('.hz-sig', track).forEach((sig) => ScrollTrigger.create({
    trigger: sig, containerAnimation: tween, start: 'left 82%', once: true, onEnter: () => drawSignature(sig, { duration: 1.1 }),
  }));

  // GitHub contribution graph wave
  const graph = $('.graph', track);
  if (graph) {
    gsap.fromTo($$('i', graph), { scale: 0 }, {
      scale: 1, duration: .55, ease: 'back.out(2)', stagger: { each: .004, from: 'start' },
      scrollTrigger: { trigger: graph.closest('.jr-card'), containerAnimation: tween, start: 'left 88%' },
    });
  }

  // Number/display horizontal micro-parallax
  $$('.jr-origin-no, .jr-stat-num, .duo-name', track).forEach((el) => {
    gsap.fromTo(el, { xPercent: 10 }, { xPercent: -6, ease: 'none', scrollTrigger: { trigger: el, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
  });

  // Giant outlined years drift deep behind the chapters
  $$('.jr-year', track).forEach((y) => {
    gsap.fromTo(y, { xPercent: 16, yPercent: -6 }, { xPercent: -36, yPercent: 6, ease: 'none', scrollTrigger: { trigger: y.parentElement, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
  });

  // Claude × Codex split monolith reveal
  const duo = $('.jr-duo', track);
  if (duo) {
    gsap.timeline({ scrollTrigger: { trigger: duo, containerAnimation: tween, start: 'left 84%' } })
      .from($$('.duo-line > span', duo), { yPercent: 110, duration: 1.0, ease: 'expo.out', stagger: .12 }, .15)
      .from($('.duo-x', duo), { rotation: -180, scale: 0, duration: .85, ease: 'back.out(2)' }, .4)
      .from($$('.duo-marks svg', duo), { scale: 0, rotation: -90, duration: .8, ease: 'back.out(2.2)', stagger: .1 }, .35)
      .from($('.jr-duo-sub', duo), { opacity: 0, y: 10, duration: .65, ease: 'power3.out' }, .6);
  }

  // Scroll-drawn git branch graph
  const git = $('.git', track);
  if (git) {
    const W = 300;
    const at = (el, k = 'x') => +el.dataset[k] / W;
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: git.closest('.jr-card'), containerAnimation: tween, start: 'left 88%', end: 'right 60%', scrub: .6 },
    });
    $$('.git-path', git).forEach((p) => {
      const from = p.dataset.from ? at(p, 'from') : 0;
      const to = p.dataset.to ? at(p, 'to') : 1;
      tl.fromTo(p, { strokeDasharray: '1 1', strokeDashoffset: 1 }, { autoRound: false, strokeDashoffset: 0, duration: to - from }, from);
    });
    $$('.git-dot, .git-badge, .git-head', git).forEach((el) => {
      tl.fromTo(el, { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: .05, ease: 'back.out(3)' }, Math.max(0, at(el) - .02));
    });
    $$('.git-lbl[data-x]', git).forEach((el) => tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: .06 }, at(el)));
    tl.set({}, {}, 1);
  }

  tiltTiles();
}

// Cards lean towards the pointer, with a soft spotlight following it
function tiltTiles() {
  if (!FINE) return;
  $$('.jr-card').forEach((t) => {
    gsap.set(t, { transformPerspective: 1000 });
    const rx = gsap.quickTo(t, 'rotationX', { duration: .65, ease: 'power3' });
    const ry = gsap.quickTo(t, 'rotationY', { duration: .65, ease: 'power3' });
    t.addEventListener('pointermove', (e) => {
      const r = t.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      ry((x - .5) * 6);
      rx((.5 - y) * 6);
      t.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      t.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    });
    t.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
}

/* =========================================================
   BUILD / SOLVE — lime swooshes draw under each word and the
   giant braces slide in from the edges.
   ========================================================= */
function splitScene() {
  $$('.swoosh path').forEach((p) => { p.style.strokeDasharray = '1 2'; p.style.strokeDashoffset = '1.02'; });
  $$('.split-col').forEach((col) => {
    const st = { trigger: col, start: 'top 75%' };
    gsap.to($('.swoosh path', col), { autoRound: false, strokeDashoffset: 0, duration: .9, delay: .7, ease: 'power2.inOut', scrollTrigger: st });
    gsap.fromTo($('.split-go', col), { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 1.1, delay: .8, ease: 'expo.out', scrollTrigger: st });
  });
  [['.split-glyph-l', -45, -10], ['.split-glyph-r', 45, 10]].forEach(([sel, x, r]) => {
    gsap.fromTo(sel, { xPercent: x, rotate: r }, { xPercent: 0, rotate: 0, ease: 'none', scrollTrigger: { trigger: '.split', start: 'top bottom', end: 'center center', scrub: true } });
  });
}

/* =========================================================
   CONNECT — the cards start stacked, then fan out like a hand
   ========================================================= */
function shutterTransition() {
  // Always clean up any previous instance (prevents stale ScrollTriggers after Vite HMR)
  if (typeof window.__shutterCleanup === 'function') {
    try { window.__shutterCleanup(); } catch {}
    window.__shutterCleanup = null;
  }
  ScrollTrigger.getById('saransh-shutter')?.kill();

  const wrap = $('#shutter-transition');
  const stage = wrap && $('.shutter-stage', wrap);
  const hire = wrap && $('#hire', wrap);
  const beyond = wrap && $('#beyond', wrap);
  const slatsHost = wrap && $('.shutter-slats', wrap);
  if (!wrap || !stage || !hire || !beyond || !slatsHost) return;

  const c1 = $('.hcard-1', hire);
  const c2 = $('.hcard-2', hire);
  const c3 = $('.hcard-3', hire);

  const SLATS = 8;
  const mm = gsap.matchMedia();

  window.__shutterCleanup = () => {
    mm.revert();
    slatsHost.innerHTML = '';
    slatsHost.style.display = '';
    slatsHost.style.visibility = '';
    [c1, c2, c3].filter(Boolean).forEach((el) => {
      el.style.rotate = '';
      el.style.transform = '';
      el.style.opacity = '';
    });
    hire.style.visibility = '';
    hire.style.pointerEvents = '';
    beyond.style.visibility = '';
    beyond.style.transform = '';
    beyond.style.pointerEvents = '';
  };

  mm.add(DESKTOP, () => {
    if (REDUCED) {
      slatsHost.innerHTML = '';
      slatsHost.style.display = 'none';
      hire.style.visibility = 'hidden';
      hire.style.pointerEvents = 'none';
      [c1, c2, c3].filter(Boolean).forEach((el) => {
        el.style.rotate = '';
        el.style.transform = '';
        el.style.opacity = '1';
      });
      beyond.style.visibility = 'visible';
      beyond.style.transform = '';
      beyond.style.pointerEvents = 'auto';
      return;
    }

    // Ensure all hire content & cards start settled at their exact original CSS angles
    // BEFORE cloning #hire into the 8 shutter slats (so the slats always slice the settled collage).
    [c1, c2, c3].filter(Boolean).forEach((el) => {
      el.style.rotate = '';
      el.style.transform = '';
      el.style.opacity = '1';
    });
    gsap.set(['.hire-cap', '.hire-actions', '.hcard-1', '.hcard-2', '.hcard-3', '.hire-stamp'], {
      clearProps: 'opacity,transform',
    });

    // Build 8 vertical flex-column slats cloning settled #hire verbatim (mirrors SlatShutterHero structure)
    slatsHost.innerHTML = '';
    const slatEls = [];
    for (let i = 0; i < SLATS; i++) {
      const slat = document.createElement('div');
      slat.className = 'shutter-slat';
      slat.style.width = `${100 / SLATS}%`;

      const inner = document.createElement('div');
      inner.className = 'shutter-slat-inner';
      inner.style.width = `${SLATS * 100}%`;
      inner.style.left = `${-i * 100}%`;
      if (i > 0) inner.style.boxShadow = 'inset 1px 0 0 rgba(23,20,18,0.08)';

      const clone = hire.cloneNode(true);
      clone.removeAttribute('id');
      clone.removeAttribute('data-theme');
      clone.style.position = 'relative';
      clone.style.inset = 'auto';
      clone.style.width = '100%';
      clone.style.height = '100%';
      clone.style.minHeight = '100%';
      clone.style.visibility = '';
      clone.style.opacity = '1';
      clone.style.pointerEvents = 'none';
      clone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
      inner.appendChild(clone);

      slat.appendChild(inner);
      slatsHost.appendChild(slat);
      slatEls.push(slat);
    }

    // Clear CSS individual `rotate` ONLY on the live #hire cards (never on .hire-stamp "2027"
    // or the clones) so the Phase 1 entrance animates straight into -5deg, 4deg, -1.5deg.
    const cards = [
      { el: c1, start: 0.02, end: 0.16, fx: 110, fy: -90, fr: 6, tr: -5 },
      { el: c2, start: 0.16, end: 0.30, fx: 150, fy: 30, fr: -8, tr: 4 },
      { el: c3, start: 0.30, end: 0.44, fx: -70, fy: 120, fr: 6, tr: -1.5 },
    ].filter((c) => c.el);
    cards.forEach(({ el }) => { el.style.rotate = 'none'; });

    const mid = (SLATS - 1) / 2;
    const easeShutter = (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let lo = 0, hi = 1, t = x;
      for (let k = 0; k < 24; k++) {
        t = (lo + hi) * 0.5;
        const bx = 3 * (1 - t) * (1 - t) * t * 0.42 + 3 * (1 - t) * t * t * 0 + t * t * t;
        if (bx < x) lo = t;
        else hi = t;
      }
      return 3 * (1 - t) * (1 - t) * t * 0 + 3 * (1 - t) * t * t * 1 + t * t * t;
    };
    const power3Out = (t) => 1 - Math.pow(1 - t, 3);
    const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

    const SHUTTER_START = 0.50;
    const SHUTTER_END = 0.98;

    const apply = (p) => {
      // Phase 1 (0 -> 0.50): original card-by-card entrance (2027 stamp stays fixed at -10deg)
      cards.forEach(({ el, start, end, fx, fy, fr, tr }) => {
        const t = power3Out(clamp((p - start) / (end - start)));
        const x = fx * (1 - t);
        const y = fy * (1 - t);
        const r = fr + (tr - fr) * t;
        const s = 0.9 + 0.1 * t;
        el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})`;
        el.style.opacity = t.toFixed(4);
      });

      // Phase 2 (0.50 -> 0.98): Slat Shutter vertical split into #beyond
      if (p <= SHUTTER_START) {
        hire.style.visibility = 'visible';
        hire.style.pointerEvents = 'auto';
        slatsHost.style.display = 'none';
        beyond.style.visibility = 'hidden';
        beyond.style.pointerEvents = 'none';
        return;
      }

      if (p >= SHUTTER_END) {
        hire.style.visibility = 'hidden';
        hire.style.pointerEvents = 'none';
        slatsHost.style.display = 'none';
        beyond.style.visibility = 'visible';
        beyond.style.pointerEvents = 'auto';
        beyond.style.transform = 'scale(1)';
        return;
      }

      const sp = clamp((p - SHUTTER_START) / (SHUTTER_END - SHUTTER_START));
      hire.style.visibility = 'hidden';
      hire.style.pointerEvents = 'none';
      slatsHost.style.display = 'flex';
      slatsHost.style.visibility = 'visible';
      beyond.style.visibility = 'visible';
      beyond.style.pointerEvents = sp >= 0.72 ? 'auto' : 'none';

      // Reveal scale settling from 1.08 -> 1 behind the opening slats
      const rt = easeShutter(clamp((sp - 0.06) / 0.8));
      const scale = 1.08 - 0.08 * rt;
      beyond.style.transform = `scale(${scale.toFixed(4)})`;

      // Open vertical slats from the center outward, alternating up and down
      for (let i = 0; i < SLATS; i++) {
        const order = Math.abs(i - mid) / Math.max(mid, 1);
        const start = 0.06 + order * 0.16;
        const end = start + 0.48;
        const t = easeShutter(clamp((sp - start) / (end - start)));
        const dir = i % 2 === 0 ? -1 : 1;
        const yPct = dir * 105 * t;
        const sx = 1 - 0.18 * t;
        slatEls[i].style.transform = `translate3d(0, ${yPct.toFixed(3)}%, 0) scaleX(${sx.toFixed(4)})`;
      }
    };

    const st = ScrollTrigger.create({
      id: 'saransh-shutter',
      trigger: wrap,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.45,
      invalidateOnRefresh: true,
      onUpdate: (self) => apply(self.progress),
      onRefresh: (self) => apply(self.progress),
      onLeave: () => apply(1),
      onLeaveBack: () => apply(0),
    });

    apply(st.progress);

    return () => {
      st.kill();
      slatsHost.innerHTML = '';
      slatsHost.style.display = '';
      slatsHost.style.visibility = '';
      cards.forEach(({ el }) => {
        el.style.rotate = '';
        el.style.transform = '';
        el.style.opacity = '';
      });
      hire.style.visibility = '';
      hire.style.pointerEvents = '';
      beyond.style.visibility = '';
      beyond.style.transform = '';
      beyond.style.pointerEvents = '';
    };
  });

  mm.add(MOBILE, () => {
    if (REDUCED) return;
    [c1, c2, c3].filter(Boolean).forEach((card) => {
      gsap.from(card, {
        y: 60,
        opacity: 0,
        duration: 0.9,
        ease: 'expo.out',
        scrollTrigger: { trigger: card, start: 'top 88%' },
      });
    });
  });
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    if (typeof window.__shutterCleanup === 'function') {
      try { window.__shutterCleanup(); } catch {}
      window.__shutterCleanup = null;
    }
  });
}

function fanCards() {
  const fan = $('.fan');
  if (!fan) return;
  const wide = innerWidth > 900;
  const R = wide ? [-10, -5, 0, 5, 10] : [-3, 3, 0, -3, 3];
  const items = $$('.fan-item', fan);

  if (REDUCED || !wide) {
    gsap.set(fan, { '--s': 1 });
    gsap.set(items, { '--r': (i) => `${R[i] ?? 0}deg` });
    fadeUp('.connect-icon, .connect-sub, .connect-links', .08);
    return;
  }

  // Animate `--r` on `.fan-item` (always present in static HTML) so `.fcard` inherits it even when
  // the center PortraitArtCard portal mounts after initLegacyPortfolio.
  gsap.set(fan, { '--s': 0 });
  gsap.set(items, { '--r': '0deg' });

  const tl = gsap.timeline({
    paused: true,
    defaults: { ease: 'expo.out' },
  });
  tl.to(fan, { '--s': 1, duration: 1.05 }, 0)
    .to(items, { '--r': (i) => `${R[i] ?? 0}deg`, duration: 1.05 }, 0);

  ScrollTrigger.create({
    trigger: fan,
    start: 'top 82%',
    end: 'bottom 16%',
    onEnter: () => tl.timeScale(1).play(),
    onLeave: () => tl.timeScale(1.35).reverse(),
    onEnterBack: () => tl.timeScale(1).play(),
    onLeaveBack: () => tl.timeScale(1.35).reverse(),
  });

  fadeUp('.connect-icon, .connect-sub, .connect-links', .08);
}

/* =========================================================
   PRACTICE BOARD — live from Codolio. A rolling odometer over
   a year of practice: one scroll-driven progress value sweeps
   the calendar week by week and every counter follows it.
   Below, cards for platforms, difficulty, milestones, topics.
   The bundled snapshot paints first; live data replaces it.
   ========================================================= */
const practice = { data: null, p: 0, cells: [], cols: [], weeks: 0 };
const CODOLIO_CACHE = 'codolio-v1';
const DAY = 864e5;
const SVG_NS = 'http://www.w3.org/2000/svg';
const PLATFORM_COLORS = ['#ff4d2e', '#eeece5', '#ff8266', '#6b7280', '#9ea5b5', '#ffb09c'];
const DIFF_COLORS = { Easy: '#ff8266', Medium: '#ff4d2e', Hard: '#f4f1ea' };
const COUNT_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const ICONS = {
  trophy: '<path d="M7 4h10v4a5 5 0 0 1-10 0V4Z M7 6H4v1a3 3 0 0 0 3 3 M17 6h3v1a3 3 0 0 1-3 3 M12 13v4 M8 20h8"/>',
  badge: '<circle cx="12" cy="9" r="5"/><path d="M9 13.4 8 21l4-2 4 2-1-7.6"/>',
  cert: '<rect x="3.5" y="4.5" width="17" height="12" rx="1.5"/><path d="M7.5 9h9 M7.5 12h5"/><circle cx="16" cy="17.5" r="2.5"/>',
  code: '<path d="m8.5 8-4 4 4 4 M15.5 8l4 4-4 4 M13.5 6l-3 12"/>',
  flag: '<path d="M5.5 21V4 M5.5 4.5h11l-2.2 3.8 2.2 3.7h-11"/>',
};

const make = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};
const counter = (tag, cls, value) => { const n = make(tag, cls, value); n.dataset.num = value; return n; };
const isoDay = (t) => new Date(t).toISOString().slice(0, 10);

function getJSON(url, ms = 6000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { signal: ctrl.signal })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
    .finally(() => clearTimeout(timer));
}

const GH_USER = 'Inexpert-trifler';
const GH_CONTRIB_API = `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(GH_USER)}?y=all`;
const GH_CONTRIB_CACHE = 'gh-contrib-all-v2';

function summarizeGitHubWindow(json, year = 'last') {
  const list = json?.contributions;
  if (!Array.isArray(list) || !list.length) return null;

  const now = new Date();
  const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  let startMs;
  let endMs;

  if (year === 'last') {
    endMs = todayMs;
    const prev = new Date(todayMs);
    prev.setUTCFullYear(prev.getUTCFullYear() - 1);
    startMs = prev.getTime();
  } else {
    const yr = Number(year);
    startMs = Date.UTC(yr, 0, 1);
    endMs = Date.UTC(yr, 11, 31);
  }

  const calendar = {};
  let total = 0;
  let activeDays = 0;
  let maxStreak = 0;
  let curStreak = 0;

  const startIso = isoDay(startMs);
  const endIso = isoDay(endMs);
  const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));

  sorted.forEach((d) => {
    const c = Math.max(0, Math.round(+d.count || 0));
    calendar[d.date] = c;
    if (d.date < startIso || d.date > endIso) return;
    if (c > 0) {
      total += c;
      activeDays++;
      curStreak++;
      if (curStreak > maxStreak) maxStreak = curStreak;
    } else {
      curStreak = 0;
    }
  });

  // Align window to full Sunday/Monday columns like GitHub
  const startAlign = startMs - (((new Date(startMs).getUTCDay() + 6) % 7) * DAY);
  return {
    year,
    startMs: startAlign,
    endMs,
    total,
    submissions: total,
    activeDays,
    maxStreak,
    calendar,
    platforms: [],
    difficulty: { easy: 0, medium: 0, hard: 0, fundamentals: 0, competitive: 0 },
    topics: [],
  };
}

function renderYearButtons() {
  const wrap = $('.heat-years');
  if (!wrap) return;
  const totals = practice.raw?.total || {};
  const years = Object.keys(totals)
    .filter((y) => /^\d{4}$/.test(y))
    .sort((a, b) => Number(b) - Number(a));
  const opts = ['last', ...years];
  wrap.replaceChildren(...opts.map((y) => {
    const btn = make('button', 'heat-year-btn', y === 'last' ? 'Last year' : y);
    btn.type = 'button';
    const active = (practice.year || 'last') === y;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
    btn.addEventListener('click', () => {
      if (practice.year === y) return;
      practice.year = y;
      const next = summarizeGitHubWindow(practice.raw, y);
      if (next) {
        setPractice(next);
        renderPractice(1);
        renderYearButtons();
      }
    });
    return btn;
  }));
}

async function initWorkRepos() {
  const work = $('#work');
  if (!work) return;
  const cols = $$('.pcol', work);
  const domCards = $$('.pcard', work);
  if (!domCards.length) return;

  // Map slots row-major so top row = [01, 02, 03] and bottom row = [04, 05, 06]
  const orderedCards = cols.length === 3
    ? [
        ...cols.map((c) => $$('.pcard', c)[0]),
        ...cols.map((c) => $$('.pcard', c)[1]),
      ].filter(Boolean)
    : domCards;

  const PINNED_GAMES = [
    {
      name: 'Race-For-Real',
      html_url: 'https://github.com/Inexpert-trifler/Race-For-Real',
      homepage: 'https://race-for-real.saranshh-yadav.workers.dev',
      language: 'TypeScript',
      description: '',
      topics: [],
      pushed_at: '2026-12-26T07:24:53Z',
      __image: '/games/race-for-real.webp',
      __video: '/games/race-for-real.mp4',
    },
    {
      name: 'Real-fly-hit',
      html_url: 'https://github.com/Inexpert-trifler/Real-fly-hit',
      homepage: 'https://real-fly-hit-seven.vercel.app',
      language: 'JavaScript',
      description: '',
      topics: [],
      pushed_at: '2026-12-25T10:23:07Z',
      __image: '/games/real-fly-hit.jpg?v=4',
      __video: '/games/real-fly-hit.mp4?v=4',
    },
    {
      name: 'running-IRL',
      html_url: 'https://github.com/Inexpert-trifler/running-IRL',
      homepage: 'https://running-irl.vercel.app',
      language: 'JavaScript',
      description: '',
      topics: [],
      pushed_at: '2026-12-25T07:49:58Z',
      __image: '/games/running-irl.jpg?v=2',
      __video: '/games/running-irl.mp4',
    },
  ];
  const pinnedNames = new Set(PINNED_GAMES.map((g) => g.name.toLowerCase()));

  const CACHE_KEY = 'gh-repos-Inexpert-trifler-v2';
  let repos = null;
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (cached && Date.now() - cached.at < 15 * 60 * 1000 && Array.isArray(cached.repos)) {
      repos = cached.repos;
    }
  } catch { }

  if (!repos) {
    try {
      const res = await fetch('https://api.github.com/users/Inexpert-trifler/repos?sort=updated&per_page=100');
      if (res.ok) {
        const raw = await res.json();
        if (Array.isArray(raw)) {
          repos = raw
            .filter((r) => r && !r.fork && r.name !== 'Saransh.dump')
            .sort((a, b) => (b.homepage ? 1 : 0) - (a.homepage ? 1 : 0) || new Date(b.pushed_at) - new Date(a.pushed_at));
          try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), repos })); } catch { }
        }
      }
    } catch { }
  }

  const allRepos = Array.isArray(repos) ? repos : [];

  const totalText = $('.work-more-text', work);
  if (totalText && allRepos.length) {
    totalText.innerHTML = `${allRepos.length}+ public repositories and counting,<br>all of them open on GitHub`;
  }

  // Always pin the 3 games across the top row (01-03), then SignalX-Hackathon (04),
  // ResumeOS (05), and the Design & Creative Vault card (06) across the bottom row.
  const PINNED_BOTTOM = [
    {
      name: 'SignalX-Hackathon',
      html_url: 'https://github.com/Inexpert-trifler/SignalX-Hackathon',
      homepage: 'https://signal-x-hackathon.vercel.app',
      language: 'TypeScript',
      description: '',
      topics: [],
      pushed_at: '2026-05-20T18:23:15Z',
      __image: '/games/signalx.jpg?v=2',
      __video: '/games/signalx.mp4?v=2',
    },
    {
      name: 'ResumeOS',
      html_url: 'https://github.com/Inexpert-trifler/ResumeOS',
      homepage: 'https://resume-os-six.vercel.app',
      language: 'TypeScript',
      description: '',
      topics: [],
      pushed_at: '2026-11-25T10:26:21Z',
      __image: '/games/resumeos.jpg?v=2',
      __video: '/games/resumeos.mp4?v=2',
    },
  ];

  const VAULT_CARD = {
    name: 'Design & UI Vault',
    html_url: 'https://www.behance.net/saranshyadav13',
    homepage: 'https://www.behance.net/saranshyadav13',
    language: 'UI & Creative',
    description: 'UI/UX design systems, branding concepts, visual explorations, and creative side work.',
    topics: ['UI Design', 'Behance', 'Visuals'],
    pushed_at: '2026-12-27T00:00:00Z',
    __image: '/games/design-vault.jpg',
    __video: '/games/design-vault.mp4',
    __isVault: true,
  };

  const VAULT_ITEMS = [
    {
      title: 'Behance · UI & Visual Design',
      label: 'behance.net/saranshyadav13',
      href: 'https://www.behance.net/saranshyadav13',
    },
  ];

  function openWorkVault() {
    if (document.getElementById('work-vault-modal')) return;
    const backdrop = document.createElement('div');
    backdrop.id = 'work-vault-modal';
    backdrop.className = 'work-vault-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Design and Creative Work Vault');
    backdrop.innerHTML = `
      <div class="work-vault-dialog">
        <div class="work-vault-head">
          <div>
            <p class="work-vault-eyebrow"><span class="dot"></span>Creative Vault</p>
            <h3 class="work-vault-title">Design &amp; UI Work</h3>
          </div>
          <button type="button" class="work-vault-close" aria-label="Close vault">×</button>
        </div>
        <div class="work-vault-list">
          ${VAULT_ITEMS.map((item) => `
            <a class="work-vault-row" href="${item.href}" target="_blank" rel="noopener">
              <span class="work-vault-row-left">
                <span class="work-vault-bullet" aria-hidden="true"></span>
                <span class="work-vault-row-title">${item.title}</span>
              </span>
              <span class="work-vault-row-link">${item.label}<span aria-hidden="true">↗</span></span>
            </a>
          `).join('')}
        </div>
      </div>
    `;
    const close = () => {
      backdrop.classList.remove('is-open');
      window.removeEventListener('keydown', onKey);
      setTimeout(() => backdrop.remove(), 260);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
    $('.work-vault-close', backdrop)?.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    document.body.appendChild(backdrop);
    requestAnimationFrame(() => backdrop.classList.add('is-open'));
  }

  const resolveRepo = (fallback, extra = {}) => {
    const live = allRepos.find((r) => r.name.toLowerCase() === fallback.name.toLowerCase());
    return {
      ...(live || fallback),
      homepage: (live && live.homepage) || fallback.homepage,
      ...extra,
    };
  };

  const topRow = PINNED_GAMES.map((g) =>
    resolveRepo(g, { __isGame: true, __image: g.__image, __video: g.__video }),
  );
  const bottomRow = [
    ...PINNED_BOTTOM.map((r) => resolveRepo(r, { __image: r.__image, __video: r.__video })),
    VAULT_CARD,
  ];
  const selected = [...topRow, ...bottomRow].slice(0, orderedCards.length);

  selected.forEach((repo, i) => {
    const card = orderedCards[i];
    if (!card) return;
    const liveUrl = repo.homepage && /^https?:\/\//i.test(repo.homepage) ? repo.homepage : '';
    const primaryUrl = liveUrl || repo.html_url;
    const media = $('.pcard-media', card);
    if (media) {
      media.href = primaryUrl;
      media.setAttribute('aria-label', repo.__isVault ? 'Open Design & UI Vault' : `Open ${repo.name}`);
      if (repo.__video) {
        let vid = $('video', media);
        if (!vid) {
          const oldImg = $('img', media);
          vid = document.createElement('video');
          vid.autoplay = true;
          vid.loop = true;
          vid.muted = true;
          vid.playsInline = true;
          vid.preload = 'metadata';
          if (oldImg) oldImg.replaceWith(vid);
          else media.prepend(vid);
        }
        vid.poster = repo.__image || '';
        vid.src = repo.__video;
        vid.play().catch(() => {});
      } else {
        const img = $('img', media);
        if (img) {
          img.src = repo.__image || `https://opengraph.githubassets.com/1/Inexpert-trifler/${encodeURIComponent(repo.name)}`;
          img.alt = repo.__image ? `${repo.name} preview` : `${repo.name} GitHub repository preview`;
          img.style.objectPosition = repo.__image ? 'center' : '';
        }
      }
      if (repo.__isVault) {
        const viewPill = $('.pcard-view', media);
        if (viewPill) viewPill.innerHTML = 'Open Vault<svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M3 11L11 3M11 3H4.5M11 3v6.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        media.onclick = (e) => { e.preventDefault(); openWorkVault(); };
      } else {
        media.onclick = null;
      }
    }
    const kind = $('.pcard-kind', card);
    if (kind) {
      const num = String(i + 1).padStart(2, '0');
      const role = repo.__isGame ? `Game · ${repo.language || 'Web'}` : (repo.language || 'Project');
      kind.innerHTML = `<span>${num}</span>${role}`;
    }
    const desc = $('.pcard-desc', card);
    if (desc) {
      desc.textContent = repo.description || `${repo.name} — built and shipped on GitHub (${repo.language || 'Open Source'}).`;
    }
    const tags = $('.pcard-tags', card);
    if (tags) {
      const base = repo.__isGame ? ['Game', repo.language] : repo.__isVault ? [] : [repo.language];
      const list = [...new Set([...base, ...(Array.isArray(repo.topics) ? repo.topics.slice(0, repo.__isVault ? 3 : 2) : [])].filter(Boolean))];
      const finalTags = list.length ? list : ['GitHub', 'Open Source'];
      tags.innerHTML = finalTags.map((t) => `<li>${t}</li>`).join('');
    }
    const links = $('.pcard-links', card);
    if (links) {
      if (repo.__isVault) {
        links.innerHTML = `<a href="#work-vault" data-open-vault>Open Vault<span aria-hidden="true">↗</span></a><a href="${repo.html_url}" target="_blank" rel="noopener">Behance<span aria-hidden="true">↗</span></a>`;
        $('[data-open-vault]', links)?.addEventListener('click', (e) => { e.preventDefault(); openWorkVault(); });
      } else {
        links.innerHTML = `${liveUrl ? `<a href="${liveUrl}" target="_blank" rel="noopener">Live site<span aria-hidden="true">↗</span></a>` : ''}<a href="${repo.html_url}" target="_blank" rel="noopener">Code<span aria-hidden="true">↗</span></a>`;
      }
    }
    const label = $('.pcard-label', card);
    if (label) {
      const yr = repo.pushed_at ? new Date(repo.pushed_at).getFullYear() : 2026;
      label.innerHTML = `<b>${repo.name}</b><span>${yr}</span>`;
    }
  });
}

function bootPractice() {
  if (!$('.practice')) return;
  practice.year = 'last';
  let raw = null;
  let fresh = false;
  try {
    const cached = JSON.parse(localStorage.getItem(GH_CONTRIB_CACHE) || 'null');
    if (cached?.raw?.contributions?.length && Date.now() - cached.at < 3600e3) {
      raw = cached.raw;
      fresh = true;
    }
  } catch { /* storage blocked */ }

  if (raw) {
    practice.raw = raw;
    setPractice(summarizeGitHubWindow(raw, practice.year));
    renderYearButtons();
  } else {
    const now = new Date();
    const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const prev = new Date(todayMs);
    prev.setUTCFullYear(prev.getUTCFullYear() - 1);
    setPractice({
      year: 'last',
      startMs: prev.getTime(),
      endMs: todayMs,
      total: 1314,
      submissions: 1314,
      activeDays: 192,
      maxStreak: 0,
      calendar: {},
      platforms: [],
      difficulty: { easy: 0, medium: 0, hard: 0, fundamentals: 0, competitive: 0 },
      topics: [],
    });
  }
  heatTip();
  if (!fresh) refreshCodolio();

  let timer = 0;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (heatWeeks() !== practice.weeks) { buildHeat(); renderPractice(practice.p); } }, 200);
  });
}

async function refreshCodolio() {
  const json = await getJSON(GH_CONTRIB_API, 8000);
  if (!json?.contributions?.length) return;
  practice.raw = json;
  try { localStorage.setItem(GH_CONTRIB_CACHE, JSON.stringify({ at: Date.now(), raw: json })); } catch { /* ignore */ }
  const data = summarizeGitHubWindow(json, practice.year || 'last');
  if (!data) return;
  setPractice(data);
  renderYearButtons();
  ScrollTrigger.refresh();
}

function setPractice(data) {
  practice.data = data;
  const shown = data.platforms.filter((p) => p.solved > 0);
  $$('[data-codolio="total"]').forEach((el) => { el.textContent = data.total; });
  const words = $('[data-codolio="platforms"]');
  if (words) words.textContent = `${COUNT_WORDS[shown.length] || shown.length} platform${shown.length === 1 ? '' : 's'}`;
  buildOdo(data.total);
  buildHeat();
  buildGraph(data.calendar);
  renderPlatforms(shown);
  renderDifficulty(data.difficulty);
  renderMilestones(data);
  renderTopics(data.topics);
  renderPractice(practice.p);
}

function buildOdo(total) {
  const odo = $('.odo');
  if (!odo) return;
  odo.setAttribute('aria-label', `${total} problems solved`);
  const n = String(total).length;
  if (practice.cols.length === n) return;
  odo.replaceChildren(...Array.from({ length: n }, () => {
    const col = make('span', 'odo-col');
    for (let d = 0; d < 10; d++) col.append(make('span', '', d));
    return col;
  }));
  practice.cols = $$('.odo-col', odo);
}

function heatWeeks() {
  const w = $('.heat-grid')?.clientWidth || 0;
  return Math.max(16, Math.min(53, Math.floor(w / 13)));
}

// One column per week (Monday on top), showing exactly 1 year matching GitHub.
function buildHeat() {
  const grid = $('.heat-grid');
  const months = $('.heat-months');
  if (!grid || !practice.data) return;
  const weeks = heatWeeks();
  practice.weeks = weeks;
  const cal = practice.data.calendar || {};
  const now = new Date();
  const todayDefault = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const endDay = practice.data.endMs ?? todayDefault;
  const start = practice.data.startMs
    ? endDay - (((new Date(endDay).getUTCDay() + 6) % 7) + (weeks - 1) * 7) * DAY
    : endDay - (((new Date(endDay).getUTCDay() + 6) % 7) + (weeks - 1) * 7) * DAY;

  const seen = [];
  for (let t = start; t <= endDay; t += DAY) if (cal[isoDay(t)]) seen.push(cal[isoDay(t)]);
  seen.sort((a, b) => a - b);
  const q = (f) => seen[Math.min(seen.length - 1, Math.floor(f * seen.length))] || 0;
  const cut = [q(.25), q(.5), q(.75)];
  const level = (c) => (!c ? 0 : c <= cut[0] ? 1 : c <= cut[1] ? 2 : c <= cut[2] ? 3 : 4);

  const frag = document.createDocumentFragment();
  const cells = [];
  const span = weeks - 1 + 6 * .3;
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < 7; d++) {
      const t = start + (w * 7 + d) * DAY;
      const el = make('i', 'hc');
      frag.append(el);
      if (t > endDay || (practice.data.year !== 'last' && t < Date.UTC(Number(practice.data.year), 0, 1))) {
        el.classList.add('is-future');
        continue;
      }
      const c = cal[isoDay(t)] || 0;
      el.dataset.l = level(c);
      el.dataset.t = t;
      el.dataset.c = c;
      cells.push({ el, c, t: ((w + d * .3) / span) * .94, on: false, hot: false });
    }
  }
  grid.style.setProperty('--weeks', weeks);
  grid.replaceChildren(frag);
  practice.cells = cells;

  if (months) {
    const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
    const marks = [];
    for (let w = 0; w < weeks; w++) {
      const t = start + w * 7 * DAY;
      if (w === 0 || new Date(t).getUTCMonth() !== new Date(t - 7 * DAY).getUTCMonth()) marks.push([w, t]);
    }
    if (marks.length > 1 && marks[1][0] < 3) marks.shift();
    months.style.setProperty('--weeks', weeks);
    months.replaceChildren(...marks.map(([w, t]) => {
      const s = make('span', '', fmt.format(t));
      s.style.gridColumnStart = w + 1;
      return s;
    }));
  }

  const range = $('[data-codolio="range"]');
  if (range) {
    const yr = practice.data.year;
    if (yr && yr !== 'last') {
      range.textContent = `Jan–Dec ${yr} · @${GH_USER}`;
    } else {
      const fmtR = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
      range.textContent = `${fmtR.format(start)} – ${fmtR.format(endDay)}`;
    }
  }
}

function renderPractice(p) {
  practice.p = p;
  let days = 0; let subs = 0; let allDays = 0; let allSubs = 0;
  practice.cells.forEach((c) => {
    const on = p > 0 && c.t <= p;
    const hot = on && c.c > 0 && p < 1 && p - c.t < .03;
    if (on !== c.on) { c.on = on; c.el.classList.toggle('on', on); }
    if (hot !== c.hot) { c.hot = hot; c.el.classList.toggle('hot', hot); }
    if (c.c) { allDays++; allSubs += c.c; if (on) { days++; subs += c.c; } }
  });
  const d = practice.data;
  if (!d) return;
  // counters climb with the calendar, so busy months move them faster
  const fs = allSubs ? subs / allSubs : p;
  const fd = allDays ? days / allDays : p;
  setOdo(Math.round(d.total * fs));
  const put = (k, v) => { const el = $(`[data-heat="${k}"]`); if (el) el.textContent = v; };
  put('days', Math.round(d.activeDays * fd));
  put('subs', Math.round(d.submissions * fs));
  put('streak', Math.round(d.maxStreak * fd));
}

function setOdo(n) {
  const digits = String(n).padStart(practice.cols.length, '0');
  const firstReal = digits.search(/[1-9]/);
  practice.cols.forEach((col, i) => {
    col.style.transform = `translateY(${-+digits[i] * 10}%)`;
    col.classList.toggle('is-lead', i < (firstReal < 0 ? digits.length - 1 : firstReal));
  });
}

function practiceScroll(pinned) {
  const state = { p: practice.p };
  const draw = () => renderPractice(state.p);
  // Pinned (big screens): the year fills in as you scroll through the pin.
  // Unpinned (phones, tablets, short windows): the counter and calendar sit on
  // screen together, so the fill plays once by itself and always lands on the full total.
  const tween = pinned
    ? gsap.to(state, {
      p: 1, ease: 'none', onUpdate: draw,
      scrollTrigger: { trigger: '.practice-pin', start: 'top top', end: '+=110%', pin: true, scrub: .5, anticipatePin: 1 },
    })
    : gsap.to(state, {
      p: 1, duration: 2.4, ease: 'power2.inOut', onUpdate: draw,
      scrollTrigger: { trigger: '.heat-card', start: 'top 92%', once: true },
    });
  return () => { tween.scrollTrigger?.kill(); tween.kill(); };
}

function heatTip() {
  const grid = $('.heat-grid');
  const tip = $('.heat-tip');
  const card = $('.heat-card');
  if (!grid || !card || !FINE) return;
  if (tip) tip.style.display = 'none';

  const fmtShort = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const D = 88;
  const half = D / 2;

  const lens = make('div', 'prism-lens');
  lens.setAttribute('aria-hidden', 'true');
  const squash = make('div', 'prism-lens-squash');
  const inner = make('div', 'prism-lens-inner');
  const cellsWrap = make('div', 'prism-lens-cells');
  const readout = make('div', 'prism-lens-readout');
  const countEl = make('b', 'prism-lens-count', '0');
  const dateEl = make('span', 'prism-lens-date', '');
  readout.append(countEl, dateEl);
  inner.append(cellsWrap, readout);
  const gloss = make('div', 'prism-lens-gloss');
  squash.append(inner, gloss);
  lens.append(squash);
  card.append(lens);

  const cellNodes = [];
  for (let i = 0; i < 9; i++) {
    const sq = make('i', 'prism-sq');
    cellNodes.push(sq);
    cellsWrap.append(sq);
  }

  const s = { x: NaN, y: NaN, vx: 0, vy: 0, tx: 0, ty: 0, raf: 0, last: 0 };
  const paint = () => {
    const speed = Math.min(Math.hypot(s.vx, s.vy) / 550, 4);
    const stretch = Math.min(speed * 0.065, 0.2);
    const angle = (Math.atan2(s.vy, s.vx) * 180) / Math.PI;
    const ca = Math.min(3.2, speed * 0.9);
    lens.style.transform = `translate3d(${s.x - half}px, ${s.y - half}px, 0)`;
    squash.style.transform = `rotate(${angle}deg) scale(${1 + stretch}, ${1 - stretch * 0.5}) rotate(${-angle}deg)`;
    readout.style.textShadow = ca > 0.25
      ? `${ca.toFixed(2)}px 0 0 rgba(255,77,46,0.75), ${(-ca).toFixed(2)}px 0 0 rgba(90,200,255,0.65)`
      : 'none';
  };

  const step = (now) => {
    const dt = Math.min((now - s.last) / 1000, 1 / 30);
    s.last = now;
    s.vx += (190 * (s.tx - s.x) - 21 * s.vx) * dt;
    s.vy += (190 * (s.ty - s.y) - 21 * s.vy) * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    paint();
    if (Math.hypot(s.tx - s.x, s.ty - s.y) < 0.08 && Math.hypot(s.vx, s.vy) < 0.6) {
      s.x = s.tx; s.y = s.ty; s.vx = 0; s.vy = 0;
      paint();
      s.raf = 0;
      return;
    }
    s.raf = requestAnimationFrame(step);
  };

  const levelColors = [
    'rgba(240,238,232,0.08)',
    'rgba(255,77,46,0.24)',
    'rgba(255,77,46,0.46)',
    'rgba(255,77,46,0.72)',
    '#ff4d2e',
  ];

  grid.addEventListener('pointerover', (e) => {
    const c = e.target.closest('.hc[data-t]');
    if (!c) return;
    const n = +c.dataset.c || 0;
    const l = +c.dataset.l || 0;
    countEl.textContent = String(n);
    dateEl.textContent = fmtShort.format(+c.dataset.t);
    countEl.style.color = l >= 3 ? '#ffffff' : '#f0eee8';
    dateEl.style.color = l >= 3 ? 'rgba(255,255,255,0.85)' : '#b4bac7';

    // Mirror the 3×3 neighborhood of the hovered cell inside the lens
    const all = Array.from(grid.children);
    const idx = all.indexOf(c);
    const col = Math.floor(idx / 7);
    const row = idx % 7;
    let k = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = row + dr;
        const nc = col + dc;
        const nb = nr >= 0 && nr < 7 && nc >= 0 ? all[nc * 7 + nr] : null;
        const lv = nb && nb.dataset.l ? +nb.dataset.l : 0;
        const sq = cellNodes[k++];
        sq.style.background = nb && !nb.classList.contains('is-future') ? levelColors[lv] : 'transparent';
        sq.classList.toggle('is-center', dr === 0 && dc === 0);
      }
    }

    const r = c.getBoundingClientRect();
    const kRect = card.getBoundingClientRect();
    s.tx = r.left - kRect.left + r.width / 2;
    s.ty = r.top - kRect.top + r.height / 2;
    if (!Number.isFinite(s.x)) { s.x = s.tx; s.y = s.ty; paint(); }
    lens.classList.add('is-on');
    if (!s.raf) { s.last = performance.now(); s.raf = requestAnimationFrame(step); }
  });

  grid.addEventListener('pointerleave', () => {
    lens.classList.remove('is-on');
  });
}

function renderPlatforms(list) {
  const bar = $('.split-bar');
  const ul = $('.plat-list');
  if (!bar || !ul) return;
  const total = list.reduce((s, p) => s + p.solved, 0) || 1;
  const focus = (key) => {
    bar.classList.toggle('has-focus', !!key);
    $$('.seg', bar).forEach((s) => s.classList.toggle('is-focus', s.dataset.key === key));
  };
  bar.replaceChildren(...list.map((p, i) => {
    const s = make('span', 'seg');
    s.dataset.key = p.key;
    s.style.cssText = `--v:${p.solved};--c:${PLATFORM_COLORS[i % PLATFORM_COLORS.length]};--i:${i}`;
    return s;
  }));
  ul.replaceChildren(...list.map((p, i) => {
    const a = make('a', 'plat');
    a.href = p.url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.style.setProperty('--c', PLATFORM_COLORS[i % PLATFORM_COLORS.length]);
    a.setAttribute('aria-label', `${p.name}: ${p.solved} problems solved. Open profile`);
    const name = make('span', 'plat-name');
    name.append(make('b', '', p.name));
    if (p.handle) name.append(make('small', '', `@${p.handle}`));
    a.append(make('i', 'plat-chip'), name, make('span', 'plat-share', `${Math.round((p.solved / total) * 100)}%`), counter('b', 'plat-num', p.solved), make('span', 'plat-go', '↗'));
    a.addEventListener('pointerenter', () => focus(p.key));
    a.addEventListener('pointerleave', () => focus(null));
    const li = make('li');
    li.append(a);
    return li;
  }));
}

function renderDifficulty(d) {
  const segs = [['Easy', d.easy], ['Medium', d.medium], ['Hard', d.hard]].filter(([, v]) => v > 0);
  const dsa = segs.reduce((s, [, v]) => s + v, 0);
  const C = 2 * Math.PI * 50;
  const gap = segs.length > 1 ? 2.4 : 0;
  let off = 0;
  $('.donut-segs')?.replaceChildren(...segs.map(([name, v], i) => {
    const c = document.createElementNS(SVG_NS, 'circle');
    Object.entries({ cx: 60, cy: 60, r: 50, fill: 'none', 'stroke-width': 11, class: 'donut-seg', 'stroke-dashoffset': (-off).toFixed(2) })
      .forEach(([k, val]) => c.setAttribute(k, val));
    c.style.cssText = `--len:${Math.max(.5, (v / dsa) * C - gap).toFixed(2)};--c:${DIFF_COLORS[name]};--i:${i}`;
    off += (v / dsa) * C;
    return c;
  }));
  const mid = $('.donut-mid b');
  if (mid) { mid.textContent = dsa; mid.dataset.num = dsa; }

  $('.diff-legend')?.replaceChildren(...segs.map(([name, v]) => {
    const li = make('li');
    li.style.setProperty('--c', DIFF_COLORS[name]);
    li.append(make('i'), make('span', 'diff-name', name), counter('b', 'diff-num', v), make('em', 'diff-pct', `${Math.round((v / dsa) * 100)}%`));
    return li;
  }));

  const extra = [
    ['Fundamentals', d.fundamentals, d.fundamentalsFrom],
    ['Competitive', d.competitive, d.competitiveFrom],
  ].filter(([, v]) => v > 0);
  $('.diff-extra')?.replaceChildren(...extra.map(([name, v, from]) => {
    const box = make('div', 'diff-x');
    box.append(counter('b', '', v), make('span', 'caption', name), make('small', '', (from || []).join(' · ')));
    return box;
  }));
}

function renderMilestones(d) {
  const ul = $('.ms-list');
  if (!ul) return;
  const items = [];
  if (d.contests) items.push(['trophy', `${d.contests === 1 ? 'Contest' : 'Contests'} entered`, `On ${d.contestsOn.join(' & ')}`, d.contests]);
  d.badges.forEach((b) => items.push(['badge', b.name, `${b.platform} badge`]));
  d.certificates.forEach((c) => items.push(['cert', c.name, `${c.platform} certificate`]));
  if (d.languages.length) items.push(['code', d.languages.join(' · '), 'Languages I solve in']);
  if (d.firstDay) {
    const since = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(Date.parse(d.firstDay));
    items.push(['flag', `Since ${since}`, 'First tracked submission']);
  }
  ul.replaceChildren(...items.slice(0, 6).map(([icon, title, sub, value]) => {
    const li = make('li', 'ms');
    const ic = make('span', 'ms-icon');
    ic.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[icon]}</svg>`;
    const txt = make('span', 'ms-txt');
    txt.append(make('b', '', title), make('span', '', sub));
    li.append(ic, txt);
    if (value !== undefined) li.append(counter('span', 'ms-val', value));
    return li;
  }));
}

function renderTopics(topics) {
  const ol = $('.topics');
  if (!ol) return;
  const top = topics.slice(0, 8);
  const max = top[0]?.[1] || 1;
  const meta = $('[data-codolio="topics"]');
  if (meta) meta.textContent = `${topics.length} topics covered`;
  ol.replaceChildren(...top.map(([name, n], i) => {
    const li = make('li', 'tp');
    li.style.cssText = `--w:${(n / max).toFixed(3)};--i:${i}`;
    const bar = make('span', 'tp-bar');
    bar.append(make('i'));
    li.append(make('span', 'tp-name', name), bar, counter('b', 'tp-num', n));
    return li;
  }));
}

// Cards draw their bars and count their numbers the first time they show
function revealCard(card) {
  if (card.classList.contains('is-in')) return;
  card.classList.add('is-in');
  if (REDUCED) return;
  $$('[data-num]', card).forEach((el) => {
    const to = +el.dataset.num || 0;
    const o = { v: 0 };
    gsap.to(o, { v: to, duration: 1.8, ease: 'expo.out', onUpdate: () => { el.textContent = Math.round(o.v); } });
  });
}

function practiceCards() {
  $$('.ps-bento .ps-card').forEach((card, i) => {
    gsap.from(card, { y: 90, opacity: 0, duration: 1.4, ease: 'expo.out', delay: (i % 2) * .1, scrollTrigger: { trigger: card, start: 'top 92%' } });
    ScrollTrigger.create({ trigger: card, start: 'top 78%', once: true, onEnter: () => revealCard(card) });
  });
}

/* =========================================================
   LIVE NUMBERS — GitHub profile stats. HTML values are the
   fallback; the result is cached for an hour to respect
   GitHub's rate limit.
   ========================================================= */
const GH = 'Inexpert-trifler';

async function loadLiveNumbers() {
  let data = null;
  try {
    const cached = JSON.parse(localStorage.getItem('live-numbers') || 'null');
    if (cached && Date.now() - cached.at < 3600e3) data = cached.data;
  } catch { /* storage blocked */ }

  if (!data) {
    const [user, repos] = await Promise.all([
      getJSON(`https://api.github.com/users/${GH}`),
      getJSON(`https://api.github.com/users/${GH}/repos?per_page=100`),
    ]);
    data = {};
    if (user) { data.repos = user.public_repos; data.followers = user.followers; }
    if (Array.isArray(repos)) {
      const own = repos.filter((r) => !r.fork);
      data.stars = own.reduce((s, r) => s + (r.stargazers_count || 0), 0);
      data.deploys = own.filter((r) => /^https?:\/\//.test(r.homepage || '')).length;
    }
    if (Object.keys(data).length) {
      try { localStorage.setItem('live-numbers', JSON.stringify({ at: Date.now(), data })); } catch { /* ignore */ }
    }
  }

  ['repos', 'followers', 'stars', 'deploys'].forEach((k) => {
    if (!(data[k] > 0)) return;
    $$(`[data-gh="${k}"]`).forEach((el) => { el.dataset.count = data[k]; if (el.dataset.done) el.textContent = data[k]; });
  });
}

// The résumé button appears only once public/resume.pdf exists

/* =========================================================
   BACKGROUNDS — raw WebGL
   1) one fixed canvas eases between each section's colours
      and draws slow, thin contour lines;
   2) the hero's own canvas: glowing lime contours that bend
      around the cursor.
   ========================================================= */
const THEMES = {
  paper: { bg: '#f4f1ea', ink: '#ddd8cc' },
  olive: { bg: '#1a1d24', ink: '#2c3240' },
  night: { bg: '#0c0e12', ink: '#1b202a' },
};
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

const NOISE = `
  vec2 hash(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return -1.0 + 2.0 * fract(sin(p) * 43758.5453123); }
  float noise(vec2 p) {
    const float K1 = 0.366025404; const float K2 = 0.211324865;
    vec2 i = floor(p + (p.x + p.y) * K1); vec2 a = p - i + (i.x + i.y) * K2;
    float m = step(a.y, a.x); vec2 o = vec2(m, 1.0 - m);
    vec2 b = a - o + K2; vec2 c = a - 1.0 + 2.0 * K2;
    vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
    vec3 n = h * h * h * h * vec3(dot(a, hash(i)), dot(b, hash(i + o)), dot(c, hash(i + 1.0)));
    return dot(n, vec3(70.0));
  }`;
const VERT = 'attribute vec2 position; void main() { gl_Position = vec4(position, 0.0, 1.0); }';
const BG_FRAG = `
  #extension GL_OES_standard_derivatives : enable
  precision highp float;
  uniform float uTime; uniform vec2 uRes; uniform vec2 uMouse; uniform float uScroll; uniform vec3 uBg; uniform vec3 uInk;
  ${NOISE}
  float fbm(vec2 p) { float f = 0.0; float a = 0.5; for (int i = 0; i < 3; i++) { f += a * noise(p); p *= 2.0; a *= 0.5; } return f; }
  void main() {
    vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
    vec2 m = (uMouse - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float d = length(p - m);
    float t = uTime * 0.015;
    float h = fbm(p * 0.75 + vec2(0.0, uScroll * 0.18) + vec2(t, -t * 0.6)) + exp(-d * d * 7.0) * 0.12;
    float bands = h * 4.5;
    float f = fract(bands);
    float w = fwidth(bands) * 1.1;
    float line = smoothstep(w, 0.0, f) + smoothstep(1.0 - w, 1.0, f);
    gl_FragColor = vec4(mix(uBg, uInk, clamp(line, 0.0, 1.0)), 1.0);
  }`;
const HERO_FRAG = `
  #extension GL_OES_standard_derivatives : enable
  precision highp float;
  uniform float uTime; uniform vec2 uRes; uniform vec2 uMouse;
  ${NOISE}
  float fbm(vec2 p) { float f = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { f += a * noise(p); p *= 2.02; a *= 0.5; } return f; }
  void main() {
    vec3 bg = vec3(0.957, 0.945, 0.918);
    vec3 ink = vec3(0.867, 0.847, 0.800);
    vec3 hot = vec3(0.878, 0.353, 0.243);
    vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
    vec2 m = (uMouse - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float t = uTime * 0.03;
    float d = length(p - m);
    vec2 q = p * 0.8;
    float h = fbm(q + vec2(t, -t * 0.7) + fbm(q * 1.4 - t) * 0.5) + exp(-d * d * 6.0) * 0.35;
    float bands = h * 5.0;
    float f = fract(bands);
    float w = fwidth(bands) * 0.9;
    float line = smoothstep(w, 0.0, f) + smoothstep(1.0 - w, 1.0, f);
    float near = exp(-d * d * 14.0);
    vec3 lc = mix(ink, hot, near * 0.8);
    vec3 col = mix(bg, lc, clamp(line * 0.9, 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
  }`;

// compile a full-screen-triangle program; returns null when WebGL isn't usable
function glProgram(canvas, frag, uniforms) {
  const gl = canvas?.getContext('webgl', { antialias: false, alpha: false });
  if (!gl || !gl.getExtension('OES_standard_derivatives')) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const vs = sh(gl.VERTEX_SHADER, VERT);
  const fs = sh(gl.FRAGMENT_SHADER, frag);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'position');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(uniforms.map((n) => [n, gl.getUniformLocation(prog, n)]));
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  const resize = () => {
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
  };
  resize();
  addEventListener('resize', resize);
  return { gl, prog, U };
}

function initThemeTracker() {
  const sections = $$('[data-theme]');
  let lastTheme = 'paper';

  const emit = (next) => {
    if (next === lastTheme) return;
    lastTheme = next;
    window.dispatchEvent(new CustomEvent('portfolio-theme', { detail: next }));
  };

  const pick = () => {
    const mid = innerHeight * .5;
    let next = 'paper';
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      if (r.top <= mid && r.bottom >= mid) {
        next = s.dataset.theme || 'paper';
        break;
      }
    }
    emit(next);
  };

  gsap.ticker.add(pick);
  pick();
}

function initBackground() {
  const canvas = $('.bg-gl');
  const ctx = glProgram(canvas, BG_FRAG, ['uTime', 'uRes', 'uMouse', 'uScroll', 'uBg', 'uInk']);
  const sections = $$('[data-theme]');
  const header = $('.header');
  const footer = $('.footer');
  const footerCard = $('.footer-card');
  let target = THEMES.paper;

  // which theme sits under the middle of the screen; header text follows it
  const pick = () => {
    const mid = innerHeight * .5;
    let matched = false;
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      if (r.top <= mid && r.bottom >= mid) { target = THEMES[s.dataset.theme] || THEMES.paper; matched = true; break; }
    }
    // Before the first legacy section arrives, keep the canvas warm alabaster light
    if (!matched && sections[0] && sections[0].getBoundingClientRect().top > mid) {
      target = THEMES[sections[0].dataset.theme] || THEMES.paper;
    }
    if (header && footerCard && footer) {
      const card = footerCard.getBoundingClientRect();
      const overCard = card.top <= 40 && card.bottom >= 40;
      const overFrame = footer.getBoundingClientRect().top <= 60 && !overCard;
      header.classList.toggle('is-dark', overCard || (target !== THEMES.paper && !overFrame));
    }
  };

  if (!ctx) {
    canvas?.remove();
    sections.forEach((s) => { s.style.background = THEMES[s.dataset.theme].bg; });
    gsap.ticker.add(pick);
    return;
  }

  const { gl, U } = ctx;
  const cur = { bg: hex(THEMES.paper.bg), ink: hex(THEMES.paper.ink) };
  const mouse = [.5, .5]; const goal = [.5, .5];
  addEventListener('pointermove', (e) => { goal[0] = e.clientX / innerWidth; goal[1] = 1 - e.clientY / innerHeight; });
  let time = 0; let last = performance.now();
  gsap.ticker.add(() => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, .05); last = now;
    pick();
    const k = 1 - Math.pow(.004, dt);
    const tb = hex(target.bg); const ti = hex(target.ink);
    for (let i = 0; i < 3; i++) { cur.bg[i] += (tb[i] - cur.bg[i]) * k; cur.ink[i] += (ti[i] - cur.ink[i]) * k; }
    if (!REDUCED) time += dt;
    mouse[0] += (goal[0] - mouse[0]) * .05; mouse[1] += (goal[1] - mouse[1]) * .05;
    gl.uniform1f(U.uTime, time);
    gl.uniform2f(U.uMouse, mouse[0], mouse[1]);
    gl.uniform1f(U.uScroll, scrollY / innerHeight);
    gl.uniform3fv(U.uBg, cur.bg);
    gl.uniform3fv(U.uInk, cur.ink);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });
}

function initHeroField() {
  const canvas = $('.hero-gl');
  const ctx = glProgram(canvas, HERO_FRAG, ['uTime', 'uRes', 'uMouse']);
  if (!ctx) { if (canvas) canvas.style.background = '#f4f1ea'; return; }
  const { gl, prog, U } = ctx;
  const mouse = [.5, .45]; const goal = [.5, .45];
  $('.hero').addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    goal[0] = (e.clientX - r.left) / r.width;
    goal[1] = 1 - (e.clientY - r.top) / r.height;
  });
  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(canvas);
  let time = 0; let last = performance.now();
  gsap.ticker.add(() => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, .05); last = now;
    if (!visible) return;
    if (!REDUCED) time += dt;
    mouse[0] += (goal[0] - mouse[0]) * .06; mouse[1] += (goal[1] - mouse[1]) * .06;
    gl.useProgram(prog);
    gl.uniform1f(U.uTime, time);
    gl.uniform2f(U.uMouse, mouse[0], mouse[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });
}

/* =========================================================
   PERSON FX — the portrait drawn through WebGL: a lime rim
   light traces the silhouette, and the cursor sends a soft
   liquid ripple with a slight colour split through the photo.
   The plain <img> stays underneath as the fallback.
   ========================================================= */
const PERSON_FRAG = `
  #extension GL_OES_standard_derivatives : enable
  precision highp float;
  uniform sampler2D uTex; uniform vec2 uRes; uniform vec2 uMouse; uniform float uTime; uniform float uHover; uniform float uAspect; uniform float uLens; uniform vec2 uTexel;
  void main() {
    vec2 uv = gl_FragCoord.xy / uRes;
    uv.y = 1.0 - uv.y;
    vec4 c = texture2D(uTex, uv);
    // unsharp mask at one source pixel, kept away from the silhouette edge
    vec4 n1 = texture2D(uTex, uv + vec2(uTexel.x, 0.0)); vec4 n2 = texture2D(uTex, uv - vec2(uTexel.x, 0.0));
    vec4 n3 = texture2D(uTex, uv + vec2(0.0, uTexel.y)); vec4 n4 = texture2D(uTex, uv - vec2(0.0, uTexel.y));
    float solid = smoothstep(0.92, 1.0, min(min(n1.a, n2.a), min(n3.a, n4.a)));
    vec3 base = c.rgb + (c.rgb - (n1.rgb + n2.rgb + n3.rgb + n4.rgb) * 0.25) * 0.8 * solid;
    // grade: a little more contrast, richer colour, slightly warm
    base = (base - 0.5) * 1.07 + 0.5;
    float g = dot(base, vec3(0.299, 0.587, 0.114));
    base = clamp(mix(vec3(g), base, 1.12) * vec3(1.015, 1.0, 0.965), 0.0, 1.0);
    vec2 d = uv - uMouse; d.x *= uAspect;
    float dist = length(d);
    float ang = atan(d.y, d.x);
    float edge = uLens * uHover * (1.0 + 0.05 * sin(ang * 5.0 + uTime * 1.4) + 0.035 * sin(ang * 3.0 - uTime * 0.9));
    float lens = smoothstep(edge, edge - 0.01, dist);
    // contour-map version of the photo: brightness drawn as moving lime isolines
    // soften the photo first so the isolines follow shapes, not grain
    vec2 px = 5.0 / uRes;
    vec3 s = c.rgb * 0.2;
    s += texture2D(uTex, uv + vec2(px.x, 0.0)).rgb * 0.1 + texture2D(uTex, uv - vec2(px.x, 0.0)).rgb * 0.1;
    s += texture2D(uTex, uv + vec2(0.0, px.y)).rgb * 0.1 + texture2D(uTex, uv - vec2(0.0, px.y)).rgb * 0.1;
    s += texture2D(uTex, uv + px).rgb * 0.1 + texture2D(uTex, uv - px).rgb * 0.1;
    s += texture2D(uTex, uv + vec2(px.x, -px.y)).rgb * 0.1 + texture2D(uTex, uv - vec2(px.x, -px.y)).rgb * 0.1;
    float lum = dot(s, vec3(0.299, 0.587, 0.114));
    float bands = lum * 8.0 - uTime * 0.35;
    float f = fract(bands);
    float w = fwidth(bands) * 1.1;
    float line = smoothstep(w, 0.0, f) + smoothstep(1.0 - w, 1.0, f);
    vec3 deep = vec3(0.102, 0.114, 0.141);
    vec3 lime = vec3(1.0, 0.302, 0.180);
    vec3 topo = mix(deep, lime, clamp(line * 0.9 + floor(lum * 8.0) / 8.0 * 0.16, 0.0, 1.0));
    vec3 col = mix(base, topo, lens);
    float ring = smoothstep(0.005, 0.0, abs(dist - edge)) * step(0.001, edge);
    col = mix(col, lime, ring * 0.9);
    gl_FragColor = vec4(col, c.a);
  }`;

function initPersonFX() {
  const photo = $('.hero-photo');
  const media = $('.hp-media');
  const img = $('.hp-base');
  const hero = $('.hero');
  if (!photo || !img) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'hp-fx';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { premultipliedAlpha: false, alpha: true, antialias: false });
  if (!gl || !gl.getExtension('OES_standard_derivatives')) return;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const vs = sh(gl.VERTEX_SHADER, VERT);
  const fs = sh(gl.FRAGMENT_SHADER, PERSON_FRAG);
  if (!vs || !fs) return;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'position');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['uTex', 'uRes', 'uMouse', 'uTime', 'uHover', 'uAspect', 'uLens', 'uTexel'].map((n) => [n, gl.getUniformLocation(prog, n)]));

  const start = () => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.uniform1i(U.uTex, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    media.append(canvas);
    photo.classList.add('has-fx');
    // if the GPU drops the context, show the plain image again
    canvas.addEventListener('webglcontextlost', () => photo.classList.remove('has-fx'));

    const dpr = Math.min(devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = Math.round(media.clientWidth * dpr);
      canvas.height = Math.round(media.clientHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform1f(U.uAspect, media.clientWidth / Math.max(1, media.clientHeight));
    };
    resize();
    addEventListener('resize', resize);

    gl.uniform1f(U.uLens, .2);
    gl.uniform2f(U.uTexel, 1 / img.naturalWidth, 1 / img.naturalHeight);
    const mouse = { x: .5, y: .3, hover: 0 };
    const goal = { x: .5, y: .3, hover: 0 };
    if (FINE && !REDUCED) {
      $('.hero').addEventListener('pointermove', (e) => {
        const r = media.getBoundingClientRect();
        goal.x = (e.clientX - r.left) / r.width;
        goal.y = (e.clientY - r.top) / r.height;
        goal.hover = 1;
      });
      $('.hero').addEventListener('pointerleave', () => { goal.hover = 0; });
    }
    let visible = true;
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(canvas);
    let time = 0; let last = performance.now();
    gsap.ticker.add(() => {
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, .05); last = now;
      if (!visible || gl.isContextLost() || hero.dataset.theme === 'olive') return;
      time += dt;
      mouse.x += (goal.x - mouse.x) * .08; mouse.y += (goal.y - mouse.y) * .08; mouse.hover += ((scrollY < innerHeight * .12 ? goal.hover : 0) - mouse.hover) * .07;
      gl.useProgram(prog);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(U.uTime, time);
      gl.uniform1f(U.uHover, mouse.hover);
      gl.uniform2f(U.uMouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
  };
  if (img.complete && img.naturalWidth) start();
  else img.addEventListener('load', start, { once: true });
}
