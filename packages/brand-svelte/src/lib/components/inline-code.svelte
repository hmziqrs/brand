<script lang="ts">
	let { children }: { children?: import("svelte").Snippet } = $props();
</script>

<code class="rounded-sm bg-muted px-1 font-mono text-[0.9em] text-foreground">{@render children?.()}</code>
