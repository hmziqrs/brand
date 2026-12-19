# Fonts

Static Latin TTFs for generated brand assets: Onest for text and JetBrains Mono for code. Node rendering (resvg, later Satori) loads these files with system fonts off. Never synthesize weights; each weight has its own file.

| File                                  | Used for                     | Source                                 |
| ------------------------------------- | ---------------------------- | -------------------------------------- |
| `onest-latin-400-normal.ttf`          | Node: body text              | Fontsource CDN, `onest@5.3.1`          |
| `onest-latin-500-normal.ttf`          | Node: medium text            | Fontsource CDN, `onest@5.3.1`          |
| `onest-latin-600-normal.ttf`          | Node: wordmarks and headings | Fontsource CDN, `onest@5.3.1`          |
| `jetbrains-mono-latin-400-normal.ttf` | Node: code                   | Fontsource CDN, `jetbrains-mono@5.3.0` |
| `onest-latin-wght-normal.woff2`       | Variable WOFF2 manifest copy | Fontsource CDN, `onest@5.3.1`          |

Both families are SIL OFL 1.1: `LICENSE-Onest.txt` (copyright 2021 The Onest Project Authors) and `LICENSE-JetBrains-Mono.txt` (copyright 2020 The JetBrains Mono Project Authors), copied from the same Fontsource packages as the TTFs.

Static TTFs were fetched from `https://cdn.jsdelivr.net/fontsource/fonts/<id>@<version>/latin-<weight>-normal.ttf` (checked 2026-10-01). The TTFs use the `latin` subset, which covers the brand's Latin-alphabet assets. When a package version is bumped, re-fetch every weight of that family together so the files stay matched.

Both kits and the docs site load variable fonts from npm (`@fontsource-variable/onest`, `@fontsource-variable/jetbrains-mono`); this folder is for generated assets.
