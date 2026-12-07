# 🎄 有人送你一棵圣诞树

一棵可以**亲手装饰**的圣诞树。选背景、换树种、挂挂饰、挑圣诞袜、写下祝福、选一首曲子，
然后生成一条链接发给 TA。对方打开就能看到你的树，点一下圣诞袜，还有一份藏在里面的礼物。

- 纯前端、零后端：整棵树的所有配置都编码在链接的 `#` 里，不经过任何服务器。
- 手机优先，适配微信内置浏览器、iOS Safari、Android Chrome。
- 可直接部署到任意静态托管（GitHub Pages / Netlify / Vercel / 对象存储 / 自己的服务器）。

## 在线地址

- 应用：https://zhangke959.github.io/xmas-tree/
- 示例（别人送你的树，一条 50 字符的分享链接）：https://zhangke959.github.io/xmas-tree/#/t/~MCDxPw

每次 push 到 `main`，GitHub Actions 会自动构建并发布到 Pages（见 `.github/workflows/deploy.yml`）。

## 制作与收礼是分开的

- **制作页**：直接打开站点首页（上面的「应用」地址），就是编辑器。
- **收礼页**：`#/t/...` 分享链接打开的是只读页面——只有树、祝福、礼物和音乐，
  没有「我也要种一棵」之类的入口，收礼人无法从这条链接进入制作流程。

## 能做什么

| 模块 | 选项 |
| --- | --- |
| 背景 | 雪夜森林、温馨客厅、极光、星空、素纸 |
| 落雪 | 不下、小雪、大雪（canvas 粒子） |
| 挂饰配色 | 暖红、薄荷、糖果、麦金 |
| 树种 | 水彩松、霓虹、糖果、线稿 |
| 挂饰 | 15 种手绘挂饰，拖动换位置，双击摘下来，可「随机撒一把」 |
| 圣诞袜 | 4 种花色，挂在树旁 |
| 礼物 | 一张兑换券 / 拆盲盒（每次随机抽一条） |
| 祝福 | 收件人、署名、写在树上的话（打字机效果） |
| 音乐 | 铃儿响叮当 / 平安夜 / 雪花圆舞曲 / 不要音乐（Web Audio 实时合成，无音频文件） |

## 本地开发

```bash
cd xmas
npm install
npm run dev      # http://localhost:5180
```

```bash
npm run build    # 产物在 dist/（相对路径，可放任意子目录）
npm run preview  # 本地预览构建产物
```

## 部署

构建后把 `dist/` 整个目录丢到任意静态服务器即可。因为用的是 hash 路由（`/#/t/...`），
**不需要**给服务器配置 history fallback。

- GitHub Pages：把 `dist/` 推到 `gh-pages` 分支（或 Actions 部署）。
- Netlify / Vercel：build command `npm run build`，publish dir `dist`。
- 自己的服务器：`dist/` 放进站点根目录或子目录都行（`base: './'`）。

> 分享链接会带一小串编码（`#/t/~MCDxPw`），那是压缩后的树配置，别手动改它。
> 编码是位流 + base64url：默认那棵树约 50 字符，改几句话约 100～200 字符。

## 微信里要注意

- **音乐**必须由用户点击后才会响（浏览器自动播放限制），所以打开链接后要点右下角的音符按钮。
- 微信内置浏览器对 `navigator.share` 支持有限，分享面板里默认走「复制链接」，让用户粘到聊天框。
- 复制链接在非 HTTPS 环境下可能被浏览器拦，正式部署请用 HTTPS。
- 生成分享卡片图（微信预览缩略图）需要服务端生成，纯前端做不到，目前链接在聊天里显示的是标题和描述。

## 目录

```
src/
  app/App.tsx          hash 路由：编辑 ⇄ 查看
  features/editor.tsx  编辑器（6 个 tab）
  features/viewer.tsx  查看页（打字机、拆礼物、音乐）
  features/share-sheet.tsx 分享面板（二维码 + 复制）
  state/codec.ts       状态 ⇄ URL 位流编码（v3）/ 旧链接兼容
  render/tree.tsx      树（4 种风格、挂饰拖动、灯串）
  render/scene.tsx     5 种背景
  render/snow.tsx      落雪粒子
  render/stocking.tsx  圣诞袜
  render/ornaments.tsx 15 种挂饰
  lib/music.ts         Web Audio 合成曲
  state/store.ts       编辑器状态（undo/redo + localStorage）
```

## 路线图

- [x] 最小闭环：编辑 → 生成链接 → 对方查看 → 拆礼物
- [ ] 生成海报图（截图式分享）
- [ ] 恶搞整蛊包：拆袜子瞬间全屏图 + 音效 + 震动
- [ ] 照片 / 语音挂饰
- [ ] 多人接力装饰（需要后端）