import { BORE, HYPE, CHAOS, TWIST, LEG, A1, A2 } from './data.js';
import { rr, wrap, ease, clamp, lerp } from './gfx.js';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

const C = {
  bg: '#0c0b0d', bg2: '#3a0d12', panel: '#18161b', line: '#2c2930', red: '#e4202e', redD: '#8a1019',
  yel: '#ffd21f', yelD: '#a8860c', grn: '#2fd27a', grnD: '#16794a', ink: '#f6f2ea', mut: '#9a95a0', card: '#ffffff', cardInk: '#151316'
};
const AV = ['#e4202e', '#ffd21f', '#2fd27a', '#4d8bff', '#ff7a1a', '#b05cff', '#1ac8c8'];

// Each career level adds one new rule. Daily Shift and Endless reuse these rule sets.
export const LEVELS = [
  { name: 'Intern', n: 20, dur: [3.4, 2.4], drift: .7, twist: 0, hype: 0, raid: false, fakeLeg: 0, leg: .08, review: false,
    intro: 'Swipe right on chaotic comments. Swipe left on boring ones. Hold to pin a legend.' },
  { name: 'Comment Moderator', n: 24, dur: [3.0, 2.0], drift: 1.1, twist: .16, hype: .35, raid: false, fakeLeg: 0, leg: .07, review: false,
    intro: 'New: twists and hype. Some comments start boring and turn chaotic, so wait for it. Others sound hyped but say nothing.' },
  { name: 'Senior Verifier', n: 28, dur: [2.7, 1.7], drift: 1.5, twist: .2, hype: .45, raid: true, fakeLeg: 0, leg: .07, review: false,
    intro: 'New: Comment Raids. 8 comments at almost double speed for double points. Clear it clean for a bonus.' },
  { name: 'VP of Vibes', n: 30, dur: [2.4, 1.4], drift: 1.9, twist: .24, hype: .5, raid: true, fakeLeg: .08, leg: .06, review: false,
    intro: 'New: fake legends. Gold badge, boring comment. Reject them. Real legends still get pinned.' },
  { name: 'CEO of Verified Comments', n: 35, dur: [2.1, 1.1], drift: 2.4, twist: .28, hype: .55, raid: true, fakeLeg: .08, leg: .06, review: true,
    intro: 'New: CEO Review. The boss pulls one of your old calls. Say if it was right. Everything at max speed.' },
  { name: 'Chairman of Chaos', n: 36, dur: [2.0, 1.05], drift: 2.55, twist: .3, hype: .55, raid: true, raidLen: 12, raidGap: 10, raidMul: .48, fakeLeg: .09, leg: .06, review: true,
    intro: 'New: Mega Raids. Raids last 12 comments, hit sooner, and run even faster. Keep the combo alive.' },
  { name: 'Director of the FYP', n: 38, dur: [1.95, 1.0], drift: 2.7, twist: .34, hype: .58, raid: true, raidLen: 10, raidGap: 11, twistAt: .62, fakeLeg: .1, leg: .06, review: true,
    intro: 'New: late twists. Twists hide longer before they turn chaotic. Do not swipe early.' },
  { name: 'Board of Verified Comments', n: 40, dur: [1.9, .95], drift: 2.85, twist: .32, hype: .58, raid: true, fakeLeg: .16, leg: .08, review: true, reviewEvery: 5,
    intro: 'New: fake legend flood. Gold badges show up more often, and more of them are fake. Read before you pin.' },
  { name: 'Emperor of Comments', n: 42, dur: [1.8, .9], drift: 3, twist: .34, hype: .6, raid: true, raidLen: 12, raidGap: 9, raidMul: .45, fakeLeg: .14, leg: .07, review: true, reviewEvery: 4,
    intro: 'New: rapid reviews. The CEO checks your old calls more often. Stay honest and stay fast.' },
  { name: 'Legend of the Comment Section', n: 45, dur: [1.7, .85], drift: 3.2, twist: .36, hype: .62, raid: true, raidLen: 14, raidGap: 8, raidMul: .42, twistAt: .65, fakeLeg: .16, leg: .07, review: true, reviewEvery: 4,
    intro: 'Final shift. Late twists, mega raids, fake legends, and rapid reviews. Become a legend.' }
];
const DAILY = { name: 'Daily Shift', n: 30, dur: [2.8, 1.6], drift: 1.5, twist: .22, hype: .45, raid: true, fakeLeg: .05, leg: .07, review: false };
const RANK_AT = [0, 20, 50, 90, 150, 220, 300, 390, 490, 600];
const LAST = LEVELS.length - 1;

const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = (a, R) => a[Math.floor(R() * a.length)];

function today() {
  const d = new Date();
  const m = d.getMonth() + 1, day = d.getDate();
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return {
    key: d.getFullYear() * 10000 + m * 100 + day,
    iso: d.getFullYear() + '-' + String(m).padStart(2, '0') + '-' + String(day).padStart(2, '0'),
    label: MON[d.getMonth()] + ' ' + day
  };
}

