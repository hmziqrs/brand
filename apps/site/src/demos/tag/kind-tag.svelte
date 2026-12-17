<script lang="ts">
	import { KindTag } from "@hmziqrs/brand-svelte";

	const kinds = ["Added", "Changed", "Deprecated", "Removed", "Fixed", "Security", "Blog", "CI", "Tests", "Features"];
</script>

<div class="flex flex-wrap gap-2">
	{#each kinds as kind}
		<KindTag {kind} />
	{/each}
</div>
<div class="flex flex-wrap gap-2">
	<KindTag kind="Added" count={12} />
	<KindTag kind="Fixed" count={3} />
</div>
