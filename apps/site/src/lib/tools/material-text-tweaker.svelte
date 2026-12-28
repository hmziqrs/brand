<script lang="ts">
  import "#src/lib/brand-site.ts";
  import { onMount } from "svelte";
  import Pause from "@lucide/svelte/icons/pause";
  import Play from "@lucide/svelte/icons/play";
  import Shuffle from "@lucide/svelte/icons/shuffle";
  import { materialTextDefaults, materialTextMaterials, materialTextRanges, normalizeMaterialText, type MaterialTextLook, type MaterialTextNumber } from "#src/lib/material-text/material-text.ts";
  import { logoColors } from "@hmziqrs/brand-core/logo";
  import { shaderPosters } from "@hmziqrs/brand-core/shaders/posters";
  import MaterialText from "#src/lib/material-text/material-text.svelte";
  import TabStrip from "@hmziqrs/brand-svelte/components/tab-strip.svelte";
  import { Button } from "@hmziqrs/brand-svelte/ui/button";
  import { Input } from "@hmziqrs/brand-svelte/ui/input";
  import { Textarea } from "@hmziqrs/brand-svelte/ui/textarea";
  import Tweaker, { Choice, ColorSetting, Group, Looks, Setting, Toggle, row } from "#tweakers/tweaker-parts.svelte";
  import { onSaved, save } from "#tweakers/saved.js";
  const STORE = "brand-material-text-tweaks";
  const fallbackId = $props.id();
  let { id = fallbackId }: { id?: string } = $props();
  let look = $state<MaterialTextLook>({ ...materialTextDefaults });
  let initialized = $state(false);
  let paused = $state(false);
  let reduced = $state(false);
  let backdrop = $state("page");
  let search = $state("");
  let message = $state("");
  let rendererMessage = $state("Starting the material preview.");
  let frameTime = $state(0);
  const filtered = $derived(materialTextMaterials.filter(item => item.label.toLowerCase().includes(search.toLowerCase())));
  const material = $derived(materialTextMaterials.find((item) => item.value === look.material));
  const items = $derived(filtered.map((item) => ({ name: item.label, active: look.material === item.value, pick: () => update({ material: item.value }) })));
  const posterOf = (name: string) => shaderPosters[materialTextMaterials.find((item) => item.label === name)?.value ?? materialTextDefaults.material];
  const sides: Partial<Record<MaterialTextLook["align"], string>> = { left: "start", right: "end" };
  const settings = $derived({ materialText: look });
  onMount(() => {
    try {
      const stored = localStorage.getItem(STORE);
      if (stored) {
        const saved = JSON.parse(stored);
        look = normalizeMaterialText(saved);
        if (!saved.version && look.tint === "foreground" && look.tintAmount === .28) look.tintAmount = 0;
        if (["page", "muted", "brand", "orange"].includes(saved.backdrop)) backdrop = saved.backdrop === "orange" ? "brand" : saved.backdrop;
      }
    } catch { message = "Saved settings could not be restored."; }
    frameTime = look.time;
    initialized = true;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => reduced = media.matches;
    syncMotion(); media.addEventListener("change", syncMotion);
    return () => media.removeEventListener("change", syncMotion);
  });
  $effect(() => { if (initialized) save(STORE, { version: 3, materialText: look, backdrop }); });
  $effect(() => onSaved(STORE, (value) => {
    look = normalizeMaterialText(value);
    frameTime = look.time;
    const next = (value as { backdrop?: unknown }).backdrop;
    if (typeof next === "string" && ["page", "muted", "brand", "orange"].includes(next)) backdrop = next === "orange" ? "brand" : next;
  }));
  function update(patch: Partial<MaterialTextLook>) { look = normalizeMaterialText(patch, look); if (patch.time !== undefined) frameTime = look.time; }
  function reset() { look = { ...materialTextDefaults }; frameTime = look.time; paused = false; message = ""; }
  function startingLook(materialId: string, background: string) {
    look = { ...materialTextDefaults, material: materialId, text: materialId === "carbon-twill" ? "Carbon\nfiber." : materialId === "liquid-chrome" ? "Liquid\nchrome." : "Make it\nmaterial.", align: "center", size: 144, zoom: materialId === "carbon-twill" ? .5 : 1, speed: 1 };
    frameTime = look.time;
    backdrop = background;
    paused = false;
  }
  function load(pasted: unknown) {
    try { look = normalizeMaterialText(pasted, look); frameTime = look.time; paused = true; return undefined; }
    catch (error) { return error instanceof Error ? error.message : "Could not load those settings."; }
  }
  const percent = (value: number) => `${Math.round(value * 100)}%`;
  const decimal = (value: number) => String(Number(value.toFixed(3)));
  const slider = (key: MaterialTextNumber, label: string, format = decimal) => ({ label, value: look[key], ...materialTextRanges[key], format, onChange: (value: number) => update({ [key]: value }) });
</script>

