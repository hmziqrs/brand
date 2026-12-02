<script lang="ts">
	import { cn } from "$brand/utils.js";

	let { size = "default", class: className, children, ...rest }: { size?: "default" | "compact"; class?: string; children?: import("svelte").Snippet } & Record<string, unknown> = $props();
</script>

<h1 class={cn("font-medium text-balance", size === "default" ? "text-display" : "text-title", className)} {...rest}>
	{@render children?.()}
</h1>
