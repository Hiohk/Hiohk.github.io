const samples = [
  {
    period: "2023.07 — 至今",
    title: "前端开发工程师",
    summary: "独立产品 / 交互实现 / 性能优化",
    detail:
      "用 Three.js 搭建可拖动的作品空间，为触屏、键盘和减少动态效果的访客分别设计浏览方式。",
  },
  {
    period: "2021.09 — 2023.06",
    title: "前端开发工程师",
    summary: "Web 应用开发 / 组件与工程化 / 团队协作",
    detail:
      "把音轨、时间标尺和选区拆成独立组件，让播放与缩放共用同一套时间坐标。",
  },
];
const verifiedRoles: typeof samples = [];
export const profile = {
  github: "https://github.com/Hiohk",
  email: import.meta.env.PUBLIC_CONTACT_EMAIL || "",
  resume: import.meta.env.PUBLIC_RESUME_URL || "",
  demo: verifiedRoles.length === 0,
  education: [] as { school: string; period: string; subject: string }[],
  roles: verifiedRoles.length ? verifiedRoles : samples,
};
export const skills = [
  [
    "React",
    "用组件组织展厅、展签和明信片收藏交互。",
    "给阿嬤的情书",
    "/work/love-letter/",
  ],
  [
    "TypeScript",
    "用类型描述对话中的餐厅推荐和用餐计划卡片。",
    "小燕知",
    "/work/yan-dining-ops/",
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
