<script lang="ts">
	import Pause from "@lucide/svelte/icons/pause";
	import Play from "@lucide/svelte/icons/play";
	import { Button } from "$brand/ui/button/index.js";
	import { brandkit_kit_shader_pause } from "$paraglide/messages/brandkit_kit_shader_pause.js";
	import { brandkit_kit_shader_static_preview } from "$paraglide/messages/brandkit_kit_shader_static_preview.js";
	import { brandkit_common_pause } from "$paraglide/messages/brandkit_common_pause.js";
	import { brandkit_common_play } from "$paraglide/messages/brandkit_common_play.js";
	import { brandkit_kit_shader_play } from "$paraglide/messages/brandkit_kit_shader_play.js";
	import { brandkit_kit_shader_waiting } from "$paraglide/messages/brandkit_kit_shader_waiting.js";
	import { brandkit_kit_shader_starting } from "$paraglide/messages/brandkit_kit_shader_starting.js";
	import { brandkit_kit_shader_slow } from "$paraglide/messages/brandkit_kit_shader_slow.js";
	import { brandkit_kit_shader_ready } from "$paraglide/messages/brandkit_kit_shader_ready.js";
	import { brandkit_kit_shader_static_image } from "$paraglide/messages/brandkit_kit_shader_static_image.js";
	import { brandkit_kit_shader_poster_failed } from "$paraglide/messages/brandkit_kit_shader_poster_failed.js";
	import { brandkit_kit_shader_gpu_unavailable } from "$paraglide/messages/brandkit_kit_shader_gpu_unavailable.js";
	import { brandkit_kit_shader_invalid_recipe } from "$paraglide/messages/brandkit_kit_shader_invalid_recipe.js";
	import { cn } from "$brand/brand-utils.js";
	import { brandSite } from "$brand/site.js";
	import { shaderPosters } from "@hmziqrs/brand-core/shaders/posters";
	import type { ShaderMaterialProps } from "@hmziqrs/brand-core/props";

	let {
		preset, recipe, wash = false, animated, time, output = 0, quality = .75,
		compare = -1, controls, class: className, onstatus, ontime,
		rendering, poster, posterSrcset, sizes = "100vw", loading, fetchpriority = "auto",
		opacity = 1, transparent = false, blend = "normal", exportPng = $bindable(), posters = [], labels,
		...rest
	}: ShaderMaterialProps & {
		class?: string;
		onstatus?: (status: "loading" | "ready" | "fallback", message: string) => void;
		ontime?: (time: number) => void;
		exportPng?: (width: number) => Promise<Blob>;
	} = $props();

	const activePreset = $derived(preset ?? brandSite().material ?? undefined);
	const drawn = $derived(Boolean(recipe ?? activePreset));
	const activeRendering = $derived(rendering ?? (wash ? "image" : "live"));
	const activeAnimated = $derived(animated ?? false);
	const activeControls = $derived(controls ?? !wash);
	const activeLoading = $derived(loading ?? (wash ? "eager" : "lazy"));

	let root: HTMLDivElement | undefined = $state();
	let controller: { update: () => void } | undefined;
	const posterId = $derived.by(() => {
		const id = recipe ? recipe.id : activePreset;
		return id && Object.hasOwn(shaderPosters, id) ? id : "oxide-bloom";
	});
	const recipeKey = $derived(recipe ? JSON.stringify(recipe) : undefined);
	const image = $derived(shaderPosters[posterId] ?? shaderPosters["oxide-bloom"]);
	const snapshot = $derived(poster ?? image.src);
	const srcset = $derived(poster ? posterSrcset : image.srcset);
	const switchTargets = $derived(
		Object.fromEntries(
			posters.flatMap((id): [string, [string, string]][] => {
				const target = id === posterId ? undefined : shaderPosters[id];
				return target ? [[id, [target.src, target.srcset]]] : [];
			}),
		),
	);
	const visualOpacity = $derived(Number.isFinite(opacity) ? Math.max(0, Math.min(1, opacity)) : 1);
	const text = $derived({
		play: labels?.play ?? brandkit_kit_shader_play(),
		pause: labels?.pause ?? brandkit_kit_shader_pause(),
		playLabel: labels?.playLabel ?? brandkit_common_play(),
		pauseLabel: labels?.pauseLabel ?? brandkit_common_pause(),
		waiting: labels?.waiting ?? brandkit_kit_shader_waiting(),
		starting: labels?.starting ?? brandkit_kit_shader_starting(),
		slow: labels?.slow ?? brandkit_kit_shader_slow(),
		ready: labels?.ready ?? brandkit_kit_shader_ready(),
		staticImage: labels?.staticImage ?? brandkit_kit_shader_static_image(),
		posterFailed: labels?.posterFailed ?? brandkit_kit_shader_poster_failed(),
		gpuUnavailable: labels?.gpuUnavailable ?? brandkit_kit_shader_gpu_unavailable(),
		invalidRecipe: labels?.invalidRecipe ?? brandkit_kit_shader_invalid_recipe(),
		staticPreview: labels?.staticPreview ?? brandkit_kit_shader_static_preview(),
	});

	const needsMount = $derived(activeRendering === "live" || Object.keys(switchTargets).length > 0);
	$effect(() => {
		const element = root;
		if (!element || !needsMount) return;
		let dispose: (() => void) | undefined;
		let gone = false;
		void Promise.all([
			import("@hmziqrs/brand-core/shaders/mount"),
			import("@hmziqrs/brand-core/shaders/catalog"),
		]).then(([{ mountShaderMaterial }, { normalizeShaderRecipe, shaderLooks }]) => {
			if (gone) return;
			const selected = () => normalizeShaderRecipe(recipe ?? shaderLooks.find(look => look.id === activePreset) ?? shaderLooks[0]);
			dispose = mountShaderMaterial(element, {
				labels: text,
				readOptions: (paused) => {
					const next = selected();
					return {
						recipe: time !== undefined && Number.isFinite(time) ? { ...next, time: Math.max(0, Math.min(60, time)) } : next,
						animated: activeAnimated && !paused,
						quality: Math.max(0.25, Math.min(1, Number.isFinite(quality) ? quality : 0.75)),
						output: Number.isFinite(output) ? output : 0,
						compare: Number.isFinite(compare) ? compare : -1,
					};
				},
				onController: (next) => { controller = next; },
				onStatus: (next, detail) => onstatus?.(next, detail),
				onTime: value => ontime?.(value),
				onExport: next => { exportPng = next; },
			});
		});
		return () => {
			gone = true;
			dispose?.();
		};
	});
	$effect(() => {
		void recipeKey;
		void activePreset;
		void activeAnimated;
		void time;
		void quality;
		void output;
		void compare;
		controller?.update();
	});
