<script lang="ts">
	import Marker from "$brand/components/marker.svelte";
	import type { Snippet } from "svelte";

	let { children }: { children: Snippet } = $props();
</script>

<span class="inline-flex items-center gap-3">
	<Marker class="text-primary" />
	{@render children()}
</span>
