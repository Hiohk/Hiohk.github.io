import { profile } from "./data/profile";
import { moments } from "./data/life";
import { projects } from "./data/site";
import { getNotes } from "./data/notes";

const mode = import.meta.env.PROD
  ? process.env.SITE_RELEASE || "preview"
  : "preview";
if (!["preview", "rehearsal", "approved"].includes(mode)) {
  throw new Error("SITE_RELEASE 必须为 preview、rehearsal 或 approved");
}
export const released = mode === "approved";
if (mode === "rehearsal" && process.env.GITHUB_ACTIONS) {
  throw new Error("模拟正式构建仅限本机，不能用于 Pages 发布。");
}
if (
  released &&
  (!profile.reviewed ||
    !profile.roles.length ||
    profile.roles.some((role) =>
      Object.values(role).some((value) => !value.trim()),
    ))
) {
  throw new Error(
    "正式发布已阻止：请先补全工作经历并由本人确认公开资料，再将 profile.reviewed 设为 true。",
  );
}
export const indexing = released || mode === "rehearsal";

export const summaries = new Map([
  ["/", `Hakliu 的个人站。${profile.focus}，分享作品、技术手记和摄影记录。`],
  [
    "/work/",
    "浏览 Hakliu 的精选作品，从虚拟博物馆到 AI 应用，了解项目背景、交互设计与技术实现。",
  ],
  [
    "/writing/",
    "按年份和标签浏览技术手记，查找前端工程、空间交互与浏览器实践。",
  ],
  ["/books/", "翻阅 Hakliu 的个人书架，查看收藏的书籍与阅读记录。"],
  ["/music/", "聆听 Glimmer、轻钢琴、雨声电钢琴、Lo-fi 爵士与氛围电子，也可选择本机音频和歌词。"],
  ["/guestbook/", "在留言簿翻阅公开明信片，或写一张明信片给 Hakliu。"],
  [
    "/about/",
    `你好，我是 Hakliu。${profile.focus}。在这里了解我的技术实践和摄影记录。`,
  ],
  ...projects.map(
    (p) => [`/work/${p.slug}/`, `${p.name}：${p.sections[0][1]}`] as const,
  ),
  ...moments.map(
    (m) => [m.href, `${m.title} · ${m.place}。${m.alt}。`] as const,
  ),
]);

export function canIndex(path: string) {
  return indexing && (path !== "/about/" || profile.reviewed);
}

export async function sitemapEntries() {
  const notes = await getNotes();
  return [
    ...Array.from(summaries.keys(), (path) => ({ path, modified: undefined })),
    ...notes.map((note) => ({
      path: `/writing/${note.slug}/`,
      modified: note.updated ?? note.date,
    })),
  ].filter(({ path }) => canIndex(path));
}
