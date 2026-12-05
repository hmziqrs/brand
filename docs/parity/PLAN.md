# One-to-one parity plan

Status: done (2026-12-05). Historical record; don't execute it as a plan. Live docs: [docs/README.md](../README.md).

Goal: every piece the two kits share has the same public API, the same markup contract and the same look, and a gate fails the moment they drift. Haiku sub-agents do the work; the orchestrator (you, or the main Claude session) launches them, verifies each result, and asks the owner before any commit.

## Where we start (measured 2026-12-04)

| Fact | Number | Source |
| --- | --- | --- |
| Roster pieces | 312 | `scripts/pieces.json` |
| Shipped in both registries | 225 | `svelteItem` and `astroItem` both set |
| Svelte-only | 33 | 32 silent `"not yet"` + CryptoDonate (`pending: "astro"`) |
| Astro-only | 11 | `pending: "svelte"` |
| In neither registry | 43 | 40 custom + 3 `ui/`, all with a `.stories.svelte` `svelteFile` |
| `svelteFile` is a story | 100 | 57 are stock `ui/` pieces that ship a registry item (normal convention), 43 are the row above |
| Twins with the same prop names | 132 of 202 | static probe, advisory only |
| Twins with same names, defaults and slots | 111 of 202 | same probe |
| Twins with the same markup contract | 86 of 200 | static probe of `data-slot/part/variant`, root, core imports, recipes, headings |

What exists and what does not:

- `check:parity` checks presence only: file, story, gallery anchor, registry item. It never compares props, markup or pixels, and it skips `"not yet"` silently.
- `compare` is a manual screenshot tool (no pass/fail, not in `check`, needs four servers).
- Shared data types already live in core: `Author`, `Social` and friends in `packages/brand-core/src/vocabulary.ts`. Component props do not.
- Real drift example: Byline. Astro takes `author`, `label`, `socials` (site-config aware, with deprecated `name`/`symbol`/`links`); Svelte still takes `name`, `symbol`, `links`, `label`.
- Port drift: docs and `scripts/compare.ts` say the gallery is on 4321, `.claude/launch.json` runs it on 4331 and has no 4322 entry. Its `dev` entry runs `npm run dev` on 3000 (bun rule).
- `check` chains 15 gates (`check:scale` added 2026-12-04: no half steps, no px/rem spacing or text in Tailwind classes, scans both kits, boilerplates and apps/site). `check:exports` is outside the chain and snapshots `packages/brand-astro/exports.snapshot.txt`.
- `check-parity.ts:110` skips a piece only when `svelteFile === "not yet"`; registry checks skip `"not yet"` items without a log.
- Re-verified 2026-12-04 after commits `1c64f61..493ccfe` by three Haiku read-only agents: roster counts unchanged, Byline APIs unchanged (classes only; `byline.svelte` X icon ternary now returns `size-4` on both branches).

## Phases

| Phase | Outcome | Gate it adds |
| --- | --- | --- |
| 0 | Baseline recorded | none |
| 1 | The roster tells the truth: every gap is pending, decided or a pattern | `check:parity` fails on silent gaps |
| 2 | Shared props types in core, both twins use them | `check:parity` fails when a twin drops its contract; typecheck catches prop drift |
| 3 | Markup contract: both twins render to HTML and are diffed | `check:markup` (advisory, then in `check`) |
| 4 | Visual parity: Svelte story is the baseline, Astro gallery is diffed | `check:visual` (manual or nightly) |
| 5 | Clean-up the audit found: ports, docs, shader lifecycle, LivePages data | none |

Phases run in order. Inside a phase, steps run in order unless marked parallel. Two writers never touch the same file at the same time.

## How to orchestrate

For every step:

1. Launch the step's prompt with the Agent tool: `model: "haiku"`, `effort: "medium"`, `subagent_type: "Explore"` for read-only steps and `"general-purpose"` for steps that edit. Paste the shared preamble (below) above the step prompt.
2. When it reports, read its report and the diff yourself (`git diff --stat`, then the files). Run the step's acceptance commands yourself. A report is not proof.
3. If acceptance fails, send the same agent (SendMessage) the failing output and one instruction. After two failed rounds, do the step yourself or split it.
4. At each commit point, show the owner the diff summary and ask. Commit with explicit paths, in `git log` style, never push.

### Shared preamble (paste above every prompt)

