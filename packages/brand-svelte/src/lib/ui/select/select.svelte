<script lang="ts">
	import { Select as SelectPrimitive } from "bits-ui";
	import { provideDirectionAnchor } from "$brand/direction.svelte.js";

	let {
		open = $bindable(false),
		value = $bindable(),
		...restProps
	}: SelectPrimitive.RootProps = $props();

	provideDirectionAnchor();
</script>

<SelectPrimitive.Root bind:open bind:value={value as never} {...restProps} />
