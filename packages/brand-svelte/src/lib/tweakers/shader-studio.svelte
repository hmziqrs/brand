<script lang="ts">
	import { onMount } from "svelte";
	import Bookmark from "@lucide/svelte/icons/bookmark";
	import Copy from "@lucide/svelte/icons/copy";
	import Download from "@lucide/svelte/icons/download";
	import Maximize from "@lucide/svelte/icons/maximize";
	import Pause from "@lucide/svelte/icons/pause";
	import Play from "@lucide/svelte/icons/play";
	import Shuffle from "@lucide/svelte/icons/shuffle";
	import { normalizeShaderRecipe, shaderAlgorithms, shaderLooks, shaderPalettes, shaderRecipeDocument, type ShaderRecipe } from "@hmziqrs/brand-core/shaders/catalog";
	import { shaderSource } from "@hmziqrs/brand-core/shaders/source";
	import { shaderPosters } from "@hmziqrs/brand-core/shaders/posters";
	import ShaderMaterial from "$brand/components/shader-material.svelte";
	import { brandkit_kit_shader_loaded } from "$paraglide/messages/brandkit_kit_shader_loaded.js";
	import { brandkit_kit_shader_settings_restore_failed } from "$paraglide/messages/brandkit_kit_shader_settings_restore_failed.js";
	import { brandkit_kit_shader_looks_restore_failed } from "$paraglide/messages/brandkit_kit_shader_looks_restore_failed.js";
	import { brandkit_kit_shader_storage_unavailable } from "$paraglide/messages/brandkit_kit_shader_storage_unavailable.js";
	import { brandkit_kit_shader_look_saved } from "$paraglide/messages/brandkit_kit_shader_look_saved.js";
	import { brandkit_kit_shader_recipe_copied } from "$paraglide/messages/brandkit_kit_shader_recipe_copied.js";
	import { brandkit_kit_shader_clipboard_unavailable } from "$paraglide/messages/brandkit_kit_shader_clipboard_unavailable.js";
	import { brandkit_kit_shader_recipe_invalid } from "$paraglide/messages/brandkit_kit_shader_recipe_invalid.js";
	import { brandkit_kit_shader_json_invalid } from "$paraglide/messages/brandkit_kit_shader_json_invalid.js";
	import { brandkit_kit_shader_file_unreadable } from "$paraglide/messages/brandkit_kit_shader_file_unreadable.js";
	import { brandkit_kit_shader_recipes_downloaded } from "$paraglide/messages/brandkit_kit_shader_recipes_downloaded.js";
	import { brandkit_kit_shader_png_exported } from "$paraglide/messages/brandkit_kit_shader_png_exported.js";
	import { brandkit_kit_shader_png_failed } from "$paraglide/messages/brandkit_kit_shader_png_failed.js";
	import { brandkit_kit_shader_fullscreen_unavailable } from "$paraglide/messages/brandkit_kit_shader_fullscreen_unavailable.js";
	import { brandkit_kit_shader_filter_label } from "$paraglide/messages/brandkit_kit_shader_filter_label.js";
	import { brandkit_kit_shader_filter_all } from "$paraglide/messages/brandkit_kit_shader_filter_all.js";
	import { brandkit_kit_shader_filter_new } from "$paraglide/messages/brandkit_kit_shader_filter_new.js";
	import { brandkit_kit_shader_filter_previous } from "$paraglide/messages/brandkit_kit_shader_filter_previous.js";
	import { brandkit_kit_shader_filter_mono } from "$paraglide/messages/brandkit_kit_shader_filter_mono.js";
	import { brandkit_kit_shader_filter_original } from "$paraglide/messages/brandkit_kit_shader_filter_original.js";
	import TabStrip from "$brand/components/tab-strip.svelte";
	import { Button } from "$brand/ui/button/index.js";
	import { Input } from "$brand/ui/input/index.js";
	import { Label } from "$brand/ui/label/index.js";
	import * as Select from "$brand/ui/select/index.js";
	import { Slider } from "$brand/ui/slider/index.js";
	import Tweaker, { Choice, ColorSetting, Group, Looks, Setting, Toggle, row } from "./tweaker-parts.svelte";

	type LayerKey = keyof ShaderRecipe["a"];
	type FinishKey = "relief" | "roughness" | "lightAngle" | "lightIntensity" | "grain" | "exposure" | "saturation" | "vignette";
	type Control<K extends string> = { key: K; label: string; min: number; max: number; step: number; format: (value: number) => string };

	const id = $props.id();
	const STORE = "brand-shader-tweaks";
	const SAVED = "brand-texture-looks";
	const percent = (value: number) => `${Math.round(value * 100)}%`;
	const factor = (value: number) => `${value.toFixed(2)}×`;
	const degrees = (value: number) => `${Math.round(value * 180 / Math.PI)}°`;
	const signed = (value: number) => `${value > 0 ? "+" : ""}${value.toFixed(2)}`;
	const layerControls: Control<LayerKey>[] = [
		{ key: "scale", label: "Scale", min: .25, max: 4, step: .01, format: factor },
		{ key: "warp", label: "Distortion", min: 0, max: 2, step: .01, format: percent },
		{ key: "detail", label: "Detail", min: 2, max: 6, step: 1, format: (v) => `${v} octaves` },
		{ key: "angle", label: "Direction", min: -Math.PI, max: Math.PI, step: .01, format: degrees },
		{ key: "density", label: "Density", min: .2, max: 3, step: .01, format: factor },
		{ key: "contrast", label: "Contrast", min: .5, max: 2.5, step: .01, format: factor },
		{ key: "balance", label: "Balance", min: -.4, max: .4, step: .01, format: signed },
		{ key: "grain", label: "Material grain", min: 0, max: 1, step: .01, format: percent },
		{ key: "speed", label: "Layer speed", min: 0, max: 2, step: .01, format: factor },
	];
	const finishControls: Control<FinishKey>[] = [
		{ key: "relief", label: "Relief", min: 0, max: 2.5, step: .01, format: (v) => v.toFixed(2) },
		{ key: "roughness", label: "Roughness", min: 0, max: 1, step: .01, format: percent },
		{ key: "lightAngle", label: "Light direction", min: -Math.PI, max: Math.PI, step: .01, format: degrees },
		{ key: "lightIntensity", label: "Lighting", min: 0, max: 1, step: .01, format: percent },
		{ key: "grain", label: "Finish grain", min: 0, max: 1, step: .01, format: percent },
		{ key: "exposure", label: "Exposure", min: -1, max: 1, step: .01, format: signed },
		{ key: "saturation", label: "Saturation", min: 0, max: 1.6, step: .01, format: percent },
		{ key: "vignette", label: "Edge shade", min: 0, max: 1, step: .01, format: percent },
	];
	const algorithms = shaderAlgorithms.map((algorithm, index) => ({ value: String(index), label: algorithm.name }));
	const blends = ["Normal", "Multiply", "Screen", "Overlay", "Soft light", "Difference"].map((label, index) => ({ value: String(index), label }));
	const outputs = ["Surface", "Height", "Normal", "Pigment"].map((label, index) => ({ value: String(index), label }));
	const paletteOptions = [{ value: "custom", label: "Custom" }, ...Object.keys(shaderPalettes).map((label) => ({ value: label, label }))];
	const qualities = [{ value: "0.5", label: "Fast" }, { value: "0.75", label: "Balanced" }, { value: "1", label: "Full" }];
	const speeds = [{ value: "0.25", label: "¼×" }, { value: "0.5", label: "½×" }, { value: "1", label: "1×" }, { value: "2", label: "2×" }];
	const filters = [
		{ value: "all", label: brandkit_kit_shader_filter_all() },
		{ value: "new", label: brandkit_kit_shader_filter_new() },
		{ value: "previous", label: brandkit_kit_shader_filter_previous() },
		{ value: "mono", label: brandkit_kit_shader_filter_mono() },
		{ value: "original", label: brandkit_kit_shader_filter_original() },
	];
	const clone = (value: ShaderRecipe) => normalizeShaderRecipe(value);
	let recipe = $state.raw<ShaderRecipe>(clone(shaderLooks[0]));
	let baseline = $state.raw<ShaderRecipe>(clone(shaderLooks[0]));
	let saved = $state.raw<ShaderRecipe[]>([]);
	let activeLayer = $state<"a" | "b">("a");
	let animated = $state(false);
	let reduced = $state(false);
	let time = $state(0);
	let output = $state<0 | 1 | 2 | 3>(0);
	let quality = $state(.75);
	let compare = $state(-1);
	let withText = $state(false);
	let previewHeadline = $state("Free Rust tools.");
	let previewDescription = $state("Useful software. Built by Acme.");
	let keepPalette = $state(false);
	let filter = $state("all");
	let search = $state("");
	let exportWidth = $state(2048);
	let exporting = $state(false);
	let exportPng = $state<((width: number) => Promise<Blob>) | undefined>();
	let status = $state<"loading" | "ready" | "fallback">("loading");
	let rendererMessage = $state("Starting WebGPU.");
	let message = $state("");
	let messageError = $state(false);
	let frame = $state<HTMLDivElement>();
	const paletteByKey = new Map(Object.entries(shaderPalettes).map(([name, colors]) => [colors.join(","), name]));
	const lookByName = new Map(shaderLooks.map((look) => [look.name, look]));
	const edited = $derived(recipe !== baseline && JSON.stringify(recipe) !== JSON.stringify(baseline));
	const paletteName = $derived(paletteByKey.get(recipe.palette.join(",")) ?? "custom");
	const filteredLooks = $derived(shaderLooks.filter((look, index) => {
		const collection = index < 12 ? "original" : index < 32 ? "previous" : "new";
		const mono = look.palette.every((color) => color.slice(1, 3) === color.slice(3, 5) && color.slice(3, 5) === color.slice(5, 7));
		return (filter === "all" || filter === collection || filter === "mono" && mono) && look.name.toLowerCase().includes(search.toLowerCase());
	}));
	const items = $derived(filteredLooks.map((look) => ({ name: look.name, active: look.id === recipe.id, pick: () => applyLook(look) })));
	const posterOf = (name: string) => shaderPosters[lookByName.get(name)?.id ?? shaderLooks[0].id];
	const locked = $derived(
		status === "ready" ? undefined : status === "loading" ? "Starting the live preview." : "These controls need the live preview, which isn't running. You can still browse the looks.",
	);
	const exportHeight = $derived(Math.round(exportWidth * 2 / 3));
	const documentRecipe = $derived(shaderRecipeDocument({ ...recipe, time }, exportWidth, exportHeight, output));
	const usage = $derived(`import ShaderMaterial from "$brand/components/shader-material.svelte";\nimport settings from "./${recipe.id}.json";\n\n<ShaderMaterial recipe={settings.recipe} animated={false} class="aspect-[3/2] w-full" />`);

	onMount(() => {
		const motion = matchMedia("(prefers-reduced-motion: reduce)");
		const motionChanged = () => { reduced = motion.matches; if (reduced) animated = false; };
		motionChanged();
		motion.addEventListener("change", motionChanged);
		try {
			const stored = localStorage.getItem(STORE);
			if (stored) {
				recipe = normalizeShaderRecipe(JSON.parse(stored));
				baseline = clone(shaderLooks.find((look) => look.id === recipe.id) ?? recipe);
				time = recipe.time;
			}
		} catch {
			notify(brandkit_kit_shader_settings_restore_failed(), true);
		}
		try {
			const stored: unknown = JSON.parse(localStorage.getItem(SAVED) ?? "[]");
			if (Array.isArray(stored)) saved = stored.slice(-24).flatMap((look) => {
				try { return [normalizeShaderRecipe(look)]; } catch { return []; }
			});
		} catch {
			notify(brandkit_kit_shader_looks_restore_failed(), true);
		}
		return () => {
			clearTimeout(persistTimer);
			motion.removeEventListener("change", motionChanged);
		};
	});

	function notify(text: string, error = false) {
		message = text;
		messageError = error;
	}

	let persistTimer: ReturnType<typeof setTimeout> | undefined;

	function flushPersist() {
		clearTimeout(persistTimer);
		persistTimer = undefined;
		try { localStorage.setItem(STORE, JSON.stringify({ ...recipe, time })); }
		catch { notify(brandkit_kit_shader_storage_unavailable(), true); }
	}

	function persist(immediate = false) {
		if (immediate) {
			flushPersist();
			return;
		}
		clearTimeout(persistTimer);
		persistTimer = setTimeout(flushPersist, 200);
	}

	function update(patch: Partial<ShaderRecipe>) {
		recipe = normalizeShaderRecipe(patch, recipe);
		persist();
	}

	function seek(value: number) {
		animated = false;
		time = value;
		update({ time: value });
	}

	function updateLayer(key: LayerKey, value: number) {
		update({ [activeLayer]: { ...recipe[activeLayer], [key]: value } });
	}

	function applyLook(look: ShaderRecipe, preservePalette = keepPalette) {
		recipe = clone(preservePalette ? { ...look, palette: recipe.palette } : look);
		baseline = clone(recipe);
		animated = false;
		time = recipe.time;
		activeLayer = "a";
		compare = -1;
		persist();
	}

	function load(pasted: unknown): string | undefined {
		try {
			recipe = normalizeShaderRecipe(pasted, recipe);
			animated = false;
			time = recipe.time;
			persist();
			return undefined;
		} catch (error) {
			return error instanceof Error ? error.message : brandkit_kit_shader_recipe_invalid();
		}
	}

	async function loadFile(input: HTMLInputElement) {
		const file = input.files?.[0];
		if (!file) return;
		try {
			const problem = load(JSON.parse(await file.text()));
			notify(problem ?? brandkit_kit_shader_loaded({ name: file.name }), Boolean(problem));
		} catch (error) {
			notify(error instanceof SyntaxError ? brandkit_kit_shader_json_invalid() : error instanceof Error ? error.message : brandkit_kit_shader_file_unreadable(), true);
		} finally { input.value = ""; }
	}

	function downloadAllRecipes() {
		const recipes = shaderLooks.map((look) => shaderRecipeDocument(look, exportWidth, exportHeight, 0));
		download(new Blob([JSON.stringify({ schema: "brand-material-collection-v2", looks: recipes }, null, 2) + "\n"], { type: "application/json" }), "all-recipes.json");
		notify(brandkit_kit_shader_recipes_downloaded());
	}

	function saveLook() {
		const look = clone({ ...recipe, time, name: `${recipe.name} · ${saved.length + 1}` });
		try {
			const next = [...saved, look].slice(-24);
			localStorage.setItem(SAVED, JSON.stringify(next));
			saved = next;
			notify(brandkit_kit_shader_look_saved());
		} catch { notify(brandkit_kit_shader_storage_unavailable(), true); }
	}

	function download(blob: Blob, name: string) {
		const url = URL.createObjectURL(blob);
		const link = Object.assign(document.createElement("a"), { href: url, download: name });
		link.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}

	async function copyRecipe() {
		try { await navigator.clipboard.writeText(JSON.stringify(documentRecipe, null, 2)); notify(brandkit_kit_shader_recipe_copied()); }
		catch { notify(brandkit_kit_shader_clipboard_unavailable(), true); }
	}

	async function exportImage() {
		if (!exportPng || exporting) return;
		const wasAnimated = animated;
		animated = false;
		exporting = true;
		try {
			const blob = await exportPng(exportWidth);
			download(blob, `${recipe.id}-${outputs[output].label.toLowerCase()}.png`);
			notify(brandkit_kit_shader_png_exported({ width: exportWidth, height: exportHeight }));
		} catch (error) { notify(error instanceof Error ? error.message : brandkit_kit_shader_png_failed(), true); }
		finally { exporting = false; animated = wasAnimated; }
	}
