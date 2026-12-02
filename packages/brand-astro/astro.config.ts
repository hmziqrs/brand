import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";

// Resolves the kit's own imports the way a consuming project does, through the `$brand` alias.
const srcDir = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
  vite: {
    resolve: {
      alias: {
        $brand: srcDir,
      },
    },
  },
});