```text
You work in /Users/hmziq/brand. Before anything else read /Users/hmziq/brand/AGENTS.md and /Users/hmziq/.agents/skills/code-comments/SKILL.md and follow them.
Hard rules:
- Use bun for everything (bun run, bun file.ts, bunx). Never run node, npm, npx, pnpm or yarn.
- Edit ONLY the files this prompt lists. If you think another file must change, stop and say so in your report instead.
- Do not run git add, git commit, git push, git stash, git checkout or git reset.
- Never pass --fix or --write to a gate.
- No code comments unless the code-comments skill allows them.
- Scratch files go only in /private/tmp/claude-501/s/008733863185/scratchpad/<step-id>/ . Never write to /tmp.
- Do not start dev servers unless this prompt says so.
Report format (exactly these headings):
## Files changed  (path + one line each)
## Commands run  (command, exit code, last 5 lines of output)
## Acceptance  (each acceptance item: PASS/FAIL + evidence)
## Open questions  (anything you could not decide; empty if none)
```

---

## Phase 0: baseline

### Step 0.1 (read-only)

```text
Step id: 0.1. Read-only: do not edit any repo file.
Run, in this order, and record exit code and the last 15 lines of each:
  bun install --frozen-lockfile
  bun run ensure-built
  bun run check:parity
  bun run typecheck
  bun run check:kit
  bun run check
If one fails, keep going with the next and record it.
Then run: git status --porcelain
Acceptance:
- A table: command, exit code, one-line cause for every non-zero exit.
- git status shows no changes made by you (ensure-built may rewrite packages/brand-core/dist, which is git-ignored; say so if it did).
```

Orchestrator: any red gate here is pre-existing. Note it so later steps are not blamed for it. Do not start Phase 1 while `check:parity` or `typecheck` is red without the owner's say.

---

## Phase 1: an honest roster

New roster rules (owner approves before 1.2):

- **Rule A.** A piece with `"not yet"` on one kit's side must carry `pending: "svelte" | "astro"` (a port still owed) or `decision: "<reason>"` (deliberately one kit, e.g. Sonner). No silent `"not yet"`.
- **Rule B.** A piece in neither registry (`svelteItem` and `astroItem` both `"not yet"`) whose `svelteFile` is a `.stories.svelte` file must have `pattern: true` (a story-only pattern with no component). If a component with the same base name exists next to the story, the roster must point at the component instead. Pieces with a registry item keep story `svelteFile`s (the 57 stock `ui/` pieces do this on purpose).
- **Rule C.** `check:parity` prints counts: shared, Svelte-only pending, Svelte-only decided, Astro-only pending, patterns.

### Step 1.1 (read-only): classify every gap

```text
Step id: 1.1. Read-only: do not edit any repo file.
Read scripts/pieces.json and scripts/pieces.schema.json.
Select every piece where svelteItem or astroItem is "not yet" (expect 87: 33 Svelte-only, 11 Astro-only, 43 in neither registry).
For each, decide one category with evidence:
  "pending-astro"   : real Svelte component, Astro twin owed (no Astro file under packages/brand-astro/src).
  "pending-svelte"  : already has pending: "svelte".
  "decided"         : a $comment line or doc says it stays one-kit on purpose (quote the line, e.g. Sonner at pieces.json $comment).
  (pattern and component-hidden apply ONLY to pieces whose svelteItem AND astroItem are both "not yet"; 57 stock ui/ pieces have a story svelteFile AND a registry item — that is normal, never flag them)
  "pattern"         : svelteFile is a .stories.svelte and NO component file with the same base name exists anywhere under packages/brand-svelte/src/lib (search with fd/rg by base name).
  "component-hidden": svelteFile is a .stories.svelte but a component with the same base name DOES exist (e.g. components/material-card.svelte). Give the component's path relative to packages/brand-svelte/src/lib.
  "unclear"          : anything else; say why.
Also flag, for every "component-hidden" piece, whether an Astro twin file exists.
Write the result as JSON to /private/tmp/claude-501/s/008733863185/scratchpad/1.1/gaps.json :
  [{ "name", "category", "svelteFile", "componentFile"?, "astroFile"?, "evidence" }]
Acceptance:
- gaps.json has one entry per selected piece; the count matches the selection.
- Report a count per category and list every "unclear" and "component-hidden" piece by name.
```

Orchestrator: review `gaps.json`. Every `unclear` gets an owner decision. Every `decided` reason gets owner confirmation (one list, one question). Save the approved file as the input for 1.2.

### Owner decisions (2026-12-04, from 1.1 rerun with name-based lookup)

