import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const day = z.string().date();
const articles = defineCollection({
  loader: glob({ base: "./src/articles", pattern: "*.{md,mdx}" }),
  schema: z
    .object({
      title: z.string().trim().min(1),
      date: day,
      updated: day.optional(),
      tags: z.string().trim().min(1),
      intro: z.string().trim().min(1).optional(),
      draft: z.boolean().default(false),
    })
    .refine(({ updated, date }) => !updated || updated >= date, {
      message: "更新时间不能早于发布日期",
      path: ["updated"],
    }),
});

export const collections = { articles };
