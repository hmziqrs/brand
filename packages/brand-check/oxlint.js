export default {
  plugins: ["typescript", "oxc", "import", "unicorn", "promise"],
  rules: {
    "typescript/no-explicit-any": "error",
    "typescript/ban-ts-comment": [
      "error",
      {
        "ts-expect-error": "allow-with-description",
        "ts-ignore": true,
        "ts-nocheck": true,
        "ts-check": false,
      },
    ],
    "typescript/consistent-type-imports": [
      "error",
      {
        disallowTypeAnnotations: false,
      },
    ],
    "typescript/no-extra-non-null-assertion": "error",
    "typescript/no-wrapper-object-types": "error",
    "typescript/no-unsafe-declaration-merging": "error",
    "typescript/no-namespace": "error",
    "typescript/no-this-alias": "error",
    "typescript/no-non-null-assertion": "error",
    "typescript/no-empty-object-type": "error",
    "typescript/no-inferrable-types": "error",
    "no-empty": [
      "error",
      {
        allowEmptyCatch: true,
      },
    ],
    "no-unused-vars": [
      "error",
      {
        caughtErrors: "none",
      },
    ],
    "no-useless-catch": "error",
    "no-throw-literal": "error",
    "unicorn/throw-new-error": "error",
    "unicorn/error-message": "error",
    eqeqeq: [
      "error",
      "always",
      {
        null: "ignore",
      },
    ],
    "no-eval": "error",
    "no-new-func": "error",
    "no-param-reassign": "error",
    "no-implicit-coercion": "error",
    "no-shadow": "error",
    "prefer-const": "error",
    "no-else-return": "error",
    "no-lonely-if": "error",
    "no-unneeded-ternary": "error",
    "no-useless-return": "error",
    "unicorn/no-useless-spread": "error",
    "unicorn/no-useless-fallback-in-spread": "error",
    "import/no-duplicates": "error",
    "require-await": "error",
    "promise/no-nesting": "error",
    complexity: [
      "error",
      {
        max: 15,
      },
    ],
    "max-depth": [
      "error",
      {
        max: 3,
      },
    ],
    "max-lines-per-function": [
      "error",
      {
        max: 100,
        skipBlankLines: true,
        skipComments: true,
      },
    ],
    "max-params": [
      "error",
      {
        max: 5,
      },
    ],
    "import/no-cycle": "error",
  },
  overrides: [
    {
      files: ["**/packages/*/src/**", "**/apps/*/src/**"],
      rules: {
        "no-console": "error",
      },
    },
    {
      files: ["**/*.test.ts", "**/*.stories.*", "**/scripts/**", "**/brand-dev-check.*"],
      rules: {
        "no-console": "off",
        "max-lines-per-function": "off",
      },
    },
  ],
};
