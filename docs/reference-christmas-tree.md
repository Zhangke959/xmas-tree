# 参考实现拆解：`圣诞树代码.html`

> 来源：`D:\WeChat Files\wxid_2plrfuw2373o22\FileStorage\File\2026-12\圣诞树代码.html`（142 KB / 2835 行，单文件、零依赖、零构建）
> 主题：一颗发光的星落在冰湖上，弹两下，然后**沿着螺旋把圣诞树"画"出来**，最后升上树顶。

## 0. 它是什么

| 项 | 内容 |
| --- | --- |
| 渲染 | 自研 WebGL2（无 three.js），手写 shader + 手工 VAO/program/RT |
| 叠层 | `#arctic`（z0，极光天空，WebGL2 画到 canvas 当贴图）→ `#scene`（z1，`mix-blend-mode: screen`，14 万粒子主体）→ `#accents`（z3，2D 叠加：星、饰物、雪、祝福字） |
| 规模 | tree 76 500 + lower 29 800 + upper 17 800 + ground 14 600 + garland 2 480 ≈ 14 万点 |
| 兼容 | WebGL2 失败 / context lost → 自动切 Canvas2D 渲染器；`prefers-reduced-motion` → 定格终态 |
| 小彩蛋 | DOM 里滚动的 Python 风格代码当背景纹理（`.winter-code`），`mask-image` 淡出 |
| 时间轴 | `phases: firstTouch .78 / secondTouch 1.62 / ribbonStart 1.62 / ribbonEnd 6.80 / crown 7.25 / decor 7.38 / title 8.05` |

## 1. 最值得学的十个点

### ① 一颗星当"画笔"：一个进度标量驱动整段动画（最值得抄的概念）

`sampleOpening(time)`（943–990）只返回四个标量：

```js
return { star, draw, growth, launchLift }
```

- 星的位置：先冰面两跳（`bounce = 4f(1-f)` 的抛物线），再骑在螺旋上（`garlandPoint(along,...)`），最后升顶；
- `draw`：光带画到哪 —— 直接当 `uLit` 传给光带 shader；
- `growth`：树长到哪 —— 每个树点用 `uGrowth - height + (seed-0.5)*.056` 跟自己的高度比较，决定何时"被点亮"（treeVertex 404–430）；点在被画到之前，从一团绕着树根旋转的散云（`aOrigin`）飞过来；
- 相机：`cameraAt()`（1033–1055）跟着星在冰面的落点做追踪 → 后拉 → 回中。

**为什么好**：树不是"自己长出来"，而是"被画出来"；光带、树、星、相机共用一条时间轴，任何参数调整都不会让它们错位。

**我们的现状**：`src/render3d/pinkScene.ts:30-86` 的 `cloudVert` 用 4 段 `mix` 硬切（螺旋 → 汇聚 → 烟花 → 落位），树身和光带各自算时间。

### ② Bloom 后处理（观感提升最大的一步）

三段式（698–728、868–884）：

1. **提亮**：`threshold 0.20` 只留高光峰值；
2. **模糊**：两次可分离高斯（横向、纵向各一遍），`spread = canvas.height/900` 跟分辨率走；
3. **合成**：`sharp + halo * vec3(.64,.82,1.0) * 1.53`，再叠一个以画面 `(0.5,0.43)` 为中心的径向暗角。

**为什么好**：光晕是屏幕空间做的，粒子再密也不会糊成白块；而我们现在靠 additive blending，粒子一挤就过曝。

**我们的现状**：`TreeScene` 直接 `renderer.render(scene, camera)`。

### ③ 深度近侧光照（体积感）

```glsl
float nearSide = smoothstep(-1.05, .96, depth);   // treeVertex
vec3 light = mix(.30 + .70*smoothstep(-.55,.59,near), .88, ...); // garlandGLSL 496
```

背面点压到 30% 亮度、正面满亮，再叠 `edge` 边缘增强 —— 树立刻"圆"起来。

**我们的现状**：所有粒子亮度恒定，所以看起来是平的。

### ④ 光带是三角带网格，不是粒子

- `makeGarlandMesh()`（300–307）：只生成 1080 段 `(along, across)`，`TRIANGLE_STRIP` 画整条缎带；
- 宽度沿高度收窄 `halfWidth = .0065 + .026*(1-along)^.76`，再用两条正弦扰动做 bend（garlandGLSL 481–494）；
- 同一套螺旋空间里还有 **beadLine()**：`pow(.5+.5*cos(angle*3+1.3),1.5)` 的扇贝形串珠线；
- **dust 流**：每个 stream 只有一个彗星头，其余 66 个点用 `delay` 拖成尾巴（makeGarlandDust 309–330）。

**我们的现状**：`ribbonVert`（pinkScene.ts:119-184）用点画光带，近看是断的。

### ⑤ 光环是"行波亮线"，不是均匀点阵

ringVertex（440–473）：

