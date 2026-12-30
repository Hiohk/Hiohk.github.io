export const profile = {
  focus: "以前端为核心，探索全栈开发与 AI 应用",
  github: "https://github.com/Hiohk",
  email: import.meta.env.PUBLIC_CONTACT_EMAIL || "",
  resume: import.meta.env.PUBLIC_RESUME_URL || "",
  reviewed: true,
  education: [] as { school: string; period: string; subject: string }[],
  roles: [
    {
      period: "2023.07 — 至今",
      title: "前端开发",
      summary: "React / TypeScript / CSS / Three.js",
      detail:
        "以 Web 前端开发为主，用 React 和 TypeScript 开发页面与可复用组件，用 CSS 实现响应式布局和交互动效，也用 Three.js 探索三维交互。了解 Java 后端开发基础和大语言模型的基本调用方式。",
    },
  ],
};

export const showResume = import.meta.env.DEV || profile.reviewed;

export const techStack = [
  ["前端基础", "HTML5、CSS3、JavaScript（ES6+）、TypeScript、响应式布局"],
  ["前端框架与构建", "React、Next.js、Astro、Vite"],
  ["三维与动效", "Three.js、WebGL、CSS 动画、Motion / 动效"],
  [
    "后端与全栈（了解）",
    "Node.js、Java 后端基础、Spring Boot、Spring AI（了解）",
  ],
  [
    "AI 与模型实践",
    "大语言模型基本调用、Python、Laya 决策模型微调、laya-serve HTTP 推理服务、JSONL / CSV 自动化评估",
  ],
  [
    "部署与工程实践",
    "Docker、Docker Compose、离线部署、前端性能优化（Lighthouse）",
  ],
] as const;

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
    "空间交互与动效",
    "/writing/spatial-portfolio/",
  ],
];
