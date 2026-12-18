<script lang="ts">
	import BrandIcon from "@hmziqrs/brand-svelte/components/brand-icon.svelte";
	import IconTile from "@hmziqrs/brand-svelte/components/icon-tile.svelte";
</script>

<div class="flex items-center gap-4">
	<IconTile>
		<BrandIcon platform="rss" label="RSS" class="size-5" />
	</IconTile>
	<IconTile tone="success">
		<BrandIcon platform="github" class="size-5" />
	</IconTile>
</div>
