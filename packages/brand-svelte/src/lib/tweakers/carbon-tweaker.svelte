<script lang="ts">
	import { onMount } from "svelte";
	import { carbonLooks, normalizeShaderRecipe, shaderPalettes, shaderRecipeDocument, weaveDefaults, weaveRanges, type ShaderRecipe, type ShaderWeave } from "@hmziqrs/brand-core/shaders/catalog";
	import { logoDefaults, surfaceStyle, type LogoLook } from "@hmziqrs/brand-core/logo";
	import { shaderPosters } from "@hmziqrs/brand-core/shaders/posters";
	import ShaderMaterial from "$brand/components/shader-material.svelte";
	import Mark from "$brand/components/mark.svelte";
	import Tweaker, { ColorSetting, Group, Looks, Setting } from "./tweaker-parts.svelte";
	import { onSaved, save } from "./saved.js";

	type LayerKey = "scale" | "density" | "angle" | "warp" | "contrast" | "balance" | "grain";
	type FinishKey = "relief" | "roughness" | "lightAngle" | "lightIntensity" | "exposure" | "grain" | "vignette" | "zoom";
	type Control<K extends string> = { key: K; label: string; min: number; max: number; step: number; format: (v: number) => string };

	const STORE = "brand-carbon-tweaks";
	const start = carbonLooks[1] ?? carbonLooks[0];
	const percent = (v: number) => `${Math.round(v * 100)}%`;
	const factor = (v: number) => `${v.toFixed(2)}×`;
	const degrees = (v: number) => `${Math.round((v * 180) / Math.PI)}°`;
	const signed = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(2)}`;
	const plus = (base: number, digits = 2) => (v: number) => (base + v).toFixed(digits);

	const weaveControls: Control<LayerKey>[] = [
		{ key: "density", label: "Density", min: 0.2, max: 3, step: 0.01, format: factor },
		{ key: "scale", label: "Scale", min: 0.25, max: 4, step: 0.01, format: factor },
		{ key: "angle", label: "Direction", min: -Math.PI, max: Math.PI, step: 0.01, format: degrees },
		{ key: "warp", label: "Wobble", min: 0, max: 2, step: 0.01, format: percent },
	];
	const strandControls: Control<keyof ShaderWeave>[] = [
		{ key: "bundle", label: "Strand roundness", ...range("bundle"), step: 0.01, format: plus(0.42) },
		{ key: "filaments", label: "Filaments", ...range("filaments"), step: 1, format: plus(10, 0) },
		{ key: "filamentStrength", label: "Filament strength", ...range("filamentStrength"), step: 0.001, format: plus(0.065, 3) },
	];
	const shineControls: Control<keyof ShaderWeave>[] = [
		{ key: "flat", label: "Flatten the sheen", ...range("flat"), step: 0.01, format: percent },
		{ key: "over", label: "Upper strands", ...range("over"), step: 0.01, format: (v) => v.toFixed(2) },
		{ key: "under", label: "Lower strands", ...range("under"), step: 0.01, format: (v) => v.toFixed(2) },
		{ key: "sheenWidth", label: "Sheen width", ...range("sheenWidth"), step: 0.01, format: plus(1) },
	];
	const toneControls: Control<LayerKey>[] = [
		{ key: "balance", label: "Brightness", min: -0.4, max: 0.4, step: 0.01, format: signed },
		{ key: "contrast", label: "Contrast", min: 0.5, max: 2.5, step: 0.01, format: factor },
		{ key: "grain", label: "Strand grain", min: 0, max: 1, step: 0.01, format: percent },
	];
	const finishControls: Control<FinishKey>[] = [
		{ key: "relief", label: "Relief", min: 0, max: 2.5, step: 0.01, format: (v) => v.toFixed(2) },
		{ key: "roughness", label: "Roughness", min: 0, max: 1, step: 0.01, format: percent },
		{ key: "lightAngle", label: "Light direction", min: -Math.PI, max: Math.PI, step: 0.01, format: degrees },
		{ key: "lightIntensity", label: "Lighting", min: 0, max: 1, step: 0.01, format: percent },
		{ key: "exposure", label: "Exposure", min: -1, max: 1, step: 0.01, format: signed },
		{ key: "grain", label: "Finish grain", min: 0, max: 1, step: 0.01, format: percent },
		{ key: "vignette", label: "Edge shade", min: 0, max: 1, step: 0.01, format: percent },
		{ key: "zoom", label: "Zoom", min: 0.25, max: 4, step: 0.01, format: factor },
	];

	function range(key: keyof ShaderWeave) {
		const [min, max] = weaveRanges[key];
		return { min, max };
	}

	let recipe = $state.raw<ShaderRecipe>(normalizeShaderRecipe(start));
	let initialized = $state(false);
	let status = $state<"loading" | "ready" | "fallback">("loading");
	let rendererMessage = $state("Starting WebGPU.");
	let exportPng = $state<((width: number) => Promise<Blob>) | undefined>();
	let surface = $state<string | undefined>();
	let retries = $state(0);
	const weave = $derived({ ...weaveDefaults, ...recipe.weave });
	const documentRecipe = $derived(shaderRecipeDocument(recipe, 2048, 1365));
	const usage = $derived(`import ShaderMaterial from "$brand/components/shader-material.svelte";\nimport settings from "./carbon-twill.json";\n\n<ShaderMaterial recipe={settings.recipe} class="aspect-[3/2] w-full" />`);

	onMount(() => {
		try {
			const stored = localStorage.getItem(STORE);
			if (stored) recipe = normalizeShaderRecipe(JSON.parse(stored), start);
		} catch {
			rendererMessage = "Previous settings could not be restored.";
		}
		initialized = true;
		return () => { if (surface) URL.revokeObjectURL(surface); };
	});

	$effect(() => { if (initialized) save(STORE, recipe); });
	$effect(() => onSaved(STORE, (value) => { recipe = normalizeShaderRecipe(value, start); }));

	$effect(() => {
		const draw = exportPng;
		const current = recipe;
		const tries = retries;
		if (!draw || status !== "ready" || !current) return;
		const timer = setTimeout(async () => {
			try {
				const url = URL.createObjectURL(await draw(720));
				if (surface) URL.revokeObjectURL(surface);
				surface = url;
			} catch {
				if (tries < 5) retries = tries + 1;
			}
		}, 250 + tries * 400);
		return () => clearTimeout(timer);
	});

	function update(patch: Partial<ShaderRecipe>) {
		recipe = normalizeShaderRecipe(patch, recipe);
		retries = 0;
	}
	const updateLayer = (key: LayerKey, value: number) => update({ a: { ...recipe.a, [key]: value } });
	const updateWeave = (key: keyof ShaderWeave, value: number) => update({ weave: { ...weave, [key]: value } });

	function load(pasted: unknown) {
		try {
			recipe = normalizeShaderRecipe(pasted, recipe);
			return undefined;
		} catch (error) {
			return error instanceof Error ? error.message : "Those settings could not be loaded.";
		}
	}

	const ingot: Partial<LogoLook> = { material: "carbon-twill", materialOn: "mark", materialFill: 1, materialEdge: 0, materialZoom: 1.6, symbol: "foreground" };
	const bezel: Partial<LogoLook> = { material: "carbon-twill", materialOn: "mark", materialFill: 0, materialEdge: 0.12, materialZoom: 1.6, symbol: "background", symbolSize: 0.36 };
	const markStyle = (look: Partial<LogoLook>) => (surface ? surfaceStyle({ ...logoDefaults, ...look }, "foreground", "mark", surface) : undefined);
	const sizes = [48, 28, 16];
	const twill = shaderPosters["carbon-twill"];
	const notes: Record<string, string> = {
		"carbon-twill": "The kit's twill, with a sheen running across it.",
		"carbon-flat-dark": "One even, dark surface.",
		"carbon-flat-mid": "One even, medium surface.",
		"carbon-flat-light": "One even, light surface.",
	};
	const items = $derived(carbonLooks.map((look) => ({ name: look.name, note: notes[look.id], active: look.id === recipe.id, pick: () => (recipe = normalizeShaderRecipe(look)) })));
	const locked = $derived(
		status === "ready" ? undefined : status === "loading" ? "Starting the live preview." : "These controls need WebGPU, which this browser doesn't offer. The preview shows a still picture of the twill.",
	);
</script>

{#snippet stage()}
	<div class="@container-[size] absolute inset-3 grid place-items-center sm:inset-6">
		<ShaderMaterial {recipe} controls={false} poster={twill.src} posterSrcset={twill.srcset} bind:exportPng class="aspect-[3/2] w-[min(100cqw,150cqh)] rounded-card border" onstatus={(next, detail) => { status = next; rendererMessage = detail; }} />
	</div>
{/snippet}

{#snippet foot()}
	{#if surface}
		<div class="dark flex flex-wrap items-center gap-4 text-foreground">
			{#each [ingot, bezel] as look, index (index)}
				{#each sizes as size (size)}
					<Mark symbol="Ox" {size} {look} style={markStyle(look)} />
				{/each}
			{/each}
			<p class="text-muted-foreground">The same carbon on a mark, filled and as a rim.</p>
		</div>
	{/if}
	<p role="status"><span class="font-medium text-foreground">{recipe.name}</span>. {rendererMessage}</p>
{/snippet}

{#snippet weaveGroup()}
	{#each weaveControls as control (control.key)}{@render Setting({ ...control, value: recipe.a[control.key], onChange: (v) => updateLayer(control.key, v) })}{/each}
	{#each strandControls as control (control.key)}{@render Setting({ ...control, value: weave[control.key], onChange: (v) => updateWeave(control.key, v) })}{/each}
{/snippet}

{#snippet shineGroup()}
	{#each shineControls as control (control.key)}{@render Setting({ ...control, value: weave[control.key], onChange: (v) => updateWeave(control.key, v) })}{/each}
{/snippet}

{#snippet toneGroup()}
	{#each toneControls as control (control.key)}{@render Setting({ ...control, value: recipe.a[control.key], onChange: (v) => updateLayer(control.key, v) })}{/each}
	{@render Setting({ label: "Resin clouding", ...range("resin"), step: 0.001, format: plus(0.07, 3), value: weave.resin, onChange: (v) => updateWeave("resin", v) })}
	{#each ["Shadow", "Midtone", "Highlight"] as label, index (label)}
		{@render ColorSetting({ label, value: recipe.palette[index], options: [...new Set(Object.values(shaderPalettes).map((palette) => palette[index]))], onChange: (value) => { const palette = [...recipe.palette]; palette[index] = value; update({ palette }); } })}
	{/each}
{/snippet}

{#snippet finishGroup()}
	{#each finishControls as control (control.key)}{@render Setting({ ...control, value: recipe[control.key], onChange: (v) => update({ [control.key]: v }) })}{/each}
{/snippet}

{#snippet looks()}
	{@render Looks({ items })}
{/snippet}

<Tweaker
	name="carbon-twill"
	settings={documentRecipe}
	code={usage}
	onLoad={load}
	onReset={() => (recipe = normalizeShaderRecipe(start))}
	open={["Weave", "Shine"]}
	{locked}
	{stage}
	{foot}
	{looks}
>
	{@render Group({ title: "Weave", children: weaveGroup })}
	{@render Group({ title: "Shine", note: "Flatten the sheen for one even surface that looks the same in every crop.", children: shineGroup })}
	{@render Group({ title: "Tone and color", children: toneGroup })}
	{@render Group({ title: "Light and finish", children: finishGroup })}
</Tweaker>
