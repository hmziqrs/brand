<script lang="ts">
	import BrandIcon from "@hmziqrs/brand-svelte/components/brand-icon.svelte";

	const platforms = ["github", "x", "bluesky", "youtube", "rss", "mail"] as const;
</script>

<ul class="flex flex-wrap items-center gap-6 text-muted-foreground">
	{#each platforms as platform (platform)}
		<li>
			<BrandIcon {platform} label={platform} />
		</li>
	{/each}
</ul>
