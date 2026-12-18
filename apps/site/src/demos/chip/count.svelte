<script lang="ts">
	import Chip from "@hmziqrs/brand-svelte/components/chip.svelte";
</script>

<div class="flex flex-wrap items-center gap-2">
	<Chip count={3}>Added</Chip>
	<Chip count={1} pressed>Fixed</Chip>
</div>
