export const navigation = [
  ["work", "Works"],
  ["writing", "Writing"],
  ["life", "Life"],
  ["guestbook", "Guestbook"],
  ["about", "About"],
] as const;

// Demo content, replace before publishing. Order follows the gallery controls.
export const projects = [
  {
    slug: "waveform",
    name: "Waveform",
    description: "在线音频编辑器",
    stack: "React / TypeScript / Web Audio",
  },
  {
    slug: "kinetic",
    name: "Kinetic",
    description: "运动装备商城",
    stack: "Next.js / TypeScript / Tailwind CSS",
  },
  {
    slug: "citymap",
    name: "CityMap",
    description: "城市探索地图",
    stack: "React / TypeScript / Mapbox GL",
  },
  {
    slug: "forma",
    name: "Forma",
    description: "建筑影像档案",
    stack: "React / TypeScript / Three.js",
  },
] as const;

// Example case studies. Replace these briefs and screenshots with verified project content.
export const briefs = {
  waveform: {
    role: "前端开发 / 音频可视化",
    object: "透明钴蓝磁带",
    image: "音频编辑器的波形、时间标尺与混音推子",
    task: "设计多轨音频的剪辑界面，让创作者能沿时间轴定位片段，在试听时调整各轨音量。",
    choice:
      "缩小时按像素分组保留波形峰值，放大后再读取更精细的采样。播放指针独立更新，避免每帧重绘整条波形。",
    test: "用含有短促鼓点和长静音段的素材反复缩放，检查瞬态峰值、播放指针和实际听到的节拍是否对齐。",
  },
  kinetic: {
    role: "前端开发 / 商品交互",
    object: "银色鞋面与荧光绿鞋底的跑鞋",
    image: "Kinetic 跑鞋的商品主视觉与价格信息",
    task: "把选款、配色和尺码选择放进同一条浏览路径，让移动端用户看清鞋面细节，也能随时核对当前款式。",
    choice:
      "首屏只加载默认配色。切换时先解码下一张图，再同步更新主图与价格，避免快速连点时显示错误款式。",
    test: "在慢速网络下连续切换配色和尺码，再用浏览器返回。逐一核对主图、价格和可选库存。",
  },
  citymap: {
    role: "前端开发 / 地图交互",
    object: "带有蓝色定位标记的折叠地图",
    image: "CityMap 的路线规划地图与起终点输入区",
    task: "设计一条从搜索地点到查看步行路线的操作路径，让地图标记与地点列表始终指向同一个位置。",
    choice:
      "拖动地图时先在本地更新视口，停下后再请求范围内的地点。只接收最新一次查询，防止旧结果把地图拉回原处。",
    test: "连续缩放并跨区拖动，模拟请求乱序返回。检查选中地点、地图中心和路线终点是否仍然一致。",
  },
  forma: {
    role: "前端开发 / 影像浏览",
    object: "光影下的清水混凝土建筑模型",
    image: "Forma 建筑摄影档案的首页与建筑照片",
    task: "为横幅、竖幅和细节照片设计连续的浏览体验，让读者放大查看建筑细节后，仍能回到原来的阅读位置。",
    choice:
      "列表先根据照片比例预留空间，再加载缩略图。打开大图时只预取前后一张原图，减少长图集的内存占用。",
    test: "用横竖幅交错的长图集，在手机上切换方向、进入大图并返回，确认图片比例和原来的滚动位置。",
  },
} as const;
export const works = projects.map((p, i) => ({
  ...p,
  ...briefs[p.slug],
  number: String(i + 1).padStart(2, "0"),
}));
