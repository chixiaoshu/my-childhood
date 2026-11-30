// 渲染子进程：渲染一段连续帧，直接以原始 RGBA 管道喂给 ffmpeg 编码成一个片段
const { spawn } = require('child_process');
const { createCanvas } = require('@napi-rs/canvas');
const { renderFrame } = require('./core/frame');

async function main() {
  const job = JSON.parse(process.argv[2]);
  const { w, h, fps, f0, f1, offset, out, crf, preset, threads } = job;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const ff = spawn('ffmpeg', [
    '-v', 'error', '-y',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', String(fps), '-i', '-',
    '-c:v', 'libx264', '-preset', preset, '-crf', String(crf), '-tune', 'animation',
    '-pix_fmt', 'yuv420p', '-threads', String(threads), '-g', String(fps * 2),
    out,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  let ffErr = null;
  ff.on('error', (e) => { ffErr = e; });
  const done = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg exit ' + c)))));
  const t0 = Date.now();
  for (let f = f0; f < f1; f++) {
    if (ffErr) throw ffErr;
    const T = offset + f / fps;
    renderFrame(ctx, T, w, h);
    const buf = Buffer.from(canvas.data()); // 拷贝一份，避免下一帧覆盖还没写完的数据
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f - f0) % 15 === 0 && process.send) process.send({ type: 'progress', done: f - f0 + 1 });
  }
  ff.stdin.end();
  await done;
  if (process.send) process.send({ type: 'done', frames: f1 - f0, sec: (Date.now() - t0) / 1000 });
}

main().catch((e) => { console.error(e); process.exit(1); });
