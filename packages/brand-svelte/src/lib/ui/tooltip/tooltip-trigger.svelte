<script lang="ts" generics="T = never">
	import { shareDirectionAnchor } from "$brand/direction.svelte.js";
	import { Tooltip as TooltipPrimitive } from "bits-ui";

	let { ref = $bindable(null), ...restProps }: TooltipPrimitive.TriggerProps<T> = $props();

	shareDirectionAnchor(() => ref);
</script>

<TooltipPrimitive.Trigger bind:ref data-slot="tooltip-trigger" {...restProps} />
