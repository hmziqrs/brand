import { defineConfig } from "oxlint";
import base from "./packages/brand-check/oxlint.js";
import typeAware from "./packages/brand-check/oxlint/type-aware.js";

export default defineConfig({
  extends: [base, typeAware],
  overrides: [
    {
      files: ["packages/*/src/**/scripts/**", "apps/*/src/**/scripts/**"],
      rules: {
        "no-console": "error",
        "max-lines-per-function": [
          "error",
          {
            max: 100,
            skipBlankLines: true,
            skipComments: true,
          },
        ],
      },
    },
    {
      files: ["packages/brand-check/src/cli/**"],
      rules: {
        "no-console": "off",
      },
    },
    {
      files: ["boilerplates/**/src/**", "assets/**/src/**"],
      rules: {
        "no-console": "off",
      },
    },
    {
      files: ["apps/*/scripts/**", "packages/*/scripts/**", "assets/**/scripts/**", "boilerplates/**/scripts/**"],
      rules: {
        "max-lines-per-function": [
          "error",
          {
            max: 100,
            skipBlankLines: true,
            skipComments: true,
          },
        ],
      },
    },
    {
      files: ["**/*.test.ts", "**/*.stories.*", "**/brand-dev-check.*", "packages/brand-core/src/vite.ts"],
      rules: {
        "no-console": "off",
        "max-lines-per-function": "off",
      },
    },
    {
      files: [
        "scripts/lint-brand.ts",
        "scripts/check-parity.ts",
        "packages/brand-check/index.ts",
        "packages/brand-check/bin/brand.ts",
        "packages/brand-check/src/files.ts",
      ],
      rules: {
        "typescript/consistent-type-assertions": [
          "error",
          {
            assertionStyle: "never",
          },
        ],
        "typescript/no-unsafe-type-assertion": "error",
        "typescript/strict-boolean-expressions": "error",
        "typescript/no-unnecessary-condition": "error",
        "typescript/prefer-nullish-coalescing": "error",
        "no-nested-ternary": "error",
        "unicorn/no-nested-ternary": "error",
        "no-implicit-coercion": "error",
        "no-empty-function": "error",
        "unicorn/no-useless-undefined": "error",
        complexity: [
          "error",
          {
            max: 8,
          },
        ],
        "max-depth": [
          "error",
          {
            max: 3,
          },
        ],
        "max-params": [
          "error",
          {
            max: 3,
          },
        ],
        "max-lines-per-function": [
          "error",
          {
            max: 50,
            skipBlankLines: true,
            skipComments: true,
          },
        ],
        "max-lines": [
          "error",
          {
            max: 300,
            skipBlankLines: true,
            skipComments: true,
          },
        ],
      },
    },
  ],
});
