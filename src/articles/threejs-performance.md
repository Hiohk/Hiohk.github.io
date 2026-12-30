---
title: Three.js 场景的性能优化与资源释放
date: "2026-12-27"
tags: Three.js / WebGL / 性能
intro: 把像素预算、渲染调度和资源释放放在一起看，才更容易让三维场景在长时间交互后保持稳定。
---
## 像素预算比单独限制 DPR 更实用

移动端设备常见做法是把 `devicePixelRatio` 限制在 2，但高分屏上的实际像素数还取决于画布有多大。首页和空间相册现在共用一个预算函数：

```ts
export function renderRatio(width: number, height: number, dpr: number, limit: number) {
  const pixels = Math.max(1, width * height);
  const constrained =
    "deviceMemory" in navigator && Number(navigator.deviceMemory) <= 4;
  return Math.min(
    dpr,
    limit,
    constrained ? 1.25 : 2,
    Math.sqrt((constrained ? 1_500_000 : 4_000_000) / pixels),
  );
}
```

这个函数同时考虑设备报告的内存档位、画布像素总数和调用方给出的上限。首页在窄屏上限为 1.6，桌面为 2；空间相册还叠加了 `1800 / max(width, height)` 的限制。这样即使窗口拉得很大，也不会无意中申请过大的绘图缓冲区。`deviceMemory` 只是浏览器给出的粗略信号，所以我把它当作保守估计，而不是绝对的能力判断。

## 没有输入时，不要一直全速渲染

首页最初用一个持续运行的动画循环。后来我把它改成“有事情才渲染”的调度方式：`invalidate()` 标记需要新帧并记录最近一次输入时间，`requestFrame()` 负责安排 `requestAnimationFrame`，`frame()` 在没有可见性时直接返回。

```ts
function frame(now: number) {
  frameId = 0;
  if (!scene || !visible || document.hidden) return;
  const elapsed = now - previous;
  // Keep the idle drift, but reserve full-rate rendering for interaction.
  if (!reduced.matches && now - lastInput > 2000 && elapsed < 32) {
    requestFrame();
    return;
  }
  // ...更新弹簧、调用 scene.render
  if (!reduced.matches) requestFrame();
}
```

交互时（拖动、滚轮、键盘、主题切换、尺寸变化）请求新帧；静置超过两秒后，空闲漂浮以大约 30fps 的节奏更新；当系统开启 `prefers-reduced-motion` 时，只在实际输入或状态变化时渲染，不再持续请求帧。`IntersectionObserver` 在首页离屏时暂停，`document.visibilitychange` 在标签页隐藏时暂停，`pageshow` 重新进入页面时按需恢复。

在项目自己的 Playwright 采样中，测试页面开启了减少动态效果偏好，统计 `WebGL2RenderingContext.prototype.clear` 的调用次数。优化前首页在静置两秒内记录到 120 次清屏，优化后为 0；空间相册在两种尺寸下都是 0。这里验证的是“没有操作时不空转”，不是普通模式下的实时帧率。

## 把重活拆开，别堵住首屏

首页不会在首屏同步构造整个三维场景。入口先检查 WebGL2，再动态导入 `gallery`；`buildObjects()` 把四组物件的构建拆成异步步骤：

```ts
const objects = [];
for (const build of [folder, book, camera, mail]) {
  // Yield between geometry batches so poster links and scrolling stay responsive.
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  objects.push(build());
}
return objects;
```

每次让出事件循环的时间很短，但足以让浏览器处理已经排队的点击和滚动。场景首次绘制前还调用了 `renderer.compileAsync(scene, camera)`，提前编译着色器；这不会让场景凭空变轻，只是把集中编译从第一帧挪到准备阶段。首屏头像纹理也直接复用页面中已经解码的响应式头像，避免再发一次原始图片请求。

## 能合并的几何体先合并

首页的物件由很多小零件组成，其中书页脊线、线圈和镜头齿圈这些静态细节共享材质。`objects.ts` 里的 `batch()` 会先更新每个零件的矩阵，用 `mergeGeometries` 把同材质的几何体合成一个网格，再释放被合并的原始几何体：