1.1 found: 29 pending-astro (all stock `ui/`, no Starwind twin vendored), 24 component-hidden, 19 pattern, 2 unclear (UiMarker, UiCommand), Sonner decided, CryptoDonate pending astro, 11 pending svelte. Owner chose:

- 29 stock `ui/` + UiMarker + UiCommand + Sonner: `decision` (Svelte only on purpose).
- Component-hidden: NavBar becomes shared (`nav-bar` item in both kits). 12 product pieces get `pending: "astro"`. 6 tweakers, 4 docs pages and SystemOverview get `decision`. All 24 point `svelteFile` at the component and get `svelteItem` = kebab(name), which moves them from folder catch-all items to named items. So 1.4 folds into 1.2.
- Machine-readable: `scratchpad/1.1/approved.json` (75 entries `{ name, set }`).
- `check-parity.ts` treats the Astro side as present unless `pending: "astro"`, so a decided piece whose `svelteFile` is a `.svelte` component fails "missing from the Astro kit" until 1.3 lands. 1.2 leaves `check:parity` red; 1.3 must skip the Astro side when `decision` is set.

**Status: Phase 1 done 2026-12-04** — `2bb1b0f` (roster, schema, check-parity rules A/A2/B/B2, registry split, Breaking changeset for the dropped `components`/`tweakers`/`showcase-blocks` Svelte items) and `2680acc` (launch.json: gallery 4321, astro-app 4322, npm `dev` entry removed). Steps 1.2–1.5 below are kept as the record of the prompts.

### Step 1.2: schema and roster edits

```text
Step id: 1.2. Edit ONLY: scripts/pieces.schema.json, scripts/pieces.json.
Input (approved, do not re-decide): /private/tmp/claude-501/s/008733863185/scratchpad/1.1/gaps.json
1. In scripts/pieces.schema.json, inside $defs.piece.properties, add:
   "decision": { "description": "Why this piece stays in one kit on purpose.", "type": "string", "minLength": 1 }
   "pattern":  { "description": "A story-only pattern: svelteFile is a .stories.svelte file and there is no component.", "const": true }
   Keep additionalProperties false working (the new keys must be in properties).
2. In scripts/pieces.json, per gaps.json category:
   pending-astro    -> add "pending": "astro"
   decided          -> add "decision": "<the approved reason>"
   pattern          -> add "pattern": true
   component-hidden -> set "svelteFile" to componentFile; leave every other field as is
   pending-svelte   -> no change
   Keep key order as existing entries use it; add new keys right after "group".
3. Do not change any other entry. Do not reformat the file (keep its indentation and line style).
Acceptance (run these yourself):
- bun -e 'const p=(await Bun.file("scripts/pieces.json").json()).pieces; console.log(p.length)'  -> 312
- git diff --stat shows only the two files.
- bunx ajv-cli is NOT installed; instead validate with: bun -e that loads both files and checks every piece only uses keys listed in the schema's piece.properties. Print any offender.
- bun run check:parity  (it may still pass; it does not know the new rules yet. Record the result.)
```

### Step 1.3: teach `check:parity` the rules

```text
Step id: 1.3. Edit ONLY: scripts/check-parity.ts.
Add to the Piece type: decision?: string; pattern?: true.
Add these checks inside the main roster loop (for (const piece of roster), around line 106), right after seen.add(piece.name) and BEFORE the line `if (piece.svelteFile === NOT_YET && piece.pending !== "svelte") continue;`:
- Rule A: if (svelteItem === "not yet") !== (astroItem === "not yet") and the piece has neither pending nor decision -> problems.push(`${name}: in one kit only; add "pending" (port owed) or "decision" (on purpose)`).
- Rule B: if svelteItem === "not yet" AND astroItem === "not yet" AND svelteFile ends with ".stories.svelte" AND pattern !== true -> problems.push(`${name}: svelteFile is a story; point it at the component or mark "pattern": true`). Pieces with a registry item are never checked by Rule B.
- Rule B2: if pattern === true and a file named <base>.svelte exists in the same folder as svelteFile -> problems.push(`${name}: marked pattern but ${base}.svelte exists`).
Replace the final summary lines so success prints one line with: total, shared (both items set), pending astro, pending svelte, decided, patterns.
Do not change any other check. Keep the file's style (no comments added).
Acceptance:
- bun run check:parity exits 0 and prints the new summary.
- Negative test 1: copy scripts/pieces.json to the scratchpad, remove "pending" from one pending-astro piece in the ORIGINAL file, run check:parity, confirm it fails with the Rule A message, then restore the original from your copy and confirm `git diff scripts/pieces.json` is empty.
- Negative test 2: same procedure, deleting "pattern": true from one pattern piece -> Rule B message, then restore.
```

