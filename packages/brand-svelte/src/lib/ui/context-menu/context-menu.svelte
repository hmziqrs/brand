<script lang="ts">
	import { ContextMenu as ContextMenuPrimitive } from "bits-ui";
	import { provideDirectionAnchor, trackDirection } from "$brand/direction.svelte.js";

	let {
		open = $bindable(false),
		dir: dirProp = undefined,
		...restProps
	}: ContextMenuPrimitive.RootProps = $props();

	const anchor = provideDirectionAnchor();
	const direction = trackDirection(() => dirProp, () => anchor.element);
</script>

<ContextMenuPrimitive.Root bind:open dir={direction.current} {...restProps} />
