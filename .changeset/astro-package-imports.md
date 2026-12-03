---
"@hmziq/brand-astro": minor
---

Breaking: the Astro kit is a package now. Kit files import each other through the package import `#brand/<path>` with the file's extension (`#brand/utils.ts`, `#brand/blocks/site/container.astro`), mapped in the kit's own `package.json` `imports`. The `$brand` Vite alias and the kit's `paths` entry are gone. The package exports `./integration` and every file under `./*` (`@hmziq/brand-astro/components/tag.astro`), with no `"."` barrel. It stays `private` (decision 5): sites take it from the workspace or a git submodule.

Migrate:
- Add `"imports": { "#brand/*": "@hmziq/brand-astro/*" }` to the site's `package.json` (copy mode: `"#brand/*": "./src/components/brand/*"`).
- Rewrite every `$brand/<path>` import to `#brand/<path>` with the file's extension; a folder becomes `/index.ts`. `bun vendor/brand/scripts/codemods/brand-imports.ts --root <site> --src src` does it.
- Remove the `$brand` alias from `astro.config.ts` and `tsconfig.json` `paths`.
