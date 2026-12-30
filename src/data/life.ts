// Newest first. Keep the overview lightweight and reserve full-size images for the viewer.
interface Photo {
  id: string;
  image: number;
  date: string;
  place: string;
  title: string;
  alt: string;
  theme: string;
  story?: string;
  camera?: string;
}
const photos: Photo[] = [
  {
    id: "winter",
    theme: "建筑",
    image: 5994,
    date: "2026-12-13",
    place: "剧场外",
    title: "雪停以后",
    alt: "蓝天下的剧场和路边积雪，光秃的树枝在门前交错",
  },
  {
    id: "curtain",
    theme: "舞台",
    image: 5975,
    date: "2026-12-13",
    place: "剧场内",
    title: "开场之前",
    alt: "深蓝色舞台上悬着一幅写有君子字样的布景",
  },
  {
    id: "meetup",
    theme: "现场",
    image: 5927,
    date: "2026-12-05",
    place: "技术分享会",
    title: "一个人的三面",
    alt: "讲者站在投影幕旁，台下观众看向关于 AI 与前端的分享",
  },
  {
    id: "hall",
    theme: "建筑",
    image: 5889,
    date: "2026-11-28",
    place: "会客厅",
    title: "玻璃上的黄昏",
    alt: "落日和城市楼群映在会客厅的玻璃外墙上",
  },
  {
    id: "ginkgo",
    theme: "自然",
    image: 5770,
    date: "2026-11-13",
    place: "树下",
    title: "把秋天框起来",
    alt: "金黄的银杏树下立着一只缀满黄叶的空画框",
  },
  {
    id: "lights",
    theme: "现场",
    image: 5664,
    date: "2026-11-12",
    place: "大会现场",
    title: "灯光亮起",
    alt: "会场的蓝色灯光照亮长屏，观众举起手机记录舞台",
  },
  {
    id: "bench",
    theme: "自然",
    image: 5497,
    date: "2026-10-11",
    place: "公园",
    title: "长椅旁的秋天",
    alt: "斑驳的树影落在步道上，长椅旁有一只白色小狗",
  },
  {
    id: "reading",
    theme: "建筑",
    image: 5487,
    date: "2026-10-06",
    place: "窗边",
    title: "靠窗的座位",
    alt: "弧形吊顶下，靠窗的一排座位上坐着阅读和休息的人",
  },
  {
    id: "square",
    theme: "街景",
    image: 5375,
    date: "2026-10-01",
    place: "广场",
    title: "走过光影之间",
    alt: "一位行人从铜色弧形雕塑旁走过，广场上有长长的树影",
  },
  {
    id: "toy",
    theme: "静物",
    image: 5234,
    date: "2026-09-13",
    place: "桌边",
    title: "蓝色小玩具",
    alt: "桌上放着一只蓝紫色的小玩具，旁边是彩色包装盒",
  },
  {
    id: "lawn",
    theme: "自然",
    image: 4705,
    date: "2026-06-07",
    place: "草坪",
    title: "夏日快落幕时",
    alt: "傍晚的阳光落在户外展览的草坪和树梢上",
  },
];
export const moments = photos.map((m, i) => ({
  ...m,
  portrait: [5770, 5497, 5487, 5375, 5234].includes(m.image),
  src: "/images/life/" + m.image + ".webp",
  preview: "/images/life/" + m.image + "-preview.webp",
  thumbnail: `/images/resized/${m.image}-preview-256.webp`,
  href: i ? "/life/" + m.id + "/" : "/life/",
}));
export const photoGroups = [
  { key: "year", label: "年份", values: photos.map((m) => m.date.slice(0, 4)) },
  { key: "place", label: "地点", values: photos.map((m) => m.place) },
  { key: "theme", label: "主题", values: photos.map((m) => m.theme) },
];
export const prints = moments.filter((m) =>
  ["ginkgo", "bench", "reading"].includes(m.id),
);