</script>

{#snippet toolbar()}
	<TabStrip variant="segmented" driver="pressed" label="Preview" items={[{ value: "texture", label: "Texture" }, { value: "text", label: "With text" }]} value={withText ? "text" : "texture"} onvaluechange={(value) => withText = value === "text"} />
	<Button variant="outline" disabled={status !== "ready"} aria-pressed={compare >= 0} onclick={() => compare = compare < 0 ? .5 : -1}>Compare layers</Button>
	<div class="ms-auto flex gap-1">
		<Button variant="ghost" onclick={saveLook}><Bookmark class="lucide" data-icon="inline-start" />Save look</Button>
		<Button variant="ghost" size="icon" aria-label="Fullscreen" title="Fullscreen" onclick={() => frame?.requestFullscreen().catch(() => notify(brandkit_kit_shader_fullscreen_unavailable(), true))}><Maximize class="lucide" /></Button>
	</div>
{/snippet}

{#snippet stage()}
	<div class="@container-[size] absolute inset-3 grid place-items-center sm:inset-6">
		<div bind:this={frame} class="relative aspect-[3/2] w-[min(100cqw,150cqh)] overflow-hidden rounded-card border bg-background">
			<ShaderMaterial {recipe} {animated} {time} {output} {quality} {compare} controls={false} bind:exportPng class="size-full" onstatus={(next, detail) => { status = next; rendererMessage = detail; }} ontime={(next) => time = next} />
			{#if withText}
				<div class="pointer-events-none absolute inset-0 flex flex-col items-start justify-end gap-3 bg-background/65 p-6 sm:p-12">
					<p class="text-xs font-medium">acme</p>
					<p class="max-w-sm text-section font-semibold break-words sm:text-title">{previewHeadline}</p>
					<p class="max-w-sm text-sm break-words text-muted-foreground">{previewDescription}</p>
				</div>
			{/if}
			{#if compare >= 0}
				<div class="pointer-events-none absolute inset-y-0 border-s border-foreground/70" style:left={`${compare * 100}%`}></div>
				<div class="pointer-events-none absolute top-3 end-3 start-3 flex justify-between text-xs"><span class="rounded-control bg-background/80 px-2 py-1">Layer A</span><span class="rounded-control bg-background/80 px-2 py-1">Mix</span></div>
			{/if}
		</div>
	</div>
{/snippet}

{#snippet foot()}
	{#if status === "ready"}
		<div class="flex items-center gap-3">
			<Button variant="ghost" size="icon-sm" disabled={reduced} aria-label={animated ? "Pause" : "Play"} title={animated ? "Pause" : "Play"} onclick={() => { animated = !animated; if (!animated) persist(); }}>
				{#if animated}<Pause class="lucide" />{:else}<Play class="lucide" />{/if}
			</Button>
			<Slider type="single" aria-label="Animation time" min={0} max={60} step={.1} value={Math.min(60, Number(time.toFixed(1)))} onValueChange={seek} />
			<span class="w-12 shrink-0 text-end tabular-nums">{time.toFixed(1)} s</span>
		</div>
	{/if}
	<p role="status" class={message && messageError ? "text-destructive" : undefined}>
		{#if message}{message}{:else}<span class="font-medium text-foreground">{recipe.name}</span>{edited ? ", edited" : ""}. {rendererMessage}{#if reduced} Animation is off because your device requests reduced motion.{/if}{/if}
	</p>
{/snippet}

{#snippet mixGroup()}
	{@render Choice({ label: "Blend", value: String(recipe.blend), options: blends, onChange: (value) => update({ blend: Number(value) }) })}
	{@render Setting({ label: "Layer B amount", value: recipe.mix, min: 0, max: 1, step: .01, format: percent, onChange: (value) => update({ mix: value }) })}
	{#if compare >= 0}{@render Setting({ label: "Compare split", value: compare, min: 0, max: 1, step: .01, format: percent, onChange: (value) => compare = value })}{/if}
{/snippet}

{#snippet layerGroup()}
	<TabStrip variant="segmented" driver="pressed" class="max-w-full" label="Edit layer" items={[{ value: "a", label: "Layer A" }, { value: "b", label: "Layer B" }]} value={activeLayer} onvaluechange={(value) => activeLayer = value as "a" | "b"} />
	{@render Choice({ label: "Algorithm", value: String(recipe[activeLayer].mode), options: algorithms, onChange: (value) => updateLayer("mode", Number(value)) })}
	<p class="text-sm text-muted-foreground">{shaderAlgorithms[recipe[activeLayer].mode].note}</p>
	{#if activeLayer === "b" && recipe.mix === 0}<p class="text-sm text-muted-foreground">Layer B is at 0%. Increase its amount to see it.</p>{/if}
	{#each layerControls as control (control.key)}
		{@render Setting({ ...control, value: recipe[activeLayer][control.key], onChange: (value) => updateLayer(control.key, value) })}
	{/each}
	<div class={row}>
		<label for={`${id}-seed`} class="text-muted-foreground">Seed</label>
		<div class="flex items-center gap-2">
			<Input id={`${id}-seed`} type="number" min={0} max={9999} step={1} value={recipe[activeLayer].seed} oninput={(event) => { if (Number.isFinite(event.currentTarget.valueAsNumber)) updateLayer("seed", event.currentTarget.valueAsNumber); }} />
			<Button variant="outline" size="icon" aria-label="New seed" title="New seed" onclick={() => updateLayer("seed", Math.floor(Math.random() * 10000))}><Shuffle class="lucide" /></Button>
		</div>
	</div>
{/snippet}

{#snippet paletteGroup()}
	{@render Choice({ label: "Palette", value: paletteName, options: paletteOptions, onChange: (value) => { if (value !== "custom") update({ palette: [...shaderPalettes[value]] }); } })}
	{#each ["Shadow", "Midtone", "Highlight"] as label, index (label)}
		{@render ColorSetting({ label, value: recipe.palette[index], options: [...new Set(Object.values(shaderPalettes).map((palette) => palette[index]))], onChange: (value) => { const palette = [...recipe.palette]; palette[index] = value; update({ palette }); } })}
	{/each}
	<div class="flex flex-wrap gap-2">
		<Button variant="outline" size="sm" onclick={() => update({ palette: [...shaderPalettes["White on black"]] })}>White on black</Button>
		<Button variant="outline" size="sm" onclick={() => update({ palette: [...shaderPalettes["Black on white"]] })}>Black on white</Button>
		<Button variant="outline" size="sm" onclick={() => update({ palette: [...recipe.palette].reverse() })}>Reverse palette</Button>
	</div>
{/snippet}

{#snippet finishGroup()}
	{#each finishControls as control (control.key)}{@render Setting({ ...control, value: recipe[control.key], onChange: (value) => update({ [control.key]: value }) })}{/each}
{/snippet}

{#snippet framingGroup()}
	{@render Setting({ label: "Zoom", value: recipe.zoom, min: .25, max: 4, step: .01, format: factor, onChange: (value) => update({ zoom: value }) })}
	{@render Setting({ label: "Horizontal offset", value: recipe.offsetX, min: -100, max: 100, step: .1, format: signed, onChange: (value) => update({ offsetX: value }) })}
	{@render Setting({ label: "Vertical offset", value: recipe.offsetY, min: -100, max: 100, step: .1, format: signed, onChange: (value) => update({ offsetY: value }) })}
{/snippet}

{#snippet previewTextGroup()}
	<div class={row}>
		<label for={`${id}-headline`} class="text-muted-foreground">Headline</label>
		<Input id={`${id}-headline`} bind:value={previewHeadline} maxlength={160} />
	</div>
	<div class={row}>
		<label for={`${id}-description`} class="text-muted-foreground">Description</label>
		<Input id={`${id}-description`} bind:value={previewDescription} maxlength={240} />
	</div>
{/snippet}

{#snippet viewGroup()}
	{@render Choice({ label: "Shows", value: String(output), options: outputs, onChange: (value) => output = Number(value) as 0 | 1 | 2 | 3 })}
	{@render Choice({ label: "Quality", value: String(quality), options: qualities, onChange: (value) => quality = Number(value) })}
	{@render Choice({ label: "Speed", value: String(recipe.speed), options: speeds, onChange: (value) => update({ speed: Number(value) }) })}
{/snippet}

{#snippet picture(name: string)}
	{const poster = $derived(posterOf(name))}
	<img src={poster.src} srcset={poster.srcset} sizes="200px" width="960" height="600" decoding="async" alt="" loading="lazy" class="absolute inset-0 size-full object-cover" />
{/snippet}

{#snippet looks()}
	<div class="flex flex-col gap-4">
		<div class="flex gap-2">
			<Input aria-label="Search looks" placeholder="Search looks" bind:value={search} />
			<Select.Root type="single" value={filter} onValueChange={(value) => { if (value) filter = value; }}>
				<Select.Trigger aria-label={brandkit_kit_shader_filter_label()} class="shrink-0">{filters.find((option) => option.value === filter)?.label}</Select.Trigger>
				<Select.Content>{#each filters as option (option.value)}<Select.Item value={option.value} label={option.label} />{/each}</Select.Content>
			</Select.Root>
		</div>
		{@render Toggle({ label: "Keep my colors when I switch", checked: keepPalette, onChange: (value) => keepPalette = value })}
		{#if saved.length}
			<section class="flex flex-col gap-3">
				<h2 class="text-sm font-medium">Saved in this browser</h2>
				<div class="flex flex-wrap gap-2">{#each saved as look (look)}<Button variant="outline" size="sm" onclick={() => applyLook(look)}>{look.name}</Button>{/each}</div>
			</section>
		{/if}
		{@render Looks({ items, picture })}
		{#if !items.length}<p class="text-sm text-muted-foreground">No looks match that search.</p>{/if}
	</div>
{/snippet}

{#snippet exports()}
	<section class="flex flex-col gap-3">
		<h2 class="text-sm font-medium">Picture</h2>
		{@render Choice({ label: "Width", value: String(exportWidth), options: [1024, 2048, 4096].map((value) => ({ value: String(value), label: `${value} px` })), onChange: (value) => exportWidth = Number(value) })}
		<p class="text-sm text-muted-foreground">Saves {exportWidth} × {exportHeight} pixels, without the preview text.</p>
		<Button size="sm" class="self-start" disabled={!exportPng || exporting || status !== "ready"} onclick={exportImage}><Download class="lucide" data-icon="inline-start" />{exporting ? "Exporting…" : "Export PNG"}</Button>
	</section>
	<section class="flex flex-col gap-3">
		<h2 class="text-sm font-medium">Files</h2>
		<div class="flex flex-wrap gap-2">
			<Button variant="outline" size="sm" onclick={copyRecipe}><Copy class="lucide" data-icon="inline-start" />Copy recipe</Button>
			<Button variant="outline" size="sm" onclick={downloadAllRecipes}><Download class="lucide" data-icon="inline-start" />All recipes</Button>
			<Button variant="outline" size="sm" onclick={() => download(new Blob([shaderSource], { type: "text/plain" }), "materials.wgsl")}><Download class="lucide" data-icon="inline-start" />Shader source</Button>
		</div>
		<div class="flex flex-col gap-2">
			<Label for={`${id}-recipe-file`}>Load recipe file</Label>
			<Input id={`${id}-recipe-file`} type="file" accept=".json,application/json" onchange={(event) => loadFile(event.currentTarget)} />
		</div>
	</section>
{/snippet}

<Tweaker
	name={recipe.id}
	settings={documentRecipe}
	code={usage}
	onLoad={load}
	onReset={() => applyLook(baseline, false)}
	open={["Colors", "Material"]}
	{locked}
	{toolbar}
	{stage}
	{foot}
	{looks}
	{exports}
>
	{@render Group({ title: "Colors", children: paletteGroup })}
	{@render Group({ title: "Material", note: "A look can mix two layers. Pick one to edit.", children: layerGroup })}
	{@render Group({ title: "Mix", children: mixGroup })}
	{@render Group({ title: "Light and finish", children: finishGroup })}
	{@render Group({ title: "Framing", children: framingGroup })}
	{@render Group({ title: "Preview", children: viewGroup })}
	{#if withText}{@render Group({ title: "Preview text", note: "Text stays out of exported pictures.", children: previewTextGroup })}{/if}
</Tweaker>
