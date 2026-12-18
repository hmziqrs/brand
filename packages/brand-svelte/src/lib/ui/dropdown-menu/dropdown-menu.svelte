<script lang="ts">
	import { DropdownMenu as DropdownMenuPrimitive } from "bits-ui";
	import { provideDirectionAnchor, trackDirection } from "$brand/direction.svelte.js";

	let {
		open = $bindable(false),
		dir: dirProp = undefined,
		...restProps
	}: DropdownMenuPrimitive.RootProps = $props();

	const anchor = provideDirectionAnchor();
	const direction = trackDirection(() => dirProp, () => anchor.element);
</script>

<DropdownMenuPrimitive.Root bind:open dir={direction.current} {...restProps} />
