<script lang="ts">
	import type { Snippet } from "svelte";

	let { locale, children }: { locale: string; children?: Snippet } = $props();
</script>

{#key locale}
	{@render children?.()}
{/key}
