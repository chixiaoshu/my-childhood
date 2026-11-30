// 成片渲染：多进程并行渲染帧 → ffmpeg 分段编码 → 拼接 + 混入音轨
//
//   npm run render                         默认 720p30
//   npm run render -- --preset 4k60        4K 60fps 最终成片
//   npm run render -- --hero clawd         换主角（cat / clawd / image）
//   npm run render -- --from 60 --to 100   只渲染一段（调试用）
//   npm run render -- --workers 8          并行进程数（默认 = CPU 核数的一半）
const fs = require('fs');
const os = require('os');
const path = require('path');
const { fork, spawnSync } = require('child_process');

const PRESETS = {
  '720p30': { w: 1280, h: 720, fps: 30, crf: 18, preset: 'medium' },
  '1080p30': { w: 1920, h: 1080, fps: 30, crf: 17, preset: 'medium' },
  '1080p60': { w: 1920, h: 1080, fps: 60, crf: 17, preset: 'medium' },
  '1440p60': { w: 2560, h: 1440, fps: 60, crf: 16, preset: 'slow' },
  '4k30': { w: 3840, h: 2160, fps: 30, crf: 16, preset: 'slow' },
  '4k60': { w: 3840, h: 2160, fps: 60, crf: 16, preset: 'slow' },
};

const args = process.argv.slice(2);
const get = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const has = (k) => args.includes(k);

const presetName = get('--preset', '720p30');
const P = { ...PRESETS[presetName] };
if (!PRESETS[presetName]) { console.error('未知预设：' + presetName + '，可选：' + Object.keys(PRESETS).join(' / ')); process.exit(1); }
if (get('--width')) P.w = +get('--width');
if (get('--height')) P.h = +get('--height');
if (get('--fps')) P.fps = +get('--fps');
if (get('--crf')) P.crf = +get('--crf');
if (get('--x264-preset')) P.preset = get('--x264-preset');
if (get('--hero')) process.env.HERO = get('--hero');
if (get('--hero-dir')) process.env.HERO_DIR = get('--hero-dir');
if (get('--grain')) process.env.GRAIN = get('--grain'); // 胶片颗粒强度，0 关闭（默认 0.035）

const { TOTAL } = require('./timeline');
const from = +get('--from', 0), to = Math.min(TOTAL, +get('--to', TOTAL));
const ROOT = path.join(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'out');
const heroTag = process.env.HERO ? `_${process.env.HERO}` : '';
const outFile = path.resolve(get('--out', path.join(OUT_DIR, `maodun_${presetName}${heroTag}.mp4`)));
const tmp = path.join(OUT_DIR, `tmp_${presetName}${heroTag}`);
fs.mkdirSync(tmp, { recursive: true });

const cpus = os.cpus().length;
const workers = Math.max(1, +get('--workers', Math.max(1, Math.floor(cpus / 2))));
const threads = Math.max(1, Math.floor(cpus / workers));

async function main() {
  const t0 = Date.now();
  console.log(`《矛盾》渲染：${P.w}x${P.h} @ ${P.fps}fps，${from.toFixed(1)}s → ${to.toFixed(1)}s，主角：${process.env.HERO || require(path.join(ROOT, 'hero.config.js')).type}，${workers} 个进程`);

  // 1) 音轨（与分辨率/帧率无关）
  const audio = path.join(OUT_DIR, 'audio.wav');
  if (!has('--no-audio') && !(has('--reuse-audio') && fs.existsSync(audio))) {
    console.log('▶ 合成配乐与音效 …');
    require('./audio').render(audio);
  }

  // 2) 并行渲染画面
  const total = Math.round((to - from) * P.fps);
  const per = Math.ceil(total / workers);
  const segs = [];
  let doneFrames = 0, lastPrint = 0;
  const progress = new Array(workers).fill(0);
  await Promise.all(Array.from({ length: workers }, (_, i) => {
    const f0 = i * per, f1 = Math.min(total, (i + 1) * per);
    if (f0 >= f1) return Promise.resolve();
    const seg = path.join(tmp, `seg_${String(i).padStart(3, '0')}.mp4`);
    segs.push(seg);
    return new Promise((res, rej) => {
      const job = { w: P.w, h: P.h, fps: P.fps, f0, f1, offset: from, out: seg, crf: P.crf, preset: P.preset, threads };
      const cp = fork(path.join(__dirname, 'render-worker.js'), [JSON.stringify(job)], { env: process.env });
      cp.on('message', (m) => {
        if (m.type === 'progress') progress[i] = m.done;
        if (m.type === 'done') progress[i] = f1 - f0;
        doneFrames = progress.reduce((a, b) => a + b, 0);
        const now = Date.now();
        if (now - lastPrint > 2000) {
          lastPrint = now;
          const el = (now - t0) / 1000, rate = doneFrames / el;
          process.stdout.write(`\r▶ 渲染画面 ${doneFrames}/${total} 帧 (${(100 * doneFrames / total).toFixed(1)}%)  ${rate.toFixed(1)} fps  剩余约 ${Math.max(0, (total - doneFrames) / Math.max(rate, 0.01) / 60).toFixed(1)} 分钟   `);
        }
      });
      cp.on('exit', (code) => (code === 0 ? res() : rej(new Error(`worker ${i} exit ${code}`))));
    });
  }));
  process.stdout.write(`\r▶ 渲染画面 ${total}/${total} 帧 (100%)                                  \n`);

  // 3) 拼接 + 混音
  segs.sort();
  const list = path.join(tmp, 'list.txt');
  fs.writeFileSync(list, segs.map((s) => `file '${s.replace(/'/g, "'\\''")}'`).join('\n'));
  const ffArgs = ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list];
  if (!has('--no-audio')) ffArgs.push('-ss', String(from), '-t', String(to - from), '-i', audio, '-c:a', 'aac', '-b:a', '256k');
  ffArgs.push('-c:v', 'copy', '-movflags', '+faststart', outFile);
  const r = spawnSync('ffmpeg', ffArgs, { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg 拼接失败');
  if (!has('--keep-temp')) fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`✔ 完成：${outFile}（用时 ${((Date.now() - t0) / 60000).toFixed(1)} 分钟）`);
}

main().catch((e) => { console.error('\n✘ ' + e.message); process.exit(1); });
