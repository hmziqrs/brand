<script lang="ts">
	import { untrack } from "svelte";
	import Pause from "@lucide/svelte/icons/pause";
	import Play from "@lucide/svelte/icons/play";
	import { Button } from "$brand/ui/button/index.js";
	import { cn } from "$brand/utils.js";
	import { shaderLooks, normalizeShaderRecipe } from "@hmziqrs/brand-core/shaders/catalog";
	import { shaderPosters } from "@hmziqrs/brand-core/shaders/posters";
	import { mountShaderMaterial } from "@hmziqrs/brand-core/shaders/mount";
	import type { ShaderMaterialProps } from "@hmziqrs/brand-core/props";

	let {
		preset = "oxide-bloom", recipe, animated = false, time, output = 0, quality = .75,
		compare = -1, controls = true, class: className, onstatus, ontime,
		rendering = "live", poster, posterSrcset, sizes = "100vw", loading = "lazy", fetchpriority = "auto",
		opacity = 1, transparent = false, blend = "normal", exportPng = $bindable(), posters = [],
	}: ShaderMaterialProps & {
		class?: string;
		onstatus?: (status: "loading" | "ready" | "fallback", message: string) => void;
		ontime?: (time: number) => void;
		exportPng?: (width: number) => Promise<Blob>;
	} = $props();

	let root: HTMLDivElement | undefined = $state();
	const selected = $derived(normalizeShaderRecipe(recipe ?? shaderLooks.find(look => look.id === preset) ?? shaderLooks[0]));
	const image = $derived(shaderPosters[selected.id] ?? shaderPosters["oxide-bloom"]);
	const snapshot = $derived(poster ?? image.src);
	const srcset = $derived(poster ? posterSrcset : image.srcset);
	const switchTargets = $derived(
		Object.fromEntries(
			posters.flatMap((id): [string, [string, string]][] => {
				const target = id === selected.id ? undefined : shaderPosters[id];
				return target ? [[id, [target.src, target.srcset]]] : [];
			}),
		),
	);
	const visualOpacity = $derived(Number.isFinite(opacity) ? Math.max(0, Math.min(1, opacity)) : 1);

	$effect(() => {
		const element = root;
		if (!element) return;
		return untrack(() => mountShaderMaterial(element, {
			onStatus: (next, detail) => onstatus?.(next, detail),
			onTime: value => ontime?.(value),
			onExport: next => { exportPng = next; },
		}));
	});
</script>

<div bind:this={root} data-slot="shader-material" data-rendering={rendering} data-status={rendering === "image" ? "image" : "loading"} data-image-status={rendering === "image" ? "ready" : undefined} data-preset={preset} data-poster-preset={selected.id} data-recipe={recipe ? JSON.stringify(recipe) : undefined} data-time={time} data-animated={animated ? "true" : "false"} data-quality={quality} data-output={output} data-compare={compare} data-controls={controls ? "true" : "false"} data-loading={loading} data-poster-custom={poster ? "true" : "false"} data-poster-state="source" data-poster-src={image.src} data-poster-srcset={image.srcset} data-poster-fallback={Object.keys(switchTargets).length ? JSON.stringify(switchTargets) : undefined} class={cn("relative overflow-hidden antialiased", blend === "normal" && "isolate", transparent || blend !== "normal" ? "bg-transparent" : "bg-muted", className)}>
	<img data-shader-poster src={snapshot} {srcset} {sizes} {loading} {fetchpriority} width={image.width} height={image.height} decoding="async" alt="" aria-hidden="true" class="absolute inset-0 h-full w-full object-cover" style:opacity={visualOpacity} style:mix-blend-mode={blend} />
	{#if rendering === "live"}
		<canvas data-shader-canvas aria-hidden="true" class="absolute inset-0 h-full w-full" style:opacity={visualOpacity} style:mix-blend-mode={blend} style:visibility="hidden"></canvas>
		{#if controls && animated}
			<Button data-shader-pause hidden variant="secondary" size="sm" class="absolute right-3 bottom-3 bg-background text-foreground" aria-label="Pause shader animation" aria-pressed="false"><Pause class="lucide" /><Play class="lucide hidden" /><span data-shader-label>Pause</span></Button>
		{/if}
		{#if controls}<span data-shader-static hidden class="absolute right-3 bottom-3 rounded-control border bg-background px-2 py-1 text-xs text-muted-foreground">Static preset preview</span>{/if}
	{/if}
</div>