```glsl
float current = pow(.5 + .5*cos(2.0*theta + level*1.46 + t*.34 + .36*sin(theta*7.0)), 4.3);
float thread  = .19 + .61*current + .24*pow(seed, 7.0);
float speed   = .100 - level*.057;   // 每层转速不同
```

一条亮带沿环跑，每层速度不同 —— 环"活"了。

**我们的现状**：5 层光环均匀发光（pinkScene.ts 的 haloGeo 构建段），像静态线框。

### ⑥ 树形生成：13 层枝干 + 沿枝布针

makeTree（199–284）：13 个 tier，每层 `branchCount = 19 - 1.12*tier`，针叶沿枝长分布、带 `bend` 下垂、末端上翘；再叠"下层填充 / 上层填充"两种散点；稀有类型（灯点 1.2%、闪光、mist 1.3%）打破均匀。

**我们的现状**：纯锥面 + 7 臂螺旋，规整但"塑料"。

### ⑦ 相机编排 + 背景视差

`cameraAt()` 追踪冰面落点、`pullback` 后拉、`recenter` 回中；背景 canvas 用 `translate/scale` 做视差（2744–2752）。

**我们的现状**：相机固定 `(0,9,30)`。

### ⑧ 配色分层：让大多数点暗、少数点亮

```js
luminance = (0.19 + random()**1.48 * 0.60) * canopyLight
```

颜色也分 dust / silver / white / champagne / festive 五档，按 `>0.987`、`>0.920` 这类阈值稀有化。

**我们的现状**：6 色均匀随机、亮度波动小 → 整棵树亮度平均。

### ⑨ 兜底与可访问性

- `webglcontextlost` → 重建为 Canvas2D 渲染器（2721–2745）；
- `prefers-reduced-motion` → 直接 `elapsed = 10.4; paint()` 定格（2778–2790）；
- `visibilitychange` 重置 `lastStamp` 防后台回来跳帧。

**对我们的意义**：微信 WebView 里 WebGL 不稳，这条是"分享链接能不能打开"的保命措施。

### ⑩ 定帧调试钩子（正好解决我们的截图痛点）

```js
if (qa !== null) {
  window.__christmasFrame = (seconds) => { /* 暂停 CSS 动画 + paint(seconds) */ };
  window.__openingState = (seconds) => ({ star, draw, growth, camera, ... });
}
```

我们之前被 rAF 节流坑过（截图停在首帧）。给 `TreeScene` 加一个 `__setTime(t)`（停 clock，直接 `update(t) + render()`），截图和自动化就能彻底稳定。

## 2. 不建议照搬

- **14 万粒子**：移动端发热、低端机掉帧；我们 10 000 已经够用。
- **完全自研 WebGL**：除非要压到 100 KB 以内，否则不值得放弃 three.js 的相机/材质生态。
- **16:9 横屏舞台 + 冰湖极光叙事**：和"竖屏链接卡片"的收礼场景不符，只借手法不借皮。
- **大量 2D 饰物**（铃铛/彩球/冬青）：用户刚要求去掉装饰。

## 3. 落地路线（按性价比）

| 优先级 | 改动 | 工作量 | 收益 |
| --- | --- | --- | --- |
| P0 | ② Bloom 后处理 | ~150 行（3 个全屏 pass + 2 个 RT） | 光晕真实、告别白块，最大观感提升 |
| P0 | ③ 深度近侧光照 | ~10 行 shader | 树立刻有体积 |
| P0 | ⑩ `__setTime(t)` 定帧钩子 | ~20 行 | 截图/自动化稳定，不再受 rAF 节流影响 |
| P1 | ① `draw/growth` 单标量驱动 | 中等（改 2 个 shader + 开场函数） | 树"被画出来"，光带/树/相机永不错位 |
| P1 | ④ 光带网格化 | 中等（换 geometry） | 光带连续、可做串珠/彗尾两股 |
| P1 | ⑤ 光环行波 | ~15 行 | 光环活起来 |
| P2 | ⑦ 相机缓推 + ⑧ 亮度长尾 | 各 ~20 行 | 电影感 / 呼吸感 |
| P2 | ⑨ Canvas2D 兜底 | 大（等于第二套渲染） | 微信老 WebView 保命 |

## 4. 源码索引（行号）

- 配置与相位：11–31
- 舞台与三画布叠层：46–48、93–176
- 树生成：199–284｜环：285–299｜光带网格：300–307｜dust：309–330
- 相机投影 GLSL：332–352｜treeVertex（growth 驱动）：404–430
- 光带 GLSL（garland/beadLine/frontLight）：481–500
- 光环 shader：440–473
- Bloom：渲染到 RT 877–918｜提亮 698–712｜模糊 868–876｜合成 714–728
- 开场编排：920–990｜相机：1011–1055｜星精灵：1055–1130
- 饰物 sprite 投影：2155–2215
- 祝福字贴图：2555–2580｜2D 叠加层（雪/星/字）：2589–2720
- 主循环 / 兜底 / QA：2721–2835