// 主角插槽：统一接口，背后可以是猫猫剪影 / 像素 Clawd / 用户自定义 meme 图片
//
// drawHero(ctx, x, y, size, st) → anchors
//   (x, y)  脚底中心；size 主角身高（逻辑像素）
//   st.emo  normal | happy | sad | angry | shout | cry | tired | surprised | small | blank
//   st.pose idle | walk | jump | bow | phone | carry | curl | wave | pat | armsUp | hug | point | cover | hold
//   st.walk 走路相位；st.facing 1/-1；st.mask {type, alpha}；st.tears / st.sweat / st.blush / st.anger
//   st.rim  轮廓光颜色（暗场景）
//   返回 anchors: { head:{x,y,r}, top:{x,y}, handL, handR, chest }
const fs = require('fs');
const path = require('path');
const { createCanvas, Image } = require('@napi-rs/canvas');
const { drawCat, CAT_DEFAULTS } = require('./cat');
const { drawCritter, drawMask } = require('./critter');

const ROOT = path.join(__dirname, '../..');
const CFG = require(path.join(ROOT, 'hero.config.js'));
const TYPE = process.env.HERO || CFG.type || 'cat';
if (process.env.HERO_DIR) CFG.image.dir = process.env.HERO_DIR;
Object.assign(CAT_DEFAULTS, { color: CFG.cat.color, eye: CFG.cat.eye });

// ---------------- 像素 Clawd 作为主角 ----------------
const EMO2EYES = { normal: 'normal', happy: 'happy', sad: 'sad', angry: 'angry', shout: 'angry', cry: 'cry', tired: 'tired', surprised: 'wide', small: 'down', blank: 'dot' };
function drawClawdHero(ctx, x, y, size, st) {
  const u = size / 10;
  const emo = st.emo || 'normal';
  const pose = st.pose || 'idle';
  const t = st.t || 0;
  const arms = {};
  const wig = Math.sin(t * 14) * 0.5;
  let lift = 0, walk = null, squash = st.squash;
  switch (pose) {
    case 'walk': walk = st.walk || 0; break;
    case 'jump': lift = (st.jump === undefined ? 14 : st.jump) / 10; arms.L = { dy: -3 + wig }; arms.R = { dy: -3 - wig }; break;
    case 'armsUp': arms.L = { dy: -3 + wig }; arms.R = { dy: -3 - wig }; break;
    case 'phone': arms.L = { dx: 2.5, dy: 0, len: 2 }; arms.R = { dx: -2.5, dy: 0, len: 2 }; break;
    case 'carry': case 'hold': case 'hug': arms.L = { len: 3, dy: 1 }; arms.R = { len: 3, dy: 1 }; break;
    case 'wave': arms.R = { dy: -3 + Math.sin(t * 9) * 0.8 }; break;
    case 'pat': arms.R = { len: 4, dy: -1 }; break;
    case 'point': arms.R = { len: 4, dy: -0.5 }; break;
    case 'cover': arms.L = { dx: 3, dy: -2.5 }; arms.R = { dx: -3, dy: -2.5 }; break;
    case 'bow': squash = [1.04, 0.9]; break;
    case 'curl': squash = [1.15, 0.7]; break;
  }
  const mouth = emo === 'shout' ? 'shout' : emo === 'cry' ? 'wavy' : emo === 'surprised' ? 'o' : null;
  ctx.save();
  ctx.translate(0, -lift * u);
  drawCritter(ctx, x, y, u, 'clawd', {
    t, walk, eyes: EMO2EYES[emo] || 'normal', arms, mouth, squash, flip: st.facing === -1,
    look: st.look, lookY: st.lookY, tears: st.tears || emo === 'cry', sweat: st.sweat, blush: st.blush,
    mask: st.mask, alpha: st.alpha, lean: st.lean, seed: 11,
  });
  ctx.restore();
  const top = y - 10 * u - lift * u;
  return {
    head: { x, y: top + 3 * u, r: 5 * u }, top: { x, y: top },
    handL: { x: x - 7 * u, y: y - 5 * u }, handR: { x: x + 7 * u, y: y - 5 * u }, chest: { x, y: y - 5 * u },
  };
}