### Step 1.4: regenerate registries for unhidden components

Only if 1.1 found `component-hidden` pieces (expected: at least MaterialCard, MaterialStage).

```text
Step id: 1.4. Edit ONLY: scripts/pieces.json (svelteItem fields of the pieces listed below), packages/brand-svelte/registry.json (generated), one new file .changeset/<kebab-name>.md.
Pieces: <orchestrator pastes the component-hidden names from gaps.json>.
1. For each listed piece set "svelteItem" to the kebab-case of its component file base name (material-card.svelte -> "material-card"). Leave astroItem as is. The piece is now in one kit only, so Rule A needs it: add "pending": "astro" if gaps.json says no Astro twin exists (MaterialCard and MaterialStage have none).
2. Run: bun run registry:generate
3. Confirm packages/brand-svelte/registry.json now has an item with each name. If registry:generate changed packages/brand-astro/registry.json too, report the diff summary and stop.
4. Write .changeset/<kebab-name>.md:
   ---
   "@hmziq/brand-svelte": patch
   ---

   Feature: <names joined> ship in the Svelte registry.
Acceptance:
- bun run check:parity exits 0.
- bun run check:changesets exits 0.
- git diff --stat lists only the files named above.
```

**Commit point 1:** "feat: roster names every one-kit piece and story-only pattern" (files: `scripts/pieces.schema.json`, `scripts/pieces.json`, `scripts/check-parity.ts`, and if 1.4 ran `packages/brand-svelte/registry.json`, the changeset).

### Step 1.5: one gallery port

```text
Step id: 1.5. Edit ONLY: .claude/launch.json.
The repo's docs (AGENTS.md), scripts/compare.ts and boilerplates/astro-app/README.md all say the astro-app /kit gallery runs on 4321 and the astro-app pages on 4322. .claude/launch.json runs the gallery on 4331.
1. In .claude/launch.json change the astro-gallery configuration to port 4321 (both the runtimeArgs "--port" value and "port").
2. Add a configuration "astro-app" that runs the same boilerplate on 4322: runtimeExecutable "bun", runtimeArgs ["--cwd","boilerplates/astro-app","astro","dev","--port","4322"], port 4322.
3. The file must stay valid JSON.
4. Do NOT touch the "dev" configuration (it runs `npm run dev` on 3000); report what it points at (check whether a root package.json "dev" script exists) under Open questions for the owner.
Acceptance:
- bun -e 'JSON.parse(await Bun.file(".claude/launch.json").text()); console.log("ok")'
- rg -n "4331" .claude/launch.json returns nothing.
```

---

## Phase 2: shared props contracts

**Status: Phase 2 done 2026-12-04** — `95b601b`, `012cf25`, `83d8091`, `aa60e70`, `c04784e`, `5ec8021`: 224 props contracts in `@hmziq/brand-core/props` (grouped by layer in `src/props/{components,site,content,sections,app}.ts`), shared data shapes in core (`0fa2cc3`), and Step 2.6: `check:parity` fails on any non-stock piece in both kits without `props`.

Contract rules (owner approves before 2.1):

- A piece's shared props type lives in core, in `packages/brand-core/src/props.ts`, exported as `@hmziq/brand-core/props`. It holds data props only.
- Allowed per-kit extras, never in the shared type: `class`, HTML attributes (`Root<...>` in Astro, `...rest` in Svelte), children/snippets/slots, Svelte callbacks named `on*`, `bind:`-able state.
- Any other prop that one kit has and the other lacks is drift: either add it to both or remove it.
- Where twins disagree, the canonical API is the newer, site-aware one, which is usually Astro's (the integration added site defaults). Deprecated aliases stay in the shared type, marked `@deprecated` in a doc comment, which is the allowed public-contract doc.
- Svelte pieces read site defaults through the Svelte kit's site module (`packages/brand-svelte/src/lib/site.ts`), the same way Astro reads `#brand/site.ts`.
- New roster field `props: "<TypeName>"`. `check:parity` fails when a piece names a contract and either twin file does not mention that type name.

### Step 2.1: the core module

