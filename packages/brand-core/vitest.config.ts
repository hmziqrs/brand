import { defineConfig } from "vitest/config";

const dom = [
  "test/page.test.ts",
  "test/theme.test.ts",
  "test/rail.test.ts",
  "test/tab-strip.test.ts",
  "test/interactive.test.ts",
];

export default defineConfig({
  test: {
    projects: [
      { test: { name: "dom", include: dom, environment: "happy-dom" } },
      { test: { name: "node", include: ["test/**/*.test.ts"], exclude: dom } },
    ],
  },
});
