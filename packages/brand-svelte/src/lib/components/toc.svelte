<script lang="ts">
	import Rail from "./rail.svelte";
	import type { TocProps } from "@hmziqrs/brand-core/props";

	let {
		items,
		current,
		numbered = false,
		class: className,
		...rest
	}: TocProps & { class?: string } = $props();
</script>

<Rail {...rest} {items} {current} {numbered} driver="scrollspy" data-slot="toc" class={className} />
