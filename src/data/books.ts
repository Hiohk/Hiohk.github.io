interface Book {
  id: string;
  coverSource: string;
  title: string;
  author: string;
  topic: string;
  question: string;
  note: string;
  prompt: string;
  status?: "在读" | "已读" | "想读";
  progress?: number;
  review?: string;
  articles?: string[];
}
export const books: Book[] = [
  {
    id: "vue",
    coverSource:
      "https://img2023.cnblogs.com/blog/1841779/202305/1841779-20230515083727500-2082165647.jpg",
    title: "Vue.js设计与实现",
    author: "霍春阳",
    topic: "前端开发",
    articles: ["static"],
    question: "改了一个值，页面是怎么跟着变的？",
    note: "写过 Vue 的人都熟悉这件事。把响应系统、渲染器和编译器拆开看，才知道框架怎样找到需要更新的部分，又怎样避免多做一次工作。适合边读边敲代码。",
    prompt: "从一个计数器开始，只写出追踪依赖和触发更新的最小实现。",
  },
  {
    id: "wind",
    coverSource:
      "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1734082694i/222540865.jpg",
    title: "不被大风吹倒",
    author: "莫言",
    topic: "散文",
    question: "多年以后，为什么还记得那场风？",
    note: "莫言写童年，写家人和朋友，也写自己怎样走上写作这条路。可以先读他和爷爷在大坝上遇到大风的那篇。关于人在难处怎么站稳，一个具体的背影比许多道理都让人难忘。",
    prompt: "想想小时候见过的一个动作。多年过去，你对它的理解有没有变？",
  },
  {
    id: "soil",
    coverSource:
      "https://p3-sdbk2-media.byteimg.com/tos-cn-i-xv4ileqgde/6da9b1742a934dc7a05e22a1a91a6401~tplv-xv4ileqgde-image.image",
    title: "乡土中国",
    author: "费孝通",
    topic: "社会学",
    question: "同一句「自己人」，在不同场合指的是谁？",
    note: "费孝通从乡土生活里的小事出发，谈文字、人情和社会秩序。「差序格局」尤其值得慢读。把它放回一次走亲戚的经历里，抽象的关系远近就有了轮廓。",
    prompt: "如果要办一桌家宴，你会先邀请谁？这份名单的边界在哪里？",
  },
  {
    id: "inside",
    coverSource:
      "https://yuyi.com.sg/cdn/shop/products/9787208171336_ac55abb0-fbd8-4b7d-a52a-b084760ce2e1.jpg?v=1640237308",
    title: "置身事内",
    author: "兰小欢",
    topic: "经济与社会",
    question: "一座城市为什么要在这里修一条路？",
    note: "从地方政府的事权与财力读起，再看土地、投资和产业发展之间的关系。书里讨论的选择，常常能在身边的工业园、道路和新区里找到对应的痕迹。",
    prompt: "找一项熟悉的公共工程，试着理清谁决策、谁出资、谁受益。",
  },
  {
    id: "selected",
    coverSource:
      "https://p1.itc.cn/q_70/images03/20211025/8b2ad06722bd40e8b605870c2f910bc7.jpeg",
    title: "毛泽东选集",
    author: "毛泽东",
    topic: "历史与思想",
    question: "一个判断是怎样从调查中形成的？",
    note: "可以从《实践论》和《矛盾论》读起，再回到具体的调查报告。把文章写作的年代、面对的读者和当时的问题放在一起看，更容易分清观察、判断与主张。",
    prompt:
      "选一篇文章，列出它引用的事实，再写下从这些事实推到结论所需的前提。",
  },
  {
    id: "pyramid",
    coverSource:
      "https://booklibimg.kfzimg.com/data/book_lib_img_v2/isbn/0/fc02/fc0283aeff507266b75cc9bd6361088e_0_0_0_0.jpg",
    title: "金字塔原理",
    author: "芭芭拉·明托",
    topic: "写作与表达",
    question: "如果对方只读第一段，你想让他带走什么？",
    note: "写技术方案时，很容易把排查问题的过程原样写给读者。书里的分组和排序方法适合拿来改稿，尤其适合整理一份材料很多、结论却不够清楚的文档。",
    prompt:
      "把最近的一份方案压缩成一个结论和三个理由，看看哪些段落可以换个位置。",
  },
  {
    id: "naval",
    coverSource:
      "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1677315381i/61229178.jpg",
    title: "纳瓦尔宝典",
    author: "埃里克·乔根森",
    topic: "个人成长",
    question: "哪些事值得反复投入时间？",
    note: "乔根森把纳瓦尔在访谈和社交媒体上的思考编成短篇，话题从专长、判断力延伸到幸福和习惯。适合跳读，也适合挑一句不认同的话，想想它成立需要哪些条件。",
    prompt: "回看过去一年，有哪次投入今天还在帮你节省时间？",
  },
];
