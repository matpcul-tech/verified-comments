import { createGame } from './core.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
const probe = document.getElementById('safe');
let W = 0, H = 0;
const resizers = [];

function fit() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  resizers.forEach(f => f());
}
window.addEventListener('resize', fit);
fit();

function safe() {
  const cs = probe ? getComputedStyle(probe) : null;
  return { top: cs ? parseFloat(cs.paddingTop) || 0 : 0, bottom: cs ? parseFloat(cs.paddingBottom) || 0 : 0 };
}

// ---------- audio ----------
const NAMES = ['snap', 'good', 'bad', 'pin', 'promo', 'raid', 'tick', 'fired', 'tap', 'slow', 'music'];
let ac = null, musicSrc = null, musicGain = null, wantMusic = false;
const bufs = {};
function audio() {
  if (ac) return ac;
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; return null; }
  NAMES.forEach(n => fetch('sfx/' + n + '.mp3').then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no)))
    .then(buf => { bufs[n] = buf; if (n === 'music' && wantMusic) startMusic(); }).catch(() => {}));
  return ac;
}
function play(n, vol) {
  const a = audio(); if (!a || !bufs[n]) return;
  const s = a.createBufferSource(), g = a.createGain();
  g.gain.value = vol == null ? .8 : vol; s.buffer = bufs[n]; s.connect(g).connect(a.destination); s.start();
}
function startMusic() {
  const a = audio(); if (!a || !bufs.music || musicSrc) return;
  musicGain = a.createGain(); musicGain.gain.value = .35;
  musicSrc = a.createBufferSource(); musicSrc.buffer = bufs.music; musicSrc.loop = true;
  musicSrc.connect(musicGain).connect(a.destination); musicSrc.start();
}
function stopMusic() { if (musicSrc) { try { musicSrc.stop(); } catch (e) {} musicSrc = null; } }

// ---------- text input overlay ----------
function askText(o) {
  return new Promise(res => {
    const wrap = document.createElement('div');
    wrap.className = 'ask';
    wrap.innerHTML = '<form><label></label><input maxlength="' + (o.max || 60) + '" autocomplete="off"><div><button type="button" class="no">Cancel</button><button type="submit" class="yes">Save</button></div></form>';
    wrap.querySelector('label').textContent = o.title || '';
    const inp = wrap.querySelector('input');
    inp.value = o.value || '';
    document.body.appendChild(wrap);
    setTimeout(() => inp.focus(), 30);
    const done = v => { wrap.remove(); res(v); };
    wrap.querySelector('form').addEventListener('submit', e => { e.preventDefault(); done(inp.value.trim()); });
    wrap.querySelector('.no').addEventListener('click', () => done(null));
  });
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {
    try { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } catch (e2) { return false; }
  }
}

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

async function request(o) {
  const r = await fetch(o.url, { method: o.method || 'GET', headers: o.headers, body: o.data ? JSON.stringify(o.data) : undefined });
  let data = null; try { data = await r.json(); } catch (e) {}
  return { status: r.status, data };
}

const P = {
  name: 'web',
  ctx,
  size: () => { const s = safe(); return { w: W, h: H, safeTop: s.top, safeBottom: s.bottom }; },
  onResize: f => resizers.push(f),
  displayFont: '"Bowlby One", Impact, "Arial Black", sans-serif',
  bodyFont: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  raf: f => requestAnimationFrame(f),
  store,
  sfx: n => play(n),
  music: on => { wantMusic = on; if (on) startMusic(); else stopMusic(); },
  unlock: () => { const a = audio(); if (a && a.state === 'suspended') a.resume(); },
  vibrate: k => { try { navigator.vibrate && navigator.vibrate(k === 'heavy' ? [30, 30, 30] : 12); } catch (e) {} },
  request, askText, copy,
  shareUrl: location.origin && location.origin.startsWith('http') && !location.hostname.endsWith('claudeusercontent.com') ? location.origin : '',
  onHide: f => document.addEventListener('visibilitychange', () => { if (document.hidden) f(); }),
  onShow: f => document.addEventListener('visibilitychange', () => { if (!document.hidden) f(); }),
  onKey: f => window.addEventListener('keydown', e => { if (e.target && e.target.tagName === 'INPUT') return; if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault(); f(e.key); }),
  onTouch(h) {
    const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    let active = null;
    cv.addEventListener('pointerdown', e => { if (active !== null) return; active = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (x) {} h.start(...pt(e)); e.preventDefault(); });
    cv.addEventListener('pointermove', e => { if (e.pointerId === active) h.move(...pt(e)); });
    const up = e => { if (e.pointerId !== active) return; active = null; h.end(...pt(e)); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  },
  onWheel: f => cv.addEventListener('wheel', e => { e.preventDefault(); f(e.deltaY); }, { passive: false }),
  extras: [{ id: 'fan', label: 'Add a comment', run: async api => {
    const v = await askText({ title: 'Add a comment to the Endless pool', value: '', max: 120 });
    if (v && v.length >= 3) { api.save.fan = (api.save.fan || []).concat(v).slice(-50); api.persist(); api.toast('ADDED TO THE POOL'); }
  } }],
  ready: () => { const l = document.getElementById('loading'); if (l) l.remove(); }
};

function loadImage(src) {
  return new Promise(resolve => {
    const img = new Image();
    const timer = setTimeout(() => resolve(null), 2000);
    img.onload = () => { clearTimeout(timer); resolve(img); };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = src;
  });
}

const go = () => createGame(P);
const fontP = (document.fonts && window.FontFace)
  ? Promise.race([
      new FontFace('Bowlby One', 'url(fonts/BowlbyOne-Regular.ttf)').load().then(ff => { document.fonts.add(ff); }),
      new Promise(r => setTimeout(r, 1500))
    ]).catch(() => {})
  : Promise.resolve();
Promise.all([fontP, loadImage('titan-splash.jpg'), loadImage('titan-home-bg.jpg')]).then(([, splash, bg]) => {
  P.art = { splash, bg };
  go();
});
