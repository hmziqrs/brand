import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const astroApp = join(root, "boilerplates/astro-app");
const req = createRequire(join(astroApp, "package.json"));
const { getViteConfig } = await import(req.resolve("astro/config"));

export default getViteConfig(
  {
    test: {
      globals: true,
      reporters: ["dot"],
      testTimeout: 300_000,
      css: true,
      include: [fileURLToPath(new URL("./astro.test.ts", import.meta.url))],
    },
  },
  { root: astroApp },
);
