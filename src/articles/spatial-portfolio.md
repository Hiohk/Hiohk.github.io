---
title: 从零搭建一个具有空间交互的个人网站
date: "2026-12-24"
tags: Astro / Three.js / 交互
intro: 一个能读到内容、也能动手探索的个人网站，应该先保证 HTML 可用，再让空间与手势成为增强。
---
## 先把内容放在 HTML 里

这个站用 Astro 做静态生成。作品、文章、相册和关于页都在构建时输出 HTML，浏览器拿到页面后就能排版和阅读。文章由 Content Collections 管理，`src/content.config.ts` 定义了标题、日期、标签、导语和草稿等字段；`src/data/site.ts` 把导航、作品和链接集中到一处，页面模板与首页的三维物件读取同一份数据。

我先给自己定了一条边界：**没有 JavaScript 时，内容仍然完整**。首页的静态海报、导航链接和每件物品对应的链接都在 HTML 里，`<canvas>` 只是视觉层。这样即使 WebGL 初始化失败，或者脚本还在下载，访客也能进入作品、文章、相册和留言簿。

## 用一个场景装下五个入口

首页只创建一个 WebGL2 上下文。人物用带透明通道的纹理绘制，作品夹、笔记本、相机和信封由程序化几何体拼出来，对应导航里的前四个入口；人物本身承担第五个入口的展示。`src/scene/objects.ts` 里的 `buildObjects()` 负责搭出这些物件，`src/scene/gallery.ts` 负责相机、灯光、轨道和拾取。

物件的运动不是各自为政的旋转，而是围绕人像做椭圆轨道运动。我先定义八个控制点，用 Catmull-Rom 路径采样出连续位置，再让四个物件按相位错开：

```ts
const phase = mod(slots[id] + position - item.lag, 4) * 2;
const [px, py, pz, baseScale] = sample(compact ? mobile : desktop, phase);
const depth = lerp(
  pz + (0.022 * Math.cos(wave) + item.heat * 0.08) * floatAmount,
  chosen ? 0.24 : -0.42,
  focus,
);
const perspective = 1 - depth;
root.position.set(
  (screenX - 0.5) * width * perspective,
  (0.5 - screenY) * height * perspective,
  depth * distance,
);
```

`pz` 让物件有前后关系，`perspective` 让远处的东西略小，`focus` 在打开预览时把选中的物件推到画面前方。角色、物件和镜头放同一个场景里，遮挡关系由深度测试自然完成，比用 HTML 叠很多层更直接。

## 把拖动、滚轮和键盘收进同一个目标值

交互状态只保留 `position`、`target` 和 `velocity`。指针拖动、横向滚轮、方向键和左右切换按钮最终都只改变目标值，再由同一个运动函数把当前位置推向目标。拖动开始时先记录起点和轴方向，只有位移超过阈值才进入拖动；这样触屏上的一次轻点不会误触发旋转。

松手后保留一点惯性，再交给弹簧收敛到最近的档位。`src/scene/motion.ts` 用解析解而不是逐帧近似积分：

```ts
const offset = position - target;
const decay = Math.exp(-friction * dt);
const s = Math.sin(frequency * dt);
const c = Math.cos(frequency * dt);
const amplitude = (velocity + friction * offset) / frequency;
const next = offset * c + amplitude * s;
return [
  target + decay * next,
  decay * (frequency * (amplitude * c - offset * s) - friction * next),
];
```

解析解的好处是不同刷新率下表现一致，不会在 60Hz 和 120Hz 上出现不同的回弹。拖动时则切到另一种无过冲的跟踪解，避免物件追着指针来回抖动。

## 空间感不只来自 WebGL

首页的三维是主场景，但其他页面的“空间”大多由 CSS 完成。文章目录的笔记本用 `perspective` 和 `rotateY` 翻页；相册的空间模式用投影后的中心线决定照片卡片的位置，真正弯曲照片的是一张自定义顶点着色器的平面。空间相册在 WebGL 不可用时退回二维画布和普通图片，不会只剩一块空白。

页面之间使用浏览器原生的 View Transitions API，并尊重 `prefers-reduced-motion`：减少动态效果的访客只会看到内容直接切换。深色模式也一样，在首次绘制前由内联脚本读取 `localStorage`，避免主题闪烁。

## 给失败留退路

首页不会在 HTML 里直接导入 Three.js。脚本先检查 `canvas.getContext("webgl2")`，拿到上下文后才动态导入场景模块；加载失败时保留静态海报，`.orbit` 是否进入 `ready` 状态由脚本控制。WebGL 上下文丢失时，页面移除 `ready` 并暂停绘制，等待恢复或刷新；离开页面时断开观察器、取消动画帧并释放场景资源。

这套结构最后落到三条很朴素的检查上：`npm run check` 检查 Astro 和 TypeScript，`npm run build` 验证静态路由与内容，`npm run test:pages` 用真实 Chrome 检查桌面和手机视口下的首页、相册、文章页以及控制台错误。空间交互可以很复杂，但入口最好简单可验证。

相关阅读：[用 Three.js 搭建失重画廊](/writing/orbit/)、[Three.js 场景的性能优化与资源释放](/writing/threejs-performance/)、[如何将首页 Lighthouse 性能从 70 优化到 95](/writing/lighthouse-70-to-95/)。
