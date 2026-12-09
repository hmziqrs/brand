<script lang="ts">
	import { cn } from "$brand/utils.js";
	import type { AccentTitleProps } from "@hmziqrs/brand-core/props";

	let {
		title,
		accent,
		as = "h1",
		class: className,
	}: AccentTitleProps & { class?: string } = $props();

	const parts = $derived.by(() => {
		const at = accent ? title.indexOf(accent) : -1;
		if (!accent || at < 0) return { lead: title, hit: "", tail: "" };
		return { lead: title.slice(0, at), hit: accent, tail: title.slice(at + accent.length) };
	});
</script>

<svelte:element this={as} data-slot="accent-title" class={cn("text-balance", className)}>{parts.lead}{#if parts.hit}<span class="text-brand-ink">{parts.hit}</span>{/if}{parts.tail}</svelte:element>
