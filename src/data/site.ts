export const navigation = [
  ["work", "Works"],
  ["writing", "Writing"],
  ["life", "Life"],
  ["guestbook", "Guestbook"],
  ["about", "About"],
] as const;

export const projects = [
  {
    slug: "love-letter",
    repo: "A-Love-Letter",
    name: "给阿嬤的情书",
    description: "侨批主题虚拟博物馆",
    stack: "React / Vite / Framer Motion",
    role: "交互叙事",
    image: "虚拟博物馆序厅首页截图",
    sections: [
      [
        "一封越洋家书",
        "侨批是海外华侨寄回家乡的书信和汇款凭证。这座线上博物馆从一封写给阿嬤的信开始，沿着海上邮路，把读者带进四间展厅。",
      ],
      [
        "纸上的阅读节奏",
        "横排标题先交代主题，竖排展签随后展开。翻页、滚动和展品入场的节奏跟随阅读顺序。",
      ],
      [
        "带走一张明信片",
        "读者可以把展品做成明信片，保存为图片，也可以走到邮筒墙，翻阅和收藏其他寄件。",
      ],
    ],
  },
  {
    slug: "pawtrace",
    repo: "pawtrace",
    name: "遇见猫",
    description: "AI 寻猫与社区目击地图",
    stack: "Next.js / FastAPI / PostGIS",
    role: "社区产品",
    image: "遇见猫项目中的橘猫插画",
    sections: [
      [
        "两种寻猫入口",
        "主人可以上传照片，建立猫咪档案并发布寻猫启事。路人发现一只猫时，也可以拍照上传，帮助主人寻找线索。",
      ],
      [
        "照片怎样关联",
        "系统先从照片提取毛色、花纹和耳标等特征，筛选候选档案，再逐对比较照片。匹配结果作为线索，供主人核对。",
      ],
      [
        "在地图上找线索",
        "每只猫都有独立的 Cat ID。社区目击记录按时间汇入档案，在地图上还可以按城市、范围和寻猫状态查看附近的猫。",
      ],
    ],
  },
  {
    slug: "yan-dining-ops",
    repo: "yan-dining-ops",
    name: "小燕知",
    description: "企业餐务运营助理",
    stack: "React / TypeScript / Node.js",
    role: "对话式交互",
    image: "小燕知项目吉祥物与餐厅图片组合",
    sections: [
      [
        "从一句邀约开始",
        "安排一次商务宴请，往往要在聊天记录里反复核对人数、时间和地点。小燕知把这些信息整理成一份可以逐步确认的用餐计划。",
      ],
      [
        "可以操作的回答",
        "模型返回结构化数据，前端根据卡片类型展示时间选项和餐厅推荐。用户可以直接点选，再把选择带回下一轮对话。",
      ],
      [
        "分享确定的方案",
        "时间和餐厅确认后，生成一份可分享的用餐计划。参与人可以直接查看安排，无需翻找整段对话。",
      ],
    ],
  },
  {
    slug: "confluence-mcp-server",
    repo: "confluence-mcp-server",
    name: "Confluence MCP",
    description: "知识库检索与页面读取",
    stack: "Java / Spring Boot / Spring AI",
    role: "开发者工具",
    image: "从关键词搜索到按页面 ID 读取文档的 MCP 工具调用示意图",
    sections: [
      [
        "让助手查阅知识库",
        "通过 MCP 协议，客户端可以调用两个工具，从 Confluence 中查找内容、读取指定页面。",
      ],
      [
        "先缩小范围",
        "searchConfluence 接收搜索关键词。指定空间、内容类型和结果数量，可以缩小检索范围，区分知识库页面和博客文章。",
      ],
      [
        "再读取原文",
        "选定结果后，把页面 ID 交给 getConfluencePage，读取对应内容。已经知道 ID 时，可以直接跳过搜索。",
      ],
    ],
  },
] as const;
export const works = projects.map((p, i) => ({
  ...p,
  number: String(i + 1).padStart(2, "0"),
  url: "https://github.com/Hiohk/" + p.repo,
}));
