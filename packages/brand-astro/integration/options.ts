import { z } from "astro/zod";
import type { ResolvedBrandOptions } from "./types.ts";

const extension = z.object({
  name: z.string().min(1),
  hooks: z.record(z.string(), z.custom((value) => typeof value === "function", { message: "Expected a function" })).default({}),
});

export const optionsSchema = z
  .object({
    site: z.string().min(1).optional(),
    markdown: z.boolean().default(true),
    fonts: z.boolean().default(true),
    tailwind: z.boolean().default(true),
    css: z.enum(["auto", "all"]).default("auto"),
    aliases: z.record(z.string().min(1), z.string().min(1)).default({}),
    textures: z.union([z.enum(["auto", "all"]), z.array(z.string().min(1))]).default("auto"),
    texturesPath: z.string().min(1).default("_brand/textures/"),
    icons: z.boolean().default(true),
    check: z.union([z.literal(false), z.enum(["warn", "error"])]).default("warn"),
    extensions: z.array(extension).default([]),
  })
  .strict();

export function parseOptions(input: unknown): ResolvedBrandOptions {
  const result = optionsSchema.safeParse(input ?? {});
  if (!result.success) {
    const lines = result.error.issues.map((issue) => `  ${issue.path.join(".") || "(options)"}: ${issue.message}`);
    throw new Error(`@hmziq/brand-astro: invalid brand() options\n${lines.join("\n")}`);
  }
  return result.data as ResolvedBrandOptions;
}