```ts
function batch(g: T.Group, shapes: T.Mesh[]) {
  const result = mergeGeometries(
    shapes.map((s) => {
      s.updateMatrix();
      return s.geometry.applyMatrix4(s.matrix);
    }),
  );
  add(g, result, shapes[0].material as T.Material, [0, 0, 0]);
  for (const s of shapes) {
    g.remove(s);
    s.geometry.dispose();
  }
}
```

合并之后，这些细节从几十次独立绘制变成一次绘制；纸张噪声纹理也由多个材质共享，不需要为每个小零件各生成一张噪点图。

## 相册表面：共享几何体，按需替换纹理

空间相册的 `photo-surface.ts` 只创建一个 `PlaneGeometry(1, 1, 24, 80)`，所有照片网格共用它，每个网格只保留自己的着色器材质和纹理。照片从缩略图升级到预览图时，`replace()` 会先释放旧纹理再创建新纹理：

```ts
function replace(index: number, image: HTMLImageElement) {
  const uniform = meshes[index]?.material.uniforms.photo;
  if (!uniform) return;
  uniform.value.dispose();
  uniform.value = texture(image);
}
```

画布尺寸变化时仍由 `renderRatio()` 控制像素比；纹理各向异性过滤上限限制在 4，避免在移动 GPU 上使用过高采样。相册隐藏、标签页隐藏或页面离开时，动画帧、观察器和表面资源会被暂停或释放。

## 释放资源要成对出现

真正容易漏掉的不是创建，而是销毁。首页的 `dispose()` 遍历场景收集材质，几何体逐个释放，材质用 `Set` 去重后释放一次，同时释放材质上的 `bumpMap` 和 `map` 纹理，最后释放环境贴图和渲染器：

```ts
const materials = new Set<T.Material>();
scene.traverse((node) => {
  if (node instanceof T.Mesh) {
    node.geometry.dispose();
    materials.add(node.material);
  }
});
for (const material of materials) {
  if (material instanceof T.MeshStandardMaterial) material.bumpMap?.dispose();
  if ("map" in material && material.map instanceof T.Texture) material.map.dispose();
  material.dispose();
}
environment.dispose();
renderer.dispose();
```

`home.ts` 在 `pagehide` 时暂停动画帧、断开 `ResizeObserver` 和 `MutationObserver`、移除事件监听，再调用 `view.dispose()`；如果页面进入往返缓存（`event.persisted`），则不销毁场景，只暂停，等 `pageshow` 回来。空间相册的 `pagehide` 同样取消 `requestAnimationFrame`、断开观察器并调用表面的 `dispose()`。

上下文丢失也要有明确分支：首页收到 `webglcontextlost` 时阻止默认行为、暂停绘制、移除 `ready` 状态并保留静态海报；恢复时重新加载页面。空间相册则在丢失时重新安排绘制，让 DOM 中的二维画布退路可见。

## 怎么确认没有越跑越重

我做过一个短期的本地浏览器采样：在 390×844 和 1366×768 两个视口下，先发送 10 次方向键，再分三批各发送 60 次，每批结束后强制触发 GC，通过 CDP 的 `Runtime.getHeapUsage` 读取 JavaScript 堆。最终记录中，首页大约在 6.0–6.3 MiB，空间相册大约在 4.5–4.6 MiB，短样本里没有出现随交互次数持续线性增长的趋势。

这个结果只能说明这段采样里 JS 堆表现稳定：它不包含 GPU 显存、纹理内存或整个浏览器进程的内存，也不是长期泄漏证明。跨设备、长时间运行和不同驱动下仍需要重新测量；如果以后增加大量纹理或模型，应该把 GPU 资源计数也纳入检查。

相关阅读：[如何将首页 Lighthouse 性能从 70 优化到 95](/writing/lighthouse-70-to-95/)、[从零搭建一个具有空间交互的个人网站](/writing/spatial-portfolio/)。
