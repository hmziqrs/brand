import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import { lineArtKinds, type LineArtKind } from "@hmziqrs/brand-core/motion/line-art";

const blog = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/blog" }),
  schema: z.object({
    title: z.string(),
    summary: z.string().optional(),
    date: z.string(),
    pubDate: z.coerce.date(),
    readingTime: z.string().optional(),
    updated: z.string().optional(),
    topic: z.string().optional(),
    art: z.enum(lineArtKinds as [LineArtKind, ...LineArtKind[]]).optional(),
    author: z.string().optional(),
  }),
});

const docs = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/docs" }),
  schema: z.object({
    title: z.string(),
    lede: z.string().optional(),
    section: z.string().nullable().default(null),
    order: z.number(),
  }),
});

export const collections = { blog, docs };
