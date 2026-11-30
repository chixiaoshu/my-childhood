// 音效：全部程序化生成
const { SR, INST, mtof, noise, rnd, fsin, lowpass, highpass, bandpass, scale } = require('./synth');

const buf = (sec) => new Float32Array(Math.max(1, Math.floor(sec * SR)));
function tone(sec, f0, f1, decay, wave = 'sine', amp = 1) {
  const o = buf(sec);
  let ph = 0;
  for (let i = 0; i < o.length; i++) {
    const t = i / SR, k = i / o.length;
    const f = f0 * Math.pow(f1 / f0, k);
    ph += f / SR;
    const p = ph - Math.floor(ph);
    const w = wave === 'square' ? (p < 0.5 ? 1 : -1) : wave === 'tri' ? (p < 0.5 ? 4 * p - 1 : 3 - 4 * p) : fsin(ph);
    o[i] = w * Math.exp(-t * decay) * amp * Math.min(1, i / 40);
  }
  return o;
}
function noiseBurst(sec, decay, amp = 1) {
  const o = buf(sec);
  for (let i = 0; i < o.length; i++) o[i] = noise() * Math.exp(-i / SR * decay) * amp;
  return o;
}
function mix(...bs) {
  const n = Math.max(...bs.map((b) => b.buf.length + Math.floor((b.at || 0) * SR)));
  const o = new Float32Array(n);
  for (const b of bs) { const off = Math.floor((b.at || 0) * SR); for (let i = 0; i < b.buf.length; i++) o[i + off] += b.buf[i] * (b.g === undefined ? 1 : b.g); }
  return o;
}
const M = (buf, at = 0, g = 1) => ({ buf, at, g });

