import { gsap } from 'gsap';

const INTRO_KEY = 'birthdayOnboardingComplete';
const INTRO_VERSION = 'v1';
const CONFIG_URL = `${import.meta.env.BASE_URL}customize.json`;
const DEFAULTS = {
  celebrantName: 'Rejoice',
  birthdayGreeting: 'Happy Birthday, Rejoice!',
  introMessages: [
    'Today is all about you.',
    'Another year of stories, growth, and beautiful moments.',
    'Let us celebrate the person you are becoming.'
  ],
  chatboxMessages: [
    'Hey Rejoice! You made it.',
    'I heard there is a birthday here today...',
    'Make a wish. This year is yours.'
  ],
  littleMessage: "Never stop believing in yourself. Your journey doesn't have to look like anyone else's. Keep growing, keep showing up, keep chasing your dreams, and trust that every little step is taking you somewhere beautiful.",
  birthdayIdeas: [
    'Make a wish and blow out the candles.',
    'Cut the cake with the people you love.',
    'Take a photo you will smile at years from now.'
  ],
  specialWishes: [
    'May this year bring you peace, laughter, and rooms full of people who love you.',
    'May your work feel meaningful and your rest feel earned.',
    'May you keep becoming everything you hope to be.'
  ],
  profileImage: '',
  finalBirthdayMessage: 'Here is to another year of light, laughter, and beautiful moments. Happy birthday, Rejoice!',
  enterButtonLabel: 'Enter Website',
  replayLabel: 'Replay intro'
};

const overlay = document.getElementById('birthdayOnboarding');
const main = document.getElementById('mainSite') || document.querySelector('main');
const footer = document.querySelector('footer');
const dialogs = Array.from(document.querySelectorAll('dialog'));
if (!overlay || !main || window.__birthdayIntroInitialized) {
  // nothing to do
} else {
window.__birthdayIntroInitialized = true;

const state = { config: { ...DEFAULTS }, active: false, timeline: null, ctx: null, lastFocus: null };
const qs = (s) => overlay.querySelector(s);
const qsa = (s) => Array.from(overlay.querySelectorAll(s));
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function safeGet(key){ try { return sessionStorage.getItem(key); } catch { return null; } }
function safeSet(key, val){ try { sessionStorage.setItem(key, val); } catch {} }
function safeRemove(key){ try { sessionStorage.removeItem(key); } catch {} }

function mergeConfig(raw){
  const cfg = { ...DEFAULTS };
  if (!raw || typeof raw !== 'object') return cfg;
  for (const k of ['celebrantName','birthdayGreeting','profileImage','finalBirthdayMessage','enterButtonLabel','replayLabel','littleMessage']) {
    if (typeof raw[k] === 'string' && raw[k].trim()) cfg[k] = raw[k].trim().slice(0, 400);
  }
  for (const k of ['introMessages','chatboxMessages','birthdayIdeas','specialWishes']) {
    if (Array.isArray(raw[k])) {
      const cleaned = raw[k].filter(v => typeof v === 'string' && v.trim()).map(v => v.trim().slice(0, 400)).slice(0, 8);
      if (cleaned.length) cfg[k] = cleaned;
    }
  }
  return cfg;
}

async function loadConfig(){
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 3500);
    const res = await fetch(CONFIG_URL, { cache: 'no-store', signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) throw new Error('config ' + res.status);
    const json = await res.json();
    return mergeConfig(json);
  } catch (e) {
    console.warn('Birthday onboarding: using default config.', e);
    return { ...DEFAULTS };
  }
}

function splitChars(el, text){
  el.textContent = '';
  el.setAttribute('aria-label', text);
  const frag = document.createDocumentFragment();
  const chars = [];
  const words = String(text).split(' ');
  words.forEach((word, wi) => {
    const wordEl = document.createElement('span');
    wordEl.className = 'word';
    for (const ch of Array.from(word)) {
      const span = document.createElement('span');
      span.className = 'char';
      span.textContent = ch;
      span.setAttribute('aria-hidden', 'true');
      wordEl.appendChild(span);
      chars.push(span);
    }
    frag.appendChild(wordEl);
    if (wi < words.length - 1) {
      const space = document.createElement('span');
      space.className = 'char space';
      space.textContent = '\u00A0';
      space.setAttribute('aria-hidden', 'true');
      frag.appendChild(space);
      chars.push(space);
    }
  });
  el.appendChild(frag);
  return chars;
}

