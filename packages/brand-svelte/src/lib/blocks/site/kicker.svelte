<script lang="ts">
	import { cn } from "$brand/utils.js";

	let { class: className, children }: { class?: string; children?: import("svelte").Snippet } = $props();
</script>

<p class={cn("text-[0.8125rem] text-muted-foreground", className)}>{@render children?.()}</p>
