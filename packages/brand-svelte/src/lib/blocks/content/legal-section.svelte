<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { slug } from "@hmziqrs/brand-core/scroll-spy";
	import { type } from "@hmziqrs/brand-core/recipes";
	import type { LegalSectionProps } from "@hmziqrs/brand-core/props";

	let {
		n,
		title,
		prefix = "l",
		headingId,
		class: className,
		children,
	}: LegalSectionProps & { class?: string; children: import("svelte").Snippet } = $props();

	const id = $derived(headingId ?? (prefix ? `${prefix}-${slug(title)}` : slug(title)));
</script>

<section data-slot="legal-section" aria-labelledby={id} class={cn("flex flex-col gap-4 border-t pt-6", className)}>
	<h2 id={id} class="mt-1! flex scroll-mt-[calc(var(--nav-h,0px)+2rem)] items-baseline gap-2 text-xl md:text-section! font-medium">
		<span class={cn("inline-block min-w-8", type.number)}>{String(n).padStart(2, "0")}</span>
		<span>{title}</span>
	</h2>
	{@render children()}
</section>
