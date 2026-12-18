<script lang="ts">
	import { shareDirectionAnchor } from "$brand/direction.svelte.js";
	import { Popover as PopoverPrimitive } from "bits-ui";
	import { cn } from "$brand/brand-utils.js";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: PopoverPrimitive.TriggerProps = $props();

	shareDirectionAnchor(() => ref);
</script>

<PopoverPrimitive.Trigger
	bind:ref
	data-slot="popover-trigger"
	class={cn(className)}
	{...restProps}
/>
