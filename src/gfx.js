// Drawing helpers that only use Canvas 2D calls available in both browsers and the TikTok native runtime.
export function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function wrap(ctx, text, maxW) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

export const ease = {
  out: t => 1 - Math.pow(1 - t, 3),
  back: t => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
};

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// The boss: an original meat stick character in sunglasses and a tie.
// BRAND ART SLOT: if the brand supplies official art, replace drawStick with an image draw.
export function drawStick(ctx, cx, cy, h, mood, t, flip) {
  const s = h / 200;
  ctx.save();
  ctx.translate(cx, cy);
  let bob = Math.sin(t * 3) * 3 * s, tilt = Math.sin(t * 2) * .03;
  if (mood === 'mad') { bob = 0; tilt = Math.sin(t * 40) * .05; }
  if (mood === 'wow') { bob = -Math.abs(Math.sin(t * 9)) * 10 * s; }
  ctx.translate(0, bob);
  ctx.rotate(tilt);
  if (flip) ctx.scale(-1, 1);
  ctx.scale(s, s);
  ctx.translate(-60, -100);

  // arms
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#7d2616';
  ctx.lineWidth = 9;
  ctx.beginPath();
  if (mood === 'wow') {
    ctx.moveTo(30, 120); ctx.lineTo(6, 82); ctx.lineTo(2, 60);
    ctx.moveTo(90, 120); ctx.lineTo(114, 82); ctx.lineTo(118, 60);
  } else if (mood === 'mad') {
    ctx.moveTo(30, 118); ctx.lineTo(10, 136); ctx.lineTo(30, 148);
    ctx.moveTo(90, 118); ctx.lineTo(110, 136); ctx.lineTo(90, 148);
  } else {
    const w = Math.sin(t * 6) * 10;
    ctx.moveTo(30, 120); ctx.lineTo(10, 146); ctx.lineTo(6, 164);
    ctx.moveTo(90, 120); ctx.lineTo(112, 100 + w); ctx.lineTo(120, 80 + w);
  }
  ctx.stroke();

  // body
  const g = ctx.createLinearGradient(28, 0, 92, 0);
  g.addColorStop(0, '#b8432a'); g.addColorStop(.5, '#9b3320'); g.addColorStop(1, '#6e2213');
  ctx.fillStyle = g;
  rr(ctx, 28, 8, 64, 184, 32); ctx.fill();
  ctx.fillStyle = 'rgba(232,120,90,.55)';
  rr(ctx, 38, 22, 11, 150, 5.5); ctx.fill();
  ctx.fillStyle = '#5e1a0e';
  [[72, 40, 3], [64, 150, 3], [78, 128, 2.5], [50, 176, 2.5], [80, 168, 2], [44, 112, 2], [76, 92, 2]].forEach(([x, y, r]) => {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  });

  // sunglasses
  ctx.fillStyle = '#0d0d0f';
  rr(ctx, 22, 58, 36, 21, 7); ctx.fill();
  rr(ctx, 62, 58, 36, 21, 7); ctx.fill();
  ctx.fillRect(56, 64, 8, 5);
  const glint = ((t * .7) % 3) / 3;
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.save();
  rr(ctx, 22, 58, 36, 21, 7); rr(ctx, 62, 58, 36, 21, 7);
  ctx.restore();
  ctx.fillRect(26 + glint * 26, 61, 5, 4);
  ctx.fillRect(66 + glint * 26, 61, 5, 4);

  // mouth
  ctx.lineWidth = 5; ctx.strokeStyle = '#2a0c06';
  if (mood === 'mad') {
    ctx.beginPath(); ctx.moveTo(46, 104); ctx.quadraticCurveTo(60, 94, 74, 104); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(24, 54); ctx.lineTo(54, 58); ctx.moveTo(96, 54); ctx.lineTo(66, 58); ctx.stroke();
  } else if (mood === 'wow') {
    ctx.fillStyle = '#2a0c06'; ctx.beginPath(); ctx.ellipse ? ctx.ellipse(60, 102, 8, 10, 0, 0, Math.PI * 2) : ctx.arc(60, 102, 9, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(44, 94); ctx.quadraticCurveTo(60, 112, 76, 94); ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  // tie
  ctx.fillStyle = '#ffd21f';
  ctx.beginPath(); ctx.moveTo(53, 120); ctx.lineTo(67, 120); ctx.lineTo(64, 127); ctx.lineTo(56, 127); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(56, 127); ctx.lineTo(64, 127); ctx.lineTo(70, 161); ctx.lineTo(60, 171); ctx.lineTo(50, 161); ctx.closePath(); ctx.fill();
  ctx.restore();
}
