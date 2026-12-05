<script lang="ts">
	import type { FitWordmarkProps } from "@hmziq/brand-core/props";
	import { cn } from "$brand/utils.js";
	import { onThemeChange } from "@hmziq/brand-core/motion/canvas";
	import Wordmark from "./wordmark.svelte";

	let {
		name,
		max = 360,
		class: className,
	}: FitWordmarkProps & { class?: string } = $props();

	let probe: HTMLSpanElement | undefined = $state();
	let width = $state(0);
	let ratio = $state(0);

	$effect(() => {
		void name;
		const el = probe;
		if (!el) return;
		let alive = true;
		const measure = () => {
			if (alive) ratio = el.getBoundingClientRect().width / 100;
		};
		measure();
		document.fonts?.ready.then(measure);
		const offTheme = onThemeChange(measure);
		return () => {
			alive = false;
			offTheme();
		};
	});

	const size = $derived(ratio && width ? Math.min(max, (width * 0.995) / ratio) : 0);
</script>

<div data-slot="fit-wordmark" bind:clientWidth={width} class={cn("relative", className)}>
	<span aria-hidden="true" class="pointer-events-none invisible absolute inset-0 overflow-hidden">
		<!-- brand-check-ignore-next-line scale -->
		<span bind:this={probe} class="absolute top-0 left-0 text-8xl"><Wordmark {name} class="tracking-[-0.045em]" /></span>
	</span>
	<!-- brand-check-ignore-next-line scale -->
	<Wordmark {name} class="block leading-[0.9] tracking-[-0.045em]" style={{ fontSize: size ? `${size}px` : "12vw" }} />
</div>
