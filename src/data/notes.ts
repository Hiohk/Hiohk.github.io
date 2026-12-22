import type { MarkdownInstance } from "astro";
type Meta = { title: string; date: string; intro: string; tags: string };
const files = import.meta.glob<MarkdownInstance<Meta>>("../articles/*.md", {
  eager: true,
});
export const pageSize = 4;
export const notes = Object.entries(files)
  .map(([path, md]) => {
    const slug = path.split("/").pop()!.slice(0, -3);
    const words =
      md.rawContent().match(/[\u3400-\u9fff]|[a-zA-Z0-9]+/g)?.length ?? 0;
    return { slug, ...md.frontmatter, minutes: Math.ceil(words / 240), md };
  })
  .sort((a, b) => b.date.localeCompare(a.date));
export const spreads = Array.from(
  { length: Math.ceil(notes.length / pageSize) },
  (_, i) => notes.slice(i * pageSize, (i + 1) * pageSize),
);
