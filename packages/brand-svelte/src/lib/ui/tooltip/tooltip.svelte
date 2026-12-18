<script lang="ts" generics="T = never">
	import { provideDirectionAnchor } from "$brand/direction.svelte.js";
	import { Tooltip as TooltipPrimitive } from "bits-ui";

	const touchOnly = globalThis.matchMedia?.("(hover: none)").matches === true;

	let {
		open = $bindable(false),
		disabled = touchOnly,
		...restProps
	}: TooltipPrimitive.RootProps<T> = $props();

	provideDirectionAnchor();
</script>

<TooltipPrimitive.Root bind:open {disabled} {...restProps} />
