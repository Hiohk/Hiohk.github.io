export const profile = {
  focus: "以前端为核心，探索全栈开发与 AI 应用",
  github: "https://github.com/Hiohk",
  email: import.meta.env.PUBLIC_CONTACT_EMAIL || "",
  resume: import.meta.env.PUBLIC_RESUME_URL || "",
  reviewed: false,
  education: [] as { school: string; period: string; subject: string }[],
  roles: [
    {
      period: "2023.07 — 至今",
      title: "前端开发",
      summary: "React / Vue 3 / TypeScript",
      detail:
        "以 Web 前端开发为主，用 React 和 TypeScript 开发页面与可复用组件，用 CSS 实现响应式布局和交互动效，也用 Three.js 探索三维交互。了解 Java 后端开发基础和大语言模型的基本调用方式。",
    },
  ],
};

export const showResume = import.meta.env.DEV || profile.reviewed;

export const techStack = [
  [
    "语言与浏览器基础",
    "HTML5、CSS3、JavaScript（ES6+）、TypeScript、浏览器渲染原理、事件循环、HTTP/HTTPS、CORS、XSS、CSRF、CSP、无障碍（a11y）、响应式布局",
  ],
  ["框架与元框架", "React、Next.js、React Router、Vue 3、Nuxt、Vue Router"],
  ["状态与数据层", "Zustand、Pinia、React Hook Form、Zod、Axios"],
  ["构建与工程化", "Vite、Webpack、ESLint、Prettier、pnpm、npm"],
  [
    "样式与组件库",
    "Tailwind CSS、CSS Modules、CSS Grid / Flexbox、CSS 嵌套、shadcn/ui、Ant Design、Element Plus、Naive UI",
  ],
  ["跨端与微前端", "uni-app、Taro、React Native、Flutter、小程序"],
  [
    "全栈、性能与新兴方向",
    "Node.js、RESTful、GraphQL、SSR/SSG、BFF、Lighthouse、Chrome DevTools、Web Worker、Service Worker、WebAssembly、WebGPU、SSE/WebSocket 流式渲染、对话式 UI、Docker",
  ],
  ["AI 辅助研发", "Cursor、GitHub Copilot、Claude Code、Prompt 与上下文管理"],
  [
    "Java 后端（了解）",
    "Java 17、Spring Boot、Spring MVC、MyBatis、Maven、MySQL、Redis、RESTful 接口开发",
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
    "动效笔记",
    "/writing/spring/",
  ],
];