// ---------------- 自定义 meme 图片作为主角 ----------------
const imageCache = new Map();
function loadFrames(base) {
  const ic = CFG.image;
  const dir = path.isAbsolute(ic.dir) ? ic.dir : path.join(ROOT, ic.dir);
  const file = path.join(dir, base + '.png');
  const folder = path.join(dir, base);
  let files = [];
  if (fs.existsSync(folder) && fs.statSync(folder).isDirectory()) {
    files = fs.readdirSync(folder).filter((f) => /\.png$/i.test(f)).sort().map((f) => path.join(folder, f));
  } else if (fs.existsSync(file)) files = [file];
  if (!files.length) return null;
  return files.map((f) => processImage(f));
}
function hexRGB(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function processImage(file) {
  const ic = CFG.image;
  const img = new Image();
  img.src = fs.readFileSync(file);
  const c = createCanvas(img.width, img.height);
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  if (ic.silhouette || ic.chroma) {
    const d = g.getImageData(0, 0, img.width, img.height);
    const px = d.data;
    const key = ic.chroma ? hexRGB(ic.chroma) : null;
    const sc = hexRGB(ic.color || '#17151C');
    const tol = ic.tolerance || 90;
    for (let i = 0; i < px.length; i += 4) {
      let a = px[i + 3];
      if (key) {
        const dist = Math.hypot(px[i] - key[0], px[i + 1] - key[1], px[i + 2] - key[2]);
        a = Math.round(a * Math.max(0, Math.min(1, (dist - tol) / 40)));
      }
      if (ic.silhouette) { px[i] = sc[0]; px[i + 1] = sc[1]; px[i + 2] = sc[2]; }
      px[i + 3] = a;
    }
    g.putImageData(d, 0, 0);
  }
  return c;
}
const FALLBACK = {
  cry: ['sad'], tired: ['sad'], small: ['sad'], shout: ['angry'], blank: ['normal'],
  surprised: ['normal'], happy: ['normal'], sad: ['normal'], angry: ['normal'],
};
function framesFor(names) {
  for (const n of names) {
    if (!imageCache.has(n)) imageCache.set(n, loadFrames(n));
    const f = imageCache.get(n);
    if (f) return f;
  }
  return null;
}
function drawImageHero(ctx, x, y, size, st) {
  const ic = CFG.image;
  const emo = st.emo || 'normal';
  const pose = st.pose || 'idle';
  const t = st.t || 0;
  const chain = [];
  if (pose !== 'idle') chain.push(pose);
  chain.push(emo, ...(FALLBACK[emo] || []), 'normal');
  const frames = framesFor(chain);
  const H = size * (ic.height || 1);
  if (!frames) return drawCat(ctx, x, y, size, st);
  const fr = frames[Math.floor(t * (ic.fps || 12)) % frames.length];
  const Wd = (fr.width / fr.height) * H;
  let bob = 0, sq = st.squash || [1, 1], lean = st.lean || 0;
  if (pose === 'walk') { const p = (st.walk || 0) * Math.PI * 2; bob = Math.abs(Math.sin(p)) * H * 0.04; lean += Math.sin(p) * 0.06; }
  if (pose === 'jump') bob = st.jump === undefined ? H * 0.12 : st.jump;
  if (pose === 'curl') sq = [sq[0] * 1.1, sq[1] * 0.62];
  if (emo === 'small') sq = [sq[0] * 0.86, sq[1] * 0.86];
  ctx.save();
  if (st.alpha !== undefined) ctx.globalAlpha *= st.alpha;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(x, y, Wd * 0.4, H * 0.04, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(x, y - bob);
  ctx.rotate(lean);
  ctx.scale((st.facing === -1 ? -1 : 1) * sq[0], sq[1]);
  if (st.rim) { ctx.shadowColor = st.rim; ctx.shadowBlur = 16; }
  ctx.drawImage(fr, -Wd / 2, -H, Wd, H);
  ctx.shadowBlur = 0;
  const fx = (ic.face.x - 0.5) * Wd, fy = -H + ic.face.y * H, fr2 = ic.face.r * H;
  if (st.tears || emo === 'cry') {
    ctx.fillStyle = '#8FD3FF';
    for (let j = 0; j < 4; j++) {
      const ph = (t * 1.6 + j / 4) % 1;
      ctx.globalAlpha = 1 - ph;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(fx + s * fr2 * 0.45, fy + fr2 * 0.2 + ph * fr2 * 1.6, fr2 * 0.07, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }
  if (st.mask && (st.mask.alpha === undefined || st.mask.alpha > 0)) {
    ctx.globalAlpha *= st.mask.alpha === undefined ? 1 : st.mask.alpha;
    drawMask(ctx, fx, fy, (fr2 * 2.1) / 14, st.mask.type, t, st.mask);
  }
  ctx.restore();
  const wx = x + fx * (st.facing === -1 ? -1 : 1);
  return {
    head: { x: wx, y: y - bob + fy * sq[1], r: fr2 }, top: { x, y: y - bob - H * sq[1] },
    handL: { x: x - Wd * 0.35, y: y - H * 0.4 }, handR: { x: x + Wd * 0.35, y: y - H * 0.4 }, chest: { x, y: y - H * 0.4 },
  };
}

function drawHero(ctx, x, y, size, st = {}) {
  if (TYPE === 'clawd') return drawClawdHero(ctx, x, y, size, st);
  if (TYPE === 'image') return drawImageHero(ctx, x, y, size, st);
  return drawCat(ctx, x, y, size, st);
}

module.exports = { drawHero, HERO_TYPE: TYPE, HERO_CFG: CFG };