const SFX = {
  whoosh() { const o = noiseBurst(0.6, 0); for (let i = 0; i < o.length; i++) o[i] *= Math.sin(Math.PI * i / o.length) ** 2; return scale(bandpass(o, 300, 1.2, 2600), 0.5); },
  tick() { return mix(M(tone(0.05, 2200, 2000, 80, 'sine', 0.4)), M(noiseBurst(0.004, 0, 0.3))); },
  flash() { return mix(M(scale(highpass(noiseBurst(0.5, 8), 2000), 0.4)), M(tone(0.4, 2400, 1800, 6, 'sine', 0.15))); },
  impact() { return mix(M(tone(0.9, 90, 38, 4.5, 'sine', 0.9)), M(scale(lowpass(noiseBurst(0.25, 18), 900), 0.8)), M(tone(0.3, 180, 80, 12, 'tri', 0.3))); },
  impactSoft() { return mix(M(tone(1.4, 70, 40, 2.5, 'sine', 0.6)), M(INST.bell(mtof(72), 1, 0.5), 0, 0.6)); },
  clink() { return mix(...[1, 2.41, 3.93, 5.12].map((r, i) => M(tone(0.6, 1800 * r, 1800 * r, 6 + i * 3, 'sine', 0.25 / (i + 1))))); },
  pop() { return tone(0.12, 320, 980, 18, 'sine', 0.5); },
  peek() { return mix(M(tone(0.08, 900, 1200, 20, 'sine', 0.3)), M(tone(0.1, 1200, 1500, 20, 'sine', 0.3), 0.09)); },
  count() { return scale(INST.bell(mtof(84), 0.4, 0.6), 0.8); },
  countRoll(d = 2.6) { const o = buf(d + 0.3); for (let i = 0; i < 26; i++) { const at = d * Math.pow(i / 26, 0.7); const b = tone(0.04, 1500 + i * 60, 1500 + i * 60, 60, 'square', 0.12); const off = Math.floor(at * SR); for (let j = 0; j < b.length; j++) if (off + j < o.length) o[off + j] += b[j]; } return lowpass(o, 5000); },
  ding() { return INST.bell(mtof(91), 0.5, 0.7); },
  scratch() { const o = buf(0.45); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; const f = 600 + 500 * Math.sin(2 * Math.PI * 9 * t); ph += f / SR; o[i] = (noise() * 0.6 + fsin(ph) * 0.4) * Math.exp(-t * 3) * 0.6; } return bandpass(o, 1200, 0.8); },
  crow() { // 「空气突然安静」：蟋蟀
    const o = buf(1.8); let ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / SR; ph += 4600 / SR; const gate = (Math.floor(t * 18) % 3 !== 2 && (t % 0.6) < 0.35) ? 1 : 0; o[i] = fsin(ph) * gate * 0.08 * (1 - t / 1.8); }
    return o;
  },
  error() { return mix(M(tone(0.16, 420, 420, 4, 'square', 0.15)), M(tone(0.26, 300, 300, 4, 'square', 0.15), 0.17)); },
  maskDrop() { return mix(M(scale(bandpass(noiseBurst(0.4, 3), 2000, 1, 300), 0.4)), M(tone(0.5, 110, 50, 8, 'sine', 0.8), 0.38), M(scale(lowpass(noiseBurst(0.12, 30), 1200), 0.5), 0.38)); },
  stamp() { return mix(M(tone(0.25, 120, 60, 18, 'sine', 0.8)), M(scale(lowpass(noiseBurst(0.08, 40), 2500), 0.7))); },
  doorChime() { return mix(M(INST.bell(mtof(79), 0.5, 0.7)), M(INST.bell(mtof(76), 0.8, 0.7), 0.35)); },
  sparkle() { return mix(...[0, 1, 2, 3, 4].map((i) => M(INST.glock(mtof(84 + [0, 4, 7, 12, 16][i]), 0.3, 0.4), i * 0.06))); },
  twinkle() { return mix(...[0, 1, 2, 3, 4, 5].map((i) => M(INST.glock(mtof(88 + [0, 7, 4, 12, 9, 16][i]), 0.3, 0.3), i * 0.22 + rnd() * 0.05))); },
  shootingStar() { return mix(M(tone(1.2, 3200, 900, 1.6, 'sine', 0.18)), M(scale(highpass(noiseBurst(1.0, 2.5), 6000), 0.15))); },
  scribble() { const o = buf(0.4); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = noise() * (0.5 + 0.5 * Math.sin(t * 90)) * Math.sin(Math.PI * t / 0.4); } return scale(bandpass(o, 3000, 1.4), 0.5); },
  sob() { return tone(1.2, 330, 220, 1.5, 'sine', 0.12); },
  shimmer() { return mix(...Array.from({ length: 14 }, (_, i) => M(INST.glock(mtof(86 + [0, 4, 7, 11, 12, 16, 19][i % 7]), 0.3, 0.25), i * 0.16))); },
  glassBreak() {
    const parts = [M(scale(highpass(noiseBurst(0.6, 9), 3000), 0.5))];
    for (let i = 0; i < 12; i++) parts.push(M(INST.glock(2400 + rnd() * 3000, 0.2, 0.3), 0.02 + rnd() * 0.7));
    return mix(...parts);
  },
  spotlight() { return mix(M(tone(0.2, 150, 70, 20, 'sine', 0.6)), M(scale(highpass(noiseBurst(0.03, 80), 1500), 0.6))); },
  crack() { return mix(M(scale(highpass(noiseBurst(0.35, 14), 1500), 0.8)), M(tone(0.6, 80, 40, 6, 'sine', 0.7))); },
  heal() { return mix(...['C', 'E', 'G', 'C2', 'E2'].map((s, i) => M(INST.bell(mtof([72, 76, 79, 84, 88][i]), 1, 0.45), i * 0.12))); },
  chime() { return INST.bell(mtof(84 + Math.floor(rnd() * 3) * 2), 1.0, 0.45); },
  tvOn() { return mix(M(tone(0.15, 90, 60, 20, 'sine', 0.6)), M(tone(0.8, 60, 60, 2, 'sine', 0.2), 0.05), M(scale(highpass(noiseBurst(0.2, 20), 3000), 0.3))); },
  static(d = 0.3) { const o = noiseBurst(d, 0, 0.22); for (let i = 0; i < 200; i++) { o[i] *= i / 200; o[o.length - 1 - i] *= i / 200; } return bandpass(o, 2500, 0.5); },
  coin() { return mix(M(tone(0.08, 988, 988, 0, 'square', 0.14)), M(tone(0.4, 1319, 1319, 6, 'square', 0.14), 0.08)); },
  drip() { return tone(0.15, 700, 1700, 18, 'sine', 0.45); },
  busStop() { return scale(bandpass(noiseBurst(0.8, 3.5), 3000, 0.7), 0.4); },
  splash() { const o = mix(M(scale(lowpass(noiseBurst(0.5, 6), 1800), 0.5))); return mix(M(o), ...[0, 1, 2, 3].map((i) => M(tone(0.06, 500 + i * 200, 1200 + i * 200, 30, 'sine', 0.2), 0.08 + i * 0.07))); },
  crash() { const parts = [M(scale(highpass(noiseBurst(0.4, 10), 1200), 0.6))]; for (let i = 0; i < 6; i++) parts.push(M(tone(0.3, 1400 + rnd() * 1800, 1400, 14, 'sine', 0.15), rnd() * 0.25)); return mix(...parts); },
  bump() { return tone(0.15, 160, 90, 20, 'sine', 0.4); },
  murmur(d = 4) { const o = buf(d); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = noise() * (0.5 + 0.5 * Math.sin(t * 7 + Math.sin(t * 3) * 2)) * Math.sin(Math.PI * t / d) * 0.5; } return scale(bandpass(o, 500, 0.9), 0.6); },
  thud() { return mix(M(tone(0.7, 110, 42, 6, 'sine', 1.0)), M(scale(lowpass(noiseBurst(0.12, 30), 1500), 0.8)), M(tone(0.12, 400, 300, 30, 'tri', 0.3))); },
  swell() { const d = 3.0; const o = buf(d); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = noise() * Math.pow(t / d, 2) * 0.35; } return bandpass(o, 400, 0.7, 4000); },
  footsteps(d = 1.5) { const parts = []; for (let t = 0; t < d; t += 0.32) parts.push(M(scale(lowpass(noiseBurst(0.05, 60), 900), 0.35), t)); return mix(...parts); },
  heart() { return mix(M(tone(0.1, 500, 900, 20, 'sine', 0.3)), M(INST.bell(mtof(88), 0.6, 0.4), 0.08)); },
};

