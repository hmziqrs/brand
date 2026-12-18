<script lang="ts">
	import { provideDirectionAnchor } from "$brand/direction.svelte.js";
	import { LinkPreview as HoverCardPrimitive } from "bits-ui";

	let { open = $bindable(false), ...restProps }: HoverCardPrimitive.RootProps = $props();

	provideDirectionAnchor();
</script>

<HoverCardPrimitive.Root bind:open {...restProps} />
