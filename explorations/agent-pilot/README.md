# Agent pilot

Tests whether `@ui-sdk/svelte` with its agent bridge (`@ui-sdk/core/agent`) is worth putting under the kit. The pilot builds the same project settings screen twice and lets an agent drive each one. It isn't shipped.

| Screen | Built from |
| --- | --- |
| `kit-bits` | The kit's own `$brand/ui` parts, which run on Bits UI |
| `kit-ui-sdk` | `@ui-sdk/svelte` parts styled with the kit's classes and tokens |

The task, the shared data (`src/settings.ts`) and the harness are ported from the benchmark in vercel-labs/ui (`benchmarks/agent`, Apache-2.0).

## Results

The figures are medians of 3 runs, using Claude Code with Sonnet on 2026-11-30. Every run was correct (3/3).

| Screen | Tools | Tool calls | Text read | Time | Tokens | Cost |
| --- | --- | --- | --- | --- | --- | --- |
| Kit on Bits UI | Browser | 20 | 39.6k | 38 s | 281.7k | $0.127 |
| Kit on ui-sdk | Browser | 21 | 41.7k | 42 s | 334.5k | $0.152 |
| Kit on ui-sdk | Agent | 3 | 4.2k | 20 s | 26.2k | $0.034 |

On the kit's Bits UI screen, the bridge's `snapshot()` returns `[]`, so it can't help there.

The scripted shortest path (`harness/floor.ts`) takes 16 calls and reads 31.2k with Bits UI and browser tools, against 2 calls and 2.2k with ui-sdk and the agent bridge.

## Run

```bash
bun run --filter agent-pilot dev
```

Open `http://localhost:5410/?screen=kit-ui-sdk&agent`. The `agent` parameter puts the bridge on `window.__agent`.

To run the scripted shortest path, which needs no model:

```bash
bun harness/floor.ts
```

To run Claude Code (Sonnet) through each arm, which needs a signed-in `claude` CLI:

```bash
bun run --filter agent-pilot bench --runs 3 --headless
```

If Playwright's bundled browser is missing, set `CHROMIUM` to a Chromium binary.
