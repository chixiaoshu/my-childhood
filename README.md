# 《矛盾》—— code2video

> 我常常在思考，我的人生为何如此矛盾。
>
> 致 最诚实、最纯真、心地善良的 00后。

一部**完全由代码生成**的短片（约 5 分 33 秒）：画面、角色、镜头、字幕、配乐、音效、角色"说话声"全部是程序实时绘制 / 合成的，没有任何外部图片、视频或音频素材（字体除外）。

- 剧本：[`SCRIPT.md`](SCRIPT.md)
- 主角：meme 风格的猫猫剪影 —— **一行配置即可换成 Clawd 或你自己的 meme 剪影**
- 彩蛋：一只 Clawd 作为旁观者，躲在每一幕的角落里（共 15 处），片尾现身

---

## 快速开始

需要：Node.js ≥ 18、ffmpeg（带 libx264）。

```bash
npm install
npm run render            # 720p 30fps  → out/maodun_720p30.mp4
npm run render:4k         # 4K 60fps   → out/maodun_4k60.mp4（最终成片）
```

所有动画只依赖时间 `t`（秒），与分辨率、帧率无关：4K60 与 720p30 是**同一部片子**，只是采样更密、更清晰。

### 渲染参数

```bash
npm run render -- --preset 4k60            # 预设：720p30 / 1080p30 / 1080p60 / 1440p60 / 4k30 / 4k60
npm run render -- --preset 4k60 --workers 8   # 并行进程数（默认 = CPU 核数 / 2）
npm run render -- --crf 14 --x264-preset slower   # 更高画质
npm run render -- --from 60 --to 100       # 只渲染一段（调试）
npm run render -- --reuse-audio            # 复用已生成的 out/audio.wav
npm run render -- --keep-temp              # 保留分段文件
npm run render -- --grain 0                # 关闭胶片颗粒（默认 0.035；颗粒越强文件越大）
```

4K60 共约 2 万帧，单帧绘制约 0.1–0.3 秒，8 核机器大约 30–60 分钟。渲染是多进程并行的：每个进程渲染一段连续的帧，直接把原始像素管道输入 ffmpeg 编码，最后无损拼接并混入音轨。

### 预览

```bash
node src/preview.js --list                    # 列出每一幕的起止时间
node src/preview.js --scene home --step 2     # 某一幕每 2 秒一张，拼成联系表
node src/preview.js --t 52.6 --t 120          # 指定时间点的静帧
node src/preview.js --t 300 --w 3840 --h 2160 # 4K 静帧
npm run audio                                 # 只生成音轨 out/audio.wav
```

---

## 换主角

编辑 [`hero.config.js`](hero.config.js) 的 `type`，或在命令行临时指定：

```bash
npm run render -- --hero cat      # 默认：meme 猫猫剪影
npm run render -- --hero clawd    # 像素 Clawd
npm run render -- --hero image --hero-dir assets/hero/my-meme   # 你自己的 meme 剪影
```

### 用自己的 meme 剪影

1. 新建一个文件夹，比如 `assets/hero/my-meme/`
2. 按「表情 / 动作」命名放入**透明底 PNG**（或绿幕截图），最少只需要一张 `normal.png`：

   | 文件名 | 用在哪 |
   | --- | --- |
   | `normal.png` | 默认（缺失的都会回退到它） |
   | `happy.png` `sad.png` `angry.png` | 开心 / 难过 / 生气 |
   | `shout.png` `cry.png` `tired.png` `surprised.png` | 大吼 / 哭 / 累 / 惊讶 |
   | `walk.png` `phone.png` `carry.png` `curl.png` `bow.png` `jump.png` … | 走路 / 玩手机 / 端盆 / 蜷缩 / 鞠躬 / 跳起来 |

   缺哪个就自动用最接近的（例如 `cry → sad → normal`）。

3. 任意一项都可以是**序列帧文件夹**（`happy/0001.png`、`happy/0002.png`…），会按 `fps` 循环播放——动态 meme 也能用。GIF / 视频先拆帧：

   ```bash
   ffmpeg -i meme.gif assets/hero/my-meme/happy/%04d.png
   ```

4. 在 `hero.config.js` 里调整：
   - `silhouette: true` 自动填充成纯色剪影（`false` 保留原图颜色）
   - `chroma: '#00FF00'` 绿幕素材自动抠像，`tolerance` 调容差
   - `face: { x, y, r }` 脸在图片中的位置（比例），用于放面具、眼泪、对话气泡

`assets/hero/example/` 是一套示例（由 `node scripts/make-example-hero.js` 生成）。

---

## 彩蛋：躲起来的 Clawd

Clawd 是 Claude Code 终端里的那只像素小橙子：

```
 ▐▛███▜▌
▝▜█████▛▘
  ▘▘ ▝▝
```

它在每一幕里都躲着看主角，会跟着剧情反应（吓一跳、偷偷掉眼泪、接住流星、给主角挥手……）。片尾它会现身，并公布 15 个藏身处。

---

## 工程结构

```
hero.config.js          主角配置（换主角改这里）
src/
  timeline.js           全片时间线：按顺序拼接各场景，音画共用
  render.js             成片渲染（多进程 + ffmpeg）
  render-worker.js      渲染子进程
  preview.js            静帧 / 联系表预览
  core/
    util.js             缓动、确定性随机、噪声
    draw.js             文字排版、对话气泡、旁白、像素网格、光效
    frame.js            单帧渲染 + 暗角 / 胶片颗粒
  characters/
    hero.js             主角插槽（cat / clawd / image 三种实现，统一接口）
    cat.js              meme 猫猫剪影
    critter.js          像素小生物（Clawd、爸妈、小蓝、路人）+ 四张面具
  scenes/               每一幕一个文件
    opening.js  home.js  outside.js  friend.js  self.js
    masks.js  tv.js  society.js  ending.js  credits.js  common.js
  audio/
    synth.js            合成器：钢琴、钟琴、音乐盒、拨弦、方波、Pad、鼓、混响
    music.js            配乐编排（贯穿全片的主旋律 + 每幕的风格）
    sfx.js              音效 + 角色说话声 + 环境声
    index.js            混音 → WAV
assets/fonts/           霞鹜文楷、站酷快乐体（均为 SIL OFL 开源字体）
```

每个场景模块导出 `{ id, dur, lines, sfx, draw(ctx, t) }`：`lines` 是台词（同时驱动对话气泡和"说话声"），`sfx` 是音效时间点，`draw` 只根据时间 `t` 画出这一帧。想改台词、改时长，直接改对应的场景文件即可，音画会自动对齐。

## 致谢与许可

- 字体：[霞鹜文楷 LXGW WenKai](https://github.com/lxgw/LxgwWenKai)、[站酷快乐体 ZCOOL KuaiLe](https://fonts.google.com/specimen/ZCOOL+KuaiLe)，均为 SIL Open Font License（见 `assets/fonts/OFL-*.txt`）
- 片中「小时候的公益广告」段落是对那个年代公益广告的致敬，画面与文字均为原创重绘，不含任何原片素材或台标
