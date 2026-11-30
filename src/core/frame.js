// 单帧渲染：给定时间 T（秒）绘制整张画面
const { W, H, makeGrainTiles, vignette } = require('./draw');
const { sceneAt } = require('../timeline');

let grainTiles = null;

function renderFrame(ctx, T, devW, devH, o = {}) {
  const sx = devW / W, sy = devH / H;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, devW, devH);
  ctx.setTransform(sx, 0, 0, sy, 0, 0);

  const { scene, local } = sceneAt(T);
  ctx.save();
  scene.draw(ctx, local, T);
  ctx.restore();

  // ---- 后期：暗角 + 胶片颗粒 ----
  ctx.save();
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  vignette(ctx, scene.vignette === undefined ? 0.38 : scene.vignette);
  ctx.restore();

  const grainAmt = process.env.GRAIN === undefined ? 0.035 : +process.env.GRAIN;
  if (o.grain !== false && grainAmt > 0) {
    if (!grainTiles) grainTiles = makeGrainTiles(6, 256);
    const idx = Math.floor(T * 8) % grainTiles.length; // 颗粒每秒只变 8 次：保留胶片质感，又不让码率爆炸
    const tile = grainTiles[idx];
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // 4K 下颗粒放大一点，观感与 720p 一致
    const gs = Math.max(1, Math.round(devH / 720));
    ctx.scale(gs, gs);
    const pat = ctx.createPattern(tile, 'repeat');
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = grainAmt;
    ctx.fillStyle = pat;
    const gT = Math.floor(T * 8) / 8;
    const ox = Math.floor((Math.sin(gT * 91.7) * 0.5 + 0.5) * 256);
    const oy = Math.floor((Math.cos(gT * 53.3) * 0.5 + 0.5) * 256);
    ctx.translate(-ox, -oy);
    ctx.fillRect(0, 0, devW / gs + 512, devH / gs + 512);
    ctx.restore();
  }
}

module.exports = { renderFrame };
