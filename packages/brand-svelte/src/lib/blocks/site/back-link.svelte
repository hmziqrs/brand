<script lang="ts">
	import ArrowLeft from "@lucide/svelte/icons/arrow-left";
	import { focusRing } from "@hmziqrs/brand-core/recipes";
	import { brandStrings } from "$brand/site.js";
	import { cn } from "$brand/utils.js";
	import type { BackLinkProps } from "@hmziqrs/brand-core/props";
	import type { HTMLAnchorAttributes } from "svelte/elements";

	const t = brandStrings();

	let {
		href,
		label = t.back,
		class: className,
		...rest
	}: BackLinkProps & Omit<HTMLAnchorAttributes, keyof BackLinkProps> & { class?: string } = $props();
</script>

<a
	data-slot="back-link"
	{href}
	class={cn(
		"inline-flex w-fit items-center gap-2 rounded-control text-sm font-medium text-muted-foreground transition-colors hover:text-foreground motion-reduce:transition-none",
		focusRing,
		className,
	)}
	{...rest}
>
	<ArrowLeft class="lucide size-4" aria-hidden="true" />
	{label}
</a>