{#snippet toolbar()}
  <TabStrip variant="segmented" driver="pressed" label="Background" items={[{ value: "page", label: "On the page" }, { value: "muted", label: "On grey" }, { value: "brand", label: "On the brand color" }]} value={backdrop} onvaluechange={(value) => backdrop = value} />
  <Button variant="ghost" size="icon" class="ms-auto" disabled={reduced || !look.animated} aria-label={paused ? "Play" : "Pause"} title={paused ? "Play" : "Pause"} onclick={() => paused = !paused}>
    {#if paused}<Play class="lucide" />{:else}<Pause class="lucide" />{/if}
  </Button>
{/snippet}

{#snippet stage()}
  <div data-material-text-stage class="grid min-h-full min-w-0 items-center p-6 sm:p-12">
    <MaterialText {look} {paused} time={frameTime} onstatus={(_status, detail) => rendererMessage = detail} ontime={(time) => frameTime = time} />
  </div>
{/snippet}

{#snippet foot()}
  <p role="status">{#if message}{message}{:else}<span class="font-medium text-foreground">{material?.label}</span>. {rendererMessage}{#if reduced} Motion is off because your device requests reduced motion.{/if}{/if}</p>
{/snippet}

{#snippet typography()}
  <div class={row}><label for={`${id}-text`} class="text-muted-foreground">Words</label><Textarea id={`${id}-text`} value={look.text} maxlength={512} rows={2} oninput={(event) => update({ text: event.currentTarget.value })} /></div>
  {@render Choice({ label: "Font", value: look.font, options: [{ value: "sans", label: "Onest" }, { value: "mono", label: "JetBrains Mono" }], onChange: (font) => update({ font: font as MaterialTextLook["font"] }) })}
  {@render Choice({ label: "Alignment", value: sides[look.align] ?? look.align, options: [{ value: "start", label: "Start" }, { value: "center", label: "Center" }, { value: "end", label: "End" }], onChange: (align) => update({ align: align as MaterialTextLook["align"] }) })}
  {@render Setting(slider("size", "Font size", (value) => `${value} px`))}
  {@render Setting(slider("weight", "Weight"))}
  {@render Setting(slider("tracking", "Letter spacing", (value) => `${decimal(value)} em`))}
  {@render Setting(slider("lineHeight", "Line height", (value) => `${decimal(value)}×`))}
{/snippet}

{#snippet surface()}
  {@render Setting(slider("amount", "Amount", percent))}
  {@render Setting(slider("zoom", "Zoom", (value) => `${decimal(value)}×`))}
  {@render Setting(slider("offsetX", "Across", (value) => `${value}%`))}
  {@render Setting(slider("offsetY", "Down", (value) => `${value}%`))}
  {@render ColorSetting({ label: "Tint", value: look.tint, options: logoColors, onChange: (tint) => update({ tint }) })}
  {@render Setting(slider("tintAmount", "Tint amount", percent))}
  {@render Setting(slider("stroke", "Letter outline", (value) => `${decimal(value)} px`))}
{/snippet}

{#snippet motion()}
  {@render Toggle({ label: "Animate the material", checked: look.animated, onChange: (animated) => update({ animated }) })}
  {@render Setting(slider("speed", "Speed", (value) => `${decimal(value)}×`))}
  {@render Setting({ ...slider("time", "Time", (value) => `${value.toFixed(1)} s`), value: Math.min(60, frameTime), onChange: (time) => { paused = true; update({ time }); } })}
  <div class={row}>
    <label for={`${id}-seed`} class="text-muted-foreground">Seed</label>
    <div class="flex gap-2">
      <Input id={`${id}-seed`} type="number" min={-1} max={9999} value={look.seed < 0 ? "" : look.seed} placeholder="From the look" oninput={(event) => update({ seed: event.currentTarget.value === "" ? -1 : event.currentTarget.valueAsNumber })} />
      <Button variant="outline" size="icon" aria-label="New seed" title="New seed" onclick={() => update({ seed: Math.floor(Math.random() * 10000) })}><Shuffle class="lucide" /></Button>
    </div>
  </div>
{/snippet}

{#snippet picture(name: string)}
  {const poster = $derived(posterOf(name))}
  <img src={poster.src} srcset={poster.srcset} sizes="200px" alt="" width="960" height="600" loading="lazy" decoding="async" class="absolute inset-0 size-full object-cover" />
{/snippet}

{#snippet looks()}
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap gap-2" role="group" aria-label="Ready-made examples">
      <Button variant="outline" size="sm" onclick={() => startingLook("copper-sweep", "page")}>Copper</Button>
      <Button variant="outline" size="sm" onclick={() => startingLook("carbon-twill", "brand")}>Carbon on brand</Button>
      <Button variant="outline" size="sm" onclick={() => startingLook("liquid-chrome", "page")}>Chrome</Button>
    </div>
    <Input aria-label="Search materials" placeholder="Search materials" bind:value={search} />
    {@render Looks({ items, picture })}
    {#if !items.length}<p class="text-sm text-muted-foreground">No materials match that search.</p>{/if}
  </div>
{/snippet}

{#snippet exports()}
  <p class="text-sm text-muted-foreground">The kit has no component for this text. Save the settings to load them here again.</p>
{/snippet}

<Tweaker
  name="material-text"
  {settings}
  onLoad={load}
  onReset={reset}
  open={["Text", "Material"]}
  stageClass={backdrop === "muted" ? "bg-muted" : backdrop === "brand" ? "bg-brand text-on-brand" : undefined}
  {toolbar}
  {stage}
  {foot}
  {looks}
  {exports}
>
  {@render Group({ title: "Text", note: "The font shrinks when the preview is narrow.", children: typography })}
  {@render Group({ title: "Material", children: surface })}
  {@render Group({ title: "Motion", children: motion })}
</Tweaker>
