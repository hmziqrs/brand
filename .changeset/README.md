# Changesets

How releases run here (docs/kits.md, "Distribution"): by hand.

```sh
bunx changeset                   # describe changes as you work
bun run check:changesets         # every pending changeset follows the format below
bun run check:exports            # no kit path disappeared without a "Breaking:" changeset
bunx changeset version           # bump versions, write changelogs
bun run check:exports --update   # record the new export surface
bun run registry:generate        # registries pick up the new core version
bun run check:fresh-copy svelte  # both fresh copies must pass before a release
bun run check:fresh-copy astro
bunx changeset publish           # publishes @hmziq/brand-core, tags every kit package
git push --follow-tags           # then the Pages workflow deploys the registries
```

## One version

`@hmziq/brand-core`, `@hmziq/brand-astro`, `@hmziq/brand-check` and `@hmziq/brand-svelte` are one fixed group:
they always share a version, and a changeset for any of them bumps all four. Sites pin the kit by that version.

Only `@hmziq/brand-core` is published to npm. The kits and brand-check stay private: Changesets still versions
them, writes their changelogs and tags them (`privatePackages.tag: true`), so a site on the git submodule can
move to a tag with `bun vendor/brand/scripts/consumer-update.ts`. `changeset publish` skips them, and each kit
also ships as a registry. The lab, the boilerplates and the video project ride along on core's bumps
(`updateInternalDependencies: patch`); they are never published.

## Bump policy (0.x)

While the kit is 0.x:

- **minor** is a breaking change: a removed or renamed prop, slot, file, export or token, or changed output a site has to react to.
- **patch** is everything else: new pieces, new props, fixes.
- **major** is not used until 1.0.

## Format

The body starts with one of three words, and the bump has to match it:

| Body starts with | Bump |
| --- | --- |
| `Breaking:` | minor |
| `Feature:` | patch |
| `Fix:` | patch |

A `Breaking:` changeset also has a `Migrate:` block that says what a site changes, step by step.
`consumer-update.ts` prints every `Breaking:` and `Migrate:` block between the old and new version.

```md
---
"@hmziq/brand-astro": minor
---

Breaking: `PostHeader` drops the `back` prop. The back link sits under the byline in `PostArticle`.

Migrate:
- Remove `back` from every `<PostHeader>`.
- Pass `back={{ label: "All posts", href: "/blog" }}` to `<PostArticle>` instead.
```

```md
---
"@hmziq/brand-core": patch
---

Feature: `formatDate` takes `{ month: "long" }`.
```

`bun run check:changesets` enforces this. Changesets written before the policy are listed in
`.changeset/pre-policy.json` and skip the format check; don't add new names there.
