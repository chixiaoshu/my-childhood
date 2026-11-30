// 全片时间线：按顺序拼接各场景，计算绝对时间
// 视频渲染与配乐/音效都从这里读取，保证音画同步。
const { chapterCard } = require('./scenes/common');

const scenes = [
  require('./scenes/opening'),
  chapterCard('card1', 1, '在家', '给 · 最亲的人', { bg1: '#2E1A16', bg2: '#4A2A20', accent: '#FF9466' }),
  require('./scenes/home'),
  chapterCard('card2', 2, '在外', '给 · 陌生人', { bg1: '#10282F', bg2: '#1B3F48', accent: '#5ED1C4' }),
  require('./scenes/outside'),
  chapterCard('card3', 3, '面对朋友', '给 · 朋友', { bg1: '#11173A', bg2: '#1F2A5C', accent: '#FFD166' }),
  require('./scenes/friend'),
  chapterCard('card4', 4, '对于自己', '给 · 自己', { bg1: '#140F1D', bg2: '#221A33', accent: '#8FB4FF' }),
  require('./scenes/self'),
  require('./scenes/masks'),
  require('./scenes/tv'),
  require('./scenes/society'),
  require('./scenes/ending'),
  require('./scenes/credits'),
];

let acc = 0;
for (const s of scenes) {
  s.start = acc;
  acc += s.dur;
}
const TOTAL = acc;

function sceneAt(T) {
  for (const s of scenes) {
    if (T < s.start + s.dur) return { scene: s, local: Math.max(0, T - s.start) };
  }
  const s = scenes[scenes.length - 1];
  return { scene: s, local: s.dur };
}

function sceneById(id) {
  return scenes.find((s) => s.id === id);
}

// 绝对时间的台词与音效（供音频使用）
function allLines() {
  const out = [];
  for (const s of scenes) for (const l of s.lines || []) out.push({ ...l, t: l.t + s.start, scene: s.id });
  return out;
}
function allSfx() {
  const out = [];
  for (const s of scenes) for (const e of s.sfx || []) out.push({ ...e, t: e.t + s.start, scene: s.id });
  return out;
}

module.exports = { scenes, TOTAL, sceneAt, sceneById, allLines, allSfx };
