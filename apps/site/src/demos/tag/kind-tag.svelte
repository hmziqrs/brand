<script lang="ts">
	import { Tag } from "@hmziqrs/brand-svelte";
	import { KIND_TONE } from "@hmziqrs/brand-core/changelog";

	const kinds = ["Added", "Changed", "Deprecated", "Removed", "Fixed", "Security", "Blog", "CI", "Tests", "Features"];
</script>

<div class="flex flex-wrap gap-2">
	{#each kinds as kind}
		<Tag tone={KIND_TONE[kind]} data-kind={kind}>{kind}</Tag>
	{/each}
</div>
<div class="flex flex-wrap gap-2">
	<Tag tone={KIND_TONE.Added} data-kind="Added">Added 12</Tag>
	<Tag tone={KIND_TONE.Fixed} data-kind="Fixed">Fixed 3</Tag>
</div>
