<script lang="ts">
	import { cn } from "$brand/brand-utils.js";
	import type { GlassProps } from "@hmziqrs/brand-core/props";
	import type { Snippet } from "svelte";
	import "@hmziqrs/brand-core/glass.css";

	let {
		grain = false,
		as = "div",
		class: className,
		children,
		...rest
	}: GlassProps & { class?: string; children?: Snippet } & Record<string, unknown> = $props();
</script>

<svelte:element this={as} data-slot="glass" data-grain={grain || undefined} class={cn("frost frost-ink", className)} {...rest}>
	{@render children?.()}
</svelte:element>