// ---------- 环境声 ----------
function rain(d, amp = 0.12) { const o = buf(d); for (let i = 0; i < o.length; i++) o[i] = noise() * amp; lowpass(o, 3500); highpass(o, 300); const f = Math.floor(SR * 1.2); for (let i = 0; i < f; i++) { o[i] *= i / f; o[o.length - 1 - i] *= i / f; } for (let k = 0; k < d * 9; k++) { const at = Math.floor(rnd() * (o.length - 2000)); const dr = tone(0.03, 2000 + rnd() * 3000, 1500, 90, 'sine', amp * 0.7); for (let j = 0; j < dr.length; j++) o[at + j] += dr[j]; } return o; }
function crickets(d, amp = 0.03) { const o = buf(d); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; ph += 4400 / SR; const gate = (t % 0.9) < 0.25 && Math.floor(t * 30) % 2 === 0 ? 1 : 0; o[i] = fsin(ph) * gate * amp * Math.min(1, t, d - t); } return o; }
function cityHum(d, amp = 0.05) { const o = buf(d); for (let i = 0; i < o.length; i++) o[i] = noise() * amp; lowpass(o, 400); const f = Math.floor(SR); for (let i = 0; i < f; i++) { o[i] *= i / f; o[o.length - 1 - i] *= i / f; } return o; }

// ---------- 说话的「哔哔」声（每个角色一种音色） ----------
const VOICES = {
  hero: { f: 520, wave: 'tri', g: 0.5 }, hero2: { f: 520, wave: 'tri', g: 0.4 }, refl: { f: 560, wave: 'sine', g: 0.45 },
  mom: { f: 700, wave: 'square', g: 0.22 }, dad: { f: 250, wave: 'square', g: 0.26 },
  xl: { f: 820, wave: 'sine', g: 0.5 }, clerk: { f: 620, wave: 'tri', g: 0.45 }, auntie: { f: 660, wave: 'square', g: 0.2 },
  waiter: { f: 430, wave: 'tri', g: 0.5 }, npc1: { f: 300, wave: 'square', g: 0.2 }, clawd: { f: 900, wave: 'tri', g: 0.45 },
};
const PENTA = [0, 2, 4, 7, 9, 12];
const SKIP = new Set([...'，。！？、…—「」～ ,.!?']);
function blip(who, ch, style) {
  if (SKIP.has(ch)) return null;
  const code = ch.codePointAt(0);
  if (/^w\d$/.test(who)) { // 窃窃私语：气声
    const o = noiseBurst(0.07, 30, 0.25);
    return scale(bandpass(o, 1200 + (code % 7) * 120, 2), 1);
  }
  const v = VOICES[who] || VOICES.hero;
  let f = v.f * Math.pow(2, PENTA[code % PENTA.length] / 12);
  let g = v.g, len = 0.065;
  if (style === 'shout') { f *= 0.92; g *= 1.6; len = 0.08; }
  if (style === 'tiny') { f *= 1.25; g *= 0.4; len = 0.05; }
  if (style === 'thought') { g *= 0.55; len = 0.08; }
  const o = tone(len, f, f * 0.97, 25, style === 'thought' ? 'sine' : v.wave, g);
  for (let i = 0; i < 120; i++) o[o.length - 1 - i] *= i / 120;
  return style === 'shout' ? o.map((x) => Math.tanh(x * 3) / 3 * 1.4) : lowpass(o, 5000);
}

module.exports = { SFX, rain, crickets, cityHum, blip, VOICES };