</script>

{#if drawn}
<div bind:this={root} data-slot="shader-material" data-labels={needsMount ? JSON.stringify(text) : undefined} data-rendering={activeRendering} data-status={activeRendering === "image" ? "image" : "loading"} data-image-status={activeRendering === "image" ? "ready" : undefined} data-preset={activePreset} data-poster-preset={posterId} data-time={time} data-animated={activeAnimated ? "true" : "false"} data-quality={quality} data-output={output} data-compare={compare} data-controls={activeControls ? "true" : "false"} data-loading={activeLoading} data-poster-custom={poster ? "true" : "false"} data-poster-state="source" data-poster-src={image.src} data-poster-srcset={image.srcset} data-poster-fallback={Object.keys(switchTargets).length ? JSON.stringify(switchTargets) : undefined} class={cn(wash ? "absolute inset-0 overflow-hidden antialiased" : "relative overflow-hidden antialiased", blend === "normal" && "isolate", transparent || blend !== "normal" ? "bg-transparent" : "bg-muted", className)} {...rest}>
	<img data-shader-poster src={snapshot} {srcset} {sizes} loading={activeLoading} {fetchpriority} width={image.width} height={image.height} decoding="async" alt="" aria-hidden="true" class="absolute inset-0 h-full w-full object-cover" style:opacity={visualOpacity} style:mix-blend-mode={blend} />
	{#if activeRendering === "live"}
		<canvas data-shader-canvas aria-hidden="true" class="absolute inset-0 h-full w-full" style:opacity={visualOpacity} style:mix-blend-mode={blend} style:visibility="hidden"></canvas>
		{#if activeControls && activeAnimated}
			<Button data-shader-pause hidden variant="secondary" size="sm" class="absolute end-3 bottom-3 bg-background text-foreground" aria-label={text.pause} aria-pressed="false"><Pause class="lucide" /><Play class="lucide hidden" /><span data-shader-label>{text.pauseLabel}</span></Button>
		{/if}
		{#if activeControls}<span data-shader-static hidden class="absolute end-3 bottom-3 rounded-control border bg-background px-2 py-1 text-xs text-muted-foreground">{text.staticPreview}</span>{/if}
	{/if}
	{#if wash}<div aria-hidden="true" class="absolute inset-0 bg-background/42 dark:bg-background/56"></div>{/if}
</div>
{/if}
