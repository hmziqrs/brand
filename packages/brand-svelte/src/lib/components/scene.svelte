<script lang="ts">
	import { cn } from "$brand/utils.js";
	import Pause from "@lucide/svelte/icons/pause";
	import Play from "@lucide/svelte/icons/play";
	import { Button } from "$brand/ui/button/index.js";
	import { canRunScenes } from "@hmziq/brand-core/motion/scenes/support";
	import type { SceneHandle, SceneKind, SceneOptions } from "@hmziq/brand-core/motion/scenes";

	let {
		/** Hero: lattice, network, layers. Thin band: helix, tiles, thread. */
		kind,
		/** Same name, same scene. */
		seed,
		settings,
		/** Shown when 3D can't run: no WebGL, a slow device, or data saving. */
		fallback,
		/** Motion longer than five seconds needs a pause control; keep it on. */
		controls = true,
		still,
		class: className,
		...rest
	}: {
		kind: SceneKind;
		seed?: string;
		settings?: Record<string, unknown>;
		fallback?: import("svelte").Snippet;
		controls?: boolean;
		still?: boolean;
		class?: string;
	} & Record<string, unknown> = $props();

	let host: HTMLDivElement | undefined = $state();
	let handle: SceneHandle | null = null;
	let sceneState = $state<"loading" | "moving" | "still" | "off">(canRunScenes() ? "loading" : "off");
	let paused = $state(false);
	// The newest settings, for a scene that finishes loading after they changed.
	// svelte-ignore state_referenced_locally
	let latest = settings;

	$effect(() => {
		if (!canRunScenes() || !host) return;
		const element = host;
		// Read before the await: the effect tracks these only here. Inside .then,
		// Svelte would not track them, and a change would never rebuild the scene.
		// Settings stay out: they rebuild on the same canvas, in the effect below.
		const mountKind = kind;
		const mountSeed = seed;
		const mountStill = still;
		let cancelled = false;
		import("@hmziq/brand-core/motion/scenes")
			.then(({ mountScene }) => {
				if (cancelled) return;
				const mounted = mountScene(element, mountKind, { seed: mountSeed, still: mountStill, settings: latest });
				handle = mounted;
				paused = false;
				sceneState = !mounted ? "off" : mounted.moving ? "moving" : "still";
			})
			.catch(() => {
				if (!cancelled) sceneState = "off";
			});
		return () => {
			cancelled = true;
			handle?.dispose();
			handle = null;
		};
	});

	// Compared as text: a new object with the same values does nothing.
	const key = $derived(JSON.stringify(settings ?? {}));
	$effect(() => {
		latest = JSON.parse(key);
		handle?.set(latest ?? {});
	});

	function toggle() {
		if (paused) handle?.play();
		else handle?.pause();
		paused = !paused;
	}
</script>

<div data-slot="scene" class={cn("relative", className)} {...rest}>
	<div bind:this={host} aria-hidden="true" class="absolute inset-0"></div>
	{#if sceneState === "off"}{@render fallback?.()}{/if}
	{#if controls && sceneState === "moving"}
		<Button variant="ghost" size="icon-sm" onclick={toggle} aria-label={paused ? "Play the animation" : "Pause the animation"} class="absolute right-0 bottom-0 text-muted-foreground">
			{#if paused}<Play class="lucide" />{:else}<Pause class="lucide" />{/if}
		</Button>
	{/if}
</div>
