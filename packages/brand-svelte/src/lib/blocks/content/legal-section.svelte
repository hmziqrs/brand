<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { slug } from "@hmziq/brand-core/scroll-spy";

	let {
		/** 1-based. */
		n,
		title,
		/** Id prefix; keeps section ids clear of anchored headings. */
		prefix = "l",
		class: className,
		children,
	}: { n: number; title: string; prefix?: string; class?: string; children: import("svelte").Snippet } = $props();

	const id = $derived(`${prefix}-${slug(title)}`);
</script>

<section class={cn("flex flex-col gap-4 border-t pt-5", className)}>
	<h2 id={id} class="mt-1! flex items-baseline gap-2 text-xl!">
		<span class="inline-block min-w-8 font-medium tabular-nums text-primary">{String(n).padStart(2, "0")}</span>
		<span>{title}</span>
	</h2>
	{@render children()}
</section>
