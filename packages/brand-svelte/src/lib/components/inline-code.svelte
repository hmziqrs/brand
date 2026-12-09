<script lang="ts">
	import type { Snippet } from "svelte";
	import type { InlineCodeProps } from "@hmziqrs/brand-core/props";

	let { children }: InlineCodeProps & { children?: Snippet } = $props();
</script>

<code class="rounded-control bg-muted px-1 font-mono text-[0.9em] text-foreground">{@render children?.()}</code>