function setText(id, text){ const el = qs(id); if (el) el.textContent = text; }
function setSceneStatus(text){ const el = qs('#obSrStatus'); if (el) el.textContent = text; }

function applyConfig(cfg){
  const name = cfg.celebrantName || 'Rejoice';
  const greeting = cfg.birthdayGreeting || `Happy Birthday, ${name}!`;
  setText('#obGreeting', ''); splitChars(qs('#obGreeting'), greeting.replace(new RegExp(name, 'i'), name));
  setText('#obName', name);
  setText('#obSmileyName', name);
  setText('#obPortraitName', name);
  setText('#obTitleName', name);
  setText('#obFinalTitle', greeting);
  setText('#obFinalMessage', cfg.finalBirthdayMessage);
  setText('#obLittleNote', cfg.littleMessage);
  const enter = qs('#enterWebsite');
  if (enter) enter.innerHTML = `${escapeHtml(cfg.enterButtonLabel)} <span aria-hidden="true">-&gt;</span>`;
  const replay = document.getElementById('replayIntro');
  if (replay) replay.textContent = cfg.replayLabel || 'Replay intro';

  const ideas = qs('#obIdeas');
  ideas.innerHTML = '';
  cfg.birthdayIdeas.forEach(idea => {
    const li = document.createElement('li');
    li.textContent = idea;
    ideas.appendChild(li);
  });

  // profile image fallback
  const heroSrc = document.querySelector('.hero-photo img')?.getAttribute('src') || 'nomy-birthday.jpg';
  const imgSrc = cfg.profileImage && cfg.profileImage.trim() ? cfg.profileImage.trim() : heroSrc;
  ['#obAvatar', '#obPortrait'].forEach(sel => {
    const img = qs(sel);
    if (!img) return;
    img.onerror = () => { img.onerror = null; img.src = heroSrc; };
    img.src = imgSrc;
    img.alt = `Portrait of ${name}`;
  });
}

