<script lang="ts">
	import Chip from "@hmziqrs/brand-svelte/components/chip.svelte";
</script>

<div class="flex flex-wrap items-center gap-2">
	<Chip pressed>Design</Chip>
	<Chip>Engineering</Chip>
	<Chip tone="green" count={3}>Added</Chip>
	<Chip href="/docs/components/chip/">Docs</Chip>
</div>