```text
Step id: 2.1. Edit ONLY: packages/brand-core/src/props.ts (new), packages/brand-core/package.json (exports), one new .changeset file.
1. Create packages/brand-core/src/props.ts. Start it with one type, copied from the Astro Byline contract in packages/brand-astro/src/blocks/content/byline.astro (the object inside Root<"div", {...}>):
   import type { Author } from "./vocabulary"  (no extension: the most common sibling style in core src, e.g. site.ts:12 imports "./strings")
   export type BylineProps = { author?: Author; label?: string; socials?: boolean; /** @deprecated Use `author`. */ name?: string; /** @deprecated Use `author.symbol`. */ symbol?: string; /** @deprecated Use `author.socials`. */ links?: readonly { label: string; href: string }[] }
   Keep the existing doc comments for author, label and socials from the Astro file.
2. In packages/brand-core/package.json add an export "./props" shaped exactly like "./recipes" (types + default to ./dist/props.d.ts and ./dist/props.js), right after "./recipes" (the map is grouped, not alphabetical). tsup.config.ts derives entries from exports, so no tsup edit is needed.
3. Run bun run --filter @hmziq/brand-core build and confirm dist/props.d.ts exists.
4. Run bun run check:exports (it snapshots packages/brand-astro/exports.snapshot.txt and fails only on removed paths). If it reports a difference, do NOT pass --update; paste its output in the report and stop.
5. Changeset .changeset/core-props-contracts.md:
   ---
   "@hmziq/brand-core": patch
   ---

   Feature: `@hmziq/brand-core/props` holds the props both kits share, starting with `BylineProps`.
Acceptance: build exit 0; check:changesets exit 0; bun run typecheck exit 0.
```

### Step 2.2: Byline pilot, both kits

```text
Step id: 2.2. Edit ONLY: packages/brand-astro/src/blocks/content/byline.astro, packages/brand-svelte/src/lib/blocks/content/byline.svelte, packages/brand-svelte/src/lib/blocks/content/byline.stories.svelte (only if its args break), scripts/pieces.json (Byline entry only), one new .changeset file.
1. Astro: replace the inline object in `type Props = Root<"div", {...}>` with `Root<"div", BylineProps>`, importing `type BylineProps` from "@hmziq/brand-core/props". Behaviour must not change.
2. Svelte: make the component take BylineProps & { class?: string } via $props(), with the same behaviour as the Astro file:
   - author = author prop ?? legacy author built from name/symbol/links ?? the site author.
   - Site author: `import { brandSite, brandStrings } from "$brand/site.js";` then `brandSite().author` (same pattern as blocks/site/contact-direct.svelte:19 `brandSite().author?.symbol`). byline.svelte already imports brandStrings from "$brand/site.js".
   - label default = brandStrings().post.writtenBy (already the case; same as Astro's site.strings.post.writtenBy).
   - The X icon ternary currently reads `l.label === "X" ? "size-4" : "size-4"`: collapse it to the plain class.
   - Classes stay on the 4px grid and type scale: no half steps (size-3.5), no text-[..px/rem]; `bun run check:scale` must pass.
   - socials (boolean, default true) shows the author's socials; copy the Astro file's platform/label logic using the same @hmziq/brand-core/social helpers the Astro file imports.
   - Keep data-slot="byline" and the existing markup classes.
3. Every existing call site must still compile: rg -n "<Byline" packages boilerplates apps explorations and check each one's props; fix none of them, just list any that now break.
4. In scripts/pieces.json add "props": "BylineProps" to the Byline entry (after "group").
5. Changeset .changeset/byline-shared-props.md with both kits at patch:
   Feature: Svelte `Byline` takes `author` and `socials` and falls back to the site author, like the Astro one. `name`, `symbol` and `links` still work and are deprecated.
Acceptance:
- bun run check:kit exit 0, bun run typecheck exit 0, bun run check:labels exit 0, bun run check:scale exit 0, bun run check:changesets exit 0.
- The list of call sites from 3, each marked OK or BREAKS.
```

Orchestrator: render check. Start Storybook (`preview_start` name `storybook`) and the gallery (`astro-gallery`), screenshot Byline in both, light and dark. Then do Step 2.3 before the commit.

### Step 2.3: the `props` rule in `check:parity`

