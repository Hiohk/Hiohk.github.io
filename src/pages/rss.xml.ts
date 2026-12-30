import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import { getNotes } from "../data/notes";

export const GET: APIRoute = async ({ site }) => {
  if (!site) throw new Error("生成 RSS 需要配置站点地址");
  const notes = await getNotes();
  return rss({
    site,
    title: "Hakliu · 技术手记",
    description: "前端、交互与工程实践",
    customData: "<language>zh-CN</language>",
    items: notes.map(({ slug, title, intro, date, tags }) => ({
      title,
      description: intro,
      pubDate: new Date(date),
      categories: tags.split(" / "),
      link: `/writing/${slug}/`,
    })),
  });
};
