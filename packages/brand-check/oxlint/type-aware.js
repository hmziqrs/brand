export default {
  plugins: ["typescript"],
  rules: {
    "typescript/switch-exhaustiveness-check": [
      "error",
      {
        considerDefaultExhaustiveForUnions: false,
        requireDefaultForNonUnion: false,
      },
    ],
    "typescript/no-floating-promises": "error",
    "typescript/await-thenable": "error",
    "typescript/no-unnecessary-type-assertion": "error",
    "typescript/no-unsafe-argument": "error",
    "typescript/no-redundant-type-constituents": "error",
    "typescript/no-duplicate-type-constituents": "error",
    "typescript/no-unnecessary-boolean-literal-compare": "error",
    "typescript/restrict-template-expressions": "error",
    "typescript/no-base-to-string": "error",
    "typescript/no-misused-promises": "error",
    "no-throw-literal": "off",
    "typescript/only-throw-error": "error",
    "typescript/return-await": [
      "error",
      "in-try-catch",
    ],
    "typescript/consistent-return": "error",
    "typescript/no-unsafe-return": "error",
    "typescript/prefer-nullish-coalescing": "error",
    "typescript/no-misused-spread": "off",
    "typescript/no-meaningless-void-operator": "off",
  },
};
