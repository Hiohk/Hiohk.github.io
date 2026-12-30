import { getCollection } from "astro:content";

export const pageSize = 4;

export async function getNotes() {
  const articles = await getCollection("articles", ({ data }) => !data.draft);
  return articles
    .map((entry) => {
      const source = entry.body ?? "";
      const clean = (text: string) =>
        text
          .replace(/^(?:import|export)\s+.*$|^```[^\n]*|^#+\s+/gm, "")
          .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
          .replace(/<[^>]+>|`|\*\*/g, "")
          .replace(/\s+/g, " ")
          .trim();
      const body = clean(source);
      const summary = clean(source.replace(/```[\s\S]*?```|^#+ .*$/gm, ""));
      const intro =
        entry.data.intro ??
        (summary.length > 100
          ? summary.slice(0, 100) + "…"
          : summary || entry.data.title);
      const words = body.match(/[\u3400-\u9fff]|[a-zA-Z0-9]+/g)?.length ?? 0;
      return {
        ...entry.data,
        slug: entry.id,
        intro,
        body,
        entry,
        minutes: Math.max(1, Math.ceil(words / 240)),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}
