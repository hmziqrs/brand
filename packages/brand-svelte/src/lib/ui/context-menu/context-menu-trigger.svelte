<script lang="ts">
	import { ContextMenu as ContextMenuPrimitive } from "bits-ui";
	import { cn } from "$brand/brand-utils.js";
	import { shareDirectionAnchor } from "$brand/direction.svelte.js";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: ContextMenuPrimitive.TriggerProps = $props();

	shareDirectionAnchor(() => ref);
</script>

<ContextMenuPrimitive.Trigger
	bind:ref
	data-slot="context-menu-trigger"
	class={cn("select-none", className)}
	{...restProps}
/>
