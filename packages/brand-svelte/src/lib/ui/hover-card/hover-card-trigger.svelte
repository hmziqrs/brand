<script lang="ts">
	import { shareDirectionAnchor } from "$brand/direction.svelte.js";
	import { LinkPreview as HoverCardPrimitive } from "bits-ui";

	let { ref = $bindable(null), children, ...restProps }: HoverCardPrimitive.TriggerProps = $props();

	shareDirectionAnchor(() => ref);
</script>

<HoverCardPrimitive.Trigger bind:ref data-slot="hover-card-trigger" {...restProps}>
	{#snippet child({ props })}
		<a {...props} role={props.href ? undefined : "button"}>
			{@render children?.()}
		</a>
	{/snippet}
</HoverCardPrimitive.Trigger>
