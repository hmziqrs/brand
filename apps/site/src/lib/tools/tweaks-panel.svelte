<script lang="ts">
  import "#src/lib/tools/tools-site.ts";
  import Rings from "$brand/components/rings.svelte";
  import CodeBlock from "$brand/components/code-block.svelte";
  import TabStrip from "$brand/components/tab-strip.svelte";
  import TweaksPanel from "$brand/components/tweaks-panel.svelte";
  import Workbench from "#tweakers/workbench.svelte";
  import { cn } from "$brand/brand-utils.js";
  import { loadTweaks, type TweaksConfig, type TweaksState } from "@hmziqrs/brand-core/tweaks";
  import { untrack } from "svelte";

  let { config, rows }: { config: TweaksConfig; rows: readonly { title: string; line: string }[] } = $props();

  let tab = $state("panel");
  let state = $state<TweaksState>(untrack(() => loadTweaks(config)));
  const sizes: Record<string, string> = { small: "text-sm", normal: "text-base", large: "text-lg" };
  const compact = $derived(state.density === "compact");
  const code = $derived(`import TweaksPanel from "@hmziqrs/brand-svelte/components/tweaks-panel.svelte";\n\nconst config = ${JSON.stringify(config, null, 2)};\n\n<TweaksPanel {config} />`);
</script>

{#snippet stage()}
  <div class="relative grid min-h-full place-items-center overflow-hidden p-6 sm:p-12">
    <Rings seed="hmziq" class="absolute inset-y-0 end-0 h-full w-auto max-w-none" style={{ opacity: "calc(var(--demo-rings, 50) * 1%)" }} />
    <ul class={cn("relative w-full max-w-md divide-y rounded-card border bg-background", sizes[String(state.text)])}>
      {#each rows as row (row.title)}
        <li class={cn("flex flex-col gap-1 px-6 transition-colors", compact ? "py-3" : "py-6")}>
          <span class="font-medium">{row.title}</span>
          {#if state.lines === true}<span class="text-muted-foreground">{row.line}</span>{/if}
        </li>
      {/each}
    </ul>
  </div>
{/snippet}

{#snippet foot()}
  <p>The panel saves each choice in the browser and sets it on the page as an attribute or a CSS variable.</p>
{/snippet}

{#snippet bar()}
  <TabStrip variant="segmented" driver="pressed" label="Panel" items={[{ value: "panel", label: "Panel" }, { value: "code", label: "Code" }]} value={tab} onvaluechange={(value) => (tab = value)} />
{/snippet}

{#snippet panel()}
  <div class="min-w-0 p-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">
    <div hidden={tab !== "panel"}><TweaksPanel {config} onchange={(next) => (state = next)} class="max-w-none" /></div>
    {#if tab === "code"}<CodeBlock {code} lang="typescript" />{/if}
  </div>
{/snippet}

<Workbench {stage} {foot} {bar} {panel} {tab} />
