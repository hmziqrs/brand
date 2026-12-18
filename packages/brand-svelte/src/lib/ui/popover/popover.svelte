<script lang="ts">
	import { provideDirectionAnchor } from "$brand/direction.svelte.js";
	import { Popover as PopoverPrimitive } from "bits-ui";

	let { open = $bindable(false), ...restProps }: PopoverPrimitive.RootProps = $props();

	provideDirectionAnchor();
</script>

<PopoverPrimitive.Root bind:open {...restProps} />