function escapeHtml(str){
  return String(str).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

function buildConfetti(){
  const box = qs('#obConfetti');
  box.innerHTML = '';
  const colors = ['#FD79A8','#ffd1e3','#ffffff','#ffe28a','#c9a7ff'];
  for (let i=0;i<28;i++){
    const p = document.createElement('i');
    p.style.left = (Math.random()*100) + '%';
    p.style.background = colors[i % colors.length];
    p.style.transform = `translateY(-20px) rotate(${Math.random()*180}deg)`;
    box.appendChild(p);
  }
}

function setMainInert(inert){
  [main, footer, ...dialogs].forEach(el => {
    if (!el) return;
    if (inert) {
      el.setAttribute('inert', '');
      el.setAttribute('aria-hidden', 'true');
    } else {
      el.removeAttribute('inert');
      el.removeAttribute('aria-hidden');
    }
  });
}

function closeDialogs(){ dialogs.forEach(d => { try { d.close(); } catch {} }); }

function lockScroll(lock){
  document.documentElement.classList.toggle('intro-active', lock);
  document.documentElement.classList.toggle('intro-pending', lock);
}

function showOverlay(){
  overlay.style.display = 'grid';
  overlay.setAttribute('aria-hidden', 'false');
}

function hideOverlay(){
  overlay.style.display = 'none';
  overlay.setAttribute('aria-hidden', 'true');
  document.documentElement.classList.remove('intro-active','intro-pending');
}

function getFocusable(){
  return qsa('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    .filter(el => !el.hasAttribute('disabled') && el.offsetParent !== null);
}

function trapFocus(e){
  if (!state.active || e.key !== 'Tab') return;
  const items = getFocusable();
  if (!items.length) { e.preventDefault(); overlay.focus?.(); return; }
  const first = items[0]; const last = items[items.length-1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

function scrollToHashIfNeeded(){
  const hash = location.hash;
  if (!hash || hash === '#intro') return;
  const target = document.querySelector(hash);
  if (target) target.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
}

function completeIntro({ mark = true } = {}){
  if (state.timeline) { state.timeline.kill(); state.timeline = null; }
  if (state.ctx) { state.ctx.revert(); state.ctx = null; }
  if (mark) safeSet(INTRO_KEY, INTRO_VERSION);
  setMainInert(false);
  hideOverlay();
  state.active = false;
  window.dispatchEvent(new CustomEvent('birthday:intro-complete'));
  const focusTarget = document.querySelector('.nav-links a') || main;
  focusTarget?.focus?.({ preventScroll: true });
  scrollToHashIfNeeded();
}

function makeSceneTimeline(sceneName, build){
  // helper not used directly; scenes built inline
}

function revealScene(name){
  qsa('.ob-scene').forEach(s => {
    const on = s.dataset.scene === name;
    s.classList.toggle('is-active', on);
  });
}

function buildTimeline(cfg){
  const scenes = qsa('.ob-scene');
  const dots = qsa('.ob-dot');
  const dotFor = (i) => { dots.forEach((d,idx)=>d.classList.toggle('is-on', idx===i)); };
  gsap.set(scenes, { autoAlpha: 0, y: 24 });
  gsap.set('.ob-balloon', { y: 0, x: 0, rotation: 0 });
  gsap.set('#obConfetti i', { y: -20, opacity: 0, rotation: 0 });
  gsap.set('#obHat', { y: -120, rotation: -18, autoAlpha: 0 });
  gsap.set('.ob-portrait-ring', { scale: .85, autoAlpha: 0 });
  gsap.set('#obPortrait', { scale: .8, autoAlpha: 0 });
  gsap.set('#obSmiley .face', { strokeDasharray: 320, strokeDashoffset: 320 });
  gsap.set('#obSmiley .mouth', { strokeDasharray: 120, strokeDashoffset: 120 });
  gsap.set('#obSmiley .eye', { scale: 0, transformOrigin: '50% 50%' });

  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  const show = (name, idx, status) => {
    tl.add(() => { revealScene(name); dotFor(idx); setSceneStatus(status); });
    const scene = overlay.querySelector(`[data-scene="${name}"]`);
    tl.to(scene, { autoAlpha: 1, y: 0, duration: 0.7 });
    return scene;
  };
  const hide = (scene, hold=0.8) => {
    tl.to({}, { duration: hold });
    tl.to(scene, { autoAlpha: 0, y: -24, duration: 0.55, ease: 'power2.inOut' });
  };

  // 1. Greeting
  const s1 = show('greeting', 0, 'Birthday greeting');
  const greetChars = splitChars(qs('#obGreeting'), cfg.birthdayGreeting);
  tl.from(greetChars, { autoAlpha: 0, y: 40, rotateX: -50, stagger: 0.03, duration: 0.6 }, '<');
  tl.from('#obName', { autoAlpha: 0, y: 20, duration: 0.7 }, '-=0.2');
  tl.to('.ob-glow-a', { x: 20, y: -10, duration: 1.8, ease: 'sine.inOut' }, '<');
  hide(s1, 1.0);

  // 2. Intro messages
  const s2 = show('intro', 1, 'Introductory messages');
  cfg.introMessages.forEach((msg, i) => {
    const chars = splitChars(qs('#obIntroLine'), msg);
    tl.from(chars, { autoAlpha: 0, y: 18, stagger: 0.012, duration: 0.35 });
    tl.to({}, { duration: i === cfg.introMessages.length - 1 ? 0.9 : 0.55 });
    if (i < cfg.introMessages.length - 1) tl.to(chars, { autoAlpha: 0, y: -12, stagger: 0.004, duration: 0.25 });
  });
  hide(s2, 0.2);

  // 3. Chatbox
  const s3 = show('chatbox', 2, 'A little message');
  tl.from('#obLittleNote', { autoAlpha: 0, y: 14, duration: 0.6 }, '-=0.15');
  cfg.chatboxMessages.forEach((msg, i) => {
    const isLong = msg.length > 110;
    tl.call(() => {
      qs('#obChatText').textContent = '';
      qs('#obChatText').closest('.ob-bubble')?.classList.toggle('ob-bubble--long', isLong);
    });
    tl.to({}, { duration: 0.15 });
    const chars = splitChars(qs('#obChatText'), msg);
    tl.from(chars, { autoAlpha: 0, y: 8, stagger: 0.012, duration: 0.25 });
    tl.to({}, { duration: isLong ? 2.2 : 0.85 });
    if (i < cfg.chatboxMessages.length - 1) tl.to(chars, { autoAlpha: 0, duration: 0.2, stagger: 0.002 });
  });
  tl.to({}, { duration: 1.4 });
  hide(s3, 0.4);

  // 4. Ideas
  const s4 = show('ideas', 3, 'Birthday ideas');
  tl.from('#obIdeas li', { autoAlpha: 0, y: 28, stagger: 0.2, duration: 0.6 }, '-=0.1');
  tl.to('#obIdeas li', { backgroundColor: 'rgba(253,121,168,0.22)', stagger: 0.15, duration: 0.35 }, '-=0.1');
  hide(s4, 1.0);

  // 5. Highlights / special wishes
  const s5 = show('highlights', 4, 'Special wishes');
  cfg.specialWishes.forEach((wish, i) => {
    const chars = splitChars(qs('#obWish'), wish);
    tl.from(chars, { autoAlpha: 0, y: 16, stagger: 0.008, duration: 0.25 });
    tl.to({}, { duration: 1.1 });
    if (i < cfg.specialWishes.length - 1) tl.to(chars, { autoAlpha: 0, y: -10, stagger: 0.002, duration: 0.2 });
  });
  hide(s5, 0.2);

  // 6. Smiley
  const s6 = show('smiley', 5, 'A smile');
  tl.to('#obSmiley .face', { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut' }, '-=0.2');
  tl.to('#obSmiley .eye', { scale: 1, stagger: 0.12, duration: 0.25, ease: 'back.out(2)' }, '-=0.4');
  tl.to('#obSmiley .mouth', { strokeDashoffset: 0, duration: 0.7 }, '-=0.1');
  tl.from('#obSmileyName', { autoAlpha: 0, y: 14, duration: 0.5 }, '-=0.2');
  hide(s6, 0.9);

  // 7. Balloons/confetti burst
  const s7 = show('balloons', 6, 'Celebration');
  tl.to('.ob-balloon', { y: () => -(window.innerHeight + 220), x: () => gsap.utils.random(-40,40), rotation: () => gsap.utils.random(-15,15), stagger: 0.08, duration: 12, ease: 'sine.inOut' }, '<');
  tl.to('#obConfetti i', { opacity: 1, y: () => window.innerHeight * 0.75, x: () => gsap.utils.random(-120,120), rotation: () => gsap.utils.random(-260,260), stagger: { each: 0.02, from: 'random' }, duration: 2.2, ease: 'power1.out' }, '<');
  hide(s7, 0.6);

  // 8. Portrait + hat
  const s8 = show('portrait', 7, 'Celebrant portrait');
  tl.to('.ob-portrait-ring', { autoAlpha: 1, scale: 1, duration: 0.7 }, '<');
  tl.to('#obPortrait', { autoAlpha: 1, scale: 1, duration: 0.8, ease: 'back.out(1.4)' }, '-=0.5');
  tl.to('#obHat', { autoAlpha: 1, y: 0, rotation: -8, duration: 0.9, ease: 'bounce.out' }, '-=0.2');
  tl.from('#obPortraitName', { autoAlpha: 0, y: 16, duration: 0.5 }, '-=0.2');
  hide(s8, 1.2);

  // 9. HAPPY BIRTHDAY typography
  const s9 = show('title', 8, 'Happy birthday');
  const titleChars = splitChars(qs('#obTitle'), 'HAPPY BIRTHDAY');
  tl.from(titleChars, { autoAlpha: 0, y: 70, scale: 0.6, rotate: () => gsap.utils.random(-25,25), stagger: 0.035, duration: 0.7, ease: 'back.out(1.8)' }, '<');
  tl.from('#obTitleName', { autoAlpha: 0, y: 18, duration: 0.5 }, '-=0.25');
  tl.to(titleChars, { color: (i) => i % 2 === 0 ? '#FD79A8' : '#FFFFFF', stagger: 0.02, duration: 0.3 }, '-=0.2');
  hide(s9, 1.0);

  // 10. Final wishes + enter
  const s10 = show('final', 8, 'Final birthday wishes');
  const finalChars = splitChars(qs('#obFinalTitle'), cfg.birthdayGreeting);
  tl.from(finalChars, { autoAlpha: 0, y: 30, stagger: 0.02, duration: 0.45, ease: 'back.out(1.4)' }, '<');
  tl.from('#obFinalMessage', { autoAlpha: 0, y: 20, duration: 0.8 }, '-=0.2');
  tl.from('#enterWebsite', { autoAlpha: 0, y: 20, duration: 0.7 }, '-=0.3');
  tl.add(() => {
    const enter = qs('#enterWebsite');
    enter?.focus?.({ preventScroll: true });
  });

  return tl;
}

function buildReducedTimeline(cfg){
  const scenes = qsa('.ob-scene');
  const dots = qsa('.ob-dot');
  gsap.set(scenes, { autoAlpha: 0, y: 0 });
  gsap.set('.ob-balloon, #obConfetti i, #obHat', { autoAlpha: 0 });
  const tl = gsap.timeline({ defaults: { ease: 'power1.out' } });
  tl.add(() => {
    qsa('.ob-scene').forEach(s => s.classList.toggle('is-active', s.dataset.scene === 'final'));
    dots.forEach((d,i)=>d.classList.toggle('is-on', i===dots.length-1));
    splitChars(qs('#obFinalTitle'), cfg.birthdayGreeting);
    qs('#obFinalMessage').textContent = cfg.finalBirthdayMessage;
    setSceneStatus('Birthday greeting');
  });
  tl.to('[data-scene="final"]', { autoAlpha: 1, duration: 0.4 });
  tl.add(() => { qs('#enterWebsite')?.focus?.({ preventScroll: true }); });
  return tl;
}

async function startIntro(force=false){
  if (state.active) return;
  state.lastFocus = document.activeElement;
  state.active = true;
  closeDialogs();
  setMainInert(true);
  showOverlay();
  lockScroll(true);
  buildConfetti();
  applyConfig(state.config);

  // prepare intro text blocks
  qs('#obIntroLine').textContent = state.config.introMessages[0] || '';
  qs('#obChatText').textContent = '';
  qs('#obWish').textContent = state.config.specialWishes[0] || '';

  if (state.ctx) { state.ctx.revert(); state.ctx = null; }
  state.ctx = gsap.context(() => {
    state.timeline = reduceMotion() ? buildReducedTimeline(state.config) : buildTimeline(state.config);
  }, overlay);
  state.timeline.play(0);
}

function exitToSite(){
  if (!state.active) return;
  const overlayEl = overlay;
  const finish = () => completeIntro({ mark: true });
  if (reduceMotion()) { finish(); return; }
  gsap.to(overlayEl, { autoAlpha: 0, duration: 0.55, ease: 'power2.inOut', onComplete: () => {
    gsap.set(overlayEl, { clearProps: 'opacity,visibility' });
    finish();
  }});
}

async function init(){
  document.addEventListener('keydown', trapFocus);
  overlay.addEventListener('click', (e) => {
    if (e.target.closest('#skipOnboarding')) {
      // Skip to final scene by jumping timeline end.
      if (state.timeline) {
        state.timeline.progress(1);
        const enter = qs('#enterWebsite');
        enter?.focus?.({ preventScroll: true });
      } else {
        completeIntro({ mark: true });
      }
    }
    if (e.target.closest('#enterWebsite')) exitToSite();
  });

  const replay = document.getElementById('replayIntro');
  if (replay) {
    replay.addEventListener('click', async (e) => {
      e.preventDefault();
      safeRemove(INTRO_KEY);
      // clean URL param/hash without reload
      const url = new URL(location.href);
      url.searchParams.delete('intro');
      if (url.hash === '#intro') url.hash = '';
      history.replaceState({}, '', url);
      await startIntro(true);
    });
  }

  window.BirthdayIntro = {
    replay: async () => { safeRemove(INTRO_KEY); await startIntro(true); },
    complete: () => completeIntro({ mark: true })
  };

  state.config = await loadConfig();
  applyConfig(state.config);

  const force = !!(window.__birthdayIntroBoot && window.__birthdayIntroBoot.force);
  const done = safeGet(INTRO_KEY) === INTRO_VERSION;
  if (force || !done) {
    // show ASAP
    showOverlay();
    lockScroll(true);
    // Wait a tick for fonts/layout.
    try { await Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 1200))]); } catch {}
    await startIntro(force);
  } else {
    hideOverlay();
    setMainInert(false);
  }

  // bfcache restore
  window.addEventListener('pageshow', () => {
    if (safeGet(INTRO_KEY) === INTRO_VERSION && !state.active) {
      hideOverlay();
      setMainInert(false);
    }
  });
}

init().catch((e) => {
  console.error('Birthday onboarding failed:', e);
  try { setMainInert(false); hideOverlay(); } catch {}
});
}