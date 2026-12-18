<script lang="ts">
	import { Menubar as MenubarPrimitive } from "bits-ui";
	import { cn } from "$brand/brand-utils.js";
	import { provideDirectionAnchor, trackDirection } from "$brand/direction.svelte.js";

	let {
		ref = $bindable(null),
		class: className,
		dir: dirProp = undefined,
		...restProps
	}: MenubarPrimitive.RootProps = $props();

	const anchor = provideDirectionAnchor(() => ref);
	const direction = trackDirection(() => dirProp, () => anchor.element);
</script>

<MenubarPrimitive.Root
	bind:ref
	dir={direction.current}
	data-slot="menubar"
	class={cn("h-9 gap-1 rounded-control border p-1 shadow-raised flex items-center", className)}
	{...restProps}
/>
