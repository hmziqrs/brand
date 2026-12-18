<script lang="ts">
	import PostMeta from "@hmziqrs/brand-svelte/blocks/content/post-meta.svelte";

	const posts = [
		{ title: "Shipping the docs site", date: "2026-03-04", updated: "2026-04-12", minutes: 6, topic: "Design" },
		{ title: "Notes on release channels", date: "2026-02-18" },
	];
</script>

<div class="flex min-w-0 flex-col gap-4">
	{#each posts as post (post.title)}
		<PostMeta {post} />
	{/each}
</div>
