// ============================================================
//  主角配置 —— 改这里就能换主角
// ============================================================
//  type:
//    'cat'   默认：代码绘制的 meme 猫猫剪影
//    'clawd' 像素 Clawd（Claude Code 的小橙子）
//    'image' 你自己的 meme 剪影：把图片放进 image.dir 即可
//
//  命令行也可以临时覆盖：npm run render -- --hero clawd
//                        npm run render -- --hero image --hero-dir assets/hero/my-meme
// ============================================================
module.exports = {
  type: 'cat',

  cat: {
    color: '#17151C', // 剪影颜色
    eye: '#FFF6E8',   // 眼睛 / 嘴巴颜色
  },

  // ---- 自定义 meme 剪影（type: 'image'）----
  // 目录里按「表情/动作」命名图片，缺哪个就自动回退到相近的，最少只需要一张 normal.png：
  //   normal.png  happy.png  sad.png  angry.png  shout.png  cry.png  tired.png  surprised.png
  //   walk.png    phone.png  carry.png  curl.png  bow.png    wave.png  pat.png   jump.png
  // 每一项也可以是一个文件夹（序列帧，如 happy/0001.png、happy/0002.png …），会按 fps 循环播放。
  //   GIF / 视频可以先用 ffmpeg 拆帧：ffmpeg -i meme.gif assets/hero/my-meme/happy/%04d.png
  image: {
    dir: 'assets/hero/example',
    silhouette: true,     // true：把图片填充成纯色剪影；false：保留原图颜色
    color: '#17151C',     // 剪影颜色
    chroma: null,         // 绿幕素材可填 '#00FF00'，自动抠像
    tolerance: 90,        // 抠像容差（0-255）
    fps: 12,              // 序列帧播放速度
    height: 1.0,          // 相对主角标准身高的缩放
    // 脸在图片中的位置（相对图片宽高的比例），用于放面具、眼泪、气泡
    face: { x: 0.5, y: 0.32, r: 0.2 },
  },
};
