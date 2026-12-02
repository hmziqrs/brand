import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import { lineArtKinds, type LineArtKind } from "@hmziq/brand-core/motion/line-art";

const blog = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/blog" }),
  schema: z.object({
    title: z.string(),
    summary: z.string().optional(),
    date: z.string(),
    /** For ordering the list: newest first. */
    pubDate: z.coerce.date(),
    readingTime: z.string().optional(),
    /** "May 18, 2026", when the post changed after publishing. */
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
