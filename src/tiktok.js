/* global tt, TTMinis */
// TikTok Mini Games native runtime adapter. Same game core as the web build, drawn with Canvas 2D.
import { createGame } from './core.js';
import { TIKTOK_LEADERBOARD } from './config.js';

const info = tt.getSystemInfoSync();
const W = info.windowWidth, H = info.windowHeight;
const ratio = Math.min(info.pixelRatio || 1, 2.5);
const safe = info.safeArea || { top: info.statusBarHeight || 0, bottom: H };
const canvas = tt.createCanvas();
canvas.width = Math.round(W * ratio);
canvas.height = Math.round(H * ratio);
const ctx = canvas.getContext('2d');
ctx.scale(ratio, ratio);

let fam = null;
try { if (typeof tt.loadFont === 'function') fam = tt.loadFont('assets/fonts/BowlbyOne-Regular.ttf'); } catch (e) { fam = null; }

// ---------- audio ----------
const pools = {};
function sfx(n) {
  try {
    if (!pools[n]) pools[n] = { list: [], i: 0 };
    const p = pools[n];
    if (p.list.length < 3) { const a = tt.createInnerAudioContext(); a.src = 'assets/sfx/' + n + '.mp3'; p.list.push(a); }
    const a = p.list[p.i++ % p.list.length];
    a.stop && a.stop(); a.seek && a.seek(0); a.play();
  } catch (e) {}
}
let music = null;
function setMusic(on) {
  try {
    if (on) {
      if (!music) { music = tt.createInnerAudioContext(); music.src = 'assets/sfx/music.mp3'; music.loop = true; music.volume = .35; }
      music.play();
    } else if (music) music.pause();
  } catch (e) {}
}

const store = {
  get(k, d) { try { const v = tt.getStorageSync(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { tt.setStorageSync(k, JSON.stringify(v)); } catch (e) {} }
};

function request(o) {
  return new Promise((ok, no) => tt.request({
    url: o.url, method: o.method || 'GET', header: o.headers || {}, data: o.data, dataType: 'json',
    success: r => ok({ status: r.statusCode, data: r.data }), fail: no
  }));
}

function askText(o) {
  return new Promise(res => {
    if (typeof tt.showKeyboard !== 'function') return res(null);
    let done = false;
    const fin = v => { if (done) return; done = true; try { tt.offKeyboardConfirm && tt.offKeyboardConfirm(onOk); tt.offKeyboardComplete && tt.offKeyboardComplete(onDone); tt.hideKeyboard && tt.hideKeyboard(); } catch (e) {} res(v); };
    const onOk = r => fin(r && r.value ? String(r.value).trim() : null);
    const onDone = r => fin(r && r.value ? String(r.value).trim() : null);
    tt.onKeyboardConfirm(onOk);
    if (tt.onKeyboardComplete) tt.onKeyboardComplete(onDone);
    tt.showKeyboard({ defaultValue: o.value || '', maxLength: o.max || 60, multiple: false, confirmHold: false, confirmType: 'done', fail: () => fin(null) });
  });
}

function copy(text) {
  return new Promise(ok => { try { tt.setClipboardData({ data: text, success: () => ok(true), fail: () => ok(false) }); } catch (e) { ok(false); } });
}

const firstTouch = e => (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);

// Required platform capabilities: home screen shortcut and sidebar revisit.
const G = typeof TTMinis !== 'undefined' && TTMinis.game ? TTMinis.game : null;
const can = n => { try { return !!(G && G.canIUse && G.canIUse(n)); } catch (e) { return false; } };
const extras = [];
if (can('addShortcut')) extras.push({ id: 'shortcut', label: 'Add to home', run: api => G.addShortcut({ success: () => api.toast('ADDED TO HOME SCREEN'), fail: () => {} }) });
if (can('startEntranceMission')) extras.push({ id: 'sidebar', label: 'Sidebar', run: api => G.startEntranceMission({ success: () => api.toast('FIND US IN THE SIDEBAR'), fail: () => {} }) });

const P = {
  name: 'tiktok',
  ctx,
  size: () => ({ w: W, h: H, safeTop: safe.top || 0, safeBottom: Math.max(0, H - (safe.bottom || H)) }),
  displayFont: fam ? '"' + fam + '", sans-serif' : 'sans-serif',
  bodyFont: 'sans-serif',
  raf: f => requestAnimationFrame(f),
  store,
  sfx, music: setMusic,
  vibrate: k => { try { k === 'heavy' ? tt.vibrateLong && tt.vibrateLong({}) : tt.vibrateShort && tt.vibrateShort({ type: 'light' }); } catch (e) {} },
  request, askText, copy,
  leaderboard: TIKTOK_LEADERBOARD,
  shareUrl: '',
  onHide: f => tt.onHide(f),
  onShow: f => tt.onShow(f),
  onTouch(h) {
    tt.onTouchStart(e => { const t = firstTouch(e); if (t) h.start(t.clientX, t.clientY); });
    tt.onTouchMove(e => { const t = firstTouch(e); if (t) h.move(t.clientX, t.clientY); });
    tt.onTouchEnd(e => { const t = firstTouch(e); if (t) h.end(t.clientX, t.clientY); });
    if (tt.onTouchCancel) tt.onTouchCancel(e => { const t = firstTouch(e); if (t) h.end(t.clientX, t.clientY); });
  },
  extras,
  ready: () => { try { if (typeof tt.reportScene === 'function') tt.reportScene({ sceneId: 9999 }); } catch (e) {} }
};

function loadImage(src) {
  return new Promise(resolve => {
    const timer = setTimeout(() => resolve(null), 2000);
    try {
      const img = tt.createImage();
      img.onload = () => { clearTimeout(timer); resolve(img); };
      img.onerror = () => { clearTimeout(timer); resolve(null); };
      img.src = src;
    } catch (e) {
      clearTimeout(timer);
      resolve(null);
    }
  });
}

Promise.all([loadImage('assets/titan-splash.jpg'), loadImage('assets/titan-home-bg.jpg')]).then(([splash, bg]) => {
  P.art = { splash, bg };
  createGame(P);
});