```text
Step id: 2.3. Edit ONLY: scripts/check-parity.ts, scripts/pieces.schema.json.
1. Schema: add to $defs.piece.properties "props": { "description": "The shared props type in @hmziq/brand-core/props both twins use.", "type": "string", "pattern": "^[A-Z][A-Za-z0-9]*Props$" }.
2. check-parity.ts: add props?: string to the Piece type. For each piece with props set:
   - Resolve the Svelte component file (svelteFile under packages/brand-svelte/src/lib) and the Astro file (astroFile, else svelteFile with .svelte -> .astro, under packages/brand-astro/src).
   - Fail if either file does not contain the identifier as a whole word (regex \bName\b) AND an import from "@hmziq/brand-core/props".
   - Fail if packages/brand-core/src/props.ts does not export that type name (regex export type Name\b).
   Messages: `${name}: ${kit} twin does not use ${props} from @hmziq/brand-core/props`.
3. Add the number of pieces with a props contract to the success summary line.
Acceptance:
- bun run check:parity exit 0 with Byline counted.
- Negative test: in a scratch copy approach (copy byline.svelte to the scratchpad, remove the BylineProps import from the original, run check:parity, expect the new message, restore from the copy, confirm git diff for that file shows only the Step 2.2 changes).
```

**Commit point 2:** "feat: shared props contracts, Byline first" (core `props.ts`, `package.json`, both Byline files, `pieces.json`, schema, `check-parity.ts`, changesets).

### Step 2.4: material pieces

Same template as 2.2, one agent per piece, run one after another (they share `props.ts` and `pieces.json`): MaterialWash, MaterialText, MaterialGrid, ShaderMaterial. MaterialCard and MaterialStage have no Astro twin yet (they get `pending: "astro"` in Phase 1); their contract waits for the port.

Template (fill `<Piece>`, `<svelte path>`, `<astro path>`, `<TypeName>`):

```text
Step id: 2.4-<piece>. Edit ONLY: packages/brand-core/src/props.ts (append one type), <svelte path>, <astro path>, scripts/pieces.json (<Piece> entry only), one new .changeset file.
1. Extract both prop sets. Svelte: the $props() destructure and its type. Astro: interface/type Props and the Astro.props destructure. Write both lists, with defaults, into your report BEFORE editing.
2. Apply the contract rules:
   - Shared type <TypeName> = props both twins have + data props only one has (they are drift: the shared type gets them, and the twin that lacked them gains them with the other twin's behaviour).
   - NOT in the shared type: class, HTML attributes, children/snippets/slots, Svelte on* callbacks, bindable state. List these per kit as "allowed extras".
   - Default mismatch on a shared prop: STOP before editing and list it under Open questions with both defaults and file:line. Do not pick one.
3. Append `export type <TypeName> = {...}` to packages/brand-core/src/props.ts with the doc comments the twins already have on those props.
4. Both twins import type <TypeName> from "@hmziq/brand-core/props" and use it (Astro: Root<"tag", <TypeName>> if the file uses Root; Svelte: <TypeName> & { allowed extras }).
5. pieces.json: add "props": "<TypeName>" to the entry.
6. Changeset: patch for every package touched; "Feature:" if a twin gained a prop, "Fix:" if only types moved.
Acceptance: bun run --filter @hmziq/brand-core build; bun run check:kit; bun run typecheck; bun run check:scale; bun run check:parity; bun run check:changesets; all exit 0.
```

**Commit point 3:** one commit per piece or one for all four, as the owner prefers.

### Step 2.5: roll out by batch

Order comes from the props probe (`/private/tmp/claude-501/s/008733863185/scratchpad/parity/props-diff.json`). Rerun it first, since the scratchpad can be wiped:

```text
Step id: 2.5-probe. Read-only. Run: bun /private/tmp/claude-501/s/008733863185/scratchpad/parity/props-diff.ts
If the script is gone, report that and stop.
From props-diff.json list every non-stock piece that has both twins and no "props" field in scripts/pieces.json yet, sorted: identical prop names first (cheap wins), then by number of mismatches ascending. Output batches of 8 names, grouped by roster group (brand, site, content, app).
```

Then run the 2.4 template per piece, one writer at a time, with a commit point after each batch of 8. Cheap wins first: the 132 twins whose names already match only need the type moved. Hard ones last: CalmFooter, SiteFooter, NavBar, PostArticle, SiteHead, PostHeader, PictureCard, ConsentBanner. Those carry the probe's largest mismatches and each will raise open questions for the owner.

When every shared non-stock piece has `props`, make it required:

```text
Step id: 2.6. Edit ONLY: scripts/check-parity.ts.
Fail any piece where both svelteItem and astroItem are set, the svelteFile is not under ui/ and astroFile is not under starwind/, and props is missing: `${name}: shared piece without a props contract`.
Acceptance: bun run check:parity exit 0.
```

Stock ui/starwind pieces are out of scope for props contracts: they come from two different libraries and their APIs follow those libraries. The Button default (`"default"` vs `"primary"`) stays an owner decision, logged in Open questions, not an agent edit.

---

## Phase 3: markup contract

