<script lang="ts">
	import { cn, type WithElementRef } from "$brand/brand-utils.js";
	import type { HTMLTableAttributes } from "svelte/elements";
	import { focusRing } from "@hmziqrs/brand-core/recipes";
	import { kitWord } from "@hmziqrs/brand-core/i18n/words";
	import { brandLocale } from "$brand/i18n.js";

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLTableAttributes> = $props();

	const locale = brandLocale();
	const uid = $props.id();
	let captionId = $state<string>();
	const labelledBy = $derived(restProps["aria-labelledby"] ?? (restProps["aria-label"] ? undefined : captionId));
	const region = $derived({
		tabindex: 0,
		role: "region",
		"aria-labelledby": labelledBy,
		"aria-label": labelledBy ? undefined : (restProps["aria-label"] ?? kitWord("table", locale)),
	});

	$effect(() => {
		const caption = ref?.querySelector(":scope > caption");
		if (!caption) return;
		caption.id ||= `${uid}-caption`;
		captionId = caption.id;
		return () => (captionId = undefined);
	});
</script>

<div data-slot="table-container" class={cn("relative w-full overflow-x-auto", focusRing, "focus-visible:ring-inset")} {...region}>
	<table bind:this={ref} data-slot="table" class={cn("w-full caption-bottom text-sm", className)} {...restProps}>
		{@render children?.()}
	</table>
</div>
