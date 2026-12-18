<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import TabStrip from "./tab-strip.svelte";
	import type { SegmentedProps } from "@hmziqrs/brand-core/props";

	let {
		label,
		options,
		value,
		onvaluechange,
		onValueChange,
		class: className,
		...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> &
		SegmentedProps & {
			onValueChange?: (value: string) => void;
			class?: string;
		} = $props();
</script>

<TabStrip
	{...rest}
	data-slot="segmented"
	variant="segmented"
	driver="pressed"
	{label}
	{value}
	items={options}
	class={className}
	onvaluechange={(next) => (onvaluechange ?? onValueChange)?.(next)}
/>