**Status: Phase 3 done 2026-12-04** — `9786c80` (`check:markup`), `3e52f41` (every props piece has a fixture in `scripts/markup-fixtures.json`; the gate runs in `bun run check`), `356fcfb` (the last 33 one-kit pieces ported, 0 pending). Stock ui, `UiMarker`/`UiCommand` and Sonner stay Svelte-only by owner decision.

Two spikes first. Each is timeboxed: if it does not work in one agent round plus one follow-up, report and stop.

### Step 3.1 (spike, scratchpad only): render a Svelte twin

```text
Step id: 3.1. Do not edit any repo file. Work only in /private/tmp/claude-501/s/008733863185/scratchpad/3.1/.
Goal: a bun script that renders packages/brand-svelte/src/lib/blocks/content/byline.svelte to an HTML string.
- Use svelte/server render (svelte 5.57.1 is installed at packages/brand-svelte/node_modules/svelte).
- bun cannot import .svelte directly: register a Bun.plugin({ setup(build){ build.onLoad({ filter: /\.svelte$/ }, ...) } }) that compiles with compile(source, { generate: "server", filename }) from svelte/compiler and returns { contents: js.code, loader: "js" }.
- The component imports $brand/... and @hmziq/brand-core/...: resolve $brand to packages/brand-svelte/src/lib with build.onResolve. Core resolves through node_modules (run bun run ensure-built first).
- Props fixture: { author: { name: "Ada", symbol: "a" }, label: "Written by" }.
Acceptance: the script prints HTML that contains data-slot="byline" and "Ada". Report the exact script path, the output, and every resolution problem you hit.
```

### Step 3.2 (spike, scratchpad only): render an Astro twin

```text
Step id: 3.2. Do not edit any repo file. Work only in /private/tmp/claude-501/s/008733863185/scratchpad/3.2/.
Goal: render packages/brand-astro/src/blocks/content/byline.astro to an HTML string from a script.
Try in this order, stop at the first that works:
 A) vitest ^5.0.3 is a direct devDependency of packages/brand-core (not of root or brand-astro); run it as `bunx vitest@5.0.3` with a scratch vitest.config.ts that uses getViteConfig from "astro/config" (root: boilerplates/astro-app) and a test that calls (await experimental_AstroContainer.create()).renderToString(Byline, { props }).
 B) Same with a plain bun script that imports from astro/container, if A fails on config.
Astro 7.3.5 is installed (packages/brand-astro/node_modules/astro). The component imports #brand/... and reads `site` from #brand/site.ts, which the brand() integration provides as a virtual module: if that blocks rendering, report exactly which import fails.
Props fixture: { author: { name: "Ada", symbol: "a" }, label: "Written by" }.
Acceptance: HTML containing data-slot="byline" and "Ada", or a precise blocker (error text + which import).
```

Orchestrator: if both spikes work, go to 3.3. If Astro is blocked on the site virtual module, the fallback is to render from the running astro-app gallery (`/kit/<page>#piece-<anchor>`) and from Storybook's iframe with Playwright, and extract the same contract from the live DOM. That needs the servers, so it moves next to Phase 4.

### Step 3.3: `check:markup`

```text
Step id: 3.3. Edit ONLY: scripts/check-markup.ts (new), scripts/markup-fixtures.json (new), package.json (one script line).
Use the working renderers from /private/tmp/claude-501/s/008733863185/scratchpad/3.1 and 3.2 (copy their logic in; do not import from the scratchpad).
1. scripts/markup-fixtures.json: { "<PieceName>": { "props": {...} } } — start with Byline and the four material pieces from Phase 2; props must satisfy the piece's shared type.
2. scripts/check-markup.ts: for each fixture, render both twins, parse the HTML with parse5 (the orchestrator adds it as a root devDependency with `bun add -d parse5` before this step, after owner OK; it is only a transitive dependency today), then compare:
   - sets of data-slot, data-part, data-variant values
   - element roles (explicit role= and implicit for a, button, nav, header, footer, h1-h6, ul, ol, li)
   - heading levels in order
   - visible text, whitespace-collapsed
   Ignore: class attribute order, ids, Astro/Svelte hydration markers and comments (list the exact attributes you strip).
   Print a diff per piece; exit 1 on any difference.
3. package.json scripts: add "check:markup": "bun scripts/check-markup.ts". Do NOT add it to "check" yet.
Acceptance: bun run check:markup runs; report pass/fail per fixture with the diff for failures. Do not fix component code in this step.
```

