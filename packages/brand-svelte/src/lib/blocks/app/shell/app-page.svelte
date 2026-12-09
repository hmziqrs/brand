<script lang="ts">
	import { cn } from "$brand/utils.js";
	import type { Snippet } from "svelte";
	import type { AppPageProps } from "@hmziqrs/brand-core/props";

	let {
		width = "default",
		class: className,
		children,
	}: AppPageProps & { class?: string; children: Snippet } = $props();
</script>

<div
	data-slot="app-page"
	class={cn("mx-auto w-full px-4 py-6 md:px-8 md:py-8", width === "narrow" ? "max-w-3xl" : "max-w-6xl", className)}
>
	{@render children()}
</div>
