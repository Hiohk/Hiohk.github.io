// Replace the two sample entries and set demo to false before publishing a real CV.
export const profile = {
  github: "https://github.com/Hiohk",
  email: import.meta.env.PUBLIC_CONTACT_EMAIL || "",
  resume: import.meta.env.PUBLIC_RESUME_URL || "",
  demo: true,
  education: [] as { school: string; period: string; subject: string }[],
  roles: [
    {
      period: "2023.07 — 至今",
      title: "前端开发工程师",
      summary: "独立产品 / 交互实现 / 性能优化",
      detail:
        "用 Three.js 搭建可拖动的作品空间，为触屏、键盘和减少动态效果的访客分别设计浏览方式。",
      project: "forma",
    },
    {
      period: "2021.09 — 2023.06",
      title: "前端开发工程师",
      summary: "Web 应用开发 / 组件与工程化 / 团队协作",
      detail:
        "把音轨、时间标尺和选区拆成独立组件，让播放与缩放共用同一套时间坐标。",
      project: "waveform",
    },
  ],
};
export const skills = [
  [
    "React",
    "用组件管理多轨编辑器的播放、选区和缩放状态。",
    "Waveform",
    "/work/waveform/",
  ],
  [
    "TypeScript",
    "用类型约束地图标记、搜索结果和路线数据。",
    "CityMap",
    "/work/citymap/",
  ],
  [
    "WebGL",
    "利用透视投影和深度关系，让物件绕人物前后穿行。",
    "失重画廊",
    "/writing/orbit/",
  ],
  [
    "Three.js",
    "用几何体、材质与灯光搭建可展开的桌面物件。",
    "三维作品空间",
    "/",
  ],
  ["CSS", "用透视变换和双面纸张还原线圈本翻页。", "文章目录", "/writing/"],
  [
    "Motion",
    "用阻尼和速度控制拖动松手后的减速与停靠。",
    "动效笔记",
    "/writing/spring/",
  ],
];
