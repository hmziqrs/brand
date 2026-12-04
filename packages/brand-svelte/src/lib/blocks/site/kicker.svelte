<script lang="ts">
	import { cn } from "$brand/utils.js";

	let { class: className, children }: { class?: string; children?: import("svelte").Snippet } = $props();
</script>

<p class={cn("text-sm text-muted-foreground", className)}>{@render children?.()}</p>