export function createGame(P) {
  const ctx = P.ctx;
  let W = 0, H = 0, ST = 0, SB = 0;
  const resize = () => { const s = P.size(); W = s.w; H = s.h; ST = s.safeTop || 0; SB = s.safeBottom || 0; };
  resize();
  if (P.onResize) P.onResize(resize);

  const DF = P.displayFont || 'Impact, sans-serif';
  const BF = P.bodyFont || 'sans-serif';
  const fD = sz => sz + 'px ' + DF;
  const fB = (sz, wt) => (wt || 600) + ' ' + sz + 'px ' + BF;

  const zeros = () => LEVELS.map(() => 0);
  const def = { unlocked: 1, stars: zeros(), best: zeros(), endless: 0, name: '', sound: true, tut: false, daily: {}, ceo: false, legend: false, fan: [] };
  const save = Object.assign({}, def, P.store.get('vc2', {}) || {});
  save.stars = Array.isArray(save.stars) ? save.stars.slice() : zeros();
  save.best = Array.isArray(save.best) ? save.best.slice() : zeros();
  while (save.stars.length < LEVELS.length) save.stars.push(0);
  while (save.best.length < LEVELS.length) save.best.push(0);
  if (save.ceo && save.unlocked < 6) save.unlocked = 6;
  save.unlocked = Math.max(1, Math.min(LEVELS.length, save.unlocked | 0));
  if (save.legend) save.unlocked = LEVELS.length;
  const persist = () => P.store.set('vc2', save);

  let scene = 'home', sceneT = 0, T = 0, S = null, paused = false, started = false;
  let parts = [], shake = 0, flash = null, toastMsg = null, stamp = null;
  let buttons = [], pressed = null, drag = null, briefLvl = 0, lastFrame = 0;
  let levelScroll = 0, levelMaxScroll = 0, levelDrag = null, levelScrollToCurrent = false;
  const board = { state: 'idle', rows: [], iso: '', msg: '' };
  let submitState = '';

  // ---------- audio and feedback ----------
  const sfx = n => { if (save.sound) P.sfx(n); };
  const buzz = k => { if (P.vibrate) P.vibrate(k); };
  function setMusic() { P.music(save.sound && started); }
  function toast(t) { toastMsg = { t, a: 0 }; }

  // ---------- particles ----------
  function burst(x, y, n, colors, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = (o.dir != null ? o.dir + (Math.random() - .5) * (o.spread || 1.2) : Math.random() * Math.PI * 2);
      const sp = (o.speed || 260) * (.4 + Math.random() * .8);
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 120), g: o.g != null ? o.g : 700, life: .7 + Math.random() * .6, max: 1.3,
        c: colors[i % colors.length], s: (o.size || 7) * (.6 + Math.random() * .8), rot: Math.random() * 6, vr: (Math.random() - .5) * 14, shape: o.shape || 'sq' });
    }
  }
  function floatText(x, y, text, c) { parts.push({ x, y, vx: 0, vy: -70, g: 0, life: 1, max: 1, c, s: 26, rot: 0, vr: 0, shape: 'text', text }); }
  function confetti(n) { for (let i = 0; i < n; i++) burst(Math.random() * W, -10, 1, [C.yel, C.red, C.grn, '#fff', '#4d8bff'], { dir: Math.PI / 2, spread: .8, speed: 120, up: 0, g: 260, size: 8 }); }

  // ---------- comment bags ----------
  function bag(src, R) { let b = []; return () => { if (!b.length) { b = src().slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = b[i]; b[i] = b[j]; b[j] = t; } } return b.pop(); }; }

  // ---------- runs ----------
  function rankIdx(s) { let i = 0; RANK_AT.forEach((v, j) => { if (s >= v) i = j; }); return i; }

  function startRun(mode, lvl) {
    const td = today();
    const daily = mode === 'daily';
    const R = daily ? mulberry(td.key) : Math.random;
    const rules = mode === 'career' ? LEVELS[lvl] : daily ? DAILY : LEVELS[0];
    S = {
      mode, lvl, rules, td, R, n: mode === 'endless' ? Infinity : rules.n,
      score: 0, combo: 0, bestCombo: 0, bored: 0, judged: 0, correct: 0, snap: 0, slow: 0,
      raid: null, nextRaid: 8, rank: 0, log: [], card: null, why: '', over: false, wait: 0, sinceReview: 0,
      tut: mode === 'career' && lvl === 0 && !save.tut ? 4 : 0, result: null
    };
    S.bags = {
      bore: bag(() => BORE, R), hype: bag(() => HYPE, R), twist: bag(() => TWIST, R), leg: bag(() => LEG, R),
      chaos: bag(() => mode === 'endless' ? CHAOS.concat(save.fan || []) : CHAOS, R)
    };
    paused = false; parts = []; stamp = null; submitState = '';
    go('play');
    nextCard();
  }

  function cardDur(c) {
    const r = S.rules;
    const nextAt = RANK_AT[S.rank + 1];
    const span = nextAt != null ? Math.max(40, nextAt - RANK_AT[S.rank]) : 80;
    const p = S.mode === 'endless' ? clamp((S.score - RANK_AT[S.rank]) / span, 0, 1) : S.judged / S.n;
    let d = lerp(r.dur[0], r.dur[1], p);
    if (c.type === 'twist') d += .8;
    if (c.type === 'leg' || c.type === 'fakeleg') d += .5;
    if (c.type === 'review') d = Math.max(2.4, d + 1.2);
    if (S.raid) d *= r.raidMul || .55;
    return d;
  }

  function nextCard() {
    const r = S.rules, R = S.R;
    let c;
    if (r.review && S.sinceReview >= (r.reviewEvery || 6) && S.log.length >= 5) {
      S.sinceReview = 0;
      c = { type: 'review', past: S.log[Math.floor(R() * S.log.length)] };
    } else {
      S.sinceReview++;
      const x = R();
      if (x < r.leg) c = { type: 'leg', text: S.bags.leg() };
      else if (x < r.leg + r.fakeLeg) c = { type: 'fakeleg', text: R() < .5 ? S.bags.bore() : S.bags.hype() };
      else if (x < r.leg + r.fakeLeg + r.twist) { const tw = S.bags.twist(); c = { type: 'twist', text: tw[0], tail: tw[1] }; }
      else if (R() < .48) c = R() < r.hype ? { type: 'hype', text: S.bags.hype() } : { type: 'bore', text: S.bags.bore() };
      else c = { type: 'chaos', text: S.bags.chaos() };
    }
    c.user = pick(A1, R) + '_' + pick(A2, R) + (R() < .5 ? Math.floor(R() * 99) : '');
    c.color = pick(AV, R);
    const n = R() < .7 ? Math.floor(R() * 900) : Math.floor(R() * 90000);
    c.likes = n > 999 ? (n / 1000).toFixed(1) + 'K' : String(n);
    c.ago = 1 + Math.floor(R() * 58);
    c.revealed = c.type !== 'twist';
    c.el = 0; c.dur = cardDur(c);
    c.x = 0; c.y = 70; c.rot = 0; c.a = 0; c.sc = .9; c.state = 'enter'; c.st = 0;
    S.card = c;
  }

  function act(k) {
    if (!S || S.over || paused) return;
    const c = S.card;
    if (!c || c.state !== 'live') return;
    if (c.type === 'review' && k === 'pin') return;
    let good = false, pts = 0, msg = '', pen = 0, why = '';
    switch (c.type) {
      case 'leg':
        if (k === 'pin') { good = true; pts = 5; msg = 'LEGENDARY PIN'; }
        else if (k === 'verify') { good = true; pts = 2; msg = 'VERIFIED'; }
        else { pen = 34; msg = 'YOU DELETED A LEGEND'; why = 'You deleted a legendary comment.'; }
        break;
      case 'fakeleg':
        if (k === 'reject') { good = true; pts = 2; msg = 'NICE CATCH'; }
        else { pen = 30; msg = 'THAT WAS A FAKE'; why = 'You fell for a fake legend.'; }
        break;
      case 'bore': case 'hype':
        if (k === 'reject') { good = true; pts = 1; msg = 'REJECTED'; }
        else {
          pen = 26;
          msg = c.type === 'hype' ? 'ALL HYPE, NO CONTENT' : k === 'pin' ? 'YOU PINNED THAT?' : 'THAT WAS BORING';
          why = c.type === 'hype' ? 'You fell for hype comments.' : 'You verified boring comments.';
        }
        break;
      case 'chaos': case 'twist':
        if (k !== 'reject') { good = true; pts = 1; msg = 'VERIFIED'; }
        else { pen = 26; msg = c.type === 'twist' ? (c.revealed ? 'IT WAS A TWIST' : 'WAIT FOR IT') : 'YOU DELETED A BANGER'; why = 'You deleted the good stuff.'; }
        break;
      case 'review': {
        const saidRight = k === 'verify';
        if (saidRight === c.past.correct) { good = true; pts = 3; msg = c.past.correct ? 'CEO AGREES' : 'HONEST. RESPECT.'; }
        else { pen = 22; msg = 'CEO DISAGREES'; why = 'You failed a CEO Review.'; }
        break;
      }
    }
    if (c.type !== 'review') S.log.push({ text: c.text + (c.tail && c.revealed ? c.tail : ''), action: k, correct: good });
    resolve(good, pts, msg, k, pen, why);
  }

  function timeout() {
    const c = S.card;
    let msg, why;
    if (c.type === 'review') { msg = 'THE CEO IS WAITING'; why = 'You froze in a CEO Review.'; }
    else if (c.type === 'bore' || c.type === 'hype' || c.type === 'fakeleg') { msg = 'BORING GOT POSTED'; why = 'You let boring comments post.'; }
    else { msg = 'TOO SLOW'; why = 'You were too slow on the good ones.'; }
    if (c.type !== 'review') S.log.push({ text: c.text + (c.tail || ''), action: 'none', correct: false });
    resolve(false, 0, msg, null, 20, why);
  }

  function resolve(good, pts, msg, k, pen, why) {
    const c = S.card;
    S.judged++;
    const cx = W / 2, cy = cardCenterY();
    if (good) {
      S.correct++; S.combo++; S.bestCombo = Math.max(S.bestCombo, S.combo);
      const mult = Math.min(4, 1 + Math.floor(S.combo / 5));
      const gain = pts * mult * (S.raid ? 2 : 1);
      S.score += gain;
      S.bored = Math.max(0, S.bored - 3);
      const was = S.snap; S.snap = Math.min(100, S.snap + 7);
      if (was < 100 && S.snap >= 100) { toast('SNAP READY'); sfx('promo'); }
      else if (mult > 1 && S.combo % 5 === 0) toast('COMBO x' + mult);
      sfx(k === 'verify' ? 'snap' : k === 'pin' ? 'pin' : 'good');
      buzz('light');
      if (k === 'pin') burst(cx, cy, 26, [C.yel, '#fff3a8', '#fff'], { shape: 'star', size: 14, speed: 340 });
      else if (k === 'verify') { burst(cx + 60, cy, 22, [C.grn, '#9b3320', '#c9583d', '#fff'], { dir: 0, spread: 1.6, speed: 380 }); }
      else burst(cx - 60, cy, 18, [C.red, '#ff8a92', C.mut], { dir: Math.PI, spread: 1.4, speed: 340 });
      floatText(cx, cy - 70, '+' + gain, k === 'pin' ? C.yel : C.grn);
    } else {
      S.combo = 0; S.bored += pen; S.why = why;
      if (S.raid) S.raid.clean = false;
      sfx('bad'); buzz('heavy');
      shake = 14; flash = { c: C.red, a: .38 };
    }
    stamp = { text: msg, c: good ? (k === 'pin' || pts >= 5 ? C.yel : k === 'reject' ? '#ff6b74' : '#55e597') : '#ff6b74', t: 0 };
    c.state = 'leave'; c.st = 0;
    c.dir = k === 'verify' ? 1 : k === 'reject' ? -1 : 0;
    c.up = k === 'pin';
    if (S.rules.raid) {
      if (S.raid) {
        if (--S.raid.left <= 0) {
          if (S.raid.clean) { S.score += 10; toast('RAID CLEARED +10'); confetti(30); sfx('promo'); } else toast('RAID OVER');
          S.raid = null; S.nextRaid = S.judged + (S.rules.raidGap || 14);
        }
      } else if (S.judged >= S.nextRaid && S.judged < S.n - 4) {
        const raidLen = S.rules.raidLen || 8;
        S.raid = { left: raidLen, clean: true };
        toast(raidLen > 8 ? 'MEGA RAID! DOUBLE POINTS' : 'COMMENT RAID! DOUBLE POINTS'); sfx('raid'); flash = { c: C.yel, a: .25 };
      }
    }
    if (S.mode === 'endless') {
      const ri = rankIdx(S.score);
      if (ri > S.rank) { S.rank = ri; S.rules = LEVELS[ri]; toast('PROMOTED: ' + LEVELS[ri].name.toUpperCase()); sfx('promo'); confetti(50); }
    }
    if (S.tut) S.tut--;
    S.wait = good ? .3 : .55;
  }

  function endRun(passed) {
    if (S.over) return;
    S.over = true;
    const acc = S.judged ? S.correct / S.judged : 0;
    const res = { passed, acc, stars: 0, newBest: false };
    if (S.mode === 'career') {
      const i = S.lvl;
      if (passed) {
        res.stars = 1 + (acc >= .85 ? 1 : 0) + (acc >= .95 ? 1 : 0);
        save.stars[i] = Math.max(save.stars[i], res.stars);
        if (i + 1 < LEVELS.length) save.unlocked = Math.max(save.unlocked, i + 2);
        if (i === 4) save.ceo = true;
        if (i === LAST) save.legend = true;
      }
      if (S.score > save.best[i]) { save.best[i] = S.score; res.newBest = true; }
      if (i === 0) save.tut = true;
    } else if (S.mode === 'endless') {
      if (S.score > save.endless) { save.endless = S.score; res.newBest = true; }
    } else {
      const k = 'd' + S.td.key;
      const prev = (save.daily && save.daily[k]) || 0;
      if (S.score > prev) res.newBest = true;
      save.daily = { [k]: Math.max(prev, S.score) };
    }
    persist();
    S.result = res;
    sfx(passed ? 'promo' : 'fired');
    if (passed) confetti(90);
    go('end');
    if (S.mode === 'daily') submitDaily();
  }

  // ---------- leaderboard ----------
  const hdr = () => ({ apikey: SUPABASE_KEY, 'Content-Type': 'application/json' });
  const boardOn = () => !!SUPABASE_URL && P.leaderboard !== false;

  async function ensureName() {
    if (save.name) return save.name;
    const v = await P.askText({ title: 'Name for the leaderboard', value: '', max: 16 });
    const clean = (v || '').replace(/[^A-Za-z0-9_ .-]/g, '').trim().slice(0, 16);
    if (clean) { save.name = clean; persist(); }
    return save.name;
  }

  // Posts automatically when a name is saved. Without one, the end screen shows a POST MY SCORE button.
  async function submitDaily(fromButton) {
    if (!boardOn()) { submitState = ''; return; }
    const run = S;
    if (!save.name && !fromButton) { submitState = 'needname'; return; }
    submitState = 'Posting your score...';
    try {
      const name = await ensureName();
      if (!name) { submitState = 'needname'; return; }
      const r = await P.request({ url: SUPABASE_URL + '/rest/v1/rpc/submit_score', method: 'POST', headers: hdr(),
        data: { p_day: run.td.iso, p_name: name, p_score: run.score, p_combo: Math.min(run.bestCombo, run.judged), p_judged: Math.max(1, Math.min(30, run.judged)), p_platform: P.name } });
      if (r.status >= 300) throw new Error('status ' + r.status);
      await loadBoard();
      const idx = board.rows.findIndex(x => x.name === name && x.score === run.score);
      submitState = idx >= 0 ? 'Posted. You are #' + (idx + 1) + ' today.' : 'Posted to today\'s board.';
    } catch (e) { submitState = 'Could not post your score. Check your connection.'; }
  }

  async function loadBoard() {
    if (!boardOn()) { board.state = 'off'; return; }
    const td = today();
    board.state = 'loading'; board.iso = td.iso;
    try {
      const r = await P.request({ url: SUPABASE_URL + '/rest/v1/daily_scores?select=name,score,best_combo&day=eq.' + td.iso + '&order=score.desc,created_at.asc&limit=25', method: 'GET', headers: hdr() });
      if (r.status >= 300) throw new Error('status ' + r.status);
      board.rows = Array.isArray(r.data) ? r.data : [];
      board.state = 'ready';
    } catch (e) { board.state = 'error'; }
  }

  // ---------- scenes ----------
  function go(s) {
    scene = s; sceneT = 0; buttons = []; pressed = null; drag = null; levelDrag = null;
    if (s === 'home') levelScroll = 0;
    if (s === 'levels') levelScrollToCurrent = true;
  }

  function snapNow() {
    if (!S || S.over || paused || S.snap < 100) return;
    S.snap = 0; S.slow = 5;
    sfx('slow'); sfx('snap'); buzz('heavy'); toast('SNAP. TIME SLOWED.');
    burst(W / 2, cardCenterY(), 30, [C.yel, '#fff'], { size: 10, speed: 420, shape: 'star' });
  }

  // ---------- layout ----------
  const CW = () => Math.min(W, 480);
  const OX = () => (W - CW()) / 2;
  function hudBottom() { return ST + 200; }
  function ctrlTop() { return H - SB - 14 - 66; }
  function cardCenterY() { return (hudBottom() + ctrlTop()) / 2; }

  // ---------- update ----------
  function update(dt) {
    T += dt; sceneT += dt;
    if (toastMsg) { toastMsg.a += dt; if (toastMsg.a > 1.6) toastMsg = null; }
    if (stamp) { stamp.t += dt; if (stamp.t > .7) stamp = null; }
    shake = Math.max(0, shake - dt * 50);
    if (flash) { flash.a -= dt * 1.4; if (flash.a <= 0) flash = null; }
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.rot += p.vr * dt; p.life -= dt; }
    parts = parts.filter(p => p.life > 0 && p.y < H + 40);
    if (scene !== 'play' || !S || paused) return;
    const slow = S.slow > 0;
    if (slow) S.slow -= dt;
    const c = S.card;
    if (c) {
      c.st += dt;
      if (c.state === 'enter') {
        const k = ease.back(clamp(c.st / .28, 0, 1));
        c.y = lerp(70, 0, k); c.a = clamp(c.st / .15, 0, 1); c.sc = lerp(.9, 1, k);
        if (c.st >= .28) { c.state = 'live'; c.y = 0; c.a = 1; c.sc = 1; }
      } else if (c.state === 'leave') {
        const k = ease.out(clamp(c.st / .32, 0, 1));
        if (c.up) { c.y = lerp(c.y, -H, k * .2); c.sc = lerp(1, .6, k); }
        else if (c.dir) { c.x += c.dir * 2200 * dt; c.rot = c.dir * .35 * k; }
        else { c.y += 900 * dt; c.rot = .2 * k; }
        c.a = 1 - k;
      }
      if (c.state === 'live' && !drag) { c.x *= .7; c.rot *= .7; }
      if (c.state === 'live' && !S.over) {
        c.el += dt * (slow ? .35 : 1);
        if (!c.revealed && c.el / c.dur > (S.rules.twistAt || .45)) { c.revealed = true; sfx('tick'); }
        if (!slow) S.bored += dt * S.rules.drift;
        if (S.bored >= 100) { S.why = S.why || 'The comment section got bored waiting on you.'; S.bored = 100; endRun(false); return; }
        if (drag && !drag.done && T - drag.t0 > .5 && Math.abs(drag.dx) < 14 && c.type !== 'review') { drag.done = true; act('pin'); return; }
        if (c.el >= c.dur) timeout();
      }
    }
    if (S.wait > 0) {
      S.wait -= dt;
      if (S.wait <= 0) {
        if (S.bored >= 100) return endRun(false);
        if (S.judged >= S.n) return endRun(true);
        nextCard();
      }
    }
  }

  // ---------- drawing primitives ----------
  function btn(id, x, y, w, h, label, style, fn, sub) {
    buttons.push({ id, x, y, w, h, fn });
    const down = pressed && pressed.id === id;
    const st = {
      red: [C.red, C.redD, '#fff'], yel: [C.yel, C.yelD, '#141214'], grn: ['#0f2a1c', '#1d5a3a', '#55e597'],
      rej: ['#2a1215', '#5a1c22', '#ff6b74'], pin: ['#2a2410', '#574a14', C.yel], ghost: [C.panel, C.line, C.ink], dark: ['#111013', '#000', C.mut]
    }[style || 'ghost'];
    const dy = down ? 3 : 0;
    if (style === 'red' || style === 'yel') { ctx.fillStyle = st[1]; rr(ctx, x, y + 5, w, h, 16); ctx.fill(); }
    ctx.fillStyle = st[0];
    rr(ctx, x, y + (style === 'red' || style === 'yel' ? dy : 0), w, h, 16); ctx.fill();
    if (!(style === 'red' || style === 'yel')) { ctx.strokeStyle = st[1]; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.fillStyle = st[2]; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const yy = y + h / 2 + (style === 'red' || style === 'yel' ? dy : 0);
    const inner = Math.max(20, w - 22);
    const fit = (set, size, text, min) => {
      set(size);
      const tw = ctx.measureText(text).width;
      if (tw > inner && tw > 0) size = Math.max(min, size * inner / tw);
      set(size);
    };
    if (sub) {
      fit(s => { ctx.font = fD(s); }, Math.min(20, h * .36), label, 12);
      ctx.fillText(label, x + w / 2, yy - 9);
      ctx.globalAlpha = .8;
      fit(s => { ctx.font = fB(s, 600); }, 12, sub, 10);
      ctx.fillText(sub, x + w / 2, yy + 13);
      ctx.globalAlpha = 1;
    } else {
      const display = !(style === 'ghost' || style === 'dark');
      fit(s => { ctx.font = display ? fD(s) : fB(s, 800); }, display ? Math.min(20, h * .38) : 15, label, 11);
      ctx.fillText(label, x + w / 2, yy + 1);
    }
  }

  // One line when it fits at a readable size. Otherwise break on the sentence, not mid phrase.
  function homeTag(maxW) {
    const full = 'Judge the comment section. Climb from Intern to Legend.';
    const sentences = ['Judge the comment section.', 'Climb from Intern to Legend.'];
    for (const size of [15, 14]) {
      ctx.font = fB(size, 600);
      if (ctx.measureText(full).width <= maxW) return { lines: [full], size, lh: size + 6 };
    }
    let size = 15;
    ctx.font = fB(size, 600);
    const widest = Math.max(ctx.measureText(sentences[0]).width, ctx.measureText(sentences[1]).width);
    if (widest > maxW && widest > 0) size = Math.max(13, size * maxW / widest);
    return { lines: sentences, size, lh: size + 5 };
  }

  function title(text, x, y, size, color) {
    ctx.font = fD(size); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = C.red; ctx.fillText(text, x + 4, y + 4);
    ctx.fillStyle = color || C.yel; ctx.fillText(text, x, y);
  }

  function para(text, x, y, maxW, size, color, lh, align) {
    ctx.font = fB(size, 600); ctx.textAlign = align || 'center'; ctx.textBaseline = 'top';
    const lines = wrap(ctx, text, maxW);
    const lineH = lh || size * 1.35;
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(8,6,8,.9)';
    lines.forEach((l, i) => {
      const yy = y + i * lineH;
      ctx.strokeText(l, x, yy);
      ctx.fillStyle = color === C.mut ? '#f4efe6' : color;
      ctx.fillText(l, x, yy);
    });
    return lines.length * lineH;
  }

  function bg() {
    // Home paints the splash itself. Every other scene uses that same full-screen crop.
    if (scene !== 'home' && paintSplash()) {
      ctx.fillStyle = 'rgba(8,6,8,.52)';
      ctx.fillRect(0, 0, W, H);
      return;
    }
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, H * .3, 10, W / 2, H * .3, Math.max(W, H) * .75);
    g.addColorStop(0, scene === 'play' ? '#22090d' : '#4a0f16'); g.addColorStop(1, C.bg);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = .05; ctx.fillStyle = C.yel;
    const off = (T * 18) % 60;
    for (let x = -H; x < W + H; x += 60) { ctx.beginPath(); ctx.moveTo(x + off, 0); ctx.lineTo(x + off + 22, 0); ctx.lineTo(x + off + 22 - H, H); ctx.lineTo(x + off - H, H); ctx.closePath(); ctx.fill(); }
    ctx.globalAlpha = 1;
  }

  function stars(n, x, y, size) {
    ctx.font = fB(size, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i < n ? C.yel : '#3a3640'; ctx.fillText('★', x + (i - 1) * size * 1.1, y); }
  }

  function imageSize(img) {
    if (!img) return null;
    const w = img.naturalWidth || img.width || 0;
    const h = img.naturalHeight || img.height || 0;
    if (w < 2 || h < 2) return null;
    return { w, h };
  }

  // Title letters begin just under the feet.
  const SPLASH_TITLE = 986 / 1280;

  function drawHomeSplash(img, box) {
    const s = Math.max(W / box.w, H / box.h);
    const dw = box.w * s, dh = box.h * s;
    let dy = (H - dh) / 2;
    if (dh > H + 1) {
      const titleBottom = (1208 / 1280) * dh;
      dy = Math.min(0, Math.max(H - dh, H - 6 - titleBottom));
    }
    ctx.drawImage(img, (W - dw) / 2, dy, dw, dh);
    return { titleTop: dy + SPLASH_TITLE * dh };
  }

  function paintSplash() {
    const splash = P.art && P.art.splash;
    const box = imageSize(splash);
    if (!box) return false;
    drawHomeSplash(splash, box);
    return true;
  }

  // ---------- scene: home ----------
  // The splash is the full-screen background and already includes VERIFIED COMMENTS, so this scene does not draw a second title.
  function drawHome() {
    const cw = CW(), ox = OX(), cx = W / 2;
    const stack = 252;
    const splash = P.art && P.art.splash;
    const splashBox = imageSize(splash);
    const tag = homeTag(cw - 40);
    const tagLines = tag.lines;
    const tagLH = tag.lh;
    const tagH = tagLines.length * tagLH;
    const placed = splashBox ? drawHomeSplash(splash, splashBox) : null;
    let btnTop = H - SB - 12 - stack;
    if (placed) {
      btnTop = placed.titleTop - 18 - stack;
      const floor = H - SB - 10 - stack;
      if (btnTop > floor) btnTop = floor;
      if (btnTop + stack > placed.titleTop - 10) btnTop = placed.titleTop - 10 - stack;
      if (btnTop < ST + 4) btnTop = Math.max(ST + 4, Math.min(btnTop, floor));
      const tagY = btnTop - tagH - 10;
      // Keep the tagline unless it would sit on the splash title or the notch.
      const showTag = tagY > ST + 2 && tagY + tagH < placed.titleTop - 12;
      const scrimTop = showTag ? tagY - 16 : btnTop - 28;
      const scrimBot = Math.min(placed.titleTop - 4, btnTop + stack + 8);
      if (scrimBot > scrimTop) {
        const g = ctx.createLinearGradient(0, scrimTop, 0, scrimBot);
        g.addColorStop(0, 'rgba(8,6,8,0)');
        g.addColorStop(.5, 'rgba(8,6,8,.38)');
        g.addColorStop(1, 'rgba(8,6,8,.22)');
        ctx.fillStyle = g;
        ctx.fillRect(0, scrimTop, W, scrimBot - scrimTop);
      }
      if (showTag) {
        ctx.font = fB(tag.size, 600);
        let maxW = 0;
        tagLines.forEach(l => { maxW = Math.max(maxW, ctx.measureText(l).width); });
        const pw = Math.min(cw - 24, maxW + 28);
        const ph = tagH + 12;
        ctx.fillStyle = 'rgba(8,6,8,.62)';
        rr(ctx, cx - pw / 2, tagY - 6, pw, ph, 12);
        ctx.fill();
        ctx.fillStyle = '#f6f2ea';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        tagLines.forEach((l, i) => ctx.fillText(l, cx, tagY + i * tagLH));
      }
    } else {
      const ts = Math.min(52, cw * .13);
      const y0 = ST + 16;
      const lines = homeTag(cw - 40).lines;
      title('VERIFIED', cx, y0 + ts, ts);
      title('COMMENTS', cx, y0 + ts * 2, ts);
      ctx.font = fB(15, 500);
      ctx.fillStyle = C.mut;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      lines.forEach((l, i) => ctx.fillText(l, cx, y0 + ts * 2 + 14 + i * 21));
    }
    let y = btnTop;
    const bw = cw - 36, bx = ox + 18;
    const lvl = Math.min(save.unlocked, LEVELS.length);
    btn('career', bx, y, bw, 62, 'CAREER MODE', 'red', () => go('levels'), save.legend ? 'Legend status unlocked' : 'Level ' + lvl + ' of ' + LEVELS.length + ': ' + LEVELS[lvl - 1].name);
    y += 76;
    const td = today(); const db = (save.daily && save.daily['d' + td.key]) || 0;
    btn('daily', bx, y, bw, 58, 'DAILY SHIFT', 'yel', () => startRun('daily'), db ? 'Today\'s best: ' + db : 'Same 30 comments for everyone today');
    y += 72;
    const half = (bw - 10) / 2;
    btn('endless', bx, y, half, 50, 'Endless' + (save.endless ? '  ·  ' + save.endless : ''), 'ghost', () => startRun('endless'));
    btn('board', bx + half + 10, y, half, 50, 'Leaderboard', 'ghost', () => { go('board'); loadBoard(); });
    y += 62;
    const extras = [{ id: 'sound', label: save.sound ? 'Sound on' : 'Sound off', run: () => { save.sound = !save.sound; persist(); setMusic(); } }].concat(P.extras || []);
    const ew = (bw - 10 * (extras.length - 1)) / extras.length;
    extras.forEach((e, i) => btn('x_' + e.id, bx + i * (ew + 10), y, ew, 42, e.label, 'dark', () => e.run(api)));
  }

  // ---------- scene: level select ----------
  function drawLevels() {
    const cw = CW(), ox = OX(), cx = W / 2;
    let y = ST + 20;
    btn('back', ox + 18, y, 84, 40, 'Back', 'dark', () => go('home'));
    title('CAREER', cx, y + 86, 40);
    y += 110;
    const listTop = y;
    const hintH = 18;
    const listBot = H - SB - 10 - hintH;
    const viewH = Math.max(80, listBot - listTop);
    const gap = 8;
    const fitRows = Math.min(LEVELS.length, H >= 1100 ? LEVELS.length : 7);
    const rowH = clamp(viewH / fitRows - gap, 56, 78);
    const contentH = LEVELS.length * (rowH + gap) - gap;
    levelMaxScroll = Math.max(0, contentH - viewH);
    if (levelScrollToCurrent) {
      const target = Math.max(0, (Math.max(1, save.unlocked) - 1) * (rowH + gap) - viewH * .2);
      levelScroll = clamp(target, 0, levelMaxScroll);
      levelScrollToCurrent = false;
    }
    levelScroll = clamp(levelScroll, 0, levelMaxScroll);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, listTop, W, viewH);
    ctx.clip();
    LEVELS.forEach((L, i) => {
      const ry = listTop + i * (rowH + gap) - levelScroll;
      if (ry + rowH < listTop - 4 || ry > listBot + 4) return;
      const open = i < save.unlocked;
      const x = ox + 18, w = cw - 36;
      if (open && ry + rowH / 2 >= listTop && ry + rowH / 2 <= listBot) {
        buttons.push({ id: 'lv' + i, x, y: ry, w, h: rowH, fn: () => { briefLvl = i; go('brief'); } });
      }
      const down = pressed && pressed.id === 'lv' + i;
      ctx.fillStyle = open ? (down ? '#221f26' : C.panel) : '#100f12';
      rr(ctx, x, ry, w, rowH, 16); ctx.fill();
      ctx.strokeStyle = open && i === save.unlocked - 1 && !save.legend ? C.yel : C.line; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = open ? C.red : '#2a2730'; rr(ctx, x + 12, ry + rowH / 2 - 22, 44, 44, 12); ctx.fill();
      ctx.fillStyle = open ? '#fff' : C.mut; ctx.font = fD(22); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(open ? String(i + 1) : '🔒', x + 34, ry + rowH / 2 + 1);
      const name = L.name.toUpperCase();
      let ns = Math.min(16, w * .042);
      ctx.font = fD(ns);
      while (ctx.measureText(name).width > w - 156 && ns > 10) { ns -= 1; ctx.font = fD(ns); }
      ctx.textAlign = 'left'; ctx.fillStyle = open ? C.ink : C.mut;
      ctx.fillText(name, x + 68, ry + rowH / 2 - 10);
      ctx.font = fB(13, 500); ctx.fillStyle = C.mut;
      ctx.fillText(open ? (save.best[i] ? 'Best ' + save.best[i] : L.n + ' comments') : 'Clear level ' + i + ' to unlock', x + 68, ry + rowH / 2 + 13);
      if (open) stars(save.stars[i] || 0, x + w - 50, ry + rowH / 2, 18);
    });
    ctx.restore();
    if (levelMaxScroll > 0) {
      ctx.font = fB(11, 600); ctx.fillStyle = C.mut; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(levelScroll < levelMaxScroll - 4 ? 'Scroll for more ranks' : 'You reached the top of the ladder', cx, H - SB - 4);
    }
  }

  // ---------- scene: level brief ----------
  function drawBrief() {
    const cw = CW(), ox = OX(), cx = W / 2, L = LEVELS[briefLvl];
    let y = ST + 20;
    btn('back', ox + 18, y, 84, 40, 'Back', 'dark', () => go('levels'));
    y += 70;
    ctx.font = fB(14, 800); ctx.fillStyle = C.yel; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('LEVEL ' + (briefLvl + 1) + ' OF ' + LEVELS.length, cx, y); y += 26;
    ctx.font = fD(Math.min(36, cw * .085));
    const lines = wrap(ctx, L.name.toUpperCase(), cw - 40);
    lines.forEach((l, i) => title(l, cx, y + 34 + i * 40, Math.min(36, cw * .085)));
    y += lines.length * 40 + 28;
    ctx.font = fB(16, 500);
    const pl = wrap(ctx, L.intro, cw - 76);
    const ph = pl.length * 23 + 64;
    ctx.fillStyle = C.panel; rr(ctx, ox + 18, y, cw - 36, ph, 18); ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    pl.forEach((l, i) => ctx.fillText(l, cx, y + 16 + i * 23));
    ctx.font = fB(13, 700); ctx.fillStyle = C.mut;
    ctx.fillText('Judge ' + L.n + ' comments without getting fired', cx, y + ph - 30);
    btn('go', ox + 18, Math.max(y + ph + 18, H - SB - 90), cw - 36, 64, 'CLOCK IN', 'red', () => startRun('career', briefLvl));
  }

  // ---------- scene: play ----------
  function drawCard(c, cx, cy, w) {
    if (!c) return;
    const pad = 18;
    const isLeg = c.type === 'leg' || c.type === 'fakeleg', isRev = c.type === 'review';
    // build tokens for wrapping (twist tail highlighted once revealed)
    const toks = [];
    const body = isRev ? '"' + c.past.text + '"' : c.text;
    body.split(' ').forEach(t => t && toks.push({ t, h: false }));
    if (c.tail && c.revealed) c.tail.split(' ').forEach((t, i) => t && toks.push({ t, h: true, j: i === 0 && !c.tail.startsWith(' ') }));
    const fs = w < 320 ? 18 : 20;
    ctx.font = fB(fs, 700);
    const lines = []; let line = [], lw = 0; const sp = ctx.measureText(' ').width, maxW = w - pad * 2;
    toks.forEach(tk => {
      const ww = ctx.measureText(tk.t).width;
      const add = line.length && !tk.j ? sp : 0;
      if (lw + add + ww > maxW && line.length) { lines.push(line); line = []; lw = 0; }
      tk.w = ww; tk.gap = line.length && !tk.j ? sp : 0; line.push(tk); lw += tk.gap + ww;
    });
    if (line.length) lines.push(line);
    const fullLines = Math.max(lines.length, c.tail ? Math.ceil((ctx.measureText(c.text + c.tail).width) / maxW) + 1 : 1);
    const lh = fs * 1.35;
    const top = isRev ? 64 : isLeg ? 30 : 0;
    const h = pad + top + 50 + Math.max(fullLines, lines.length) * lh + 40;
    const x = -w / 2, y = -h / 2;
    ctx.save();
    ctx.translate(cx + c.x, cy + c.y);
    ctx.rotate(c.rot);
    ctx.scale(c.sc, c.sc);
    ctx.globalAlpha = c.a;
    ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(ctx, x + 4, y + 14, w, h, 22); ctx.fill();
    if (isRev) { ctx.fillStyle = '#16141a'; }
    else if (isLeg) { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#fff3c4'); g.addColorStop(.6, '#ffffff'); ctx.fillStyle = g; }
    else ctx.fillStyle = C.card;
    rr(ctx, x, y, w, h, 22); ctx.fill();
    if (isRev) { ctx.strokeStyle = C.yel; ctx.lineWidth = 3; ctx.stroke(); }
    if (isLeg) { ctx.strokeStyle = '#f2c200'; ctx.lineWidth = 3; ctx.stroke(); }
    // timer
    const p = clamp(1 - c.el / c.dur, 0, 1);
    ctx.save(); rr(ctx, x, y, w, h, 22); ctx.clip();
    ctx.fillStyle = S.slow > 0 ? C.yel : p < .3 ? '#ff2d3b' : C.red;
    ctx.fillRect(x, y, w * p, 7);
    ctx.restore();
    let yy = y + pad + 4;
    if (isRev) {
      ctx.fillStyle = C.yel; ctx.font = fD(20); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('CEO REVIEW', 0, yy);
      ctx.font = fB(14, 600); ctx.fillStyle = C.ink;
      const verb = c.past.action === 'verify' ? 'VERIFIED' : c.past.action === 'reject' ? 'REJECTED' : c.past.action === 'pin' ? 'PINNED' : 'IGNORED';
      ctx.fillText('You ' + verb + ' this. Was that the right call?', 0, yy + 30);
      yy += top;
    } else if (isLeg) {
      ctx.fillStyle = '#ffd21f'; rr(ctx, x + pad, yy - 2, 108, 22, 7); ctx.fill();
      ctx.fillStyle = '#141214'; ctx.font = fB(11, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('★ TOP COMMENT', x + pad + 54, yy + 9);
      yy += top;
    }
    if (!isRev) {
      ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(x + pad + 19, yy + 19, 19, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = fD(16); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(c.user[0].toUpperCase(), x + pad + 19, yy + 20);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = C.cardInk; ctx.font = fB(15, 800); ctx.fillText(c.user, x + pad + 48, yy + 3);
      ctx.fillStyle = '#777'; ctx.font = fB(13, 500); ctx.fillText(c.ago + 'm ago', x + pad + 48, yy + 22);
      yy += 50;
    }
    ctx.font = fB(fs, 700); ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    lines.forEach((ln, i) => {
      let lx = x + pad;
      ln.forEach(tk => {
        lx += tk.gap;
        if (tk.h) { ctx.fillStyle = '#ffe86b'; rr(ctx, lx - 2, yy + i * lh - 1, tk.w + 4 + (tk.gap ? 0 : 0), fs * 1.25, 4); ctx.fill(); }
        ctx.fillStyle = isRev ? C.ink : C.cardInk;
        ctx.fillText(tk.t, lx, yy + i * lh);
        lx += tk.w;
      });
    });
    if (!isRev) {
      ctx.fillStyle = '#888'; ctx.font = fB(13, 600);
      ctx.fillText('♥ ' + c.likes + '      Reply', x + pad, y + h - 30);
    }
    // drag hint overlays
    if (drag && c.state === 'live') {
      const k = clamp(Math.abs(c.x) / 90, 0, 1);
      if (k > .1) {
        const right = c.x > 0;
        const lab = isRev ? (right ? 'GOOD CALL' : 'WRONG CALL') : (right ? 'VERIFY' : 'REJECT');
        ctx.globalAlpha = c.a * k;
        ctx.strokeStyle = right ? C.grn : C.red; ctx.lineWidth = 4; rr(ctx, x, y, w, h, 22); ctx.stroke();
        ctx.save(); ctx.translate(right ? x + 70 : x + w - 70, y - 26); ctx.rotate(right ? -.12 : .12);
        ctx.font = fD(22); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.strokeStyle = right ? C.grn : C.red; ctx.lineWidth = 3; const tw = ctx.measureText(lab).width + 20;
        rr(ctx, -tw / 2, -18, tw, 36, 8); ctx.stroke(); ctx.fillStyle = right ? C.grnD : '#b0101b'; ctx.fillText(lab, 0, 1);
        ctx.restore();
      }
      if (!drag.done && Math.abs(drag.dx) < 14 && !isRev) {
        const hp = clamp((T - drag.t0) / .5, 0, 1);
        if (hp > .15) {
          ctx.globalAlpha = c.a; ctx.strokeStyle = C.yel; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.arc(0, y - 26, 16, -Math.PI / 2, -Math.PI / 2 + hp * Math.PI * 2); ctx.stroke();
          ctx.fillStyle = C.yel; ctx.font = fB(16, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', 0, y - 25);
        }
      }
    }
    ctx.restore();
    c.h = h; c.w = w;
  }

  function meter(x, y, w, h, v, colA, colB, hot) {
    ctx.fillStyle = C.panel; rr(ctx, x, y, w, h, h / 2); ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 1.5; ctx.stroke();
    if (v > 0) {
      const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, colA); g.addColorStop(1, colB);
      ctx.fillStyle = g; rr(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * v), h - 4, (h - 4) / 2); ctx.fill();
      if (hot) { ctx.globalAlpha = .35 + Math.sin(T * 14) * .25; ctx.fillStyle = '#fff'; rr(ctx, x + 2, y + 2, (w - 4) * v, h - 4, (h - 4) / 2); ctx.fill(); ctx.globalAlpha = 1; }
    }
  }

  function drawPlay() {
    const cw = CW(), ox = OX(), cx = W / 2;
    let y = ST + 10;
    const x0 = ox + 16, w0 = cw - 32;
    // HUD
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const lvlName = S.mode === 'career' ? LEVELS[S.lvl].name : S.mode === 'daily' ? 'Daily Shift' : LEVELS[S.rank].name;
    const hudName = lvlName.toUpperCase();
    let hudSz = 12;
    ctx.font = fB(hudSz, 800);
    while (ctx.measureText(hudName).width > w0 - 8 && hudSz > 9) { hudSz -= 1; ctx.font = fB(hudSz, 800); }
    ctx.fillStyle = C.yel; ctx.fillText(hudName, x0, y + 6);
    ctx.fillStyle = C.ink; ctx.font = fD(34); ctx.fillText(String(S.score), x0, y + 22);
    ctx.fillStyle = C.mut; ctx.font = fB(12, 600);
    ctx.fillText(S.mode === 'endless' ? 'Endless' : 'Comment ' + Math.min(S.judged + 1, S.n) + ' of ' + S.n, x0, y + 62);
    ctx.textAlign = 'right';
    ctx.fillStyle = C.mut; ctx.font = fB(12, 600); ctx.fillText('combo', x0 + w0 - 54, y + 8);
    const mult = Math.min(4, 1 + Math.floor(S.combo / 5));
    ctx.fillStyle = mult > 1 ? C.yel : C.ink; ctx.font = fD(26); ctx.fillText(String(S.combo), x0 + w0 - 54, y + 24);
    if (mult > 1) { ctx.font = fB(12, 800); ctx.fillStyle = C.yel; ctx.fillText('x' + mult, x0 + w0 - 54, y + 56); }
    btn('pause', x0 + w0 - 44, y + 6, 44, 44, 'II', 'dark', () => { paused = true; });
    y += 84;
    if (S.mode !== 'endless') {
      ctx.fillStyle = '#211e25'; rr(ctx, x0, y, w0, 5, 3); ctx.fill();
      ctx.fillStyle = C.yel; rr(ctx, x0, y, w0 * clamp(S.judged / S.n, 0, 1), 5, 3); ctx.fill();
    }
    y += 14;
    const hot = S.bored >= 65;
    meter(x0, y, w0, 16, clamp(S.bored / 100, 0, 1), hot ? '#c51b28' : '#6f6a76', hot ? '#ff4b55' : '#b8b2bd', hot);
    y += 20;
    ctx.font = fB(11, 600); ctx.fillStyle = hot ? '#ff6b74' : C.mut; ctx.textAlign = 'left'; ctx.fillText('BOREDOM METER', x0, y);
    ctx.textAlign = 'right'; ctx.fillText('full = fired', x0 + w0, y);
    y += 22;
    const ready = S.snap >= 100;
    meter(x0, y + 12, w0 - 106, 12, S.snap / 100, '#c9a200', C.yel, false);
    const sx = x0 + w0 - 96;
    buttons.push({ id: 'snap', x: sx, y, w: 96, h: 40, fn: snapNow });
    const pulse = ready ? 1 + Math.sin(T * 10) * .05 : 1;
    ctx.save(); ctx.translate(sx + 48, y + 20); ctx.scale(pulse, pulse);
    ctx.fillStyle = ready ? C.yel : C.panel; rr(ctx, -48, -20, 96, 40, 12); ctx.fill();
    ctx.strokeStyle = ready ? C.yel : C.line; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = ready ? '#141214' : C.mut; ctx.font = fD(17); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('SNAP', 0, 1);
    ctx.restore();
    // raid frame
    const ct = ctrlTop(), hb = hudBottom();
    if (S.raid) {
      ctx.globalAlpha = .55 + Math.sin(T * 16) * .45; ctx.strokeStyle = C.red; ctx.lineWidth = 4;
      rr(ctx, x0 - 4, hb - 4, w0 + 8, ct - hb - 4, 24); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = C.red; ctx.font = fD(14); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('RAID x2  ·  ' + S.raid.left + ' LEFT', cx, hb + 10);
    }
    if (S.slow > 0) {
      ctx.globalAlpha = .12 + Math.sin(T * 6) * .05; ctx.fillStyle = C.yel; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    }
    // card
    drawCard(S.card, cx, cardCenterY(), Math.min(w0, 420));
    // tutorial hint
    if (S.tut > 0 && S.card && S.card.state === 'live') {
      const t = S.card.type;
      const hint = t === 'leg' ? 'A legend! Hold the card or tap PIN.' : (t === 'bore' || t === 'hype') ? 'Boring. Swipe left or tap REJECT.' : 'Chaotic. Swipe right or tap VERIFY.';
      ctx.font = fB(14, 700); const tw = ctx.measureText(hint).width + 28;
      ctx.fillStyle = C.yel; rr(ctx, cx - tw / 2, ct - 46, tw, 34, 17); ctx.fill();
      ctx.fillStyle = '#141214'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(hint, cx, ct - 28);
    }
    // stamp
    if (stamp) {
      const k = ease.back(clamp(stamp.t / .18, 0, 1));
      ctx.save(); ctx.translate(cx, cardCenterY() - 40); ctx.rotate(-.17); ctx.scale(.6 + .4 * k, .6 + .4 * k);
      ctx.globalAlpha = clamp((0.7 - stamp.t) / .2, 0, 1);
      ctx.font = fD(Math.min(30, cw * .07)); const tw = ctx.measureText(stamp.text).width + 30;
      ctx.fillStyle = 'rgba(12,11,13,.85)'; rr(ctx, -tw / 2, -26, tw, 52, 10); ctx.fill();
      ctx.strokeStyle = stamp.c; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = stamp.c; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(stamp.text, 0, 2);
      ctx.restore();
    }
    // controls
    const rev = S.card && S.card.type === 'review';
    const gap = 10, bw = (w0 - gap * 2) / 3;
    btn('rej', x0, ct, bw, 66, rev ? 'WRONG' : 'REJECT', 'rej', () => act('reject'), rev ? 'my call was bad' : 'boring');
    if (!rev) btn('pin', x0 + bw + gap, ct, bw, 66, 'PIN', 'pin', () => act('pin'), 'legends');
    else { ctx.fillStyle = '#111013'; rr(ctx, x0 + bw + gap, ct, bw, 66, 16); ctx.fill(); }
    btn('ver', x0 + (bw + gap) * 2, ct, bw, 66, rev ? 'GOOD' : 'VERIFY', 'grn', () => act('verify'), rev ? 'my call was right' : 'chaotic');
    if (paused) drawPause();
  }

  function drawPause() {
    if (paintSplash()) {
      ctx.fillStyle = 'rgba(8,6,8,.52)';
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = 'rgba(8,7,9,.95)';
      ctx.fillRect(0, 0, W, H);
    }
    buttons = [];
    const cw = CW(), ox = OX(), cx = W / 2;
    title('ON BREAK', cx, H * .32, 40);
    btn('resume', ox + 30, H * .42, cw - 60, 62, 'BACK TO WORK', 'red', () => { paused = false; });
    btn('quit', ox + 30, H * .42 + 78, cw - 60, 52, 'Quit to home', 'ghost', () => { paused = false; S = null; go('home'); });
  }

  // ---------- scene: end ----------
  function drawEnd() {
    const cw = CW(), ox = OX(), cx = W / 2, R = S.result;
    let y = ST + 18;
    const modeLine = S.mode === 'career' ? 'CAREER  ·  LEVEL ' + (S.lvl + 1) : S.mode === 'daily' ? 'DAILY SHIFT  ·  ' + S.td.label.toUpperCase() : 'ENDLESS MODE';
    ctx.font = fB(13, 800); ctx.fillStyle = C.yel; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(modeLine, cx, y);
    y += 24;
    let head;
    if (S.mode === 'career') head = R.passed ? (S.lvl === LAST ? 'YOU\'RE A LEGEND' : S.lvl === 4 ? 'YOU\'RE THE CEO' : 'PROMOTED!') : 'YOU\'RE FIRED';
    else if (S.mode === 'daily') head = R.passed ? 'SHIFT COMPLETE' : 'YOU\'RE FIRED';
    else head = S.rank === LAST ? 'VERIFIED LEGEND' : 'YOU\'RE FIRED';
    const hs = Math.min(40, cw * .095);
    const k = ease.back(clamp(sceneT / .4, 0, 1));
    ctx.save(); ctx.translate(cx, y + hs); ctx.scale(k, k); title(head, 0, 0, hs); ctx.restore();
    y += hs + 18;
    let why;
    if (S.mode === 'career') why = R.passed ? (S.lvl < LAST ? 'Next up: ' + LEVELS[S.lvl + 1].name + '.' : 'You run the comment section now.') : S.why + ' Clean out your desk.';
    else if (S.mode === 'daily') why = R.passed ? 'All 30 comments judged. New shift tomorrow.' : S.why + ' Clean out your desk.';
    else why = 'Made it to ' + LEVELS[S.rank].name + '. ' + (S.why || '');
    y += para(why, cx, y, cw - 60, 15, C.mut) + 18;
    // badge
    const bw = cw - 36, bx = ox + 18, bH = 168;
    ctx.fillStyle = '#fff'; rr(ctx, bx, y, bw, bH, 22); ctx.fill();
    ctx.save(); rr(ctx, bx, y, bw, bH, 22); ctx.clip();
    ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(bx + bw - 18, y + 18, 50, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = fD(11); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.save(); ctx.translate(bx + bw - 30, y + 30); ctx.rotate(.25); ctx.fillText(R.passed ? 'VERIFIED' : 'RECORD', 0, 0); ctx.restore();
    ctx.restore();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = C.red; ctx.font = fB(12, 800); ctx.fillText('FINAL TITLE', bx + 18, y + 16);
    const titleTxt = S.mode === 'career' ? (R.passed ? (S.lvl < LAST ? LEVELS[S.lvl + 1].name : LEVELS[LAST].name) : LEVELS[S.lvl].name) : S.mode === 'endless' ? LEVELS[S.rank].name : (R.passed ? 'Shift Lead' : 'Former Employee');
    let titleSz = Math.min(24, bw * .065);
    ctx.font = fD(titleSz);
    while (ctx.measureText(titleTxt).width > bw - 40 && titleSz > 12) { titleSz -= 1; ctx.font = fD(titleSz); }
    ctx.fillStyle = C.cardInk; ctx.fillText(titleTxt, bx + 18, y + 34);
    if (S.mode === 'career' && R.passed) stars(R.stars, bx + bw - 64, y + 82, 20);
    const sw = (bw - 36 - 16) / 3;
    [[S.score, 'score'], [S.bestCombo, 'best combo'], [Math.round(R.acc * 100) + '%', 'accuracy']].forEach(([v, l], i) => {
      const sx = bx + 18 + i * (sw + 8);
      ctx.fillStyle = '#f3efe6'; rr(ctx, sx, y + 96, sw, 56, 12); ctx.fill();
      ctx.fillStyle = C.cardInk; ctx.font = fD(22); ctx.textAlign = 'center'; ctx.fillText(String(v), sx + sw / 2, y + 102);
      ctx.fillStyle = '#666'; ctx.font = fB(11, 600); ctx.fillText(l, sx + sw / 2, y + 132);
    });
    y += bH + 10;
    ctx.textAlign = 'center'; ctx.font = fB(13, 600); ctx.fillStyle = R.newBest ? C.yel : C.mut;
    const note = S.mode === 'daily' && submitState && submitState !== 'needname' ? submitState : R.newBest ? 'New personal best' : '';
    ctx.fillText(note, cx, y);
    y += 26;
    // buttons
    const bb = H - SB - 16;
    const half = (bw - 10) / 2;
    if (S.mode === 'career') {
      if (R.passed && S.lvl < LAST) btn('next', bx, bb - 126, bw, 60, 'NEXT LEVEL', 'red', () => { briefLvl = S.lvl + 1; go('brief'); });
      else btn('again', bx, bb - 126, bw, 60, R.passed ? 'PLAY AGAIN' : 'TRY AGAIN', 'red', () => startRun('career', S.lvl));
    } else if (S.mode === 'daily' && submitState === 'needname') btn('post', bx, bb - 126, bw, 60, 'POST MY SCORE', 'yel', () => submitDaily(true));
    else if (S.mode === 'daily') btn('board', bx, bb - 126, bw, 60, 'LEADERBOARD', 'yel', () => { go('board'); loadBoard(); });
    else btn('again', bx, bb - 126, bw, 60, 'AGAIN', 'red', () => startRun('endless'));
    btn('home', bx, bb - 54, half, 50, 'Home', 'ghost', () => go('home'));
    btn('copy', bx + half + 10, bb - 54, half, 50, 'Copy brag', 'ghost', async () => {
      const t = (S.mode === 'daily' ? 'Daily Shift ' + S.td.label + ': ' : '') + 'I made ' + titleTxt + ' at Verified Comments with ' + S.score + ' points and a ' + S.bestCombo + ' combo. Think you can get verified?' + (P.shareUrl ? ' ' + P.shareUrl : '');
      const ok = await P.copy(t); toast(ok ? 'COPIED' : 'COPY FAILED');
    });
  }

  // ---------- scene: leaderboard ----------
  function drawBoard() {
    const cw = CW(), ox = OX(), cx = W / 2;
    let y = ST + 20;
    btn('back', ox + 18, y, 84, 40, 'Back', 'dark', () => go('home'));
    btn('name', ox + cw - 18 - 120, y, 120, 40, save.name ? 'Name: ' + save.name.slice(0, 8) : 'Set name', 'dark', async () => {
      const v = await P.askText({ title: 'Leaderboard name', value: save.name, max: 16 });
      const clean = (v || '').replace(/[^A-Za-z0-9_ .-]/g, '').trim().slice(0, 16);
      if (clean) { save.name = clean; persist(); }
    });
    y += 64;
    ctx.font = fB(13, 800); ctx.fillStyle = C.yel; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('DAILY SHIFT  ·  ' + today().label.toUpperCase(), cx, y);
    title('TOP VERIFIERS', cx, y + 56, Math.min(36, cw * .085));
    y += 80;
    const x = ox + 18, w = cw - 36, rowH = 40;
    const maxRows = Math.max(3, Math.floor((H - SB - 100 - y) / (rowH + 6)));
    if (board.state === 'loading') para('Loading today\'s board...', cx, y + 30, w, 15, C.mut);
    else if (board.state === 'error') para('Could not load the board. Check your connection.', cx, y + 30, w - 40, 15, C.mut);
    else if (board.state === 'off') para('The leaderboard is off in this build.', cx, y + 30, w - 40, 15, C.mut);
    else if (!board.rows.length) para('Nobody has clocked in today. Be the first.', cx, y + 30, w - 40, 15, C.mut);
    else board.rows.slice(0, maxRows).forEach((r, i) => {
      const me = save.name && r.name === save.name;
      ctx.fillStyle = me ? '#2a2410' : i % 2 ? '#141217' : C.panel; rr(ctx, x, y, w, rowH, 12); ctx.fill();
      if (me) { ctx.strokeStyle = C.yel; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillStyle = i < 3 ? C.yel : C.mut; ctx.font = fD(16); ctx.fillText(String(i + 1), x + 14, y + rowH / 2 + 1);
      ctx.fillStyle = C.ink; ctx.font = fB(15, 700); ctx.fillText(String(r.name).slice(0, 16), x + 50, y + rowH / 2);
      ctx.textAlign = 'right'; ctx.font = fD(16); ctx.fillStyle = C.ink; ctx.fillText(String(r.score), x + w - 14, y + rowH / 2 + 1);
      y += rowH + 6;
    });
    btn('playdaily', x, H - SB - 80, w, 60, 'PLAY DAILY SHIFT', 'yel', () => startRun('daily'));
  }

  // ---------- overlays ----------
  function drawOverlays() {
    for (const p of parts) {
      ctx.globalAlpha = clamp(p.life / (p.max * .5), 0, 1);
      if (p.shape === 'text') {
        ctx.fillStyle = p.c; ctx.font = fD(p.s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.text, p.x, p.y);
      } else if (p.shape === 'star') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c; ctx.font = fB(p.s * 1.6, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', 0, 0); ctx.restore();
      } else {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    if (toastMsg) {
      const a = toastMsg.a, k = a < .2 ? ease.back(a / .2) : a > 1.3 ? 1 - (a - 1.3) / .3 : 1;
      ctx.font = fD(17); const tw = ctx.measureText(toastMsg.t).width + 34;
      const ty = ST + 200;
      ctx.save(); ctx.globalAlpha = clamp(k, 0, 1); ctx.translate(W / 2, ty); ctx.scale(clamp(k, 0, 1.1), clamp(k, 0, 1.1));
      ctx.fillStyle = C.yel; rr(ctx, -tw / 2, -22, tw, 44, 14); ctx.fill();
      ctx.fillStyle = '#141214'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(toastMsg.t, 0, 1);
      ctx.restore();
    }
    if (flash) { ctx.globalAlpha = clamp(flash.a, 0, 1); ctx.fillStyle = flash.c; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  }

  function draw() {
    buttons = [];
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    bg();
    if (scene === 'home') drawHome();
    else if (scene === 'levels') drawLevels();
    else if (scene === 'brief') drawBrief();
    else if (scene === 'play') drawPlay();
    else if (scene === 'end') drawEnd();
    else if (scene === 'board') drawBoard();
    drawOverlays();
    ctx.restore();
  }

  // ---------- input ----------
  function hit(x, y) { for (let i = buttons.length - 1; i >= 0; i--) { const b = buttons[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b; } return null; }
  function onStart(x, y) {
    if (!started) { started = true; if (P.unlock) P.unlock(); setMusic(); }
    if (scene === 'levels') levelDrag = { y0: y, s0: levelScroll, moved: false };
    const b = hit(x, y);
    if (b) { pressed = { id: b.id, fn: b.fn, b }; return; }
    if (scene === 'play' && S && !paused && S.card && S.card.state === 'live') {
      const cy = cardCenterY(), h = S.card.h || 200, w = S.card.w || 300;
      if (Math.abs(y - cy) < h / 2 + 30 && Math.abs(x - W / 2) < w / 2 + 30) drag = { x0: x, y0: y, dx: 0, t0: T, done: false };
    }
  }
  function onMove(x, y) {
    if (levelDrag && scene === 'levels') {
      const dy = y - levelDrag.y0;
      if (Math.abs(dy) > 8) { levelDrag.moved = true; pressed = null; }
      if (levelDrag.moved) levelScroll = clamp(levelDrag.s0 - dy, 0, levelMaxScroll);
    }
    if (drag && S && S.card && S.card.state === 'live') {
      drag.dx = x - drag.x0;
      S.card.x = drag.dx; S.card.rot = drag.dx / 900;
    }
  }
  function onEnd(x, y) {
    if (levelDrag && levelDrag.moved) { levelDrag = null; pressed = null; return; }
    levelDrag = null;
    if (pressed) {
      const b = pressed.b, p = pressed; pressed = null;
      if (x >= b.x - 10 && x <= b.x + b.w + 10 && y >= b.y - 10 && y <= b.y + b.h + 10) { if (p.id !== 'rej' && p.id !== 'ver' && p.id !== 'pin') sfx('tap'); p.fn(); }
      return;
    }
    if (drag) {
      const d = drag; drag = null;
      if (d.done || !S || !S.card) return;
      if (d.dx > 70) act('verify');
      else if (d.dx < -70) act('reject');
    }
  }
  P.onTouch({ start: onStart, move: onMove, end: onEnd });
  if (P.onWheel) P.onWheel(dy => {
    if (scene !== 'levels') return;
    levelScroll = clamp(levelScroll + dy, 0, levelMaxScroll);
  });
  if (P.onKey) P.onKey(k => {
    if (scene === 'levels') {
      if (k === 'ArrowDown') levelScroll = clamp(levelScroll + 48, 0, levelMaxScroll);
      else if (k === 'ArrowUp') levelScroll = clamp(levelScroll - 48, 0, levelMaxScroll);
      return;
    }
    if (scene !== 'play') return;
    if (k === 'ArrowRight') act('verify'); else if (k === 'ArrowLeft') act('reject');
    else if (k === 'ArrowUp' || k === ' ') act('pin'); else if (k === 's' || k === 'S') snapNow();
    else if (k === 'Escape' || k === 'p') paused = !paused;
  });
  P.onHide(() => { if (scene === 'play' && S && !S.over) paused = true; P.music(false); });
  P.onShow(() => { lastFrame = 0; setMusic(); });

  function frame(now) {
    const t = now / 1000;
    const dt = lastFrame ? Math.min(.05, Math.max(0, t - lastFrame)) : 0;
    lastFrame = t;
    update(dt);
    draw();
    if (!readied) { readied = true; if (P.ready) P.ready(); }
    P.raf(frame);
  }
  let readied = false;
  const api = { toast, save, persist };
  P.raf(frame);
  return api;
}