Then follow-up steps, one per failing piece, using the 2.4 template's edit discipline: fix the twin that is wrong, where the canonical side is the one the owner names. Once every fixture passes, a small step adds `check:markup` to `check` and grows fixtures alongside each Phase 2 batch.

---

## Phase 4: visual parity (manual or nightly)

**Status: Phase 4 done 2026-12-05** — `bun run check:visual` screenshots `/kit/visual/<piece>` in both starters (svelte-app 5173, astro-app 4322; each renders the piece from its `scripts/markup-fixtures.json` fixture with the astro-app site set) at 360 and 1280 px, light and dark, with reduced motion, four pieces at a time. All 222 visual fixtures pass (ratio ≤ 0.02); `SiteHead`, `ThemeInit` and `BrandDevCheck` render nothing to see (`visual: false`). The step 4.1 prompt below is the record; the shipped tool diffs the two starters instead of Storybook against the gallery.

Only after Phase 3, because markup parity removes most visual drift and is cheap. Gate shape: Svelte Storybook is the baseline, the Astro gallery is checked against it.

```text
Step id: 4.1. Edit ONLY: scripts/check-visual.ts (new), package.json (one script line).
Base it on scripts/compare.ts (read it first; reuse its piece-to-URL mapping, themes ["dark","light"] and widths [360,1280]).
For each piece with both a Svelte story and an Astro gallery anchor:
 - screenshot the Storybook iframe (localhost:6007) and the gallery anchor element (localhost:4321/kit/<page>#piece-<anchor>) with Playwright, same viewport and theme;
 - crop both to the piece's bounding box;
 - compare with pixelmatch + pngjs (the orchestrator adds both as root devDependencies with `bun add -d pixelmatch pngjs` before this step, after owner OK; neither is a direct dependency today), threshold 0.2, and fail when the differing-pixel ratio is above 0.02;
 - write diff PNGs to compare/visual/ (compare/ is already in .gitignore).
If a server is unreachable, exit 2 with a clear message (not 0).
package.json: "check:visual": "bun scripts/check-visual.ts". Not part of "check".
Acceptance: with storybook and astro-gallery running (orchestrator starts them with preview_start), run it for Byline only (accept a piece-name argument like compare.ts does) and report the ratio per theme/width.
```

---

## Phase 5: clean-up from the audit

**Status: Phase 5 done 2026-12-05** — 5.1 `7d8c8a0`; 5.2 `cd47fff`; 5.3 `797b628` (`@hmziq/brand-core/shaders/mount`); 5.4 `livePageCompositions`, `livePageTitles`, `livePageCarouselTiles` in `@hmziq/brand-core/live-pages`; 5.5 the README layout picture and command table. Also: `scripts/` is type-checked (`tsc -p scripts` in `typecheck`).

Each is one small agent step with its own commit point. Each can run after Phase 1 and in parallel with Phase 2, but only if it touches none of Phase 2's files.

1. **Doc drift.** BRAND.md section 2 says `components.json` aliases `$lib/brand/...`, but the generated registry sets `aliases.lib = "$brand"`. `docs/integration.md` copy mode says core comes from npm, which is not published. Fix the words to match the code, quoting the generator line.
2. **AGENTS.md mandatory skill path.** `/Users/hmziq/.agents/skills/caveman/SKILL.md` does not exist. The owner decides: fix the path or drop the line.
3. **Shader lifecycle into core.** `packages/brand-astro/src/components/shader-material.astro:353` wires `astro:page-load` by hand, against the `onPage` rule. Its observer, pause and poster logic (about 238 script lines) duplicates the Svelte file. Move the lifecycle into `@hmziq/brand-core/shaders` as one function both kits call. Astro calls it through `onPage`/`mountEach`; Svelte calls it from `$effect`. This is a larger change: plan it as its own phase when Phase 2 reaches ShaderMaterial.
4. **LivePages data into core.** The `compositions`, `titles` and `carouselTiles` literals (about 25 lines) are identical in both kits. Move them to `@hmziq/brand-core/live-pages`.
5. **Diagram.** Replace any architecture picture in docs with the corrected one: theme.css inside core, the tsup build, the roster, one astro-app, and `compare` marked as not a gate.

## What done looks like

- `bun run check:parity` fails on any silent gap, any hidden component and any shared piece without a props contract.
- `bun run check:markup` is in `bun run check` and covers every shared non-stock piece.
- `bun run check:visual` passes for every shared piece at both widths and themes, run before each release.
- The roster summary line reads like: `312 pieces: 2xx shared (all with props), N pending astro, N pending svelte, N decided, N patterns`.
